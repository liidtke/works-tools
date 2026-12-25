import { open, settle, BASE } from "./rw-lib.mjs";
const [theme = "light"] = process.argv.slice(2);
const { browser, page } = await open({ theme, w: "phone" });
async function dlg(name, url, clicker) {
  await page.goto(BASE + url); await settle(page); await page.waitForTimeout(2500);
  try { await clicker(); } catch (e) { console.log(name, "click failed", e.message.slice(0, 80)); return; }
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `out/rw/mb-dlg-${name}-${theme}.png` });
  console.log(name, await page.evaluate(() => { const d = document.querySelector("dialog[open]"); const r = d && d.getBoundingClientRect(); return [document.documentElement.scrollWidth, r && `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`]; }));
}
await dlg("ar-link", "/accounts-receivable/orders/2", () => page.locator("text=Adicionar vínculo").first().click());
await dlg("sr-link", "/service-requests/1", () => page.locator("text=Adicionar vínculo").first().click());
await dlg("ar-sched", "/accounts-receivable/orders/4", () => page.locator("#order-contract-panel button:has-text('Adicionar'), #order-contract-panel button:has-text('Editar')").first().click());
await dlg("ar-filter", "/accounts-receivable/orders", () => page.locator("button:has-text('Filtros')").first().click());
await dlg("inst-filter", "/accounts-receivable/installments", () => page.locator("button:has-text('Filtros')").first().click());
await dlg("rcpt-filter", "/accounts-receivable/receipts", () => page.locator("button:has-text('Filtros')").first().click());
console.log(page.errs); await browser.close();
