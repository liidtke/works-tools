import { launch, context, settle, BASE } from "./lib/session.mjs";
const { browser } = await launch();
const ctx = await context(browser, "mobile", "light");
const page = await ctx.newPage();
for (const url of JSON.parse(process.env.URLS)) {
  await page.goto(BASE + url); await settle(page);
  const r = await page.evaluate(() => { const out=[]; const vw=document.documentElement.clientWidth; document.querySelectorAll("body *").forEach(e=>{const b=e.getBoundingClientRect(); if(b.right>vw+1 && b.width>0){ out.push(e.tagName+"."+(e.className||"").toString().slice(0,50)+"#"+e.id+" r="+Math.round(b.right)+" w="+Math.round(b.width)); }}); return {vw, sw:document.documentElement.scrollWidth, out: out.slice(0,12)}; });
  console.log(url, JSON.stringify(r,null,1));
}
await browser.close();
