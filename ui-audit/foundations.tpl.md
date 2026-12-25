# 01 Foundations

Foundations are the values every component is built from. They live in two files:

- `Works/wwwroot/styles.css` `:root` (lines 1-125): the light theme and the theme-independent values.
- `Works/wwwroot/theme.css` `html.dark` (lines 35-122): dark overrides. `theme.js` adds the `dark` class to `<html>` when the user picks "Escuro", or picks "Sistema" while the OS is dark.

basecoat reads the shadcn-style aliases (`--background`, `--primary`, `--border`, ...). Those aliases point at the `--c-*` palette, so **the `--c-*` palette is the source of truth**. Change a color there, never in an alias or a component rule.

![Foundations section of the showcase](screenshots/showcase-foundations-desktop.png)

## Color

### Rules

- Text uses `--c-foreground`. Secondary text uses `--c-muted`. Never use a lighter custom gray for text.
- Page background is `--c-surface`. Cards, panels, dialogs and popovers are `--c-above`. Inputs are `--c-input-bg`.
- `--ink` (`--primary`) is the brand color. Use it for the one primary button per region, links and the active navigation marker. Hover is `--ink-hover`.
- Status colors (`--c-success`, `--c-info`, `--c-warning`, `--c-error`) are for status text, badges and alerts only.
- `--c-debit` and `--c-credit` color amounts and the D/C marker in accounting entries. They carry no good/bad meaning, so don't use `--c-error`/`--c-success` there.
- Area accents (`--job-*`) mark the area of the page through `data-job` on the masthead (set from the kicker by `PageChrome.masthead`) and the sidebar icon colors. Don't use them for text or status.
- Decorative lines (card, panel, table, divider) use `--border` (= `--c-shadow`). Form control borders use `--c-control-border`, which meets 3:1 (see the contrast note below).

### Contrast

Ratios computed from the token values (WCAG 2.1 relative luminance). Text needs 4.5:1 (SC 1.4.3). Borders of controls and focus indicators need 3:1 against the adjacent color (SC 1.4.11).

{{CONTRAST}}

What failed in the baseline audit, and what changed:

- **`--c-warning` text on cards, light theme, was 3.94:1.** Darkened from `#a87412` to `#8a5f0c` (5.47:1).
- **Control borders were 1.36:1.** Input, select, combobox, checkbox and textarea borders used `--c-shadow`, so the border was the only cue to where the control is (SC 1.4.11). New token `--c-control-border` (`#948572` light, `#857568` dark) gives 3.48:1 and 3.93:1 against `--c-input-bg`. It applies to the **resting state only** (`styles.css`, "Control borders" at the end of the file), so basecoat's focus ring and invalid (`aria-invalid`) borders keep winning.
- **Decorative borders stay light on purpose.** Card, panel, table and divider lines still use `--border` (`--c-shadow`, 1.26-1.46:1). They don't carry meaning that isn't also in the layout, so SC 1.4.11 doesn't apply. Don't use `--border` for anything a user has to find to operate.
- **Debit and credit colors** were inline hex (`#c2410c`, `#0f766e`) that failed in dark mode (2.83:1 and 2.68:1). They are tokens now: `--c-debit` and `--c-credit` (light keeps the same hues; dark `#f0a07a` / `#5fd3c4`, 7.01:1 and 8.12:1), also used by `site.js` for the D/C toggle.
- Disabled button text (2.54:1) is exempt from SC 1.4.3. It's listed so nobody copies it for normal text.

The dark theme passes every text pair.

## Tokens

"Uses" counts `var(--token)` references in the custom CSS and F# views. "read by basecoat/Tailwind" means the token is consumed by the vendor CSS even when our own files don't reference it. "deprecated" marks the legacy component tokens from the pre-basecoat theme: keep them until the rules that read them are removed, and don't use them in new CSS.

{{TOKENS}}

### Component-scoped variables

These are set inside component rules rather than `:root`, and are part of each component's API: `--content-max` and `--content-gutter` (`.app-layout`), `--rail`, `--sidebar-width`, `--sidebar-width-icon`, `--sidebar-duration`, `--sidebar-easing`, `--sidebar-bg/fg/muted/line/active-bg` (sidebar.css), `--job` (masthead accent), `--glyph` (home tiles), `--attention` (alerts), and `--paper`, `--raised`, `--line`, `--text`, `--on-photo` (login.css).

### Problems in the token files

