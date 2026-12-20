# Interactive Demo App Authoring (Agent Reference)

Internal architecture and authoring guide for `src/demo/` (mounted by `src/main.ts`).

## Architecture

- **`src/demo/app.ts` (`createDemoApp`, `demoPagePath`)** — Renders `.demo:shell` using `Router`, `BrViews`, `BrView`, `BrInput`, `BrLinkButton`, and `createMediaQuery`:
  - Desktop left `<aside data-demo="sidebar">` (`>= 48rem`) and mobile `BrDrawer` share a `BrInput` search bar (`/` and `Ctrl+K` / `Cmd+K`) filtering across titles, descriptions, keywords, exports, options, methods, and constants.
  - Sidebar footer `Options` button lazily opens a `BrMenu` with nested `BrSubMenu` radio groups for Theme, Density, Direction, Language, and an Animations `BrMenuItemCheckBox`.
  - `<main data-demo="main">` hosts `BrViews` across `/` (Overview), `/<page-id>`, and `*` (404), updating `document.title` (`<Page> · Biru UI`).
  - `[data-demo="page-layout"]` pairs `<article data-demo="page">` with a sticky `<aside data-demo="toc">` (`>= 74rem`) tracked via `IntersectionObserver`.
  - Uses `Router.Mode.Browser` with `import.meta.env.BASE_URL` (falling back to `Memory` when `syncUrl: false` or `window.location` is unavailable).
- **`src/demo/demo.scss`** — Responsive grid layout, attribute selectors (`[data-demo]`, `[aria-current]`, `[aria-pressed]`), API cards, callouts, `<kbd>` chips, token grids, and code blocks.
- **`src/demo/helpers.ts`** — `el()` (wraps `BrElement` with `attrs` alias), `slugify()`, `kbd()`, `codeTag()`, `codeBlock()`, `exampleSection()`, `controlField()`, `playground()`, `sectionBlock()`, `optionsSection()`, `calloutBox()`, `apiSummaryCard()`, `guideSection()`, `methodsSection()`, `constantsSection()`, `accessibilitySection()`, and `relatedSection()`.
- **`src/demo/types.ts`** — `DemoPage`, `DemoCategory`, `DemoGuideSection`, `DemoCallout`, `DemoExampleDoc`, `DemoOptionDoc`, `DemoMethodDoc`, `DemoConstantGroup`, etc.
- **`src/demo/pages/*.ts`** — One file per documentation page, registered in `createDemoPages()` in `src/demo/pages/index.ts`.

## Adding or Updating a Demo Page

1. Create or edit `src/demo/pages/<page>.ts` exporting a `DemoPage` object (`id`, `category`, `title`, `subtitle`, `icon` from `src/enums/icons.enum.ts`, `keywords`, `description`, `api`, `example`, `guides`, `options`, `methods`, `constants`, `accessibility`, `related`, and `render(router?)`).
2. Build interactive previews using `playground()` and `controlField()`.
3. Each page view and `page.render(router)` mounts as a function child (`() => ...`), so top-level `State.effect()`, `.subscribe()`, and `State.onCleanup()` calls inside `render()` auto-dispose via `State.scope()` on route change. Clean up overlays (`BrPopover`, `BrDialog`, `BrDrawer`) or isolated sub-routers via `State.onCleanup()` or the root component's `onRemove` hook.
4. Register new pages in `createDemoPages()` (`src/demo/pages/index.ts`).
5. Verify with `bun run typecheck` and `bunx vitest run src/tests/demo.test.ts`.
