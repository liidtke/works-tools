import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/users"); await settle(page);
await page.locator("button:has-text('Criar Usuário')").first().click(); await page.waitForTimeout(900);
await page.locator("dialog[open] > div").first().screenshot({ path: "out/rw/usr-now.png" });
console.log(await page.evaluate(() => [...document.querySelectorAll("dialog[open] legend, dialog[open] label, dialog[open] input:not([type=hidden]), dialog[open] select, dialog[open] small, dialog[open] .fieldset > p")].map(e => { const c = getComputedStyle(e); return `${e.tagName}.${e.className.toString().slice(0,20)} fs=${c.fontSize} fw=${c.fontWeight} h=${Math.round(e.getBoundingClientRect().height)} bd=${c.borderTopColor} bg=${c.backgroundColor}`; }).join("\n")));
await browser.close();
