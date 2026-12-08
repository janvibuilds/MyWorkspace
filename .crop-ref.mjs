import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync } from "node:fs";

// Extract the big white JANVI mark from the reference footer PNG:
// locate its bounding box (top 25% of the image, excluding the thin side
// lines which are only 1-2px tall), then emit white-with-alpha PNG.
const SRC = "C:/Users/ASUS/janvi/MyWorkspace/public/Minimalist Janvi Portfolio Footer.png";
const DURABLE = "C:/Users/ASUS/janvi/MyWorkspace/public/janvi-mark-footer.png";

const b64 = readFileSync(SRC).toString("base64");
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setContent(`<img id="i" src="data:image/png;base64,${b64}">`);
await page.waitForSelector("#i");

const res = await page.evaluate(async () => {
  const img = document.getElementById("i");
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);

  const yMax = Math.floor(H * 0.25); // big mark lives in the top quarter
  const d = ctx.getImageData(0, 0, W, yMax).data;
  const counts = new Array(W).fill(0);
  const lumAt = (x, y) => {
    const i = (y * W + x) * 4;
    return (d[i] + d[i + 1] + d[i + 2]) / 3;
  };
  for (let y = 0; y < yMax; y++)
    for (let x = 0; x < W; x++) if (lumAt(x, y) > 160) counts[x]++;

  // core columns (mark is tall; side lines are 1-2px), then expand over AA
  let x0 = -1, x1 = -1;
  for (let x = 0; x < W; x++)
    if (counts[x] >= 5) { if (x0 < 0) x0 = x; x1 = x; }
  while (x0 > 0 && counts[x0 - 1] >= 2) x0--;
  while (x1 < W - 1 && counts[x1 + 1] >= 2) x1++;

  const rowBright = (y) => {
    let n = 0;
    for (let x = x0; x <= x1; x++) if (lumAt(x, y) > 160) n++;
    return n;
  };
  let y0 = -1, y1 = -1;
  for (let y = 0; y < yMax; y++)
    if (rowBright(y) > (x1 - x0) * 0.02) { if (y0 < 0) y0 = y; y1 = y; }
  while (y0 > 0 && rowBright(y0 - 1) >= 2) y0--;
  while (y1 < yMax - 1 && rowBright(y1 + 1) >= 2) y1++;

  const pad = 6;
  const cx = Math.max(0, x0 - pad), cy = Math.max(0, y0 - pad);
  const cw = Math.min(W, x1 + 1 + pad) - cx;
  const ch = Math.min(yMax, y1 + 1 + pad) - cy;
  const src = ctx.getImageData(cx, cy, cw, ch);
  const out = ctx.createImageData(cw, ch);
  for (let i = 0; i < src.data.length; i += 4) {
    const lum = (src.data[i] + src.data[i + 1] + src.data[i + 2]) / 3;
    // Floor subtraction: drop the reference's background/haze (lum < 100),
    // saturate the glyph (lum >= 170), ramp the anti-aliased edges between.
    const a = Math.round(((lum - 100) * 255) / 70);
    out.data[i] = out.data[i + 1] = out.data[i + 2] = 255;
    out.data[i + 3] = Math.min(255, Math.max(0, a));
  }
  const c2 = document.createElement("canvas");
  c2.width = cw; c2.height = ch;
  c2.getContext("2d").putImageData(out, 0, 0);
  return { W, H, x0, y0, x1, y1, cw, ch, url: c2.toDataURL("image/png") };
});

const buf = Buffer.from(res.url.split(",")[1], "base64");
writeFileSync(DURABLE, buf);
console.log(JSON.stringify({
  image: [res.W, res.H],
  markBBox: [res.x0, res.y0, res.x1, res.y1],
  crop: [res.cw, res.ch],
  bytes: buf.length,
}));
await browser.close();
