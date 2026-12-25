import { open, settle, BASE } from "./rw-lib.mjs";
const [url, sel, props = "padding,overflow,whiteSpace,width"] = process.argv.slice(2);
const { browser, page } = await open({});
await page.goto(BASE + url); await settle(page);
console.log(await page.evaluate(([sel, props]) => [...document.querySelectorAll(sel)].map(e => { const c = getComputedStyle(e); const r=e.getBoundingClientRect(); return `${e.tagName}.${e.className} x=${Math.round(r.left)} r=${Math.round(r.right)} ` + props.split(",").map(p => p + "=" + c[p]).join(" "); }).join("\n"), [sel, props]));
await browser.close();
