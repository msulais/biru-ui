# Style Compilation & Injection Pipeline (Agent Reference)

Internal mechanics for SCSS compilation (`scripts/build-styles.mjs`) and runtime `<style>` injection (`src/utils/styles.ts`).

## Rules

- **Never edit `*.css.ts` files directly.** They are generated from sibling `*.scss` sources.
- After editing any `*.scss` file under `src/components/`, run:
  ```bash
  bun run build:styles   # or: npm run build:styles
  bun run check:styles   # verifies no stale, missing, or orphaned *.css.ts files
  ```
- Keep component styles scoped under `.br:config` tokens (`src/components/config/config.scss`) and import `./<name>.css.ts` as a side-effect in `<name>.ts`.

## How `scripts/build-styles.mjs` Works

- Scans `src/components/` recursively for every `*.scss` file whose basename does **not** start with `_` (partials like `_input.scss`, `_density.scss` are skipped).
- Compiles each SCSS file via `sass` and emits a sibling `<name>.css.ts` that exports `css: string` and calls `injectStyle(id, css, { layer })`.
- **Layer assignment:**
  - `config.scss` → `layer: 'base'` (`BASE_COMPONENT_STYLES`)
  - All other component SCSS files → `layer: 'component'`
- **Style IDs:** `br:components:<basename>` (e.g. `br:components:button`).
- `--check` exits non-zero if any `.css.ts` is missing, stale, or orphaned (no matching `.scss`).

## How `injectStyle()` Orders Stylesheets

`injectStyle(id, css, { doc, layer })` (`src/utils/styles.ts`) inserts `<style data-br-style="<id>" data-br-style-layer="<layer>">` into `doc.head` (or `doc.documentElement`) with strict cascade order:

```text
[base layer styles] → [component layer styles] → [user <style> and <link rel="stylesheet">]
```

- Deduplicates per `Document` via a `WeakMap<Document, Map<string, string>>` and updates existing tags in place if `css` changed (HMR-safe).
- User stylesheets (any `<style>` without `data-br-style` or `<link rel="stylesheet">`) always come after library styles so user overrides win naturally without `!important`.
