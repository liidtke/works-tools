import { open, settle, BASE } from "./rw-lib.mjs";
const theme = process.argv[2] || "light";
const { browser, page } = await open({ theme });
const cases = [
  ["persons", "/persons", "button:has-text('Criar Pessoa')"],
  ["persons-edit", "/persons", "tbody button:has-text('Editar')"],
  ["companies", "/companies", "button:has-text('Criar Empresa')"],
  ["bank", "/bank-accounts", "button:has-text('Criar Conta')"],
  ["pix", "/pix-accounts", "button:has-text('Criar Conta')"],
  ["dept", "/departments", "button:has-text('Criar Departamento')"],
  ["dept-users", "/departments", "tbody button:has-text('Usuários')"],
  ["users", "/users", "button:has-text('Criar Usuário')"],
  ["user-appr", "/users", "tbody button:has-text('Aprovações')"],
  ["orgs-users", "/organizations", "tbody button:has-text('Gerenciar')"],
  ["orgs-new", "/organizations", "button:has-text('Criar Organização')"],
  ["products", "/products", "button:has-text('Criar Produto')"],
  ["services", "/provided-services", "button:has-text('Criar Serviço')"],
  ["stock", "/inventory", "button:has-text('Criar Movimentação')"],
  ["apptypes", "/access/approval-types", "button:has-text('Criar Tipo')"],
  ["apptypes-appr", "/access/approval-types", "tbody button:has-text('Aprovadores')"],
  ["access-user", "/access/users/1", "button:has-text('Adicionar') >> nth=0"],
  ["access-default", "/access/users/1", "button:has-text('Acesso padrão')"],
];
for (const [name, url, sel] of cases) {
  try {
    await page.goto(BASE + url); await settle(page);
    await page.locator(sel).first().click({ timeout: 4000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `out/rw/dlg-${theme}-${name}.png`, clip: { x: 360, y: 40, width: 720, height: 820 } });
    console.log("ok", name);
  } catch (e) { console.log("FAIL", name, e.message.split("\n")[0]); }
}
await browser.close();
