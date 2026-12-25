import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + "/accounts-receivable/orders/4"); await settle(page); await page.waitForTimeout(2500);
await page.locator("#order-contract-panel button:has-text('Adicionar')").first().click(); await page.waitForTimeout(1200);
console.log(await page.evaluate(() => { const e=document.querySelector("#installments-0-number"); const out=[]; for (const sh of document.styleSheets){ try{ for (const r of sh.cssRules){ const walk=(rule)=>{ if(rule.cssRules && rule.type!==1){ for(const x of rule.cssRules) walk(x);} else if(rule.selectorText && e.matches(rule.selectorText) && /height/.test(rule.cssText)) out.push((sh.href||"").split("/").pop()+": "+rule.cssText.slice(0,160)); }; walk(r);} }catch(x){} } return out.join("\n"); }));
await browser.close();
