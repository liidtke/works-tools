import { open, settle, BASE } from "./rw-lib.mjs";
const { browser, page } = await open({ w: "phone" });
await page.goto(BASE + "/accounts-receivable/receipts/create?installmentIds=Mg%3D%3D"); await settle(page); await page.waitForTimeout(1200);
console.log(await page.evaluate(()=>{
 const f=(s)=>[...document.querySelectorAll(s)].map(e=>{const c=getComputedStyle(e);const r=e.getBoundingClientRect();return `${e.tagName}.${e.className.toString().slice(0,50)} #${e.id} w=${Math.round(r.width)} pad=${c.padding} disp=${c.display} gtc=${c.gridTemplateColumns}`}).join("\n");
 return f(".installments-table tbody tr, .installments-table, .installments-table-wrap")+"\n--\n"+f("#paymentMethod")+"\n"+f("select[name=paymentMethod]")+"\n"+(document.querySelector("select[name=paymentMethod]").closest("form").innerHTML.length)+"\n"+[...document.querySelectorAll("select[name=paymentMethod]")].map(e=>{let o=[];for(let p=e.parentElement;p&&o.length<4;p=p.parentElement){const c=getComputedStyle(p);o.push(p.tagName+"."+p.className+" disp="+c.display+" gtc="+c.gridTemplateColumns)}return o.join("\n")}).join("\n")+"\n--\n"+f(".ap-attachments, [class*=ap-attach]");
}));
await browser.close();
