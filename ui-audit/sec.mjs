import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
const urls = ["/profile","/request-categories/create","/order-categories/create","/accounts-payable/create","/accounts-receivable/orders/create","/service-requests/create","/dev/design-system","/accounts-payable/payments/create","/teams","/accounts-payable","/accounts-receivable/orders","/service-requests","/request-categories"];
const ctx = await context(browser, "desktop", "light");
for (const u of urls) {
  const page = await ctx.newPage(); const errs=[]; page.on("pageerror",e=>errs.push(e.message));
  const r = await page.goto(BASE+u); await settle(page);
  const info = await page.evaluate(() => ({ sections: document.querySelectorAll(".section").length, cards: document.querySelectorAll(".modern-page .card:not(.request-card)").length, stacks: document.querySelectorAll(".sections.stack").length, groups: document.querySelectorAll(".sections:not(.stack)").length, framed: [...document.querySelectorAll(".section")].filter(s=>!s.closest(".sections") && !s.closest(".record-aside")).length }));
  console.log(u, r.status(), JSON.stringify(info), errs.join(";"));
  const slug = u.replace(/\W+/g,"_");
  if (["/profile","/request-categories/create","/order-categories/create","/accounts-payable/create"].includes(u)) await page.screenshot({ path:`out/sec${slug}.png`, fullPage:true });
  await page.close();
}
await browser.close();
