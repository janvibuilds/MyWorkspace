import puppeteer from "puppeteer-core";

const URL = "http://localhost:3001/";
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--no-sandbox"],
});
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 900 });

const errors = [];
p.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});
p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
p.on("requestfailed", (r) =>
  errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`),
);

const read = () =>
  p.evaluate(() => {
    const img = document.querySelector("footer .janvi-mark") ||
      document.querySelector(".janvi-mark");
    if (!img) return { found: false };
    const cs = getComputedStyle(img);
    const r = img.getBoundingClientRect();
    const wrap = img.closest('span[role="img"]');
    return {
      found: true,
      filter: cs.filter,
      mixBlendMode: cs.mixBlendMode,
      width: Math.round(r.width),
      height: Math.round(r.height),
      natural: `${img.naturalWidth}x${img.naturalHeight}`,
      complete: img.complete,
      ariaLabel: wrap?.getAttribute("aria-label") ?? null,
      htmlDark: document.documentElement.classList.contains("dark"),
    };
  });

const setTheme = async (dark) => {
  await p.evaluate((d) => {
    document.documentElement.classList.toggle("dark", d);
    document.documentElement.style.colorScheme = d ? "dark" : "light";
  }, dark);
  await new Promise((r) => setTimeout(r, 250));
};

await p.goto(URL, { waitUntil: "networkidle0", timeout: 60000 });

// --- light mode
await setTheme(false);
const light = await read();

// --- dark mode
await setTheme(true);
const dark = await read();

// --- click the mark in dark mode, confirm no errors and it still paints
const clicked = await p.evaluate(() => {
  const img = document.querySelector(".janvi-mark");
  if (!img) return false;
  img.closest("span").dispatchEvent(
    new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }),
  );
  img.closest("span").click();
  return true;
});
await new Promise((r) => setTimeout(r, 900));
const afterClick = await read();

// --- back to light, re-measure
await setTheme(false);
const lightAgain = await read();

console.log(JSON.stringify({ light, dark, afterClick, lightAgain, clickDispatched: clicked, errors }, null, 2));

const checks = [
  ["light filter is url-only", /^url\(["']?#liquid["']?\)$/.test(light.filter)],
  ["dark filter has url + invert", /url\(["']?#liquid["']?\)/.test(dark.filter) && /invert/i.test(dark.filter)],
  ["light blend = multiply", light.mixBlendMode === "multiply"],
  ["dark blend = screen", dark.mixBlendMode === "screen"],
  ["mark nonzero in light", light.width > 0 && light.height > 0],
  ["mark nonzero in dark", dark.width > 0 && dark.height > 0],
  ["image loaded", light.complete && light.natural === "1920x896"],
  ["aria-label intact", light.ariaLabel === "JANVI"],
  ["no console/page/request errors", errors.length === 0],
  ["survives click", afterClick.width > 0 && afterClick.filter === dark.filter],
];
let ok = true;
for (const [name, pass] of checks) {
  if (!pass) ok = false;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
}
await b.close();
process.exit(ok ? 0 : 1);
