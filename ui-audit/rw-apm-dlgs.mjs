import { open, settle, BASE } from "./rw-lib.mjs";
const [url, theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(3500);
const items = ["Editar dados","Editar parcelas","Consultar aprovações","Mais ações"];
let i=0;
for (const t of items) {
  const b = page.locator(`button:has-text("${t}"), a:has-text("${t}")`).first();
  if (!(await b.count())) { console.log("no", t); continue; }
  await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(1800);
  await page.screenshot({ path: `out/rw/apmd-${i++}.png` });
  console.log(t, await page.evaluate(()=>document.documentElement.scrollWidth));
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  await page.goto(BASE + url); await settle(page); await page.waitForTimeout(2500);
}
console.log(page.errs); await browser.close();
