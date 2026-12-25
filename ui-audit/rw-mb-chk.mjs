import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: process.argv[2] || "phone" });
await page.goto(BASE + "/products"); await settle(page);
await page.locator("button:has-text('Criar Produto')").first().click(); await page.waitForTimeout(900);
console.log(await page.evaluate(() => { const l0 = 0; const l = [...document.querySelectorAll("dialog[open] input[type=checkbox]")][0]; const f = l.closest(".field, label, div"); const cs = getComputedStyle(l); return [cs.minHeight, cs.height, cs.padding, cs.appearance].join(" ") + JSON.stringify(l.getBoundingClientRect()) + "\n" + JSON.stringify(f.getBoundingClientRect()); }));
await browser.close();
