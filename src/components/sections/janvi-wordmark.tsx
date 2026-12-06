"use client";

import { useCallback, useEffect, useRef } from "react";
import { animate, motion } from "motion/react";
import LiquidFilter from "@/components/ui/liquid-filter";

const PROXIMITY_RADIUS = 240; // px — how far the cursor reaches
const LERP = 0.08; // how quickly the liquid settles toward its target

/**
 * The JANVI image wordmark with the liquid cursor effect.
 * - Liquid: displacement intensity follows cursor proximity to the mark
 * - Click/tap: the whole mark bounces once + a deep watery "bloop"
 * - Theme: `mix-blend-multiply` (light) / `invert + screen` (dark) hides the
 *   PNG's gray grid background against the page
 *
 * All pointer math runs in one rAF loop and writes straight to refs, so no
 * React re-render happens on pointer movement. `LiquidFilter` renders in this
 * same tree so `filter: url(#liquid)` always resolves.
 */
export default function JanviWordmark(): React.JSX.Element {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const cursor = useRef({ x: 0, y: 0, inside: false, has: false });
  const intensity = useRef(0);
  const offsetX = useRef(0);
  const rafRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastPointerType = useRef<string | null>(null);

  // pointer tracking — cursor stored relative to the wrapper (touch skipped:
  // taps get the wave, not magnetism)
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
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

  // single rAF loop: cursor proximity → liquid intensity + noise offset
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tick = () => {
      const img = imgRef.current;
      const wrap = wrapRef.current;
      if (img && wrap && cursor.current.has && !reduceMotion.matches) {
        const wrapRect = wrap.getBoundingClientRect();
        const imgRect = img.getBoundingClientRect();
        const { x: cx, y: cy, inside } = cursor.current;

        // distance from cursor to the image's centre, in wrapper space
        const dx = cx - (imgRect.left + imgRect.width / 2 - wrapRect.left);
        const dy = cy - (imgRect.top + imgRect.height / 2 - wrapRect.top);
        const dist = inside ? Math.hypot(dx, dy) : PROXIMITY_RADIUS;

        const prox = Math.max(0, 1 - dist / PROXIMITY_RADIUS);
        const ease = prox * prox * (3 - 2 * prox); // smoothstep
        const target = inside ? ease : 0;

        intensity.current += (target - intensity.current) * LERP;
        offsetX.current = cx;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  /**
   * Deep, rounded "bloop": sine body dropping 420 → 110 Hz through a slow
   * lowpass sweep, a quiet fast-decaying triangle sparkle, and a short
   * bandpass noise splash. Everything stays inside try/catch, and the
   * AudioContext is only created/resumed here — a user gesture.
   */
  const playBloop = useCallback(() => {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AC();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      const t = ctx.currentTime;

      // shared gain so the bloop sits politely under the mix
      const master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);

      // slow lowpass sweep: open attack melting into a long watery tail
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3200, t);
      lp.frequency.exponentialRampToValueAtTime(500, t + 0.55);
      lp.Q.value = 1.5;
      lp.connect(master);

      // 1) body: sine drop — the classic water-die pitch fall, now deep
      const body = ctx.createOscillator();
      body.type = "sine";
      body.frequency.setValueAtTime(420, t);
      body.frequency.exponentialRampToValueAtTime(110, t + 0.55);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, t);
      bodyGain.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      body.connect(bodyGain).connect(lp);

      // 2) sparkle: quiet triangle an octave up, decays faster than the body
      const spark = ctx.createOscillator();
      spark.type = "triangle";
      spark.frequency.setValueAtTime(840, t);
      spark.frequency.exponentialRampToValueAtTime(220, t + 0.22);
      const sparkGain = ctx.createGain();
      sparkGain.gain.setValueAtTime(0.0001, t);
      sparkGain.gain.exponentialRampToValueAtTime(0.05, t + 0.008);
      sparkGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      spark.connect(sparkGain).connect(lp);

      // 3) splash: short bandpass noise blip for the droplet texture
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
      bp.frequency.setValueAtTime(2400, t);
      bp.frequency.exponentialRampToValueAtTime(800, t + 0.08);
      bp.Q.value = 1.2;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.1, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      noise.connect(bp).connect(noiseGain).connect(lp);

      body.start(t);
      body.stop(t + 0.6);
      spark.start(t);
      spark.stop(t + 0.25);
      noise.start(t);
      noise.stop(t + 0.1);
    } catch {
      /* audio unavailable — ignore */
    }
  }, []);

  /**
   * The sound always plays (it is not motion); only the bounce is gated on
   * `prefers-reduced-motion`. The element — not the ref object — is the
   * animate() subject.
   */
  const triggerWave = useCallback(() => {
    playBloop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const img = imgRef.current;
    if (!img) return;
    animate(
      img,
      { y: [0, -14, 0], scaleY: [1, 0.94, 1], scaleX: [1, 1.03, 1] },
      { duration: 0.6, times: [0, 0.35, 1], ease: [0.36, 0.66, 0.28, 1] },
    );
  }, [playBloop]);

  return (
    <span
      ref={wrapRef}
      role="img"
      aria-label="JANVI"
      className="relative inline-block select-none cursor-pointer"
      onPointerDown={(e) => {
        lastPointerType.current = e.pointerType;
        if (e.pointerType === "touch") triggerWave();
      }}
      onClick={() => {
        // a tap already fired the wave on pointerdown — don't double it up
        if (lastPointerType.current === "touch") return;
        triggerWave();
      }}
    >
      <LiquidFilter intensity={intensity} offsetX={offsetX} />
      <motion.img
        ref={imgRef}
        src="/janvi-wordmark.png"
        alt=""
        aria-hidden="true"
        className="w-full mix-blend-multiply dark:invert dark:mix-blend-screen will-change-transform"
        style={{ filter: "url(#liquid)" }}
      />
    </span>
  );
}
