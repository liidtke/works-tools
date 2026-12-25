// node rw-apm-tree.mjs url selector : ancestors' + children geometry
import { open, settle, BASE } from "./rw-lib.mjs";
const [url,sel,theme="light"] = process.argv.slice(2);
const { browser, page } = await open({ w: "phone", theme });
await page.goto(BASE + url); await settle(page); await page.waitForTimeout(3500);
console.log(await page.evaluate((sel) => {
  const f=document.querySelector(sel); const out=[]; const fmt=(e,i)=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e); return " ".repeat(i)+`${e.tagName}.${e.className} id=${e.id} x=${Math.round(r.left)} w=${Math.round(r.width)} pad=${cs.paddingLeft}/${cs.paddingRight} mar=${cs.marginLeft}/${cs.marginRight}`};
  let e=f, chain=[]; while(e&&e!==document.body){chain.unshift(e);e=e.parentElement;}
  chain.slice(-6).forEach((x,i)=>out.push(fmt(x,i)));
  [...f.children].forEach(c=>out.push(fmt(c,8)));
  return out.join("\n");
}, sel));
await browser.close();
