import { open, settle, BASE } from "./rw-lib.mjs";
const [url, name, w="desktop", theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(1500);
await page.getByRole("button", { name: /Mais ações/ }).first().click(); await page.waitForTimeout(500);
await page.screenshot({ path: `out/rw/${name}.png` });
console.log(page.errs); await browser.close();
