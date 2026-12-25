import { open, settle, BASE } from "./rw-lib.mjs";
const [theme = "light", w = "desktop", tag = "apw"] = process.argv.slice(2);
const { browser, page } = await open({ theme, w });
await page.goto(BASE + "/accounts-payable/create"); await settle(page); await page.waitForTimeout(800);
const shot = async (n) => { await page.waitForTimeout(700); await page.addStyleTag({ content: ".site-masthead,.step-rail,.wizard-footer,[data-wizard-footer],.section-nav{position:static!important}" }); await page.screenshot({ path: `out/rw/${tag}-${w}-${theme}-${n}.png`, fullPage: true }); };
const pick = async (sel) => {
  await page.locator(sel).first().click(); await page.waitForTimeout(900);
  const opt = page.locator('[role=option]:visible').first();
  if (await opt.count()) await opt.click(); await page.waitForTimeout(500);
};
const cur = () => page.locator("[data-wizard]").getAttribute("data-current").catch(() => "?");
await pick("#ap-entity-input");
await pick("#ap-issuer-input");
await shot("1");
const next = async () => { await page.locator("[data-wizard-next]:visible").click(); await page.waitForTimeout(1200); };
await next(); await shot("2");
await page.getByText("NFe Nota Fiscal Eletrônica").first().click(); await page.waitForTimeout(1200);
console.log("after card", await cur());
const fill = async () => {
  const fields = await page.locator("[data-wizard-panel]:visible input:visible, .wizard-panel:visible input:visible").all();
  for (const f of fields) {
    const t = await f.getAttribute("type"); const name = await f.getAttribute("name");
    if (t === "date") await f.fill("2026-12-20");
    else if (t === "text" && !(await f.inputValue()) && name && !/search|combobox/.test(name)) await f.fill(name === "number" ? "123" : "x");
  }
};
for (let i = 0; i < 6; i++) {
  const c = await cur(); if (c === "?") break;
  await fill();
  await shot(c);
  const nx = page.locator("[data-wizard-next]:visible"); if (!(await nx.count())) break;
  await nx.click(); await page.waitForTimeout(1200);
  if ((await cur()) === c) { console.log("stuck at", c); await shot(c + "-err"); break; }
}
await shot("last");
console.log(page.errs); await browser.close();
