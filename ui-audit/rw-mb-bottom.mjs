import { open, settle, BASE } from "./rw-lib.mjs";
const [theme, name, url] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page);
await page.waitForTimeout(1500);
await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
await page.waitForTimeout(500);
await page.screenshot({ path: `out/rw/${name}.png` });
await browser.close();
