/**
 * Renders brand images from HTML: favicons, link-preview (Open Graph) image, Facebook Page profile + cover.
 * Usage: node marketing/brand/render.cjs   (needs Playwright + Chromium)
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const root = path.join(__dirname, "..", "..");
const mark = fs.readFileSync(path.join(root, "public", "favicon.svg"), "utf8");
const markNoRadius = mark.replace('rx="14"', 'rx="0"'); // Facebook crops profile pictures to a circle itself

const base = `* { box-sizing: border-box; margin: 0; } body { font-family: Inter, "Helvetica Neue", Arial, system-ui, sans-serif; }`;
const wordmark = (size) => `<span style="font-size:${size}px;font-weight:800;letter-spacing:-0.02em;color:#18181b">Astute<span style="color:#4f46e5">Ads</span></span>`;

const jobs = [
  { file: "public/favicon-32.png", w: 32, h: 32, html: `<body style="margin:0">${mark.replace("<svg ", '<svg width="32" height="32" ')}</body>` },
  { file: "public/apple-touch-icon.png", w: 180, h: 180, html: `<body style="margin:0">${markNoRadius.replace("<svg ", '<svg width="180" height="180" ')}</body>` },
  { file: "public/icon-512.png", w: 512, h: 512, html: `<body style="margin:0">${mark.replace("<svg ", '<svg width="512" height="512" ')}</body>` },
  {
    file: "public/og-image.png", w: 1200, h: 630,
    html: `<style>${base} body { width:1200px; height:630px; background:#f4f4f6; padding:70px 80px; display:flex; flex-direction:column; }
      .top { display:flex; align-items:center; gap:22px; } h1 { font-size:84px; line-height:1.04; letter-spacing:-0.035em; font-weight:800; color:#18181b; margin-top:58px; }
      p { font-size:34px; color:#52525b; margin-top:26px; line-height:1.4; } .pill { margin-top:auto; align-self:flex-start; background:#4f46e5; color:#fff; font-size:30px; font-weight:700; padding:16px 28px; border-radius:16px; }</style>
      <body><div class="top">${mark.replace("<svg ", '<svg width="76" height="76" ')}${wordmark(52)}</div>
      <h1>Find the leaks in your<br>ad budget.</h1>
      <p>Daily checks and AI-ranked fixes for Meta &amp; Google Ads.</p>
      <div class="pill">Try the live demo, no signup →</div></body>`,
  },
  { file: "marketing/brand/facebook-profile.png", w: 720, h: 720, html: `<body style="margin:0">${markNoRadius.replace("<svg ", '<svg width="720" height="720" ')}</body>` },
  {
    // Cover is shown at different crops on desktop and mobile; keep content centered.
    file: "marketing/brand/facebook-cover.png", w: 1640, h: 624,
    html: `<style>${base} body { width:1640px; height:624px; background:linear-gradient(135deg,#4f46e5,#6d5ef0); display:flex; align-items:center; justify-content:center; text-align:center; color:#fff; }
      h1 { font-size:88px; letter-spacing:-0.035em; font-weight:800; } p { font-size:38px; opacity:.9; margin-top:18px; }</style>
      <body><div><h1>Find the leaks in your ad budget.</h1><p>Daily checks for Meta &amp; Google Ads · astuteads.com</p></div></body>`,
  },
];

(async () => {
  const browser = await chromium.launch();
  for (const j of jobs) {
    const page = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"></head>${j.html}</html>`);
    await page.screenshot({ path: path.join(root, j.file), omitBackground: j.w <= 512 && j.file.includes("favicon") });
    await page.close();
    console.log("wrote", j.file);
  }
  await browser.close();
})();
