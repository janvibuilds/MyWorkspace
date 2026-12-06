"use client";

import { useCallback, useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useSpring } from "motion/react";
import LiquidFilter from "./liquid-filter";

type Props = {
  text?: string;
  soundEnabled?: boolean;
};

const MAGNET_RADIUS = 240; // px — how far the cursor reaches
const MAGNET_PULL = 0.20; // fraction of distance pulled toward cursor
const MAX_SHIFT = 24; // px — cap so movement stays subtle

type LetterHandle = {
  el: HTMLSpanElement;
  x: ReturnType<typeof useSpring>;
  y: ReturnType<typeof useSpring>;
  rot: ReturnType<typeof useSpring>;
  sx: ReturnType<typeof useSpring>;
  sy: ReturnType<typeof useSpring>;
};

/** One character with its own springs. Registers itself with the parent. */
function Letter({
  char,
  register,
}: {
  char: string;
  register: (h: LetterHandle | null, old?: LetterHandle) => void;
}) {
  const x = useSpring(0, { stiffness: 160, damping: 14, mass: 0.6 });
  const y = useSpring(0, { stiffness: 160, damping: 14, mass: 0.6 });
  const rot = useSpring(0, { stiffness: 140, damping: 13, mass: 0.6 });
  const sx = useSpring(1, { stiffness: 170, damping: 15, mass: 0.6 });
  const sy = useSpring(1, { stiffness: 170, damping: 15, mass: 0.6 });
  const elRef = useRef<HTMLSpanElement>(null);

  const handleRef = useRef<LetterHandle | null>(null);
  const setRef = useCallback(
    (el: HTMLSpanElement | null) => {
      elRef.current = el;
      if (el) {
        handleRef.current = { el, x, y, rot, sx, sy };
        register(handleRef.current);
      } else if (handleRef.current) {
        register(null, handleRef.current);
        handleRef.current = null;
      }
    },
    [register, x, y, rot, sx, sy],
  );

  return (
    <motion.span
      ref={setRef}
      aria-hidden="true"
      className="inline-block will-change-transform"
      style={{ x, y, rotate: rot, scaleX: sx, scaleY: sy, filter: "url(#liquid)" }}
    >
      {char}
    </motion.span>
  );
}

/**
 * JANVI rendered as independently sprung letters.
 * - Magnetic: nearby letters ease toward the cursor (capped, subtle)
 * - Elastic: letters stretch/compress based on cursor proximity
 * - Liquid: displacement filter intensity follows cursor proximity
 * - Click: staggered wave travels across letters + subtle WebAudio blip
 * All pointer math runs in one rAF loop; springs are set imperatively,
 * so no React re-render happens on pointer movement.
 */
