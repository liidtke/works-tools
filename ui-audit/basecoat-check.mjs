import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
for (const theme of ["light","dark"]) {
  const ctx = await context(browser, "desktop", theme); const page = await ctx.newPage(); const errs=[]; page.on("pageerror",e=>errs.push(e.message));
  await page.goto(BASE + "/dev/design-system"); await settle(page);
  // dropdown
  await page.locator("#headers .dropdown-menu > button").first().click(); await page.waitForTimeout(200);
  const dd = await page.evaluate(() => { const p=document.querySelector("#headers .dropdown-menu [data-popover]"); return { hidden: p.getAttribute("aria-hidden"), items: p.querySelectorAll("[role=menuitem]").length }; });
  await page.keyboard.press("Escape");
  // dialogs widths
  const widths={};
  for (const s of ["Small","Medium","Large","Wide"]) { await page.evaluate(i=>document.getElementById(i).showModal(),`ds-dialog-${s}`); await page.waitForTimeout(100); widths[s]=await page.evaluate(i=>Math.round(document.querySelector(`#${i} > div`).getBoundingClientRect().width),`ds-dialog-${s}`); await page.evaluate(i=>document.getElementById(i).close(),`ds-dialog-${s}`); }
  // toast
  await page.click('button[hx-get$="/toast/success"]'); await page.waitForTimeout(700);
  const toast = await page.evaluate(() => document.getElementById("toaster").innerText.replace(/\s+/g," ").trim());
  // combobox/select
  const sel = await page.evaluate(() => document.querySelectorAll("#selects .combo, #selects select").length);
  console.log(theme, JSON.stringify({dd,widths,toast,sel}), errs);
  await page.screenshot({ path: `out/bc-${theme}.png`, fullPage:true });
  await ctx.close();
}
await browser.close();
