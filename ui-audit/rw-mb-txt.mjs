import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: "phone", theme: "light" });
for (const u of process.argv.slice(2)) { const r = await page.goto(BASE + u); await settle(page); console.log(u, r.status(), page.url().replace(BASE, ""), (await page.title()), (await page.evaluate(() => document.body.innerText.slice(0, 120).replace(/\n/g, " | ")))); }
await browser.close();
