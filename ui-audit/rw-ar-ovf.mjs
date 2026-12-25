import { open, settle, BASE } from "./rw-lib.mjs";
const [url, w="mobile", theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w, theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(3500);
console.log(await page.evaluate(() => { const W = document.documentElement.clientWidth; const out=[]; document.querySelectorAll("main *").forEach(e => { const r=e.getBoundingClientRect(); if (r.right > W+1 && r.width>0) { let p=e.parentElement, clipped=false; while(p && p!==document.body){ const o=getComputedStyle(p).overflowX; if(o!=="visible"){ const pr=p.getBoundingClientRect(); if(pr.right<=W+1){clipped=true;break;} } p=p.parentElement;} if(!clipped) out.push(`${e.tagName}.${String(e.className).slice(0,40)}#${e.id} r=${Math.round(r.right)}`);} }); return W+" sw="+document.documentElement.scrollWidth+"\n"+out.slice(0,12).join("\n"); }));
await browser.close();
