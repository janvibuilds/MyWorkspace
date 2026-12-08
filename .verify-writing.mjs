import puppeteer from "puppeteer-core";

// Verifies the Writing/Notes section. Run against the user's dev server.
const URL = "http://localhost:3000/";
const OUT = "C:/Users/ASUS/AppData/Local/Temp/opencode";

const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--no-sandbox"],
});
const p = await b.newPage();
await p.emulateMediaFeatures([
  { name: "prefers-reduced-motion", value: "no-preference" },
]);

const errors = [];
p.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});
p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
p.on("requestfailed", (r) =>
  errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`),
);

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
  results.push({ name, pass: !!pass, detail });

await p.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("#writing", { timeout: 15000 });
// Scroll the section into view first — next/image is lazy below the fold.
await p.evaluate(() => {
  const el = document.querySelector("#writing");
  const y = el.getBoundingClientRect().top + window.scrollY - 16;
  window.scrollTo({ top: y, behavior: "instant" });
});
// Bounded wait for the section's images (lazy loads can take a moment).
await p.evaluate(async () => {
  const imgs = [...document.querySelectorAll("#writing img")];
  const deadline = Date.now() + 12000;
  await Promise.all(
    imgs.map((i) =>
      i.complete
        ? null
        : new Promise((r) => {
            i.onload = i.onerror = r;
            setTimeout(r, Math.max(0, deadline - Date.now()));
          }),
    ),
  );
});

// --- 1. DOM order: projects -> writing -> skills
const order = await p.evaluate(() => {
  const pr = document.querySelector("#projects");
  const w = document.querySelector("#writing");
  const sk = document.querySelector("#skills");
  if (!pr || !w || !sk) return false;
  return (
    !!(pr.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING) &&
    !!(w.compareDocumentPosition(sk) & Node.DOCUMENT_POSITION_FOLLOWING)
  );
});
check("order: projects -> writing -> skills", order);

// --- 2. Content: heading, eyebrow, per-card atoms
const content = await p.evaluate(() => {
  const cards = [...document.querySelectorAll("#writing article")];
  const heading =
    document.querySelector("#writing h2")?.textContent?.trim() ?? "";
  const eyebrow =
    document.querySelector("#writing p")?.textContent?.trim() ?? "";
  return {
    count: cards.length,
    heading,
    eyebrow,
    perCard: cards.map((c) => {
      const img = c.querySelector("img");
      const link = c.querySelector("a");
      return {
        time: !!c.querySelector("time[datetime]"),
        link:
          !!link &&
          link.getAttribute("href") === "https://dev.to/janvibuilds" &&
          link.getAttribute("target") === "_blank" &&
          (link.getAttribute("rel") ?? "").includes("noopener"),
        ariaLabel: link?.getAttribute("aria-label") ?? "",
        title: c.querySelector("h3")?.textContent?.trim() ?? "",
        imgOk: !!img && img.naturalWidth > 0,
        divider: !!c.querySelector("div.border-t.border-dashed"),
        label: !!c.querySelector("span.uppercase"),
        desc: !!c.querySelector("p.text-muted-foreground"),
      };
    }),
  };
});
check("exactly 3 cards", content.count === 3, `got ${content.count}`);
check(
  "heading copy",
  content.heading === "Things I'm building and figuring out.",
  content.heading,
);
check("eyebrow copy", content.eyebrow.startsWith("WRITING / NOTES"), content.eyebrow);
check(
  "per-card atoms (time, dev.to link, image, divider, label, description)",
  content.perCard.every((c) => c.time && c.link && c.imgOk && c.divider && c.label && c.desc),
  JSON.stringify(content.perCard),
);
check(
  "link accessible name includes its article title (WCAG 2.4.4)",
  content.perCard.every((c) => c.ariaLabel.includes("Read article") && c.ariaLabel.includes(c.title)),
  JSON.stringify(content.perCard.map((c) => c.ariaLabel)),
);

// --- 3+4. Breakpoints and equal heights
const layout = async (width, height) => {
  await p.setViewport({ width, height });
  await wait(400);
  return p.evaluate(() => {
    const cards = [...document.querySelectorAll("#writing article")];
    const lefts = [
      ...new Set(cards.map((c) => Math.round(c.getBoundingClientRect().left))),
    ];
    return {
      cols: lefts.length,
      heights: cards.map((c) => c.offsetHeight),
    };
  });
};

const shot = async (name) => {
  await p.evaluate(() => {
    const el = document.querySelector("#writing");
    const y = el.getBoundingClientRect().top + window.scrollY - 16;
    window.scrollTo({ top: y, behavior: "instant" });
  });
  await wait(500);
  await p.screenshot({ path: `${OUT}/writing-${name}.png` });
};

const desktop = await layout(1280, 900);
check("desktop: 3 columns", desktop.cols === 3, `cols=${desktop.cols}`);
check(
  "desktop: equal card heights",
  new Set(desktop.heights).size === 1,
  JSON.stringify(desktop.heights),
);
await shot("desktop");

const tablet = await layout(768, 900);
check("tablet: 2 columns", tablet.cols === 2, `cols=${tablet.cols}`);
await shot("tablet");

const mobile = await layout(375, 800);
check("mobile: 1 column", mobile.cols === 1, `cols=${mobile.cols}`);
await shot("mobile");

// --- 5. Hover: border accent, image zoom, arrow move
await layout(1280, 900);
const card = await p.$("#writing article");
const before = await card.evaluate((el) => ({
  border: getComputedStyle(el).borderColor,
}));
await card.hover();
await wait(900);
const after = await card.evaluate((el) => ({
  border: getComputedStyle(el).borderColor,
  // Tailwind v4 emits standalone CSS scale/translate properties, not `transform`
  imgScale: getComputedStyle(el.querySelector("img")).scale,
  arrowTranslate: getComputedStyle(el.querySelector("svg")).translate,
}));
check(
  "hover: border transitions to accent",
  before.border !== after.border,
  `${before.border} -> ${after.border}`,
);
check(
  "hover: image zooms (scale 1.05)",
  after.imgScale !== "none" && after.imgScale.includes("1.05"),
  after.imgScale,
);
check(
  "hover: arrow moves",
  after.arrowTranslate !== "none" && !after.arrowTranslate.startsWith("0px"),
  after.arrowTranslate,
);

// --- 5b. Reduced motion: hover effects must be disabled (spec a11y requirement)
await p.emulateMediaFeatures([
  { name: "prefers-reduced-motion", value: "reduce" },
]);
await p.mouse.move(0, 0);
await wait(200);
const cardRm = await p.$("#writing article");
await cardRm.hover();
await wait(900);
const rm = await cardRm.evaluate((el) => ({
  scale: getComputedStyle(el.querySelector("img")).scale,
  translate: getComputedStyle(el.querySelector("svg")).translate,
}));
check(
  "reduced motion: image does not zoom",
  rm.scale === "none" || rm.scale === "1",
  rm.scale,
);
check(
  "reduced motion: arrow does not move",
  rm.translate === "none" || rm.translate.startsWith("0px"),
  rm.translate,
);
await p.emulateMediaFeatures([
  { name: "prefers-reduced-motion", value: "no-preference" },
]);
await p.mouse.move(0, 0);
await wait(200);

// --- 6. Whole-card click: center + 4 corners resolve to the card's link
const coverage = await p.evaluate(() => {
  const c = document.querySelector("#writing article");
  const a = c.querySelector("a");
  const r = c.getBoundingClientRect();
  const pts = [
    [r.left + r.width / 2, r.top + r.height / 2],
    [r.left + 8, r.top + 8],
    [r.right - 8, r.top + 8],
    [r.left + 8, r.bottom - 8],
    [r.right - 8, r.bottom - 8],
  ];
  return pts.map(([x, y]) =>
    document.elementsFromPoint(x, y).some((e) => e === a || e.closest?.("a") === a),
  );
});
check(
  "whole card clickable (center + 4 corners)",
  coverage.every(Boolean),
  JSON.stringify(coverage),
);

// --- 7. Keyboard focus draws outline around the whole card
const focusRes = await p.evaluate(() => {
  const c = document.querySelector("#writing article");
  c.querySelector("a").focus();
  const cs = getComputedStyle(c);
  return { width: cs.outlineWidth, style: cs.outlineStyle };
});
check(
  "focus: 2px outline on card",
  focusRes.width === "2px" && focusRes.style !== "none",
  JSON.stringify(focusRes),
);

// --- 8. Themes: border visible vs page bg, chip readable in both
await p.mouse.move(0, 0); // un-hover so resting-state border is measured
const themeCheck = async (dark) => {
  await setTheme(dark);
  return p.evaluate(() => {
    const c = document.querySelector("#writing article");
    const chip = c.querySelector("span");
    const cs = getComputedStyle(c);
    const chipCs = getComputedStyle(chip);
    const bodyCs = getComputedStyle(document.body);
    return {
      border: cs.borderColor,
      bg: bodyCs.backgroundColor,
      borderDiffers: cs.borderColor !== bodyCs.backgroundColor,
      chipReadable:
        chipCs.color !== chipCs.backgroundColor &&
        chipCs.backgroundColor !== "rgba(0, 0, 0, 0)",
    };
  });
};

const lightTheme = await themeCheck(false);
check(
  "light theme: card border distinct from page",
  lightTheme.borderDiffers,
  `${lightTheme.border} vs ${lightTheme.bg}`,
);
check("light theme: category chip readable", lightTheme.chipReadable);

const darkTheme = await themeCheck(true);
check(
  "dark theme: card border distinct from page",
  darkTheme.borderDiffers,
  `${darkTheme.border} vs ${darkTheme.bg}`,
);
check("dark theme: category chip readable", darkTheme.chipReadable);
await p.evaluate(() => {
  const el = document.querySelector("#writing");
  const y = el.getBoundingClientRect().top + window.scrollY - 16;
  window.scrollTo({ top: y, behavior: "instant" });
});
await wait(500);
await p.screenshot({ path: `${OUT}/writing-dark.png` });

// --- 9. No console/page/request errors
check("no console/page/request errors", errors.length === 0, errors.join(" | "));

let ok = true;
for (const r of results) {
  if (!r.pass) ok = false;
  console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.name}${r.detail ? `  [${r.detail}]` : ""}`);
}
await b.close();
process.exit(ok ? 0 : 1);
