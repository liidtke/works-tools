import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser, org } = await launch();
console.log("org", org);
const ctx = await context(browser, "desktop", "light");
const page = await ctx.newPage();
for (const u of ["/service-requests","/accounts-payable","/orders"]) {
  const r = await page.goto(BASE+u); await settle(page);
  const links = await page.$$eval("main a[href]", as => as.map(a=>a.getAttribute("href")).filter(h=>/^\/[a-z-]+\/[^/]+$/.test(h)).slice(0,6));
  console.log(u, r.status(), links);
}
await browser.close();
