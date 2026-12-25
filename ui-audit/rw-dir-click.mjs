// node rw-dir-click.mjs name url "selector" [w] [theme] [clip: viewport|full]
import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, sel, w = "desktop", theme = "light"] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
await page.goto(BASE + url); await settle(page);
await page.locator(sel).first().click();
await page.waitForTimeout(1200);
await page.screenshot({ path: `out/rw/${name}.png` });
console.log(page.errs); await browser.close();
