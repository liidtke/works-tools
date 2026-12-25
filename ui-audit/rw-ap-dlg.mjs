import { open, settle, BASE } from "./rw-lib.mjs";
const [url, text, name, w = "desktop"] = process.argv.slice(2);
const { browser, page } = await open({ w });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(1500);
await page.getByRole("button", { name: new RegExp(text) }).first().click(); await page.waitForTimeout(1500);
await page.screenshot({ path: `out/rw/${name}.png` });
console.log(page.errs); await browser.close();
