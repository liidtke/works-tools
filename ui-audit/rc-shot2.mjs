import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
const ctx = await context(browser, "desktop", "light");
const pages = [["rc-edit","/request-categories/1/edit"],["rc-create","/request-categories/create"],["oc-create","/order-categories/create"]];
// first order category id
const p0 = await ctx.newPage(); await p0.goto(BASE + "/order-categories"); await settle(p0);
const href = await p0.$$eval("a[href*='/order-categories/'][href$='/edit']", a => a[0]?.getAttribute("href")); console.log("oc edit", href); await p0.close();
if (href) pages.push(["oc-edit", href]);
for (const [name, url] of pages) {
  const page = await ctx.newPage(); const errs=[]; page.on("pageerror", e=>errs.push(e.message));
  const r = await page.goto(BASE + url); await settle(page);
  console.log(name, r.status(), errs);
  await page.screenshot({ path: `out/rc2-${name}.png`, fullPage: true }); await page.close();
}
await browser.close();
