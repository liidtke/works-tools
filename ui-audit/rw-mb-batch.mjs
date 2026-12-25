// node rw-mb-batch.mjs theme seg url1 url2 ... : phone screenshots + overflow + small tap targets
import { open, settle, BASE } from "./rw-lib.mjs";
const [theme, seg, ...urls] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
for (const u of urls) {
  const name = "mb" + u.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
  try {
    await page.goto(BASE + u); await settle(page);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(1500);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    const info = await page.evaluate(() => {
      const sw = document.documentElement.scrollWidth;
      const small = [...document.querySelectorAll("main a, main button, .page-content a, .page-content button, .page-content input, .page-content select")].filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.height < 36 && cs.visibility !== "hidden" && !e.closest("[hidden]") && e.type !== "hidden" && e.type !== "checkbox" && e.type !== "radio"; }).slice(0, 8).map(e => `${e.tagName}.${(e.className+"").slice(0,30)}:${Math.round(e.getBoundingClientRect().height)}:${(e.textContent||"").trim().slice(0,20)}`);
      const over = [...document.querySelectorAll(".page-content *")].filter(e => e.getBoundingClientRect().right > 392 && getComputedStyle(e).position !== "fixed").slice(0, 4).map(e => e.tagName + "." + (e.className+"").slice(0, 30));
      return { sw, small, over, url: location.pathname };
    });
    const n = Math.ceil(h / +seg);
    for (let i = 0; i < n; i++) await page.screenshot({ path: `out/rw/${name}-${i}.png`, fullPage: true, clip: { x: 0, y: i * +seg, width: 390, height: Math.min(+seg, h - i * +seg) } });
    console.log(name, `h=${h} segs=${n}`, JSON.stringify(info));
  } catch (e) { console.log(name, "ERR", e.message.slice(0, 100)); }
}
console.log(page.errs); await browser.close();
