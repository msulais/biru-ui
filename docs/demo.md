# Component Showcase Demo (`src/demo/`)

The Biru UI interactive showcase mounted by `src/main.ts` organizes every UI primitive into a responsive, router-driven gallery with descriptions, live playgrounds, copy-to-clipboard implementation examples, and option tables.

## Architecture

- **`src/demo/app.ts` (`createDemoApp`, `demoPagePath`)** — Renders `.demo:shell` powered by `BrRouter`, `BrViews`, `BrView`, `BrLinkButton`, and `createMediaQuery`:
	- Desktop left `<aside data-demo="sidebar">` (visible at `>= 48rem`), grouping `BrLinkButton` navigation links by `DEMO_CATEGORIES` with active state tracked via `aria-current="page"`, theme switcher (`system` / `light` / `dark`), and animation toggle (`data-animation`).
	- Mobile sticky `<header data-demo="topbar">` (visible below `48rem`) whose menu button lazily opens a left `BrDrawer` containing independent navigation and footer controls backed by the same shared reactive `State` instances.
	- `<main data-demo="main">` hosting `BrViews` across clean URL routes (`/` and `/overview` for Overview, `/<page-id>` for every component page, plus a `*` 404 Not Found view) with automatic `document.title` updates (`<Page> · Biru UI`), rendering each page's playground, `Implementation Example` section, and options table.
	- Browser history mode (`BrRouter.Mode.Browser` with `import.meta.env.BASE_URL`, falling back to `Memory` when `syncUrl: false` or `window.location` is unavailable), `<main>` scroll-to-top on push navigation, and automatic `BrDrawer` dismissal via `createMediaQuery('(min-width: 48rem)')`.
- **`src/demo/demo.scss`** — Responsive layout (`flex` column below `48rem`, `16rem` + `1fr` CSS grid at `>= 48rem`), attribute selectors (`[data-demo]`, `[aria-current="page"]`, `[aria-pressed="true"]`), mini-router preview styling, formatted code blocks (`[data-demo="code-block"]`), and design-token styling.
- **`src/demo/helpers.ts`** — Reopen-safe `el()` wrapper (`manageChildren` + `renderChildren` + cleanup on `.remove()`), `codeTag()`, `codeBlock()`, `exampleSection()`, `controlField()`, `playground()`, `sectionBlock()`, and `optionsSection()`.
- **`src/demo/types.ts`** — `DemoCategory`, `DemoExampleDoc`, `DemoOptionDoc`, and `DemoPage` definitions (including `example?: string | DemoExampleDoc | DemoExampleDoc[]`).
- **`src/demo/pages/*.ts`** — 21 modular page definitions across 7 categories (`Overview`, `Typography`, `Actions`, `Form Controls`, `Overlays`, `Control Flow`, and `Routing`), including copy-pasteable TypeScript implementation examples and interactive playgrounds for `BrFragment`, `BrIf`, `BrFor`, and `BrRouter` / `BrView` / `BrViews`, aggregated in `src/demo/pages/index.ts`.

## Adding a New Component Page

1. Create `src/demo/pages/<component>.ts` exporting a `DemoPage` object:
	- Set `id`, `category`, `title`, optional `subtitle`, `icon` (from `src/enums/icons.enum.ts`), `description`, `example` (code string or `DemoExampleDoc` list rendered via `exampleSection()`), `options`, and `render(router?)`.
	- Build the live preview using `playground()` and `controlField()`, and clean up any overlays (`BrPopover`, `BrDialog`, `BrDrawer`) or isolated sub-routers inside the root component's `onRemove` hook.
2. Add the page to `createDemoPages()` in `src/demo/pages/index.ts`.
