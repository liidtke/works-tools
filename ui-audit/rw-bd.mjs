import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
for (const [u, sel] of [["/persons", ".list-explorer input"], ["/accounts-payable/aging", ".list-explorer input[role=combobox], .list-explorer select"], ["/accounts-payable", ".list-explorer input"]]) {
  await page.goto(BASE + u); await settle(page);
  console.log(u, await page.evaluate((s) => [...document.querySelectorAll(s)].map(e => { const c = getComputedStyle(e); return `${e.className.toString().slice(0,30)}/${e.type} border=${c.borderColor} bg=${c.backgroundColor} h=${e.getBoundingClientRect().height}`; }).join(" | "), sel));
}
await browser.close();
