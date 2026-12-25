import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/service-requests/1"); await settle(page);
for (const u of process.argv.slice(2)) { const r = await page.request.get(BASE + u, { headers: { "HX-Request": "true" } }); const t = await r.text(); console.log(u, r.status(), (t.match(/dialog-eyebrow[^<]*<|<h2[^>]*dialog[^<]*</g)||[]).slice(0,3), t.slice(0,0)); const m=t.match(/<dialog[\s\S]{0,700}/); if(m) console.log(m[0].replace(/\s+/g," ").slice(0,500)); }
await browser.close();
