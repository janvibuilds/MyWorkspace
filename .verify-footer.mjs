import puppeteer from "puppeteer-core";

// Verifies the redesigned footer. Run against the user's dev server.
const URL = "http://localhost:3000/";
const OUT = "C:/Users/ASUS/AppData/Local/Temp/opencode";

const CTA_TEXT =
  "I'm always open to interesting projects, collaborations, and conversations.";
const EXPECTED_EXPLORE = [
  ["About", "#about"],
  ["Experience", "#experience"],
  ["Projects", "#projects"],
  ["Technical Stack", "#skills"],
  ["Gallery", "/gallery"],
  ["Contact", "#contact"],
];
const EXPECTED_CONNECT = [
  ["GitHub", "https://github.com/janvibuilds"],
  ["LinkedIn", "https://linkedin.com/in/janvibuilds"],
  [
    "Email",
    "https://mail.google.com/mail/?view=cm&fs=1&to=janvisinghal10@gmail.com",
  ],
  ["Resume", "/resume"],
];

const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--no-sandbox"],
});
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 800 });
await p.emulateMediaFeatures([
  { name: "prefers-reduced-motion", value: "no-preference" },
]);

const errors = [];
p.on("console", (m) => {
  if (m.type() === "error" && !m.text().includes("favicon"))
    errors.push(`console: ${m.text()}`);
});
p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
p.on("requestfailed", (r) => {
  if (!r.url().includes("favicon"))
    errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`);
});

// The page contains pre-existing semantic <footer> elements inside
// testimonial cards; every check must target the SITE footer (in MAIN).
// Re-run after any navigation (window properties do not survive reloads).
const initSiteFooter = () =>
  p.evaluate(() => {
    window.__siteFooter = [...document.querySelectorAll("footer")].find(
      (f) => f.parentElement?.tagName === "MAIN",
    ) ?? null;
  });

const setTheme = async (dark) => {
  await p.evaluate((d) => {
    document.documentElement.classList.toggle("dark", d);
    document.documentElement.style.colorScheme = d ? "dark" : "light";
  }, dark);
  await new Promise((r) => setTimeout(r, 250));
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") =>
  results.push({ name, pass: !!pass, detail: String(detail ?? "") });

// Parse "rgb(r, g, b)" / "rgba(...)"; transparent → white (page bg behind).
const parseColor = (c) => {
  const m = c && c.match(/[\d.]+/g);
  if (!m) return null;
  const [r, g, bl, a = 1] = m.map(Number);
  return { r, g, b: bl, a };
};
const lum = (c) => {
  const p = parseColor(c);
  if (!p) return 255;
  if (p.a === 0) return 255;
  return 0.299 * p.r + 0.587 * p.g + 0.114 * p.b;
};
// Chrome may report Tailwind v4 color-mix() whites as oklab(...) or
// color(srgb ...) — handle every form the browser returns.
const isNearWhite = (c) => {
  if (!c) return false;
  const m = c.match(/[\d.]+/g);
  if (!m) return false;
  const n = m.map(Number);
  const a = n.length >= 4 ? n[3] : 1;
  if (c.startsWith("oklab")) return n[0] >= 0.97 && a >= 0.8;
  if (c.startsWith("color"))
    return n[0] >= 0.98 && n[1] >= 0.98 && n[2] >= 0.98 && a >= 0.8;
  return n[0] >= 250 && n[1] >= 250 && n[2] >= 250 && a >= 0.8;
};

await p.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("footer", { timeout: 15000 });
await initSiteFooter();
await wait(500); // hydration

// --- 1. Exactly one site footer (complete replacement)
const nFooters = await p.evaluate(
  () =>
    [...document.querySelectorAll("footer")].filter(
      (f) => f.parentElement?.tagName === "MAIN",
    ).length,
);
check("exactly one footer", nFooters === 1, `site footers found ${nFooters}`);

// --- 2. Mark image loaded
const mark = await p.evaluate(() => {
  const img = document.querySelector('img[src*="janvi-mark-footer"]');
  if (!img) return null;
  return { loaded: img.naturalWidth > 0, nw: img.naturalWidth, nh: img.naturalHeight };
});
check(
  "mark image loaded",
  !!mark && mark.loaded,
  mark ? `natural ${mark.nw}x${mark.nh}` : "img missing",
);

// --- 3. Mark aspect undistorted
const aspect = await p.evaluate(() => {
  const img = document.querySelector('img[src*="janvi-mark-footer"]');
  if (!img || !img.naturalWidth) return null;
  const r = img.getBoundingClientRect();
  const rendered = r.width / r.height;
  const natural = img.naturalWidth / img.naturalHeight;
  return { rel: Math.abs(rendered - natural) / natural, rendered, natural };
});
check(
  "mark aspect undistorted",
  !!aspect && aspect.rel < 0.01,
  aspect
    ? `rendered ${aspect.rendered.toFixed(3)} vs natural ${aspect.natural.toFixed(3)}`
    : "img missing",
);

// --- 4. Mark width 44% ±3 of column
const widthRatio = await p.evaluate(() => {
  const img = document.querySelector('img[src*="janvi-mark-footer"]');
  const f = window.__siteFooter;
  if (!img || !f) return null;
  return img.getBoundingClientRect().width / (f.getBoundingClientRect().width - 32);
});
check(
  "mark width 44% ±3 of column",
  widthRatio !== null && widthRatio >= 0.41 && widthRatio <= 0.47,
  widthRatio === null ? "missing" : widthRatio.toFixed(3),
);

// --- 5. Two hairlines flank the mark
const hair = await p.evaluate(() => {
  const img = document.querySelector('img[src*="janvi-mark-footer"]');
  if (!img || !img.parentElement) return null;
  const kids = [...img.parentElement.children];
  const spans = kids.filter(
    (el) => el.tagName === "SPAN" && el.offsetHeight <= 2,
  );
  return {
    spans: spans.length,
    first: kids[0]?.tagName === "SPAN",
    last: kids[kids.length - 1]?.tagName === "SPAN",
  };
});
check(
  "two hairlines flank the mark",
  !!hair && hair.spans === 2 && hair.first && hair.last,
  JSON.stringify(hair),
);

// --- 6. Reveal armed (opacity 0 before scrolling to it)
const opacityBefore = await p.evaluate(() => {
  const img = document.querySelector('img[src*="janvi-mark-footer"]');
  return img?.parentElement ? getComputedStyle(img.parentElement).opacity : null;
});
check("reveal armed", opacityBefore === "0", `opacity ${opacityBefore}`);

// --- 7. Reveal completes after scrolling into view
await p.evaluate(() => {
  const img = document.querySelector('img[src*="janvi-mark-footer"]');
  img?.parentElement?.scrollIntoView({ block: "center" });
});
await wait(1400);
const opacityAfter = await p.evaluate(() => {
  const img = document.querySelector('img[src*="janvi-mark-footer"]');
  return img?.parentElement ? getComputedStyle(img.parentElement).opacity : null;
});
check("reveal completes", opacityAfter === "1", `opacity ${opacityAfter}`);

// --- 8. Reduced motion: mark visible with no scroll, no animation
await p.emulateMediaFeatures([
  { name: "prefers-reduced-motion", value: "reduce" },
]);
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForSelector("footer", { timeout: 15000 });
await initSiteFooter();
await wait(500);
const opacityReduced = await p.evaluate(() => {
  const img = document.querySelector('img[src*="janvi-mark-footer"]');
  return img?.parentElement ? getComputedStyle(img.parentElement).opacity : null;
});
check(
  "reduced motion: mark visible without animation",
  opacityReduced === "1",
  `opacity ${opacityReduced}`,
);
await p.emulateMediaFeatures([
  { name: "prefers-reduced-motion", value: "no-preference" },
]);

// --- 9. CTA heading exact
const h2Text = await p.evaluate(
  () => window.__siteFooter?.querySelector("h2")?.textContent?.trim() ?? null,
);
check(
  "CTA heading exact",
  h2Text === "Have something worth building?",
  JSON.stringify(h2Text),
);

// --- 10. CTA text exact
const ctaP = await p.evaluate((t) => {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const f = window.__siteFooter;
  const el = f
    ? [...f.querySelectorAll("p")].find((x) => norm(x.textContent) === t)
    : null;
  return el ? norm(el.textContent) : null;
}, CTA_TEXT);
check("CTA text exact", ctaP === CTA_TEXT, JSON.stringify(ctaP));

// --- 11. CTA button → #contact
const btn = await p.evaluate(() => {
  const f = window.__siteFooter;
  const a = f && f.querySelector("a.btn");
  if (!a) return null;
  return {
    text: a.textContent.trim(),
    href: a.getAttribute("href"),
    targetExists: !!document.querySelector("#contact"),
  };
});
check(
  "CTA button",
  !!btn &&
    btn.text.includes("Let's talk") &&
    btn.href === "#contact" &&
    btn.targetExists,
  JSON.stringify(btn),
);

// --- 12. CTA same row at desktop
const sameRow = await p.evaluate(() => {
  const f = window.__siteFooter;
  const h2 = f && f.querySelector("h2");
  const a = f && f.querySelector("a.btn");
  if (!h2 || !a) return null;
  return a.getBoundingClientRect().x - h2.getBoundingClientRect().x;
});
check(
  "CTA same row (desktop)",
  sameRow !== null && sameRow > 250,
  sameRow === null ? "missing" : `Δx ${Math.round(sameRow)}`,
);

// --- 13. Explore links: exactly the 6 pairs, targets exist
const explore = await p.evaluate((expected) => {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const f = window.__siteFooter;
  const links = f ? [...f.querySelectorAll("a")] : [];
  return expected.map(([label, href]) => {
    const matches = links.filter(
      (a) => norm(a.textContent) === label && a.getAttribute("href") === href,
    );
    const targetOk = href.startsWith("#") ? !!document.querySelector(href) : true;
    return { label, count: matches.length, targetOk };
  });
}, EXPECTED_EXPLORE);
const exploreOk = explore.every((e) => e.count === 1 && e.targetOk);
check("explore links exact", exploreOk, JSON.stringify(explore));

// --- 14. Connect links: order + exact hrefs (Email by prefix)
const connect = await p.evaluate((expected) => {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const f = window.__siteFooter;
  const labels = expected.map(([l]) => l);
  const links = f ? [...f.querySelectorAll("a")] : [];
  return links
    .filter((a) => labels.includes(norm(a.textContent)))
    .map((a) => ({ label: norm(a.textContent), href: a.getAttribute("href") }));
}, EXPECTED_CONNECT);
let connectOk = connect.length === EXPECTED_CONNECT.length;
const connectDetail = EXPECTED_CONNECT.map(([label, href], i) => {
  const got = connect[i];
  const okLabel = got?.label === label;
  const okHref =
    label === "Email" ? !!got?.href?.startsWith(href) : got?.href === href;
  if (!(okLabel && okHref)) connectOk = false;
  return `${label}: ${okLabel && okHref ? "ok" : `got ${JSON.stringify(got)}`}`;
});
check("connect links exact", connectOk, connectDetail.join(", "));

// --- 15. External links open safely
const extSafe = await p.evaluate((labels) => {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const f = window.__siteFooter;
  const links = f ? [...f.querySelectorAll("a")] : [];
  const out = {};
  for (const label of labels) {
    const a = links.find((x) => norm(x.textContent) === label);
    out[label] = a
      ? { target: a.getAttribute("target"), rel: a.getAttribute("rel") || "" }
      : null;
  }
  return out;
}, ["GitHub", "LinkedIn", "Email"]);
const extOk = ["GitHub", "LinkedIn", "Email"].every(
  (l) => extSafe[l]?.target === "_blank" && extSafe[l].rel.includes("noopener"),
);
check("external links safe", extOk, JSON.stringify(extSafe));

// --- 16. Routes alive
const gStatus = await fetch(`${URL}gallery`)
  .then((r) => r.status)
  .catch((e) => `err ${e.message}`);
const rStatus = await fetch(`${URL}resume`)
  .then((r) => r.status)
  .catch((e) => `err ${e.message}`);
check(
  "routes alive",
  gStatus === 200 && rStatus === 200,
  `gallery ${gStatus}, resume ${rStatus}`,
);

// --- 17. Bottom bar texts
const bar = await p.evaluate(() => {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const f = window.__siteFooter;
  if (!f) return null;
  const texts = [...f.querySelectorAll("span")].map((s) => norm(s.textContent));
  const btn = [...f.querySelectorAll("button")].find((x) =>
    norm(x.textContent).includes("Back to top"),
  );
  return {
    copyright: texts.includes("© 2026 Janvi. All rights reserved."),
    tagline: texts.includes("Open to interesting conversations."),
    button: !!btn,
  };
});
check(
  "bottom bar texts",
  !!bar && bar.copyright && bar.tagline && bar.button,
  JSON.stringify(bar),
);

// --- 18. Back to top scrolls to top
await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
await wait(800);
const atBottom = await p.evaluate(() => window.scrollY);
const clicked = await p.evaluate(() => {
  const f = window.__siteFooter;
  const btn = f && [...f.querySelectorAll("button")].find((x) => x.textContent.includes("Back to top"));
  if (!btn) return false;
  btn.click();
  return true;
});
await wait(2400);
const atTop = await p.evaluate(() => window.scrollY);
check(
  "back to top scrolls",
  clicked && atBottom > 500 && atTop < 50,
  `bottom ${Math.round(atBottom)}, after click ${Math.round(atTop)}`,
);

// --- 19. Desktop: 3 columns share a row, dividers present
const desk = await p.evaluate(() => {
  const f = window.__siteFooter;
  const grid = f && f.querySelector("div.grid");
  if (!grid || grid.children.length !== 3) return null;
  const els = [...grid.children];
  const rects = els.map((e) => e.getBoundingClientRect());
  return {
    rowGap: Math.max(
      Math.abs(rects[0].y - rects[1].y),
      Math.abs(rects[1].y - rects[2].y),
    ),
    b2: getComputedStyle(els[1]).borderLeftWidth,
    b3: getComputedStyle(els[2]).borderLeftWidth,
  };
});
check(
  "desktop: 3 columns + dividers",
  !!desk && desk.rowGap < 30 && desk.b2 === "1px" && desk.b3 === "1px",
  JSON.stringify(desk),
);

// --- 20. Tablet: 3-across, no horizontal overflow
await p.setViewport({ width: 768, height: 900 });
await wait(450);
const tab = await p.evaluate(() => {
  const f = window.__siteFooter;
  const grid = f && f.querySelector("div.grid");
  const els = grid && grid.children.length === 3 ? [...grid.children] : [];
  const rects = els.map((e) => e.getBoundingClientRect());
  const rowGap =
    els.length === 3
      ? Math.max(
          Math.abs(rects[0].y - rects[1].y),
          Math.abs(rects[1].y - rects[2].y),
        )
      : 999;
  return {
    rowGap,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  };
});
check(
  "tablet: 3 columns + no overflow",
  tab.rowGap < 30 && tab.overflow <= 0,
  JSON.stringify(tab),
);
const footTab = await p.$("main > footer");
if (footTab) await footTab.screenshot({ path: `${OUT}/footer-tablet.png` });

// --- 21. Mobile: stacked, dividers flip, no overflow
await p.setViewport({ width: 375, height: 812 });
await wait(450);
const mob = await p.evaluate(() => {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const f = window.__siteFooter;
  const grid = f && f.querySelector("div.grid");
  const els = grid && grid.children.length === 3 ? [...grid.children] : [];
  const ctaP = f
    ? [...f.querySelectorAll("p")].find((x) =>
        norm(x.textContent).startsWith("I'm always open"),
      )
    : null;
  const btn = f && f.querySelector("a.btn");
  const copy = f
    ? [...f.querySelectorAll("span")].find((x) =>
        norm(x.textContent).includes("All rights reserved"),
      )
    : null;
  const bar = copy && copy.parentElement;
  const r1 = els[0] && els[0].getBoundingClientRect();
  const r2 = els[1] && els[1].getBoundingClientRect();
  const cs2 = els[1] && getComputedStyle(els[1]);
  return {
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    ctaStacked:
      ctaP && btn
        ? btn.getBoundingClientRect().top > ctaP.getBoundingClientRect().bottom
        : null,
    colsStacked: r1 && r2 ? r2.top > r1.bottom : null,
    col2Borders: cs2
      ? { left: cs2.borderLeftWidth, top: cs2.borderTopWidth }
      : null,
    barDir: bar ? getComputedStyle(bar).flexDirection : null,
  };
});
check(
  "mobile: stacked + no overflow",
  mob.overflow <= 0 &&
    mob.ctaStacked === true &&
    mob.colsStacked === true &&
    mob.col2Borders?.left === "0px" &&
    mob.col2Borders?.top === "1px" &&
    mob.barDir === "column",
  JSON.stringify(mob),
);
const footMob = await p.$("main > footer");
if (footMob) await footMob.screenshot({ path: `${OUT}/footer-mobile.png` });

// --- 22. Light theme: dark footer, off-white heading
await p.setViewport({ width: 1280, height: 800 });
await setTheme(false);
const light = await p.evaluate(() => {
  const f = window.__siteFooter;
  return {
    bg: f ? getComputedStyle(f).backgroundColor : null,
    h2: f && f.querySelector("h2") ? getComputedStyle(f.querySelector("h2")).color : null,
  };
});
check(
  "light theme: footer dark + heading off-white",
  lum(light.bg) < 30 && isNearWhite(light.h2),
  `bg ${light.bg}, h2 ${light.h2}`,
);

// --- 23. Light theme: .btn legible (dark text on light pill)
const btnLight = await p.evaluate(() => {
  const f = window.__siteFooter;
  const a = f && f.querySelector("a.btn");
  if (!a) return null;
  const cs = getComputedStyle(a);
  return { color: cs.color, bgImage: cs.backgroundImage };
});
check(
  "light theme: .btn legible",
  !!btnLight &&
    lum(btnLight.color) < 100 &&
    btnLight.bgImage.includes("linear-gradient"),
  JSON.stringify(btnLight),
);
const footLight = await p.$("main > footer");
if (footLight)
  await footLight.screenshot({ path: `${OUT}/footer-desktop-light.png` });

// --- 24. Dark theme: heading visible on footer
await setTheme(true);
const dark = await p.evaluate(() => {
  const f = window.__siteFooter;
  return {
    bg: f ? getComputedStyle(f).backgroundColor : null,
    h2: f && f.querySelector("h2") ? getComputedStyle(f.querySelector("h2")).color : null,
  };
});
check(
  "dark theme: heading visible",
  lum(dark.bg) < 30 && isNearWhite(dark.h2),
  `bg ${dark.bg}, h2 ${dark.h2}`,
);
const footDark = await p.$("main > footer");
if (footDark)
  await footDark.screenshot({ path: `${OUT}/footer-desktop-dark.png` });
await setTheme(false);

// --- 25. Zero console/page/request errors
check("zero console errors", errors.length === 0, errors.join(" | "));

let ok = true;
for (const r of results) {
  if (!r.pass) ok = false;
  console.log(
    `${r.pass ? "PASS" : "FAIL"}  ${r.name}${r.detail ? `  [${r.detail}]` : ""}`,
  );
}
console.log(
  `\n${results.filter((r) => r.pass).length}/${results.length} checks passed`,
);
await b.close();
process.exit(ok ? 0 : 1);
