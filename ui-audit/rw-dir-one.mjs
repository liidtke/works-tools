import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, sel, theme = "light"] = process.argv.slice(2);
const { browser, page } = await open({ theme });
await page.goto(BASE + url); await settle(page);
await page.locator(sel).first().click(); await page.waitForTimeout(1000);
await page.screenshot({ path: `out/rw/${name}.png` });
await browser.close();