- `html.dark` declares `--foreground`, `--border`, `--muted`, `--primary-foreground` and `--muted-foreground` twice. `--muted` gets `#3a322c` and then `var(--c-highlight)` (the same value today, but the second one wins if `--c-highlight` changes).
- `--font-main` and `--font-mono` are unused. The body font comes from `--default-font-family` (Tailwind's variable), which `:root` overrides with a different fallback list (`Noto Sans, Lato, Roboto`).
- `--c-selection`, `--c-selection-bg` and `--c-info` are defined and themed but unused.
- `--sm`, `--md` and `--lg` are unused; CSS custom properties can't be used in media queries anyway.
- 56 distinct hex colors appear in the custom CSS, outside the token blocks. Most are tints of the palette written out by hand.

## Typography

One family, **Noto Sans**, from Google Fonts (`Layouts.fs` `wordmarkFonts`, which also loads DM Sans and Source Sans 3). DM Sans is only used for the `DIA30` wordmark and the login page. Source Sans 3 is loaded but never used.

Computed sizes on a list page (`/users`, desktop):

| Role | Element | Size / weight | Notes |
| --- | --- | --- | --- |
| Page title | `.modern-mast h1` | 28px / 680, -0.98px tracking | One per page |
| Kicker | `.modern-kicker` | 11.5px / 700, uppercase, 0.92px tracking, `--c-muted` | Area name above the title |
| Page description | `.modern-mast-text > p` | 14px / 400, `--c-muted` | |
| Section title | `main h2` (card headers) | 6 sizes in use: 12, 12.8, 13.1, 14, 15.2, 16px; weights 400, 500, 700 | 14px / 500 on 20 pages is the most common. |
| Body (document) | `body` | 16px / 400, 24px line height | Hardly visible: content sets smaller sizes |
| Table header | `table th` | 10.9px / 700, uppercase | Smallest text in the app |
| Table cell | `table td` | 13px / 500 | |
| Button, input | `.btn`, `input` | 12px / 500 and 400 | |
| Sidebar link | `#left-sidebar a` | 14px / 500 | Larger than the content it leads to |
| Footer | `.app-footer` | 12px | |
| Legacy scale | `--size-sm/base/lg/xl` | 10 / 12 / 14 / 16px | Deprecated, used by 13 old rules |

Rules:

- Use `h1` once per page, through the masthead. Inside cards, use `h2` for card titles and `h3` for groups within a card.
- Minimum text size is 12px. The 10.9px uppercase table header is below it: raise it to 12px.
- Inputs on mobile should be 16px. iOS Safari zooms the page when an input below 16px gets focus.
- Use `tabular-nums` for money and counts in tables and stats.
- `h3.heading.heading-md` and `Headers.pageTitle` (divider-header style) are the previous heading system. Don't use them in new pages.

## Radius and shadow

basecoat's lyra theme is square. Works sets `--border-radius: 3px`, but what renders (computed styles on 55 pages) is:

| Element | Rendered radius |
| --- | --- |
| `.card`, `.modern-panel`, `.badge` | 0 |
| `input` | 3px (text inputs), 0 (inputs inside composite controls) |
| `label` | 0, and 10px on 1 page (chip-style labels) |

- **Radius:** the system is square. Use `0` for boxes and `var(--border-radius)` (3px) only for form controls, `999px` only for pills (progress bar). The custom CSS uses 15 different radius values today: `0`, `0px`, `0rem`, `1px`, `3px`, `4px`, `.4rem`, `.5rem`, `.7rem`, `.8rem`, `.95rem`, `999px`, `var(--radius)`, `var(--border-radius)` and `calc(var(--radius) - 4px)`. One Tailwind utility (`rounded-t-md`, 6px) appears in the views.
- **Shadow:** cards render `0 1px 2px rgba(0,0,0,.04)` on every page. That value is hard-coded in `modern.css` (lines 345 and 417); `--shadow-panel` (`.08`) is not used by any rule. Use `--shadow-panel` for cards and panels at rest and `--shadow-popup` for menus, popovers and dialogs. Don't add a shadow on hover; change the border or background instead.
- **Borders:** 1px solid. Four border tokens are in use for the same visual line (`--basic-border` 18 rules, `--divider-color` 5, `--border` 3, `--tbl-border-default` 3). They all resolve to `#e4d8c8`; use `--border`.

## Spacing

There is no spacing token of our own. Spacing comes from three sources:

1. **Tailwind utilities in F# views (4 px scale).** Counted in `class'` strings:

{{SPACING}}

2. **Custom CSS rules.** 51 distinct `padding` values and 45 distinct `gap` values, mixing `px`, `rem` and `em` (for example `0.45rem 1rem`, `1.15rem`, `.6rem .75rem`).
3. **Legacy tokens** `--gap-1..4` (4/8/12/16 px), also redefined as `.gap-1..4` classes in `styles.css` lines 131-150. Those classes have the same values as Tailwind's, so they are harmless, but they are duplicates.

Rules for new work:

- Use the Tailwind scale: `1` (4px) inside a control, `2` (8px) between related controls, `4` (16px) between fields and between cards, `6` (24px) between page sections.
- Use `gap` on a flex or grid parent instead of margins on children. `mt-2`/`mt-4` on single elements are the main source of uneven spacing.
- Card inner padding comes from basecoat (`.card` with `data-size="sm"` is the standard). Don't override it per page.

## Breakpoints

Tailwind defaults are `sm` 640px, `md` 768px and `lg` 1024px. The app's main switches all happen at **768px**: tables become cards (`modern.css` line 250, `.list-with-cards`), and the left sidebar becomes an overlay (`sidebar.css` line 434, `max-width: 767px`).

The custom CSS also uses 640, 680, 720, 800 and 900px. Use 768px (`md`) for layout switches and 640px (`sm`) only for small adjustments inside a component.

## Icons

Lucide-style 24×24 stroke icons.

- **Preferred:** `img (class' = "icon", src = "/static/icons/<name>.svg", alt = "")` from `Works/wwwroot/icons` (39 files). Use 31 times.
- **Also in use:** 15 inline `<svg>` strings (Alerts, AccessDenied, Menus check mark, Combobox chevron, Common.loadingField, AP Create info icon).
- Inline SVG follows `currentColor`, so it adapts to dark mode. `img` icons don't: dark mode inverts some of them with `filter: invert(1)` (`theme.css` line 24), and the others stay dark on dark.
- Icon-only buttons need `aria-label` (and `title` for a tooltip). `Button.removeIcon` is the reference.
- Decorative icons get `alt = ""` or `aria-hidden="true"`. `Selects.selectInput` uses `alt="Chevron down"`, which a screen reader reads aloud.
