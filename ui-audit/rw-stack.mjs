import { open, settle, BASE } from "./rw-lib.mjs";
const urls = ["/users","/persons","/companies","/bank-accounts","/pix-accounts","/departments","/organizations","/teams","/products","/provided-services","/access/approval-types","/service-requests","/accounts-receivable/orders","/accounts-receivable/installments","/accounts-payable","/accounts-payable/payments","/inventory","/inventory/warehouses","/request-categories","/order-categories","/fiscal/totalizers","/accounts-payable/document-categories"];
const { browser, page } = await open({});
await page.setViewportSize({ width: 1100, height: 800 });
for (const u of urls) {
  const r = await page.goto(BASE + u); await settle(page); await page.waitForTimeout(500);
  const res = await page.evaluate(() => { let bad = 0, n = 0; for (const td of document.querySelectorAll("td.action-cell, td:last-child")) { const kids = [...td.querySelectorAll(":scope > .btn, :scope > a, :scope > div > .btn, :scope > div > a, :scope > form > .btn")]; if (kids.length < 2) continue; n++; const tops = new Set(kids.map(k => Math.round(k.getBoundingClientRect().top))); if (tops.size > 1) bad++; } return `${n} multi-button cells, ${bad} stacked`; });
  console.log(u, r.status(), res);
}
await browser.close();
