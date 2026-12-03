# Biru UI

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![JSR: @biru/biru-ui (Coming Soon)](https://img.shields.io/badge/JSR-%40biru%2Fbiru--ui%20(coming%20soon)-f7df1e)

Biru UI is a lightweight, zero-VDOM reactive UI library built with vanilla TypeScript, native DOM APIs, fine-grained `State` signals, and SCSS design tokens.

> **Package Status:** Biru UI is currently developed directly in this repository and will be published to [JSR](https://jsr.io/) as **`@biru/biru-ui`** once package entrypoints and exports are finalized.

## Features

- **Fine-grained reactivity (`State`)**: Minimal `State<T>` containers with `State.batch()`, auto-tracked `State.effect()`, and lazily activated derived states (`State.computed()`).
- **Lazy DOM lifecycle (`BrComponent`)**: `BrComponent` and `BrElement` defer DOM allocation until `.element()` or `.nodes()` is called, support reactive inline `style` bindings and declarative `events` maps, and clean up listeners and subscriptions automatically on `.remove()`.
- **Zero-wrapper control flow & routing**: `BrFragment`, `BrIf`, `BrFor`, `Router`, `BrView`, `BrViews`, and `createMediaQuery` reconcile DOM ranges between `Comment` markers while keeping CSS structural selectors intact.
- **Scoped defaults (`<Component>.Default`)**: Stylable components expose comment-anchored `.Default` providers (`BrButton.Default`, `BrInput.Default`, `BrHeading.Default`, etc.) that propagate static or reactive default options down a subtree without wrapper DOM elements.
- **Native web platform primitives**: Built directly on the Popover API (`BrPopover`), modal `<dialog>` (`BrDialog`, `BrDrawer`), `field-sizing: content` (`BrMultiLineInput`), History API (`Router`), and standard `aria-*` states.
- **Theming & design tokens**: Root-level `br:theme="system | light | dark"` and `br:animation="system | on | off"` attributes driving `:root` CSS variables and TypeScript token constants (`src/enums/css-variables.ts`).
- **Zero runtime dependencies**: Pure TypeScript and browser standards.

## Component Catalog

- **Foundations**: `BrComponent`, `BrElement`, `BrDefault` (`<Component>.Default`)
- **Control Flow**: `BrFragment`, `BrIf`, `BrFor`
- **Layout & Typography**: `BrCard`, `BrHeading`, `BrIcon`
- **Actions**: `BrButton`, `BrLink`, `BrLinkButton`, `BrToggleButton`
- **Form Controls**: `BrCheckBox`, `BrRadioButton`, `BrSwitch`, `BrSlider`, `BrInput`, `BrMultiLineInput`, `BrComboBox` (`BrComboBoxItem`, `BrComboBoxGroup`), `BrColorPickerView`, `BrDatePickerView`, `BrDateInput`, `BrTimeInput`
- **Overlays & Pickers**: `BrPopover`, `BrTooltip`, `BrMenu` (`BrSubMenu`, `BrMenuItem*`), `BrColorPicker`, `BrDatePicker`, `BrTimePicker`, `BrDialog`, `BrDrawer`
- **Feedback**: `BrCircularProgressIndicator`, `BrLinearProgressIndicator`
- **Media**: `BrImage`, `BrVideo`
- **Routing**: `Router`, `BrView`, `BrViews`, `createMediaQuery`

## Installation

### Local Development

Clone the repository and run the interactive documentation and component showcase locally with [Bun](https://bun.sh/):

```bash
git clone https://github.com/msulais/biru-ui.git
cd biru-ui
bun install
bun run dev
```

### Upcoming JSR Release

*Planned — once `@biru/biru-ui` is published to JSR, you will be able to install it with:*

```bash
# Deno
deno add jsr:@biru/biru-ui

# Bun
bunx jsr add @biru/biru-ui

# npm / Node
npx jsr add @biru/biru-ui
```

## Quick Start

Configure theme and motion preference attributes on `<html>`:

```html
<!doctype html>
<html lang="en" br:theme="system" br:animation="system">
	<head>
		<meta charset="UTF-8" />
		<title>Biru UI</title>
	</head>
	<body>
		<div id="app"></div>
		<script type="module" src="/src/main.ts"></script>
	</body>
</html>
```

Import everything from the single entrypoint (`src/index.ts`, or `import { State, BrButton } from '@biru/biru-ui'` once published to JSR) — it automatically loads the global design tokens and base stylesheets:

```ts
import { State, BrButton } from './index'

function main(): void {
	const root = document.querySelector('#app') ?? document.body
	const count = new State(0)
	const label = State.computed(() => `Count: ${count.value}`)

	const btn = new BrButton({
		variant: [BrButton.Variant.Filled],
		size: BrButton.Size.Medium,
		style: {
			'font-size': State.computed(() => `${Math.max(14, 14 + count.value)}px`),
		},
		events: {
			click: () => {
				count.set(v => v + 1)
			},
		},
	}, [label])

	root.append(btn.element())
}

main()
```

## Scripts

```bash
# Install dependencies
bun install

# Start the Vite dev server (interactive docs & showcase)
bun run dev

# Compile SCSS sources into TypeScript style modules (*.css.ts)
bun run build:styles

# Verify generated *.css.ts modules match their SCSS sources
bun run check:styles

# Type-check without emitting files
bun run typecheck

# Run unit tests (Vitest) and browser E2E tests (Playwright)
bun run test

# Type-check and build for production
bun run build

# Preview the production build
bun run preview
```

## Documentation

- [Reactivity (`State`)](docs/state.md) — Reactive containers, `State.batch()`, `State.effect()`, and lazy `State.computed()`.
- [Routing (`Router`, `BrView`, `BrViews`, `createMediaQuery`)](docs/router.md) — History adapters (`browser`, `hash`, `memory`), shorthand & boolean query matching, additive/exclusive views, and `BrLink` SPA integration.
- [Components](docs/components.md) — Lazy DOM lifecycle (`BrComponent`, `BrElement`), scoped defaults (`BrDefault`), control flow (`BrFragment`, `BrIf`, `BrFor`), layout & typography (`BrCard`, `BrHeading`, `BrIcon`), actions (`BrButton`, `BrLink`, `BrLinkButton`, `BrToggleButton`), form controls (`BrCheckBox`, `BrRadioButton`, `BrSwitch`, `BrSlider`, `BrInput`, `BrMultiLineInput`, `BrComboBox`, `BrColorPickerView`, `BrDatePickerView`, `BrDateInput`, `BrTimeInput`), overlays & pickers (`BrPopover`, `BrTooltip`, `BrMenu`, `BrColorPicker`, `BrDatePicker`, `BrTimePicker`, `BrDialog`, `BrDrawer`), feedback (`BrCircularProgressIndicator`, `BrLinearProgressIndicator`), and media (`BrImage`, `BrVideo`).
- [Theming & CSS Variables](docs/theming.md) — Global `:root` design tokens, TypeScript constants ([`src/enums/css-variables.ts`](src/enums/css-variables.ts)), `br:theme`, and `br:animation` attributes.
- [Interactive Documentation & Showcase](docs/demo.md) — Interactive docs site (`src/demo/`) with Getting Started, Reactivity (`State`), `BrComponent`, Theming visualizers, searchable sidebar, On-This-Page TOC, live component playgrounds, and API references.

## Contributing

Issues and pull requests are welcome on [GitHub](https://github.com/msulais/biru-ui). Before opening a pull request, please run `bun run typecheck` and `bun run test` to verify your changes.

## License

MIT © 2026 Muhammad Sulais — see [LICENSE](LICENSE) for details.
