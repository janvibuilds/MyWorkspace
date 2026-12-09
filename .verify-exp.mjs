import puppeteer from "puppeteer-core";

// Verifies the work-experience + education content sections. Run against the user's dev server.
const URL = "http://localhost:3000/";
const OUT = "C:/Users/ASUS/AppData/Local/Temp/opencode";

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
p.on("pageerror", (e) => errors.push(`page: ${e.message}`));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Lenis smooth-scroll snaps the page between measure and capture, and
// element/clip captures pull stale surfaces in this headless build — hold the
// scroll position with a rAF loop and take plain full-viewport screenshots
// (same pattern as .verify-github.mjs).
const shotSection = async (selector, path) => {
  await p.evaluate(
    (s) => document.querySelector(s)?.scrollIntoView({ block: "center" }),
    selector,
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
  const inView = await p.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.y >= 0 && r.y + r.height <= window.innerHeight;
  }, selector);
  if (!inView) throw new Error(`${selector} not fully in view`);
  await p.screenshot({ path });
  await p.evaluate(() => {
    window.__holdY = null;
  });
};

await p.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("#experience", { timeout: 15000 });
await p.waitForSelector("#education", { timeout: 15000 });
await wait(800);

const results = [];
const check = (name, pass, detail = "") =>
  results.push({ name, pass: !!pass, detail: String(detail ?? "") });
const sameList = (a, b) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

// --- 1. Experience rows: exactly 5 companies, image order
const EXPECTED_COMPANIES = [
  "RiseIn",
  "Contra",
  "Sen4a Recruiters",
  "Edunet Foundation",
  "Asterics Compute",
];
const EXPECTED_PERIODS = [
  "Jan 2026 - Present",
  "Apr 2023 - Present",
  "Mar 2025 - Jun 2025",
  "Jan 2025 - Feb 2025",
  "Nov 2024 - Jan 2025",
];
const EXPECTED_LOCATIONS = [
  "Remote, Global",
  "Remote",
  "Remote / Tokyo, Japan",
  "Remote / India",
  "Remote / Bhubaneswar Odisha, India",
];

const exp = await p.evaluate(() => {
  const rows = [...document.querySelectorAll("#experience h3")];
  const links = [...document.querySelectorAll("#experience .link")];
  const mono = [
    ...document.querySelectorAll('#experience [class*="text-right"] > span'),
  ];
  return {
    count: rows.length,
    companies: links.map((a) =>
      a.textContent.replace(/^@\s*/, "").replace(/\s+/g, " ").trim(),
    ),
    periods: mono
      .filter((_, i) => i % 2 === 0)
      .map((s) => s.textContent.trim()),
    locations: mono
      .filter((_, i) => i % 2 === 1)
      .map((s) => s.textContent.trim()),
    descriptions: rows.map((h3) => {
      const row = h3.closest(".relative.group");
      return row?.querySelector("p.text-justify")?.textContent.trim() || "";
    }),
    badges: rows.map((h3) => {
      const row = h3.closest(".relative.group");
      return row ? row.querySelectorAll(".badge").length : 0;
    }),
    hrefs: links.map((a) => a.getAttribute("href")),
    text: document.querySelector("#experience")?.textContent || "",
  };
});
check(
  "experience rows",
  exp.count === 5 && sameList(exp.companies, EXPECTED_COMPANIES),
  `count ${exp.count}, [${exp.companies.join(", ")}]`,
);

// --- 2. Exact periods (incl. the two synced dates) + locations
check(
  "experience periods + locations",
  sameList(exp.periods, EXPECTED_PERIODS) &&
    sameList(exp.locations, EXPECTED_LOCATIONS),
  JSON.stringify(exp.periods) + " | " + JSON.stringify(exp.locations),
);

// --- 3. Ceeras explicitly excluded by the user
check("no Ceeras", !exp.text.includes("Ceeras"), "");

// --- 4. Every row has real content; known links intact
check(
  "row content",
  exp.count === 5 &&
    exp.descriptions.every((d) => d.length >= 40) &&
    exp.badges.every((n) => n >= 1) &&
    exp.hrefs[0] === "https://www.risein.com/" &&
    exp.hrefs[2] === "https://www.sen4a-recruiters.com/",
  JSON.stringify({
    descLengths: exp.descriptions.map((d) => d.length),
    badges: exp.badges,
    hrefs: exp.hrefs,
  }),
);

// --- 5. Education: 3 entries, degrees + scores + institutions in order
const edu = await p.evaluate(() => {
  const entries = [...document.querySelectorAll("#education .divide-y > div")];
  return {
    count: entries.length,
    degrees: entries.map((e) => e.querySelector("h3")?.textContent.trim() || ""),
    scores: entries.map((e) => {
      const scoreP = [...e.querySelectorAll("p")].find((el) =>
        el.textContent.startsWith("Score:"),
      );
      return scoreP
        ? scoreP.textContent.replace(/^Score:\s*/, "").trim()
        : "";
    }),
    institutions: entries.map(
      (e) => e.querySelector(".link")?.textContent.replace(/\s+/g, " ").trim() || "",
    ),
  };
});
check(
  "education rows",
  edu.count === 3 &&
    sameList(edu.degrees, [
      "B.Tech in Computer Science and Engineering (Data Science)",
      "Class 12th (PCM)",
      "Class 10th",
    ]) &&
    sameList(edu.scores, ["8.5 CGPA", "92% PCM", "91%"]) &&
    edu.institutions[1] === "Presidency Public School" &&
    edu.institutions[2] === "Presidency Public School",
  JSON.stringify(edu),
);

// --- 6. Section order unchanged: experience -> education -> github
const order = await p.evaluate(() => {
  const e = document.querySelector("#experience");
  const d = document.querySelector("#education");
  const g = document.querySelector("#github");
  const before = (a, b) =>
    !!(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  return { expBeforeEdu: before(e, d), eduBeforeGithub: before(d, g) };
});
check(
  "section order",
  order.expBeforeEdu && order.eduBeforeGithub,
  JSON.stringify(order),
);

// Screenshots (desktop) before the responsive checks
await shotSection("#experience", `${OUT}/exp-section.png`);
await shotSection("#education", `${OUT}/edu-section.png`);

// --- 7. No page overflow at 375/1280 + zero console/page errors
await p.setViewport({ width: 375, height: 812 });
await wait(400);
const overflowMobile = await p.evaluate(
  () => document.documentElement.scrollWidth - window.innerWidth,
);
await p.setViewport({ width: 1280, height: 800 });
await wait(400);
const overflowDesktop = await p.evaluate(
  () => document.documentElement.scrollWidth - window.innerWidth,
);
check(
  "no overflow + zero console errors",
  overflowMobile <= 0 && overflowDesktop <= 0 && errors.length === 0,
  `375:${overflowMobile} 1280:${overflowDesktop} errors:${errors.join(" | ") || 0}`,
);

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
