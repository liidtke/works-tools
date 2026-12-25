import { open, settle, BASE } from "./rw-lib.mjs";
const urls = process.argv.slice(2);
const { browser, page } = await open({ w: "mobile" });
for (const u of urls) {
  await page.goto(BASE + u); await settle(page); await page.waitForTimeout(800);
  const r = await page.evaluate(() => { const de = document.documentElement; const bad = [...document.querySelectorAll(".page-content *")].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 && !e.closest(".table-container, .listing-table-wrap, .area-tabs, .section-nav, .design-navigation, [class*=scroll]"); }).slice(0, 3).map(e => e.tagName + "." + e.className); return { sw: de.scrollWidth, cw: de.clientWidth, bad, fs: [...document.querySelectorAll(".page-content *")].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length }; });
  console.log(u, JSON.stringify(r));
}
await browser.close();
