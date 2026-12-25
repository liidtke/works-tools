import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.goto(BASE + "/service-requests/1"); await settle(page); await page.waitForTimeout(3500);
await page.click('.section-nav a[href="#attachments"]');
for (let i=0;i<12;i++){ console.log(await page.evaluate(()=>[scrollY, document.querySelector(".section-nav a[aria-current]").textContent, Math.round(document.getElementById("attachments").getBoundingClientRect().top)].join(" ")), ); await page.waitForTimeout(150);}
await page.click('.section-nav a[href="#items"]');
for (let i=0;i<12;i++){ console.log(await page.evaluate(()=>[scrollY, document.querySelector(".section-nav a[aria-current]").textContent, Math.round(document.getElementById("items").getBoundingClientRect().top)].join(" ")), ); await page.waitForTimeout(150);}
await browser.close();
