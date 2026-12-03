# Biru UI

Biru UI is a lightweight, zero-VDOM reactive UI library built with vanilla TypeScript, native DOM APIs, and SCSS design tokens.

## Features

- **Fine-grained reactivity (`State`)**: Minimal reactive containers with `State.batch()`, auto-tracked `State.effect()`, and lazily activated derived states (`State.computed()`).
- **Lazy DOM lifecycle (`BrComponent`)**: Components instantiate DOM nodes on demand via `.element()`, support reactive inline `style` bindings and declarative `events` maps, and clean up listeners and subscriptions on `.remove()`.
- **Scoped Defaults (`<Component>.Default`)**: Every stylable component exposes a comment-anchored `.Default` provider (`BrButton.Default`, `BrInput.Default`, `BrHeading.Default`, etc.) that propagates static or reactive default options down its subtree without wrapper DOM elements.
- **Design Tokens & Component Styles**: Global `:root` CSS variables for themes and motion preferences alongside TypeScript token constants (`src/enums/css-variables.ts`) and modular component `.scss` stylesheets.
- **Zero runtime dependencies**: Pure TypeScript and browser standards.

## Getting Started

```bash
# Install dependencies
bun install

# Start the Vite dev server
bun run dev

# Run tests
bun run test

# Type-check and build for production
bun run build

# Preview the production build
bun run preview
```

## Quick Start

```ts
import './styles/variables.scss'
import { BrButton } from './components/button'
import { State } from './utils/state'

function main(): void {
	const root = document.querySelector('#app') ?? document.body
	const count = new State(0)
	const label = State.computed(() => `Count: ${count.value}`)

	const btn = new BrButton({
		style: {
			'font-size': State.computed(() => Math.max(14, count.value) + 'px')
		},
		variant: [BrButton.Variant.Colored],
		size: BrButton.Size.Small,
		events: {
			click: () => count.set(v => v + 1),
		}
	}, [
		label
	])

	const heading = document.createElement('h1')
	count.subscribe(v => {
		heading.textContent = `Clicks: ${v}`
	}, true)

	root.append(btn.element(), heading)
}

main()
```

## Documentation

- [Reactivity (`State`)](docs/state.md) — Reactive containers, `State.batch()`, `State.effect()`, and lazy `State.computed()`.
- [Routing (`BrRouter`, `BrView`, `BrViews`, `createMediaQuery`)](docs/router.md) — History adapters (`browser`, `hash`, `memory`), shorthand & boolean query matching, additive/exclusive views, and `BrLink` SPA integration.
- [Components (`BrComponent`, `BrElement`, `BrFragment`, `BrIf`, `BrFor`, `BrView`, `BrViews`, `BrIcon`, `BrButton`, `BrCard`, `BrHeading`, `BrLink`, `BrLinkButton`, `BrToggleButton`, `BrCircularProgressIndicator`, `BrLinearProgressIndicator`, `BrPopover`, `BrMenu`, `BrSubMenu`, `BrMenuItem*`, `BrDialog`, `BrDrawer`, `BrCheckBox`, `BrRadioButton`, `BrSwitch`, `BrSlider`, `BrInput`, `BrMultiLineInput`, `BrComboBox`, `BrVideo`)](docs/components.md) — Lazy DOM lifecycle, typed HTML element wrapper, primitive/reactive text children, multi-node fragments, conditionals, keyed lists, routing views, reactive styles, events, child management, cards, progress indicators, menus, overlays, form controls, media playback, variants, and sizes.
- [Interactive Documentation & Showcase](docs/demo.md) — Full interactive docs site (`src/demo/`) with Getting Started, Reactivity (`State`), `BrComponent`, Theming visualizers, searchable sidebar, On-This-Page TOC, live component playgrounds, and API references.
- [Theming & CSS Variables](docs/theming.md) — Global `:root` design tokens, TypeScript constants, `data-theme`, and `data-animation` attributes.
