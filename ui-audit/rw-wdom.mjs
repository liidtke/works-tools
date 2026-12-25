import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/service-requests/create/1"); await settle(page); await page.waitForTimeout(800);
console.log(await page.evaluate(() => [...document.querySelectorAll("[data-wizard-step='2'] input:not([type=hidden]), [data-wizard-step='2'] select, [data-wizard-step='2'] textarea, [data-wizard-step='2'] button")].map(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${e.tagName}.${e.className.toString().slice(0,50)}#${e.id} h=${Math.round(r.height)} w=${Math.round(r.width)} bg=${c.backgroundColor} bd=${c.borderColor} fs=${c.fontSize}`; }).join("\n")));
await page.fill("#title", "x"); await page.fill("#description","y");
await page.locator("[data-wizard-next]").click(); await page.waitForTimeout(300); await page.locator("[data-wizard-next]").click(); await page.waitForTimeout(800);
console.log(await page.evaluate(() => document.querySelector("[data-sr-summary]").outerHTML.slice(0,1800)));
await browser.close();
