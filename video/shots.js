/* Take real screenshots of the live TAO Lens app (dev server on :3200). */
const { chromium } = require("playwright-core");
const path = require("path");

const BASE = "http://localhost:3200";
const OUT = path.join(__dirname, "..", "public", "screenshots");
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome";

async function shot(page, name) {
  await page.screenshot({ path: path.join(OUT, name), fullPage: false });
  console.log("saved", name);
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR:", String(e).slice(0, 200)));

  // 1. Dashboard — subnet explorer (default sort: market cap)
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForSelector("text=Chutes", { timeout: 30000 }).catch(() => console.log("warn: no Chutes row yet"));
  await page.waitForTimeout(1500);
  await shot(page, "01-dashboard.png");

  // 2. Health check — subnet 1 (Apex)
  await page.click("text=Subnet health check");
  await page.fill('input[placeholder="netuid, e.g. 1"]', "1");
  await page.click("text=Analyse subnet");
  await page.waitForSelector("text=Metagraph anomalies", { timeout: 40000 });
  await page.waitForTimeout(800);
  await shot(page, "02-health-apex.png");

  // 3. Validators
  await page.click("text=Validator analyser");
  await page.waitForSelector("text=tao.bot", { timeout: 30000 });
  await page.waitForTimeout(800);
  await shot(page, "03-validators.png");

  // 4. Coldkey — tao.bot validator coldkey
  await page.click("text=Coldkey stake");
  await page.fill('input[placeholder^="ss58 coldkey"]', "5GsbTgfvgCH4xdqSkiPb7EaBBFLHjWH5vfEALhJaewSFpZX9");
  await page.click("text=Analyse stake");
  await page.waitForSelector("text=Value change (USD)", { timeout: 40000 });
  await page.waitForTimeout(800);
  await shot(page, "04-coldkey.png");

  await browser.close();
  console.log("done");
})().catch((e) => { console.error(e); process.exit(1); });
