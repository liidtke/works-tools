# 04 Inventory

Every page of the main app and the accounting UI, and which shared components or hand-built equivalents it uses. Generated from the F# sources (`~/Projects/works-tools/ui-audit/inventory.mjs`) and cross-checked with the crawl.

Legend:

- **✓** the page uses the shared component for this job.
- **✎** the page builds it by hand (raw markup or a private helper).
- **✓ ✎** both. For **Table** this is the expected state today: `LoadMore.withTable` wraps a hand-written `table`, because no table component exists.
- Empty: the page doesn't need it.

Columns and what counts as shared:

| Column | Shared | Hand-built |
| --- | --- | --- |
| Wrapper | `PageChrome.modern` | `section_container` |
| Header | `PageChrome.masthead` / `mastheadWithStatus` | `h1`-`h3.heading` or a flex row with a heading |
| Search | `Inputs.searchInput` | raw `input type=search` |
| Table | `LoadMore.withTable` / `ListCards.withTable` | raw `table.table` |
| Cards | `ListCards.card` | raw `div.card` |
| Dialog | `ActionModal.*` | raw `dialog` or a private `dialog` helper |
| Select | `Combobox.*` | native `select.select` |
| Section card, Details, Timeline, Wizard | (no component exists) | `record-section`, `details-grid`/`record-fields`, `record-steps`, `ap-wizard-*` |
| Area nav | `Shared.Nav.inner` / `Menus.segmentNav` | `role=tab` tabs or inline scripts |
| Feedback | `Toasts.*` / `Alerts.*` | — |

## Matrix

{{MATRIX}}

## Crawl coverage

The crawl visited 55 page routes and took 269 screenshots: one full-page capture per route and width, plus these states:

| State | What the script does | Captured on |
| --- | --- | --- |
| `add-dialog` | Clicks the first `main button[onclick*=showModal]` | 23 pages |
| `edit-dialog` | Clicks the first row "Editar" that loads with `hx-get` | 8 pages |
| `dropdown` | Opens the first `main [aria-haspopup=menu]` | 1 page (`/accounts-payable` "Importar") |
| `combobox` | Focuses the first combobox in `main` | 9 pages |
| `search-empty` | Types a term with no results into the toolbar search | 23 pages |
| `tabs` | Clicks each `role=tab` | 4 pages |
| `wizard-*` | Clicks "Continuar" on an empty step, then reveals each step panel | 4 pages (3 wizard implementations) |
| shell | Theme menu, user menu, organization dialog, collapsed sidebar | home |

Routes not captured, and why:

| Route | Reason |
| --- | --- |
| `/accounts-payable/payments/{id}` | Organization `DEFAULT` has no payments |
| `/service-requests/{id}`, `/service-requests/create/{category}` | `DEFAULT` has no request categories or requests |
| `/request-categories/{id}/edit` | `DEFAULT` has no request categories |
| `/accounts-payable/payments/{id}/bank-files/{fileId}`, `/accounts-payable/source` | File downloads |
| `/organizations/partials/select`, `/dev/combobox/partials/fruits`, `/accounts-payable/payments/configuration/partials/approvals` | Fragments, not pages (the organization dialog is captured as a shell state) |
| `/test` | Development test endpoint |

`edit-dialog` doesn't apply on `/teams` (its "Editar" opens `/teams/{id}`) or on `/document-categories/{id}?show=1` (details mode hides the row actions).

## Observations

- **Every page uses the masthead and the `modern` wrapper**, except the accounting setup tabs, which add their own `h2`/flex header inside the tab body.
- **No page uses a shared component for section cards, details grids, timelines or wizards**, because none exists. These are the largest sources of copied markup.
- **Native selects and comboboxes are split almost evenly** (28 files with native selects, 23 with comboboxes), with no rule for which to use.
- **Search exists on 22 pages**, all through `Inputs.searchInput`. The pattern is the most consistent in the app.
- Dialogs: 25 page files use `ActionModal`. Four page files build their own: `AccountsReceivable/Orders/Details.fs` and the accounting `Catalog.fs`, `Nodes.fs` and `SubAccounts.fs` (private `dialog` helpers). Two shared helpers outside the matrix do the same: `AccountsPayable/Shared.fs` (approval history, used by AP, payments and orders) and `FileAttachments.fs` (file preview).
