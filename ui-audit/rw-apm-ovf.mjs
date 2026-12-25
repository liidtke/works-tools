import { open, settle, BASE } from "./rw-lib.mjs";
const [url, theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(2500);
console.log(await page.evaluate(() => {
  const out = [];
  document.querySelectorAll("body *").forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > 391 || r.left < -1)) { let p = e.parentElement, hid = false; while (p) { const o = getComputedStyle(p).overflowX; if (o !== "visible" && p !== document.body && p!==document.documentElement) { hid = true; break; } p = p.parentElement; } if (!hid) out.push(`${e.tagName}.${e.className?.baseVal ?? e.className}#${e.id} L${Math.round(r.left)} R${Math.round(r.right)} T${Math.round(r.top+scrollY)} ${(e.textContent||"").trim().slice(0,30)}`); } });
  return document.documentElement.scrollWidth + "\n" + out.slice(0, 25).join("\n");
}));
await browser.close();
