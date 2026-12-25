import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/inventory"); await settle(page);
await page.locator("button:has-text('Criar Movimentação')").first().click(); await page.waitForTimeout(900);
console.log(await page.evaluate(() => { const o = []; for (const e of document.querySelector("dialog[open] > div").children) { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); o.push(`${e.tagName} pos=${c.position} order=${c.order} mt=${c.marginTop} mb=${c.marginBottom} top=${Math.round(r.top)} h=${Math.round(r.height)} minh=${c.minHeight} ov=${c.overflowY} display=${c.display}`); } const d = document.querySelector("dialog[open] > div"); const dc = getComputedStyle(d); o.push(`div h=${d.getBoundingClientRect().height} mh=${dc.maxHeight} ov=${dc.overflowY}`); return o.join("\n"); }));
await browser.close();
