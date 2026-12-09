import puppeteer from "puppeteer-core";

// Verifies the GitHub Calendar contributions section. Run against the user's dev server.
const URL = "http://localhost:3000/";
const OUT = "C:/Users/ASUS/AppData/Local/Temp/opencode";

// Real data straight from the API the section consumes.
const api = await fetch(
  "https://github-contributions-api.jogruber.de/v4/janvibuilds?y=last",
).then((r) => r.json());
const days = api.contributions.filter((d) => d.date >= "2026-02-01"); // same window the section renders (last Feb → today)
const total = days.reduce((s, d) => s + d.count, 0);
const maxCount = Math.max(...days.map((d) => d.count));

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
const requestUrls = [];
p.on("request", (r) => requestUrls.push(r.url()));

const setTheme = async (dark) => {
  await p.evaluate((d) => {
    document.documentElement.classList.toggle("dark", d);
    document.documentElement.style.colorScheme = d ? "dark" : "light";
  }, dark);
  // Generous settle: the light-theme contrast probe reads computed styles
  // right after this, and short waits produced run-to-run variance (3.17 vs
  // 4.76 min) in headless Chrome.
  await new Promise((r) => setTimeout(r, 800));
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Screenshots need two defenses in this headless build:
// 1) Lenis smooth-scroll snaps the page back to its own target between
//    measuring and capturing — hold the position with a rAF loop
//    (registered after Lenis's, so it wins each frame) during the capture.
// 2) element-handle and beyond-viewport clip captures pull stale surfaces
//    (verified: same page/moment, element capture light vs clip capture dark)
//    — take plain full-viewport screenshots with the section centered instead.
const shotSection = async (path) => {
  await p.evaluate(() =>
    document.querySelector("#github")?.scrollIntoView({ block: "center" }),
  );
  await wait(250);
  await p.evaluate(() => {
    window.__holdY = window.scrollY;
    const loop = () => {
      if (window.__holdY === null) return;
      window.scrollTo(0, window.__holdY);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await wait(50);
  const inView = await p.evaluate(() => {
    const r = document.querySelector("#github").getBoundingClientRect();
    return r.y >= 0 && r.y + r.height <= window.innerHeight;
  });
  if (!inView) throw new Error("#github not fully in view");
  await p.screenshot({ path });
  await p.evaluate(() => {
    window.__holdY = null;
  });
};
const results = [];
const check = (name, pass, detail = "") =>
  results.push({ name, pass: !!pass, detail: String(detail ?? "") });

// Parse a computed colour. Chrome may report Tailwind v4 opacity colours as
// rgb/rgba, oklab(...) or color(srgb ...) - handle every form.
const parseColor = (c) => {
  if (!c) return null;
  const nums = (c.match(/[-\d.]+/g) || []).map(Number);
  if (!nums.length) return null;
  const space = c.startsWith("oklab")
    ? "oklab"
    : c.startsWith("color")
      ? "srgb"
      : "rgb";
  return { space, nums, alpha: nums[3] ?? 1 };
};
// Grayscale: rgb channels equal; oklab a and b ~ 0; srgb channels equal.
const isGrayscale = (c) => {
  const col = parseColor(c);
  if (!col) return false;
  if (col.space === "oklab")
    return Math.abs(col.nums[1]) <= 0.02 && Math.abs(col.nums[2]) <= 0.02;
  const [r, g, bl] = col.nums;
  const tolerance = col.space === "srgb" ? 3 / 255 : 3;
  return (
    Math.abs(r - g) <= tolerance &&
    Math.abs(g - bl) <= tolerance &&
    Math.abs(r - bl) <= tolerance
  );
};
// Alpha-weighted lightness proxy, consistent across cells (same colour format):
// a 0.08-opacity white ranks below a solid white.
const lightness = (c) => {
  const col = parseColor(c);
  if (!col) return 0;
  if (col.space === "oklab") return col.nums[0] * col.alpha;
  const [r, g, bl] = col.nums;
  const mean = col.space === "srgb" ? (r + g + bl) / 3 : (r + g + bl) / 3 / 255;
  return mean * col.alpha;
};

await p.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("#github", { timeout: 15000 });
await wait(800); // hydration for the hover handlers
await setTheme(true);

// --- 1. Exactly one #github section
const nGithub = await p.evaluate(
  () => document.querySelectorAll("#github").length,
);
check("exactly one #github section", nGithub === 1, `found ${nGithub}`);

// --- 2. Section order preserved (#github after #skills)
const order = await p.evaluate(() => {
  const skills = document.querySelector("#skills");
  const github = document.querySelector("#github");
  if (!skills || !github) return null;
  return !!(skills.compareDocumentPosition(github) & Node.DOCUMENT_POSITION_FOLLOWING);
});
check("section order preserved", order === true, String(order));

// --- 3. Heading unchanged
const heading = await p.evaluate(
  () => document.querySelector("#github h2")?.textContent?.trim() ?? null,
);
check("heading unchanged", heading === "github.", JSON.stringify(heading));

// --- 4. Calendar grid: 7 rows, Feb-Dec window (45-48 columns in 2026)
const grid = await p.evaluate(() => {
  const cell = document.querySelector("#github [data-date]");
  const el = cell?.parentElement;
  if (!el) return null;
  return { cells: el.children.length, columns: el.children.length / 7 };
});
check(
  "calendar grid",
  !!grid &&
    grid.cells % 7 === 0 &&
    grid.cells >= 40 * 7 &&
    grid.cells <= 50 * 7,
  JSON.stringify(grid),
);

// --- 5. Total matches API (tolerance for the 1-hour cache)
const shownTotal = await p.evaluate(() => {
  const m = (document.querySelector("#github")?.textContent || "").match(
    /([\d,]+) contributions in 2026/,
  );
  return m ? Number(m[1].replace(/,/g, "")) : null;
});
const tolerance = Math.max(10, total * 0.01);
check(
  "total matches API",
  shownTotal !== null && shownTotal > 0 && Math.abs(shownTotal - total) <= tolerance,
  `shown ${shownTotal}, api ${total}`,
);

// --- 6. Date span
const span = await p.evaluate(() => {
  const cells = [...document.querySelectorAll("#github [data-date]")];
  return cells.length
    ? { first: cells[0].dataset.date, last: cells[cells.length - 1].dataset.date }
    : null;
});
const lastApi = days[days.length - 1].date;
const dayDiff = (a, b) =>
  Math.abs(new Date(a + "T00:00:00Z") - new Date(b + "T00:00:00Z")) / 86400000;
check(
  "date span",
  !!span &&
    dayDiff(span.first, days[0].date) <= 1 &&
    dayDiff(span.last, lastApi) <= 1,
  span ? `${span.first}..${span.last} vs ${days[0].date}..${lastApi}` : "missing",
);

// --- 7. First date lands on its real weekday (index among ALL grid children,
//        padding cells included)
const weekdayIndex = await p.evaluate((firstDate) => {
  const el = document.querySelector("#github [data-date]")?.parentElement;
  if (!el) return null;
  return [...el.children].findIndex((c) => c.dataset.date === firstDate);
}, days[0].date);
const expectedWeekday = new Date(days[0].date + "T00:00:00Z").getUTCDay();
check(
  "first date lands on its real weekday",
  weekdayIndex === expectedWeekday,
  `index ${weekdayIndex}, weekday ${expectedWeekday}`,
);

// --- 8. Tooltip exact text (plural wording on an old date)
const dateFmt = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const oldDay = [...days].slice(0, -30).reverse().find((d) => d.count > 0 && d.count !== 1);
let pluralVerified = false;
{
  let tipText = null;
  const cell = oldDay && (await p.$(`#github [data-date="${oldDay.date}"]`));
  if (oldDay && cell) {
    await p.hover(`#github [data-date="${oldDay.date}"]`);
    await wait(300);
    tipText = await p.evaluate(
      () =>
        document.querySelector('#github [role="tooltip"]')?.textContent?.trim() ??
        null,
    );
  }
  const expected = oldDay
    ? `${oldDay.count} contributions on ${dateFmt.format(new Date(oldDay.date + "T00:00:00Z"))}`
    : "no candidate date";
  pluralVerified = !!oldDay && tipText === expected;
  check(
    "tooltip exact text",
    pluralVerified,
    `${JSON.stringify(tipText)} vs ${expected}`,
  );
}

// --- 8b. Tooltip fully visible + anchored above the hovered cell
//        (bottom-row Saturday cell: the worst case for clipping/anchor)
const satDay = days.find(
  (d) => new Date(d.date + "T00:00:00Z").getUTCDay() === 6 && d.count > 0,
);
const satCell = satDay && (await p.$(`#github [data-date="${satDay.date}"]`));
let geometry = null;
if (satCell) {
  await p.hover(`#github [data-date="${satDay.date}"]`);
  await wait(300);
  geometry = await p.evaluate(() => {
    const tip = document.querySelector('#github [role="tooltip"]');
    const hovered = document.querySelector("#github [data-date]:hover");
    if (!tip) return null;
    const r = tip.getBoundingClientRect();
    // every ancestor that clips must fully contain the tooltip
    const clipped = [];
    for (let el = tip.parentElement; el; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (cs.overflowX !== "visible" || cs.overflowY !== "visible") {
        const a = el.getBoundingClientRect();
        const inside =
          r.left >= a.left - 0.5 &&
          r.right <= a.right + 0.5 &&
          r.top >= a.top - 0.5 &&
          r.bottom <= a.bottom + 0.5;
        if (!inside)
          clipped.push(
            `${el.tagName}.${String(el.className).slice(0, 30)} r[${Math.round(r.top)},${Math.round(r.bottom)}] a[${Math.round(a.top)},${Math.round(a.bottom)}]`,
          );
      }
    }
    return {
      hovered: !!hovered,
      cellTop: hovered ? hovered.getBoundingClientRect().top : null,
      tipBottom: r.bottom,
      gap: hovered ? hovered.getBoundingClientRect().top - r.bottom : null,
      inViewport: r.top >= 0 && r.bottom <= innerHeight,
      clipped,
    };
  });
}
check(
  "tooltip fully visible + anchored above cell",
  !!satDay &&
    !!geometry &&
    geometry.clipped.length === 0 &&
    geometry.inViewport &&
    geometry.gap !== null &&
    geometry.gap >= 0 &&
    geometry.gap <= 12,
  satDay ? JSON.stringify(geometry) : "no Saturday cell",
);

// --- 9. Singular wording
const oneDay = days.find((d) => d.count === 1);
let singularText = null;
const oneCell = oneDay && (await p.$(`#github [data-date="${oneDay.date}"]`));
if (oneDay && oneCell) {
  await p.hover(`#github [data-date="${oneDay.date}"]`);
  await wait(300);
  singularText = await p.evaluate(
    () =>
      document.querySelector('#github [role="tooltip"]')?.textContent?.trim() ??
      null,
  );
}
check(
  "singular wording",
  oneDay
    ? !!singularText && singularText.startsWith("1 contribution on")
    : pluralVerified,
  oneDay ? JSON.stringify(singularText) : "no count-1 date",
);

// --- 10. Tooltip hides on leave
await p.mouse.move(0, 0);
await wait(200);
const tipAfterLeave = await p.evaluate(
  () => !!document.querySelector('#github [role="tooltip"]'),
);
check("tooltip hides on leave", !tipAfterLeave, String(tipAfterLeave));

// --- 11. Monochrome cells
const colors = await p.evaluate(() =>
  [...document.querySelectorAll("#github [data-date]")].map((c) => ({
    date: c.dataset.date,
    count: Number(c.dataset.count),
    bg: getComputedStyle(c).backgroundColor,
  })),
);
const nonMono = colors.filter((c) => !isGrayscale(c.bg));
check(
  "monochrome cells",
  colors.length > 0 && nonMono.length === 0,
  nonMono.length
    ? `${nonMono.length} non-grey e.g. ${nonMono[0].bg}`
    : `${colors.length} cells`,
);

// --- 12. Ramp luminance increases across the five levels
const levelOf = (count) =>
  count === 0 ? 0 : Math.max(1, Math.ceil((count / maxCount) * 4));
const groups = [0, 1, 2, 3, 4].map((level) => {
  const ls = colors
    .filter((c) => levelOf(c.count) === level)
    .map((c) => lightness(c.bg));
  return {
    level,
    n: ls.length,
    mean: ls.reduce((s, x) => s + x, 0) / (ls.length || 1),
  };
});
const monotonic = groups.every((g, i) => i === 0 || g.n === 0 || g.mean > groups[i - 1].mean);
const presentLevels = groups.filter((g) => g.n > 0).length;
check(
  "ramp luminance increases",
  presentLevels >= 2 && monotonic,
  groups.map((g) => `L${g.level}:${g.mean.toFixed(2)}(${g.n})`).join(" "),
);

// --- 14-17: numbered circles per the reference design
// Every count>0 circle must print its real count; zeros must be blank;
// cells must be circles; numbers must clear WCAG 3:1 against their fill.
// The contrast probe runs in the page: composites alpha fills up the
// ancestor chain to the page background, converts rgb/srgb/oklab computed
// colours to sRGB, and returns the worst (min) ratio over numbered cells.
const probeContrast = () =>
  p.evaluate(() => {
    const toRGBA = (c) => {
      if (!c || c === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
      const m = (c.match(/[-\d.]+/g) || []).map(Number);
      if (!m.length) return { r: 0, g: 0, b: 0, a: 0 };
      if (c.startsWith("oklab")) {
        const [L, A, B] = m;
        const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
        const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
        const s_ = L - 0.0894841775 * A - 1.291485548 * B;
        const l = l_ ** 3;
        const mm = m_ ** 3;
        const s = s_ ** 3;
        const lin = [
          4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s,
          -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s,
          -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s,
        ];
        const enc = (v) => {
          const x = Math.min(1, Math.max(0, v));
          return (
            (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255
          );
        };
        return { r: enc(lin[0]), g: enc(lin[1]), b: enc(lin[2]), a: m[3] ?? 1 };
      }
      if (c.startsWith("color")) {
        return { r: m[0] * 255, g: m[1] * 255, b: m[2] * 255, a: m[3] ?? 1 };
      }
      return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 };
    };
    const over = (fg, bg) => {
      const a = fg.a + bg.a * (1 - fg.a);
      if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
      return {
        r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
        g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
        b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
        a,
      };
    };
    const effectiveBg = (el) => {
      const stack = [];
      for (let n = el; n; n = n.parentElement) {
        const c = toRGBA(getComputedStyle(n).backgroundColor);
        stack.push(c);
        if (c.a >= 1) break;
      }
      let bg = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = stack.length - 1; i >= 0; i--) bg = over(stack[i], bg);
      return bg;
    };
    const lum = ({ r, g, b }) => {
      const f = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    let min = Infinity;
    let worst = null;
    let evaluated = 0;
    for (const cell of document.querySelectorAll("#github [data-count]")) {
      if (Number(cell.dataset.count) <= 0) continue;
      const textEl = cell.querySelector("span") || cell;
      const bg = effectiveBg(cell);
      const text = over(toRGBA(getComputedStyle(textEl).color), bg);
      const a = lum(text);
      const b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      evaluated++;
      if (ratio < min) {
        min = ratio;
        worst = `${cell.dataset.date}: ${ratio.toFixed(2)}:1`;
      }
    }
    return { evaluated, min, worst };
  });

// --- 14. Every circle shows its real count
const circleTexts = await p.evaluate(() =>
  [...document.querySelectorAll("#github [data-count]")].map((c) => ({
    count: Number(c.dataset.count),
    text: c.textContent.trim(),
  })),
);
const wrongNums = circleTexts.filter(
  (c) => c.count > 0 && c.text !== String(c.count),
);
check(
  "every circle shows its real count",
  circleTexts.some((c) => c.count > 0) && wrongNums.length === 0,
  wrongNums.length
    ? `${wrongNums.length} wrong e.g. count ${wrongNums[0].count} text "${wrongNums[0].text}"`
    : `${circleTexts.length} cells`,
);

// --- 15. Zero days are blank circles (no "0")
const zeroCells = circleTexts.filter((c) => c.count === 0);
const nonBlankZeros = zeroCells.filter((c) => c.text !== "");
check(
  "zero days are blank circles",
  zeroCells.length > 0 && nonBlankZeros.length === 0,
  `${zeroCells.length} zero cells, ${nonBlankZeros.length} with text`,
);

// --- 16. Cells are circular
const shapes = await p.evaluate(() =>
  [...document.querySelectorAll("#github [data-date]")].map((c) => {
    const r = c.getBoundingClientRect();
    const rad = getComputedStyle(c).borderTopLeftRadius;
    return {
      w: r.width,
      h: r.height,
      radius: rad.includes("%") ? (parseFloat(rad) / 100) * Math.min(r.width, r.height) : parseFloat(rad),
    };
  }),
);
const notCircle = shapes.filter(
  (s) => Math.abs(s.w - s.h) > 1 || s.radius < Math.min(s.w, s.h) / 2 - 0.5,
);
check(
  "cells are circular",
  shapes.length > 0 && notCircle.length === 0,
  notCircle.length
    ? `${notCircle.length} not circular e.g. ${JSON.stringify(notCircle[0])}`
    : `${shapes.length} cells`,
);

// --- 17. Numbers readable (dark theme)
const contrastDark = await probeContrast();
check(
  "numbers readable (dark)",
  contrastDark.evaluated > 0 && contrastDark.min >= 3,
  `min ${Number(contrastDark.min).toFixed(2)}:1 over ${contrastDark.evaluated} cells${contrastDark.worst ? `, worst ${contrastDark.worst}` : ""}`,
);

// --- 18. Legend
const legend = await p.evaluate(() => {
  const section = document.querySelector("#github");
  const text = section?.textContent || "";
  const swatches = [...section.querySelectorAll("span")].filter((s) =>
    s.className.includes("h-[11px]"),
  );
  return {
    less: text.includes("Less"),
    more: text.includes("More"),
    swatches: swatches.length,
    circles: swatches.filter((s) => {
      const rad = getComputedStyle(s).borderTopLeftRadius;
      const w = s.getBoundingClientRect().width;
      return rad.includes("%")
        ? parseFloat(rad) >= 50
        : parseFloat(rad) >= w / 2 - 0.5;
    }).length,
  };
});
check(
  "legend",
  legend.less && legend.more && legend.swatches === 5 && legend.circles === 5,
  JSON.stringify(legend),
);

// --- 19. Month labels
const monthLabels = await p.evaluate(() => {
  const re = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/;
  return [...document.querySelectorAll("#github span")]
    .map((s) => s.textContent.trim())
    .filter((t) => re.test(t));
});
check("month labels", monthLabels.length >= 10, monthLabels.join(","));

// --- 20. No weekday side labels (the reference has none)
const weekdayText = await p.evaluate(
  () => document.querySelector("#github")?.textContent || "",
);
const leakedWeekdays = ["Mon", "Wed", "Fri"].filter((d) =>
  weekdayText.includes(d),
);
check(
  "no weekday side labels",
  leakedWeekdays.length === 0,
  leakedWeekdays.join(","),
);

// --- 21. View GitHub link
const link = await p.evaluate(() => {
  const a = [...document.querySelectorAll("#github a")].find(
    (x) => x.getAttribute("href") === "https://github.com/janvibuilds",
  );
  return a
    ? { target: a.getAttribute("target"), rel: a.getAttribute("rel") || "" }
    : null;
});
check(
  "view GitHub link",
  !!link && link.target === "_blank" && link.rel.includes("noopener"),
  JSON.stringify(link),
);

// --- 22. No activity feed
const oldFeed = await p.evaluate(() => {
  const section = document.querySelector("#github");
  return {
    text: (section?.textContent || "").toLowerCase().includes("activity"),
    h3: section?.querySelector("h3")?.textContent ?? null,
  };
});
check("no activity feed", !oldFeed.text && !oldFeed.h3, JSON.stringify(oldFeed));

// --- 23. No client-side API calls for this section: the old events feed is
// gone and the calendar renders without JavaScript (server-fetched).
// NOTE: the pre-existing Banner uses react-github-calendar, which fetches
// jogruber client-side - that request belongs to another section.
const eventsRequests = requestUrls.filter((u) => u.includes("api.github.com"));
const p2 = await b.newPage();
await p2.setJavaScriptEnabled(false);
await p2.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
const noJs = await p2.evaluate(() => ({
  cells: document.querySelectorAll("#github [data-date]").length,
  total: /([\d,]+) contributions in 2026/.test(
    document.querySelector("#github")?.textContent || "",
  ),
}));
await p2.close();
check(
  "no client-side API calls",
  eventsRequests.length === 0 && noJs.cells > 0 && noJs.total,
  `api.github ${eventsRequests.length}, no-JS render ${JSON.stringify(noJs)}`,
);

// --- 24. No error state
const errorState = await p.evaluate(() =>
  (document.querySelector("#github")?.textContent || "").includes(
    "GitHub activity unavailable",
  ),
);
check("no error state", !errorState, String(errorState));

// --- 25. Mobile: no page overflow, scroller scrolls
await p.setViewport({ width: 375, height: 812 });
await wait(450);
const mobile = await p.evaluate(() => {
  const scroller = document.querySelector("#github [data-calendar-scroll]");
  return {
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    scrolls: scroller ? scroller.scrollWidth > scroller.clientWidth : null,
  };
});
check(
  "mobile: no page overflow, scroller scrolls",
  mobile.overflow <= 0 && mobile.scrolls === true,
  JSON.stringify(mobile),
);
await shotSection(`${OUT}/github-mobile.png`);

// --- 26. Tablet: no overflow
await p.setViewport({ width: 768, height: 900 });
await wait(450);
const tabletOverflow = await p.evaluate(
  () => document.documentElement.scrollWidth - window.innerWidth,
);
check("tablet: no overflow", tabletOverflow <= 0, String(tabletOverflow));
await shotSection(`${OUT}/github-tablet.png`);

// --- 27. Desktop: no overflow
await p.setViewport({ width: 1280, height: 800 });
await wait(450);
const desktopOverflow = await p.evaluate(
  () => document.documentElement.scrollWidth - window.innerWidth,
);
check("desktop: no overflow", desktopOverflow <= 0, String(desktopOverflow));

// Screenshots, light and dark
await setTheme(false);

// --- 28. Numbers readable (light theme)
const contrastLight = await probeContrast();
check(
  "numbers readable (light)",
  contrastLight.evaluated > 0 && contrastLight.min >= 3,
  `min ${Number(contrastLight.min).toFixed(2)}:1 over ${contrastLight.evaluated} cells${contrastLight.worst ? `, worst ${contrastLight.worst}` : ""}`,
);

await shotSection(`${OUT}/github-desktop-light.png`);
await setTheme(true);
await shotSection(`${OUT}/github-desktop-dark.png`);

// --- 29. Zero console/page/request errors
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
