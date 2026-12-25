import { open, settle, BASE } from "./rw-lib.mjs";
const [url] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(2500);
console.log(await page.evaluate(() => {
  const r=[]; const sw=()=>document.documentElement.scrollWidth;
  const walk=(e,d)=>{ [...e.children].forEach(c=>{ const o=c.style.display; c.style.display="none"; const s=sw(); c.style.display=o; if(s<395){ r.push(" ".repeat(d)+c.tagName+"."+c.className+"#"+c.id+" -> "+s); if(d<6) walk(c,d+1);} }); };
  walk(document.querySelector("main"),0); return r.join("\n");
}));
await browser.close();
