"use client";

import { useEffect, useRef } from "react";
import { useMotionValue } from "motion/react";

type Props = {
  /** 0–1: how strongly the liquid distortion is active */
  intensity: React.RefObject<number>;
  /** horizontal offset of the noise field, follows the cursor (px) */
  offsetX: React.RefObject<number>;
  id?: string;
};

/**
 * SVG displacement filter that makes text look like liquid metal.
 * All updates happen via direct DOM setAttribute inside a rAF loop —
 * no React re-renders. Rendered once, hidden (0×0).
 */
export default function LiquidFilter({ intensity, offsetX, id = "liquid" }: Props) {
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);
  const turbRef = useRef<SVGFETurbulenceElement>(null);
  const rafRef = useRef(0);

  // idle turbulence drift so the liquid never looks frozen while active
  const phase = useMotionValue(0);

  useEffect(() => {
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;

      const i = intensity.current ?? 0;
      const ox = offsetX.current ?? 0;

      // displacement strength: subtle by default, stronger near cursor
      const scale = i * 26;
      dispRef.current?.setAttribute("scale", scale.toFixed(2));

      // shift the noise field with the cursor so distortion "flows" across
      const p = phase.get() + dt * 0.35;
      phase.set(p);
      const fx = (Math.sin(p) * 6 + ox * 0.045).toFixed(2);
      const fy = (Math.cos(p * 0.8) * 5).toFixed(2);
      turbRef.current?.setAttribute("baseFrequency", `${(0.011 + i * 0.006).toFixed(4)} ${(0.014 + i * 0.005).toFixed(4)}`);
      // feOffset sits between turbulence and displacement map
      const off = dispRef.current?.previousElementSibling as SVGFEOffsetElement | null;
      off?.setAttribute("dx", fx);
      off?.setAttribute("dy", fy);

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [intensity, offsetX, phase]);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    >
      <defs>
        <filter
          id={id}
          x="-25%"
          y="-25%"
          width="150%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            ref={turbRef}
            type="fractalNoise"
            baseFrequency="0.011 0.014"
            numOctaves={2}
            seed={7}
            result="noise"
          />
          <feOffset in="noise" dx="0" dy="0" result="shiftedNoise" />
          <feDisplacementMap
            ref={dispRef}
            in="SourceGraphic"
            in2="shiftedNoise"
            scale="0"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
