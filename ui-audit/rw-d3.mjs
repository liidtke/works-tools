import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({});
await page.setViewportSize({ width: 1100, height: 800 });
await page.goto(BASE + "/accounts-receivable/orders"); await settle(page); await page.waitForTimeout(600);
console.log(await page.evaluate(() => { const td = document.querySelector("td.action-cell"); return td.outerHTML.slice(0, 700) + "\n" + [...td.querySelectorAll("*")].slice(0, 6).map(e => `${e.tagName}.${e.className.toString().slice(0,40)} top=${Math.round(e.getBoundingClientRect().top)} w=${Math.round(e.getBoundingClientRect().width)} disp=${getComputedStyle(e).display} dir=${getComputedStyle(e).flexDirection} wrap=${getComputedStyle(e).flexWrap}`).join("\n"); }));
await browser.close();
