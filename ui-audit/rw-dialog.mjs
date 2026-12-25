// node rw-dialog.mjs <name> <url> "<trigger text>" [theme] [w]
import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, trigger, theme = "light", w = "desktop"] = process.argv.slice(2);
const { browser, page } = await open({ theme, w });
await page.goto(BASE + url); await settle(page);
await page.locator(`.page-hero button:has-text("${trigger}"), .page-hero a:has-text("${trigger}"), button:has-text("${trigger}")`).first().click();
await page.waitForTimeout(900);
const d = page.locator("dialog[open] > div").first();
await d.screenshot({ path: `out/rw/${name}.png` });
console.log(page.errs); await browser.close();
