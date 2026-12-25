import { open, settle, BASE } from "./rw-lib.mjs";
const theme = process.argv[2] || "light";
const only = process.argv[3];
const { browser, page } = await open({ w: "phone", theme });
const c = (t) => `.document-list-item button:has-text('${t}')`;
const cases = [
  ["persons", "/persons", "button:has-text('Criar Pessoa')"],
  ["persons-edit", "/persons", c("Editar")],
  ["companies", "/companies", "button:has-text('Criar Empresa')"],
  ["bank", "/bank-accounts", "button:has-text('Criar Conta')"],
  ["pix", "/pix-accounts", "button:has-text('Criar Conta')"],
  ["dept", "/departments", "button:has-text('Criar Departamento')"],
  ["dept-users", "/departments", c("Usuários")],
  ["users", "/users", "button:has-text('Criar Usuário')"],
  ["users-edit", "/users", c("Editar")],
  ["user-appr", "/users", c("Aprovações")],
  ["orgs-users", "/organizations", c("Gerenciar")],
  ["orgs-new", "/organizations", "button:has-text('Criar Organização')"],
  ["products", "/products", "button:has-text('Criar Produto')"],
  ["products-edit", "/products", c("Editar")],
  ["services", "/provided-services", "button:has-text('Criar Serviço')"],
  ["teams-new", "/teams", "button:has-text('Criar Equipe')"],
  ["stock", "/inventory", "button:has-text('Criar Movimentação')"],
  ["apptypes", "/access/approval-types", "button:has-text('Criar Tipo')"],
  ["apptypes-appr", "/access/approval-types", c("Aprovadores")],
  ["access-default", "/access/users/1", "button:has-text('Acesso padrão')"],
];
for (const [name, url, sel] of cases) {
  if (only && !only.split(",").includes(name)) continue;
  try {
    await page.goto(BASE + url); await settle(page);
    await page.locator(sel).first().click({ timeout: 4000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `out/rw/mbd-${theme}-${name}.png` });
    const info = await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (!d) return "no dialog"; const r = d.getBoundingClientRect(); return `dlg x=${Math.round(r.left)} w=${Math.round(r.width)} h=${Math.round(r.height)} sw=${document.documentElement.scrollWidth}`; });
    console.log("ok", name, info);
  } catch (e) { console.log("ERR", name, e.message.slice(0, 80)); }
}
await browser.close();
