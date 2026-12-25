import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, w = "desktop", theme = "light"] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
await page.goto(BASE + url); await settle(page);
await page.waitForTimeout(500);
await page.screenshot({ path: `out/rw/${name}-0.png`, fullPage: true });
console.log(page.errs); await browser.close();
