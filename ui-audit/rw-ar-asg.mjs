import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + "/accounts-receivable/orders/2"); await settle(page); await page.waitForTimeout(3000);
const c = page.locator(".combo.w-full").first();
console.log(await c.evaluate(e => { let o=[]; for (let p=e; p && p!==document.body && o.length<6; p=p.parentElement){const s=getComputedStyle(p); const r=p.getBoundingClientRect(); o.push(`${p.tagName}.${p.className.toString().slice(0,50)} x=${Math.round(r.left)} w=${Math.round(r.width)} disp=${s.display} gtc=${s.gridTemplateColumns}`);} return o.join("\n"); }));
await browser.close();
