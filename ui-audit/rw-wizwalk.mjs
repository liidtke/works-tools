import { open, settle, BASE } from "./rw-lib.mjs";
const [theme = "light", w = "desktop"] = process.argv.slice(2);
const { browser, page } = await open({ theme, w });
await page.goto(BASE + "/service-requests/create/1"); await settle(page); await page.waitForTimeout(500);
const shot = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: `out/rw/wsr-${w}-${theme}-${n}.png`, fullPage: true }); };
await shot("1");
await page.fill("#title, input[name=title]", "Notebook para nova estação de trabalho");
await page.fill("#description", "Precisamos de um notebook para a nova estação de trabalho do time de operações.");
let n = 2;
for (let i = 0; i < 6; i++) {
  const next = page.locator("[data-wizard-next]:visible");
  if (!(await next.count())) break;
  await next.click(); await page.waitForTimeout(700);
  const cur = await page.locator("[data-wizard]").getAttribute("data-current");
  await shot(String(cur));
}
console.log(page.errs); await browser.close();
