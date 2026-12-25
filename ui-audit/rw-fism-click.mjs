import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, text, theme = "light"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(800);
await page.locator(`button:visible, a:visible, [role=menuitem]:visible`).filter({ hasText: text }).first().click();
await page.waitForTimeout(1200);
await page.screenshot({ path: `out/rw/${name}.png` });
console.log(await page.evaluate(() => document.documentElement.scrollWidth), page.errs);
await browser.close();
