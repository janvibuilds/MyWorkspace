"use client";

import KineticName from "./kinetic-name";

/**
 * Liquid kinetic JANVI block.
 * Sits directly below the Navbar and above the pixel-grid Banner,
 * inside the max-w-3xl column — compact, no extra copy.
 */
export default function Hero() {
  return (
    <section
      className="relative w-full pt-3 pb-5 sm:pt-4 sm:pb-6 flex flex-col items-center text-center overflow-hidden"
      aria-label="Introduction"
    >
      <h1
        aria-label="JANVI"
        className="font-extrabold uppercase leading-[0.85] text-foreground"
        style={{
          fontFamily: "var(--font-syne), var(--font-bricolage), sans-serif",
          fontSize: "clamp(3rem, min(25vw, 12rem), 12rem)",
          letterSpacing: "-0.02em",
        }}
      >
        <KineticName text="JANVI" />
      </h1>
    </section>
  );
}
