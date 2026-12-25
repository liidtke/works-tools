// Ad-hoc probe: node probe.mjs <url> "<js expression run in page after action>" [clickSelector]
import { chromium } from "playwright";
import { context, settle, BASE } from "./lib/session.mjs";

const [url, expr, click] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await context(browser, process.env.W || "desktop");
const page = await ctx.newPage();
await page.goto(BASE + url);
await settle(page);
if (click) {
  await page.locator(click).first().click({ force: true });
  await settle(page);
}
console.log(JSON.stringify(await page.evaluate(expr), null, 2));
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
await browser.close();
