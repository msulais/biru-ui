# Component Showcase Demo (`src/demo/`)

The Biru UI interactive showcase mounted by `src/main.ts` organizes every component into a responsive, sidebar-driven gallery with descriptions, live playgrounds, and option tables.

## Architecture

- **`src/demo/app.ts` (`createDemoApp`)** — Renders `.demo:shell` containing:
	- Desktop left `<aside data-demo="sidebar">` (visible at `>= 48rem`), grouping navigation items by `DEMO_CATEGORIES` with active state tracked via `aria-current="page"`, theme switcher (`system` / `light` / `dark`), and animation toggle (`data-animation`).
	- Mobile sticky `<header data-demo="topbar">` (visible below `48rem`) whose menu button lazily opens a left `BrDrawer` containing independent navigation and footer controls backed by the same shared reactive `State` instances.
	- `<main data-demo="main">` outlet that tears down the previous page via `.remove()` on switch and renders each page's `<header>` (category badge, `H1` title, component badge, description), live content, `Options` table, and Previous/Next footer navigation.
	- URL hash routing (`#<page-id>`) and automatic `BrDrawer` closing when crossing the `48rem` breakpoint.
- **`src/demo/demo.scss`** — Responsive layout (`flex` column below `48rem`, `16rem` + `1fr` CSS grid at `>= 48rem`), attribute selectors (`[data-demo]`, `[aria-current="page"]`, `[aria-pressed="true"]`), and design-token styling.
- **`src/demo/helpers.ts`** — Reopen-safe `el()` wrapper (`manageChildren` + cleanup on `.remove()`), `codeTag()`, `controlField()`, `playground()`, `sectionBlock()`, and `optionsSection()`.
- **`src/demo/types.ts`** — `DemoCategory`, `DemoOptionDoc`, and `DemoPage` definitions.
- **`src/demo/pages/*.ts`** — Modular page definitions for `overview` and all 14 Biru UI components, aggregated in `src/demo/pages/index.ts`.

## Adding a New Component Page

1. Create `src/demo/pages/<component>.ts` exporting a `DemoPage` object:
	- Set `id`, `category`, `title`, optional `subtitle`, `icon` (from `src/enums/icons.enum.ts`), `description`, `options`, and `render()`.
	- Build the live preview using `playground()` and `controlField()`, and clean up any overlays (`BrPopover`, `BrDialog`, `BrDrawer`) inside the root component's `onRemove` hook.
2. Add the page to `createDemoPages()` in `src/demo/pages/index.ts`.