export default function KineticName({ text = "JANVI", soundEnabled = true }: Props) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const handles = useRef<LetterHandle[]>([]);
  const cursor = useRef({ x: 0, y: 0, inside: false, has: false });
  const liquidIntensity = useRef(0);
  const liquidOffsetX = useRef(0);
  const rafRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const register = useCallback((h: LetterHandle | null, old?: LetterHandle) => {
    if (h) {
      if (!handles.current.includes(h)) handles.current.push(h);
    } else if (old) {
      const i = handles.current.indexOf(old);
      if (i !== -1) handles.current.splice(i, 1);
    }
  }, []);

  // pointer tracking
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // touch: tap wave only, no magnetism
      const r = wrap.getBoundingClientRect();
      cursor.current.x = e.clientX - r.left;
      cursor.current.y = e.clientY - r.top;
      cursor.current.inside = true;
      cursor.current.has = true;
    };
    const onLeave = () => {
      cursor.current.inside = false;
    };
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    return () => {
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // single rAF loop: proximity → springs + liquid intensity
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const tick = () => {
      const wrap = wrapRef.current;
      if (wrap && cursor.current.has && !reduceMotion.matches) {
        const wrapRect = wrap.getBoundingClientRect();
        const { x: cx, y: cy, inside } = cursor.current;
        let sumI = 0;

        for (const h of handles.current) {
          const r = h.el.getBoundingClientRect();
          const dx = cx - (r.left + r.width / 2 - wrapRect.left);
          const dy = cy - (r.top + r.height / 2 - wrapRect.top);
          const dist = inside ? Math.hypot(dx, dy) : MAGNET_RADIUS;
          const prox = Math.max(0, 1 - dist / MAGNET_RADIUS);
          const ease = prox * prox * (3 - 2 * prox); // smoothstep
          sumI += ease;

          if (inside && ease > 0.001) {
            const pull = ease * MAGNET_PULL;
            h.x.set(Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, dx * pull)));
            h.y.set(Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, dy * pull)));
            h.rot.set(Math.max(-7, Math.min(7, (dx / MAGNET_RADIUS) * ease * 14)));
            h.sx.set(1 + ease * 0.1);
            h.sy.set(1 - ease * 0.05);
          } else {
            h.x.set(0);
            h.y.set(0);
            h.rot.set(0);
            h.sx.set(1);
            h.sy.set(1);
          }
        }

        const n = Math.max(1, handles.current.length);
        const target = inside ? Math.min(1, (sumI / n) * 2.4) : 0;
        liquidIntensity.current += (target - liquidIntensity.current) * 0.08;
        liquidOffsetX.current = cx;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const playBlip = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AC();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      const t = ctx.currentTime;

      // shared gain so the whole blip sits politely under the mix
      const master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);

      // lowpass sweep: bright attack melting into a soft, watery tail
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(4200, t);
      lp.frequency.exponentialRampToValueAtTime(700, t + 0.35);
      lp.Q.value = 2;
      lp.connect(master);

      // 1) body: sine drop — the classic water-die pitch fall
      const body = ctx.createOscillator();
      body.type = "sine";
      body.frequency.setValueAtTime(660, t);
      body.frequency.exponentialRampToValueAtTime(160, t + 0.28);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, t);
      bodyGain.gain.exponentialRampToValueAtTime(0.35, t + 0.012);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      body.connect(bodyGain).connect(lp);

      // 2) sparkle: triangle an octave up, faster decay = liquid "plink"
      const spark = ctx.createOscillator();
      spark.type = "triangle";
      spark.frequency.setValueAtTime(1320, t);
      spark.frequency.exponentialRampToValueAtTime(520, t + 0.14);
      const sparkGain = ctx.createGain();
      sparkGain.gain.setValueAtTime(0.0001, t);
      sparkGain.gain.exponentialRampToValueAtTime(0.12, t + 0.006);
      sparkGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      spark.connect(sparkGain).connect(lp);

      // 3) bubble: bandpass noise blip for the droplet splash texture
      const len = Math.floor(ctx.sampleRate * 0.09);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(2800, t);
      bp.frequency.exponentialRampToValueAtTime(900, t + 0.09);
      bp.Q.value = 1.2;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.18, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      noise.connect(bp).connect(noiseGain).connect(lp);

      body.start(t);
      body.stop(t + 0.42);
      spark.start(t);
      spark.stop(t + 0.2);
      noise.start(t);
      noise.stop(t + 0.1);
    } catch {
      /* audio unavailable — ignore */
    }
  }, [soundEnabled]);

  const triggerWave = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    playBlip();
    handles.current.forEach((h, i) => {
      const delay = i * 0.045; // wave travels across the name
      animate(h.y, [0, -24, 0], {
        duration: 0.6,
        delay,
        times: [0, 0.35, 1],
        ease: [0.36, 0.66, 0.28, 1],
      });
      animate(h.sy, [1, 0.8, 1], { duration: 0.6, delay, ease: "easeInOut" });
      animate(h.sx, [1, 1.08, 1], { duration: 0.6, delay, ease: "easeInOut" });
    });
  }, [playBlip]);

  // touch devices: tap triggers a gentle auto-wave instead of hover magnetism
  const isTouch = useRef(false);
  useEffect(() => {
    isTouch.current = window.matchMedia("(hover: none)").matches;
  }, []);

  const onActivate = useCallback(() => {
    if (isTouch.current) triggerWave();
  }, [triggerWave]);

  return (
    <span
      ref={wrapRef}
      className="relative inline-block select-none cursor-pointer"
      onClick={triggerWave}
      onPointerDown={onActivate}
      aria-hidden="true"
    >
      <LiquidFilter intensity={liquidIntensity} offsetX={liquidOffsetX} />
      {text.split("").map((ch, i) => (
        <Letter key={`${ch}-${i}`} char={ch} register={register} />
      ))}
    </span>
  );
}
