import { open, settle, BASE } from "./rw-lib.mjs";
const [name, url, w = "desktop", theme = "light"] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(600);
const shot = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: `out/rw/${name}-${w}-${theme}-${n}.png`, fullPage: true }); };
await shot("1");
for (let i = 0; i < 8; i++) {
  const next = page.locator("[data-wizard-next]:visible");
  if (!(await next.count())) break;
  await next.click(); await page.waitForTimeout(700);
  const cur = await page.locator("[data-wizard]").getAttribute("data-current");
  await shot(String(cur));
}
console.log(page.errs); await browser.close();
