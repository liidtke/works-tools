import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/order-categories/create"); await settle(page);
await page.fill("#name", "Venda de materiais"); await page.fill("#code", "VND");
await page.fill("#description", "Pedidos de venda de materiais de construção.");
await page.click("#order-category-form button[type=submit]"); await page.waitForTimeout(2000);
console.log(page.url(), page.errs); await browser.close();
