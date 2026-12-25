import { open, settle, BASE } from "./rw-lib.mjs";
const [url, theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(2500);
console.log(await page.evaluate(() => {
  const out = [];
  document.querySelectorAll("body *").forEach(e => { const r = e.getBoundingClientRect(); const cs=getComputedStyle(e); if (r.width && cs.position!=="fixed" && r.right > 390.5) out.push(`${e.tagName}.${e.className?.baseVal ?? e.className}#${e.id} L${Math.round(r.left)} R${Math.round(r.right)} ${cs.position} T${Math.round(r.top+scrollY)}`); });
  return document.documentElement.scrollWidth + "\n" + out.slice(0, 25).join("\n");
}));
await browser.close();
