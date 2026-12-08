"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { ABOUT_ME, SOCIAL_LINKS } from "@/app/constants/data";

const EXPLORE_LINKS: [string, string][] = [
  ["About", "#about"],
  ["Experience", "#experience"],
  ["Projects", "#projects"],
  ["Technical Stack", "#skills"],
  ["Gallery", "/gallery"],
  ["Contact", "#contact"],
];

export default function Footer() {
  const lenis = useLenis();
  const markRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  // Subtle viewport reveal: hidden until the mark row is half in view.
  // SSR renders `shown=false`, so server and client always agree; under
  // prefers-reduced-motion the Tailwind motion-reduce variants (plus this
  // immediate set) show the mark with no animation at all.
  useEffect(() => {
    const el = markRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const scrollToTop = () => {
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.5 });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="border-t border-white/10 bg-black text-white/90">
      {/* 1 — mark row: hairline · reveal · hairline */}
      <div
        ref={markRef}
        className={`flex items-center gap-4 px-4 pt-10 pb-8 transition-all duration-700 ease-out motion-reduce:transition-none sm:gap-6 ${
          shown
            ? "translate-y-0 opacity-100"
            : "translate-y-2 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100"
        }`}
      >
        <span aria-hidden className="h-px flex-1 bg-white/10" />
        <img
          src="/janvi-mark-footer.png"
          alt="Janvi"
          width={618}
          height={115}
          className="h-auto w-[44%] max-w-[330px]"
        />
        <span aria-hidden className="h-px flex-1 bg-white/10" />
      </div>

      {/* 2 — CTA row: text block left, existing .btn right; stacks <640px */}
      <div className="flex flex-col gap-4 px-4 pb-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">
            Have something worth building?
          </h2>
          <p className="mt-1.5 text-sm text-white/50">
            I&apos;m always open to interesting projects, collaborations, and
            conversations.
          </p>
        </div>
        <a href="#contact" className="btn shrink-0 self-start sm:self-auto">
          Let&apos;s talk ↗
        </a>
      </div>

      {/* 3 — three columns; hairline dividers ≥640px, stacked with border-t below */}
      <div className="grid grid-cols-1 gap-6 px-4 pb-10 sm:grid-cols-3 sm:gap-0">
        <div className="sm:pr-6">
          <p className="text-lg font-semibold tracking-wide">JANVI</p>
          <p className="mt-1 text-sm text-white/50">{ABOUT_ME.title}</p>
          <p className="mt-3 text-sm text-white/40">
            Building products at the intersection of software, blockchain, and
            design.
          </p>
        </div>
        <div className="border-t border-white/10 pt-6 sm:border-t-0 sm:border-l sm:border-white/10 sm:px-6 sm:pt-0">
          <h3 className="text-[11px] uppercase tracking-[0.18em] text-white/40">
            Explore
          </h3>
          <ul className="mt-3 space-y-2">
            {EXPLORE_LINKS.map(([label, href]) => (
              <li key={href}>
                <a
                  href={href}
                  className="text-sm text-white/80 transition-colors hover:text-white"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="border-t border-white/10 pt-6 sm:border-t-0 sm:border-l sm:border-white/10 sm:pl-6 sm:pt-0">
          <h3 className="text-[11px] uppercase tracking-[0.18em] text-white/40">
            Connect
          </h3>
          <ul className="mt-3 space-y-2">
            <li>
              <a
                href={SOCIAL_LINKS.github}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-white/80 transition-colors hover:text-white"
              >
                GitHub
              </a>
            </li>
            <li>
              <a
                href={SOCIAL_LINKS.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-white/80 transition-colors hover:text-white"
              >
                LinkedIn
              </a>
            </li>
            <li>
              <a
                href={SOCIAL_LINKS.email}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-white/80 transition-colors hover:text-white"
              >
                Email
              </a>
            </li>
            <li>
              <a
                href={SOCIAL_LINKS.resume}
                className="text-sm text-white/80 transition-colors hover:text-white"
              >
                Resume
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* 4 — bottom bar: 3-part row ≥640px, stacked centred below */}
      <div className="flex flex-col items-center gap-2 border-t border-white/10 px-4 py-5 text-center text-xs text-white/40 sm:flex-row sm:justify-between sm:text-left">
        <span>
          © {new Date().getFullYear()} {ABOUT_ME.name}. All rights reserved.
        </span>
        <span>Open to interesting conversations.</span>
        <button
          type="button"
          onClick={scrollToTop}
          className="cursor-pointer text-white/60 transition-colors hover:text-white"
        >
          Back to top ↑
        </button>
      </div>
    </footer>
  );
}
