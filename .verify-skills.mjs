import puppeteer from "puppeteer-core";

// Verifies the Technical Stack section (#skills). Run against the user's dev server.
const URL = "http://localhost:3000/";
const OUT = "C:/Users/ASUS/AppData/Local/Temp/opencode";

const EXPECTED_ROWS = [
  {
    index: "01",
    category: "Languages",
    items: ["TypeScript", "JavaScript", "Rust", "Java", "Python"],
  },
  {
    index: "02",
    category: "Frontend",
    items: ["React", "Next.js", "Tailwind CSS"],
  },
  {
    index: "03",
    category: "Backend",
    items: ["Node.js", "Express", "NestJS", "GraphQL"],
  },
  {
    index: "04",
    category: "Database & Cloud",
    items: ["PostgreSQL", "MongoDB", "Redis", "Supabase", "AWS"],
  },
  {
    index: "05",
    category: "Blockchain & DevOps",
    items: ["Stellar", "Soroban", "Docker", "GitHub Actions", "Linux"],
  },
  {
    index: "06",
    category: "Tools & Design",
    items: ["VS Code", "Postman", "Figma"],
  },
];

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
await p.waitForSelector("#skills", { timeout: 15000 });
await p.evaluate(() => {
  const el = document.querySelector("#skills");
  const y = el.getBoundingClientRect().top + window.scrollY - 16;
  window.scrollTo({ top: y, behavior: "instant" });
});
// Bounded wait for the section's icon images (Soroban <img>).
await p.evaluate(async () => {
  const imgs = [...document.querySelectorAll("#skills img")];
  const deadline = Date.now() + 8000;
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

// --- 1. Identity: id, heading hierarchy, position among neighbors
const identity = await p.evaluate(() => {
  const sk = document.querySelector("#skills");
  const w = document.querySelector("#writing");
  const gh = document.querySelector("#github");
  const h2s = sk ? [...sk.querySelectorAll("h2")] : [];
  const ps = sk ? [...sk.querySelectorAll(":scope > div p")] : [];
  return {
    exists: !!sk,
    followsWriting:
      !!w && !!(w.compareDocumentPosition(sk) & Node.DOCUMENT_POSITION_FOLLOWING),
    precedesGithub:
      !!gh && !!(sk.compareDocumentPosition(gh) & Node.DOCUMENT_POSITION_FOLLOWING),
    h2Count: h2s.length,
    heading: h2s[0]?.textContent?.trim() ?? "",
    eyebrow: ps[0]?.textContent?.trim() ?? "",
    subtitle: ps[1]?.textContent?.trim() ?? "",
  };
});
check("identity: #skills exists", identity.exists);
check("identity: follows #writing", identity.followsWriting);
check("identity: precedes #github", identity.precedesGithub);
check("identity: exactly one h2", identity.h2Count === 1, `got ${identity.h2Count}`);
check(
  "identity: heading copy 'Technical stack.'",
  identity.heading === "Technical stack.",
  identity.heading,
);
check(
  "identity: eyebrow 'TECHNICAL STACK'",
  identity.eyebrow === "TECHNICAL STACK",
  identity.eyebrow,
);
check(
  "identity: subtitle 'Tools and technologies I work with.'",
  identity.subtitle === "Tools and technologies I work with.",
  identity.subtitle,
);

// --- 2. Content: exact rows/names, 25 badges (spec: nothing added or renamed)
const content = await p.evaluate(() => {
  const rows = [...document.querySelectorAll("#skills > ul > li")];
  return {
    rowCount: rows.length,
    rows: rows.map((r) => ({
      index: r.querySelector(":scope > div span")?.textContent?.trim() ?? "",
      category:
        r.querySelector(":scope > div span:last-child")?.textContent?.trim() ?? "",
      items: [...r.querySelectorAll(":scope > ul > li")].map(
        (li) => li.textContent?.trim() ?? "",
      ),
      badgeCount: r.querySelectorAll(":scope > ul > li").length,
    })),
    totalBadges: document.querySelectorAll("#skills > ul > ul > li, #skills li li").length,
  };
});
check("content: exactly 6 rows", content.rowCount === 6, `got ${content.rowCount}`);
let rowsOk = content.rowCount === EXPECTED_ROWS.length;
for (let i = 0; i < EXPECTED_ROWS.length; i++) {
  const got = content.rows[i];
  const want = EXPECTED_ROWS[i];
  if (
    !got ||
    got.index !== want.index ||
    got.category !== want.category ||
    JSON.stringify(got.items) !== JSON.stringify(want.items)
  ) {
    rowsOk = false;
    check(
      `content: row ${want.index} ${want.category} exact`,
      false,
      `got ${JSON.stringify(got)}`,
    );
  }
}
if (rowsOk)
  check("content: all 6 rows exact (index + category + names)", true);
const totalItems = content.rows.reduce((n, r) => n + r.badgeCount, 0);
check("content: exactly 25 badges total", totalItems === 25, `got ${totalItems}`);

// --- 3. Icons: 24 react-icons svgs + 1 local img, all decorative (aria-hidden)
const icons = await p.evaluate(() => {
  const badges = [...document.querySelectorAll("#skills li li")];
  const svgs = badges.filter((b) => b.querySelector(":scope > svg"));
  const imgs = badges.filter((b) => b.querySelector(":scope > img"));
  const img = document.querySelector("#skills li li img");
  return {
    badgeCount: badges.length,
    svgCount: svgs.length,
    imgCount: imgs.length,
    imgSrc: img?.getAttribute("src") ?? "",
    imgLoaded: !!img && img.naturalWidth > 0,
    imgHidden: !!img && img.getAttribute("alt") === "" && img.getAttribute("aria-hidden") === "true",
    svgsHidden: svgs.every(
      (b) => b.querySelector(":scope > svg")?.getAttribute("aria-hidden") === "true",
    ),
    emojiFree: !/[\p{Extended_Pictographic}]/u.test(
      badges.map((b) => b.textContent).join(""),
    ),
  };
});
check("icons: 24 svg icons", icons.svgCount === 24, `got ${icons.svgCount}`);
check("icons: exactly 1 img (Soroban)", icons.imgCount === 1, `got ${icons.imgCount}`);
check(
  "icons: img src is /tech/soroban.svg",
  icons.imgSrc === "/tech/soroban.svg",
  icons.imgSrc,
);
check("icons: img loaded (naturalWidth > 0)", icons.imgLoaded);
check("icons: img decorative (alt='' + aria-hidden)", icons.imgHidden);
check("icons: all svgs aria-hidden", icons.svgsHidden);
check("icons: no emoji in badges", icons.emojiFree);

// --- Layout helper: two-column assertions + screenshots per breakpoint
const layoutCheck = async (width, height) => {
  await p.setViewport({ width, height });
  await wait(450);
  return p.evaluate(() => {
    const rows = [...document.querySelectorAll("#skills > ul > li")];
    const perRow = rows.map((r) => {
      const meta = r.querySelector(":scope > div");
      const badges = r.querySelector(":scope > ul");
      const m = meta.getBoundingClientRect();
      const b = badges.getBoundingClientRect();
      const cs = getComputedStyle(badges);
      return {
        metaRight: Math.round(m.right),
        badgesLeft: Math.round(b.left),
        metaBottom: Math.round(m.bottom),
        badgesTop: Math.round(b.top),
        divider: cs.borderLeftStyle,
        badgesHeight: Math.round(b.height),
        badgesBottom: Math.round(b.bottom),
        badgesRight: Math.round(b.right),
      };
    });
    return {
      perRow,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
};

const shot = async (name) => {
  await p.evaluate(() => {
    const el = document.querySelector("#skills");
    const y = el.getBoundingClientRect().top + window.scrollY - 16;
    window.scrollTo({ top: y, behavior: "instant" });
  });
  await wait(500);
  await p.screenshot({ path: `${OUT}/skills-${name}.png` });
};

// --- 4. Desktop 1280: two-column, dashed divider
const desktop = await layoutCheck(1280, 900);
check(
  "desktop: category col never overlaps badges (badges.left >= meta.right)",
  desktop.perRow.every((r) => r.badgesLeft >= r.metaRight),
  JSON.stringify(desktop.perRow.map((r) => [r.metaRight, r.badgesLeft])),
);
check(
  "desktop: dashed vertical divider on badge column",
  desktop.perRow.every((r) => r.divider === "dashed"),
  JSON.stringify(desktop.perRow.map((r) => r.divider)),
);
check(
  "desktop: no horizontal overflow",
  desktop.scrollWidth <= desktop.innerWidth,
  `${desktop.scrollWidth} vs ${desktop.innerWidth}`,
);
await shot("desktop");

// --- 5. Tablet 768: still two-column, badges wrap, no overlap, no overflow
const tablet = await layoutCheck(768, 900);
check(
  "tablet: category col never overlaps badges",
  tablet.perRow.every((r) => r.badgesLeft >= r.metaRight),
  JSON.stringify(tablet.perRow.map((r) => [r.metaRight, r.badgesLeft])),
);
check(
  "tablet: no horizontal overflow",
  tablet.scrollWidth <= tablet.innerWidth,
  `${tablet.scrollWidth} vs ${tablet.innerWidth}`,
);
await shot("tablet");

// Badges fit one line at 768; wrapping must engage at the narrow end of the
// sm: range (640) where the 5-item rows cannot fit.
const narrow = await layoutCheck(640, 900);
check(
  "tablet 640: still two-column (no overlap)",
  narrow.perRow.every((r) => r.badgesLeft >= r.metaRight),
  JSON.stringify(narrow.perRow.map((r) => [r.metaRight, r.badgesLeft])),
);
check(
  "tablet 640: badges wrap in the 5-item rows (container taller than one line)",
  narrow.perRow.filter((r) => r.badgesHeight > 40).length >= 1,
  JSON.stringify(narrow.perRow.map((r) => r.badgesHeight)),
);
check(
  "tablet 640: no horizontal overflow",
  narrow.scrollWidth <= narrow.innerWidth,
  `${narrow.scrollWidth} vs ${narrow.innerWidth}`,
);
await shot("narrow");

// --- 6. Mobile 375: stacked, no overflow, no element past right edge
const mobile = await layoutCheck(375, 800);
check(
  "mobile: stacked (badges below category in every row)",
  mobile.perRow.every((r) => r.badgesTop >= r.metaBottom),
  JSON.stringify(mobile.perRow.map((r) => [r.metaBottom, r.badgesTop])),
);
check(
  "mobile: no horizontal page overflow (scrollWidth <= innerWidth)",
  mobile.scrollWidth <= mobile.innerWidth,
  `${mobile.scrollWidth} vs ${mobile.innerWidth}`,
);
check(
  "mobile: no badge past the right edge",
  mobile.perRow.every((r) => r.badgesRight <= mobile.innerWidth),
  JSON.stringify(mobile.perRow.map((r) => r.badgesRight)),
);
await shot("mobile");

// --- 7. Hover: border + background shift (no glow/scale — color only)
await p.setViewport({ width: 1280, height: 900 });
await wait(400);
await p.mouse.move(0, 0);
await wait(200);
const badge = await p.$("#skills li li");
const rest = await badge.evaluate((el) => {
  const cs = getComputedStyle(el);
  return { border: cs.borderColor, bg: cs.backgroundColor };
});
await badge.hover();
await wait(500);
const hov = await badge.evaluate((el) => {
  const cs = getComputedStyle(el);
  return {
    border: cs.borderColor,
    bg: cs.backgroundColor,
    shadow: cs.boxShadow,
    scale: cs.scale,
  };
});
check(
  "hover: border color changes",
  rest.border !== hov.border,
  `${rest.border} -> ${hov.border}`,
);
check(
  "hover: background changes",
  rest.bg !== hov.bg,
  `${rest.bg} -> ${hov.bg}`,
);
check(
  "hover: no glow (box-shadow stays none)",
  hov.shadow === "none",
  hov.shadow,
);
check(
  "hover: no scale transform",
  hov.scale === "none" || hov.scale === "1",
  hov.scale,
);
await p.mouse.move(0, 0);

// --- 8. Themes: icon contrasts with badge background in BOTH light and dark
const themeIconCheck = async (dark) => {
  await setTheme(dark);
  return p.evaluate(() => {
    const svgBadge = [...document.querySelectorAll("#skills li li")].find((b) =>
      b.querySelector(":scope > svg"),
    );
    const imgBadge = [...document.querySelectorAll("#skills li li")].find((b) =>
      b.querySelector(":scope > img"),
    );
    const read = (badge, useImg) => {
      const icon = badge.querySelector(useImg ? "img" : "svg");
      const iconCs = getComputedStyle(icon);
      const badgeCs = getComputedStyle(badge);
      const iconColor = useImg
        ? null // <img> can't inherit color; visibility = rendered pixels instead
        : iconCs.color;
      return {
        badgeBg: badgeCs.backgroundColor,
        iconColor,
        // For svg: icon color must differ from badge bg and not be transparent.
        svgVisible:
          useImg ||
          (iconColor !== badgeCs.backgroundColor &&
            !iconColor.endsWith(", 0)")),
        imgLoaded: !useImg || icon.naturalWidth > 0,
      };
    };
    return {
      svg: read(svgBadge, false),
      img: read(imgBadge, true),
    };
  });
};

const lightIcons = await themeIconCheck(false);
check(
  "light theme: svg icon color distinct from badge bg",
  lightIcons.svg.svgVisible,
  `${lightIcons.svg.iconColor} on ${lightIcons.svg.badgeBg}`,
);
check("light theme: soroban img loaded", lightIcons.img.imgLoaded);
await p.evaluate(() => {
  const el = document.querySelector("#skills");
  const y = el.getBoundingClientRect().top + window.scrollY - 16;
  window.scrollTo({ top: y, behavior: "instant" });
});
await wait(400);
await p.screenshot({ path: `${OUT}/skills-light.png` });

const darkIcons = await themeIconCheck(true);
check(
  "dark theme: svg icon color distinct from badge bg",
  darkIcons.svg.svgVisible,
  `${darkIcons.svg.iconColor} on ${darkIcons.svg.badgeBg}`,
);
check("dark theme: soroban img loaded", darkIcons.img.imgLoaded);
await p.evaluate(() => {
  const el = document.querySelector("#skills");
  const y = el.getBoundingClientRect().top + window.scrollY - 16;
  window.scrollTo({ top: y, behavior: "instant" });
});
await wait(400);
await p.screenshot({ path: `${OUT}/skills-dark.png` });
await setTheme(false);

// --- 9. No console/page/request errors
check("no console/page/request errors", errors.length === 0, errors.join(" | "));

let ok = true;
for (const r of results) {
  if (!r.pass) ok = false;
  console.log(
    `${r.pass ? "PASS" : "FAIL"}  ${r.name}${r.detail ? `  [${r.detail}]` : ""}`,
  );
}
console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed`);
await b.close();
process.exit(ok ? 0 : 1);
