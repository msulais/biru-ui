# Interactive Documentation & Showcase (`src/demo/`)

The Biru UI interactive documentation site mounted by `src/main.ts` covers setup, reactivity (`State`), component lifecycle (`BrComponent`), theming tokens, and every UI/control-flow/routing primitive in a responsive, router-driven portal with live playgrounds, API summaries, guides, option/method/constant/keyboard tables, sidebar search, and an On-This-Page table of contents.

## Architecture

- **`src/demo/app.ts` (`createDemoApp`, `demoPagePath`)** — Renders `.demo:shell` powered by `Router`, `BrViews`, `BrView`, `BrInput`, `BrLinkButton`, and `createMediaQuery`:
	- Desktop left `<aside data-demo="sidebar">` (visible at `>= 48rem`) and mobile `BrDrawer` both embed a shared `BrInput` search bar (`Search docs... (/)`, keyboard shortcuts `/` and `Ctrl+K` / `Cmd+K`) that reactively filters pages across titles, descriptions, keywords, exports, options, methods, and constants, showing an empty-state reset button when zero results match.
	- Sidebar navigation groups `BrLinkButton` links by `DEMO_CATEGORIES` with active state tracked via `aria-current="page"` and `BrLinkButton.Variant.Tonal`. The compact sidebar footer exposes a single `Options` button that lazily opens a `BrMenu` with nested `BrSubMenu` radio groups for Theme (`system` / `light` / `dark`), Density (`auto` / `compact` / `comfortable`), Direction (`auto` / `ltr` / `rtl`), and Language, plus a `BrMenuItemCheckBox` for Animations (`br:animation`).
	- Mobile sticky `<header data-demo="topbar">` (visible below `48rem`) whose menu button lazily opens a left `BrDrawer` containing synced search, navigation, and footer controls.
	- `<main data-demo="main">` hosts `BrViews` across clean URL routes (`/` and `/overview` for Overview, `/<page-id>` for all 27 additional doc pages, plus a `*` 404 Not Found view) with automatic `document.title` updates (`<Page> · Biru UI`).
	- `[data-demo="page-layout"]` pairs each page `<article data-demo="page">` with a sticky right `<aside data-demo="toc">` (`On this page`, visible at `>= 74rem`) tracking section visibility with `IntersectionObserver`, `aria-current="location"`, and `BrButton.Variant.Tonal`.
	- Browser history mode (`Router.Mode.Browser` with `import.meta.env.BASE_URL`, falling back to `Memory` when `syncUrl: false` or `window.location` is unavailable), `<main>` scroll-to-top on push navigation, and automatic `BrDrawer` dismissal via `createMediaQuery('(min-width: 48rem)')`.
- **`src/demo/demo.scss`** — Responsive two- and three-column grid layout (`flex` column below `48rem`, `16rem` + `1fr` at `>= 48rem`, sticky `13rem` TOC rail at `>= 74rem`), attribute selectors (`[data-demo]`, `[aria-current="page"]`, `[aria-current="location"]`, `[aria-pressed="true"]`), API cards, callouts, `<kbd>` chips, token swatch/shadow/motion grids, and formatted code blocks.
- **`src/demo/helpers.ts`** — `el()` wrapper delegating to `BrElement` (with `attrs` alias for `attributes`), `slugify()`, `kbd()`, `codeTag()`, `codeBlock()`, `exampleSection()`, `controlField()`, `playground()`, `sectionBlock()`, `optionsSection()`, `calloutBox()`, `apiSummaryCard()`, `guideSection()`, `methodsSection()`, `constantsSection()`, `accessibilitySection()`, and `relatedSection()`.
- **`src/demo/types.ts`** — `DemoCategory`, `DemoOptionDoc`, `DemoOptionGroup`, `DemoExampleDoc`, `DemoApiSummary`, `DemoCallout`, `DemoGuideSection`, `DemoMethodDoc`, `DemoConstantGroup`, `DemoKeyboardDoc`, `DemoAccessibilityDoc`, `DemoTocEntry`, and `DemoPage`.
- **`src/demo/pages/*.ts`** — Modular documentation pages across 11 categories (`Overview`, `Foundations`, `Layout`, `Typography`, `Actions`, `Form Controls`, `Overlays`, `Feedback`, `Media`, `Control Flow`, and `Routing`), covering `Overview`, `Getting Started`, `Reactivity` (`State`), `Component Base` (`BrComponent`), `Element` (`BrElement`), `Scoped Defaults` (`BrDefault`), `Context Provider` (`BrContext`), `Config` (`BrConfig`), `Theming & Tokens`, and all UI, control-flow, and routing primitives, aggregated in `src/demo/pages/index.ts`.

## Keeping the Demo Up to Date

Always update `src/demo/` whenever a new component is added or an existing component's API, behavior, or styling changes so the interactive documentation stays in sync with the library.

## Adding a New Documentation Page

1. Create `src/demo/pages/<page>.ts` exporting a `DemoPage` object:
	- Set `id`, `category`, `title`, optional `subtitle`, `icon` (from `src/enums/icons.enum.ts`), `keywords`, `description`, `api`, `example`, `guides`, `options` (and optional `optionGroups`, `inheritsArgs`), `methods`, `constants`, `accessibility`, `related`, and `render(router?)`.
	- Build the live preview using `playground()` and `controlField()`, and clean up any overlays (`BrPopover`, `BrDialog`, `BrDrawer`), manual `State.effect()` handles, or isolated sub-routers inside the root component's `onRemove` hook.
2. Add the page to `createDemoPages()` in `src/demo/pages/index.ts`.
