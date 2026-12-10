const { chromium } = require("playwright-core");
const path = require("path");
const BASE = "http://localhost:3200";
const OUT = path.join(__dirname, "..", "public", "screenshots");
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome";
(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Subnet health check", exact: true }).click();
  await page.fill('input[placeholder="netuid, e.g. 1"]', "1");
  await page.getByRole("button", { name: "Analyse subnet", exact: true }).click();
  await page.waitForSelector("text=Metagraph anomalies", { timeout: 40000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, "02-health-apex.png") });
  console.log("saved 02-health-apex.png");
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
