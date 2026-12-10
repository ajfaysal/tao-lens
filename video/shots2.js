/* Take validators + coldkey screenshots of the live TAO Lens app (:3200). */
const { chromium } = require("playwright-core");
const path = require("path");

const BASE = "http://localhost:3200";
const OUT = path.join(__dirname, "..", "public", "screenshots");
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome";

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR:", String(e).slice(0, 200)));

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // Validators
  await page.getByRole("button", { name: "Validator analyser", exact: true }).click();
  await page.waitForSelector("table tbody tr", { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT, "03-validators.png") });
  console.log("saved 03-validators.png");

  // Coldkey
  await page.getByRole("button", { name: "Coldkey stake", exact: true }).click();
  await page.fill('input[placeholder^="ss58 coldkey"]', "5GsbTgfvgCH4xdqSkiPb7EaBBFLHjWH5vfEALhJaewSFpZX9");
  await page.getByRole("button", { name: "Analyse stake", exact: true }).click();
  await page.waitForSelector("text=Value change (USD)", { timeout: 60000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, "04-coldkey.png") });
  console.log("saved 04-coldkey.png");

  await browser.close();
  console.log("done");
})().catch((e) => { console.error(e); process.exit(1); });
