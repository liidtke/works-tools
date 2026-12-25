import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + "/service-requests/1"); await settle(page); await page.waitForTimeout(3500);
await page.click('.section-nav a[href="#attachments"]');
for (let i=0;i<8;i++){ await page.waitForTimeout(250); console.log(await page.evaluate(()=>[Math.round(scrollY), Math.round(document.getElementById("attachments").getBoundingClientRect().top), getComputedStyle(document.documentElement).scrollPaddingTop, getComputedStyle(document.getElementById("attachments")).scrollMarginTop].join(" "))); }
await browser.close();
