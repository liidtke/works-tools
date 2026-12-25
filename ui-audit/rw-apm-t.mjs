import { open, settle, BASE } from "./rw-lib.mjs";
const [url] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(2500);
console.log(await page.evaluate(() => {
  const r=[]; const sw=()=>document.documentElement.scrollWidth;
  r.push("base "+sw());
  for (const s of [".masthead-popover","header","main",".page-content",".workspace","footer"]) { const els=[...document.querySelectorAll(s)]; els.forEach(e=>e.dataset.d=e.style.display); els.forEach(e=>e.style.display="none"); r.push(s+" hidden -> "+sw()); els.forEach(e=>e.style.display=e.dataset.d); }
  const cs=e=>getComputedStyle(e); r.push("html ox "+cs(document.documentElement).overflowX+" body ox "+cs(document.body).overflowX);
  return r.join("\n");
}));
await browser.close();
