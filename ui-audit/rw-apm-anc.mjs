import { open, settle, BASE } from "./rw-lib.mjs";
const [url, txt] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(3000);
console.log(await page.evaluate((txt) => { const h=[...document.querySelectorAll("main h2")].find(e=>e.textContent.includes(txt)); let e=h,o=[]; while(e&&e.tagName!=="MAIN"){o.push(e.tagName+"."+e.className);e=e.parentElement;} return o.join("\n"); }, txt));
await browser.close();
