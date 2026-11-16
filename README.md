# Biru UI

Biru UI is a lightweight, zero-VDOM reactive UI library built with vanilla TypeScript, native DOM APIs, and Constructable Stylesheets (`CSSStyleSheet`).

## Features

- **Fine-grained reactivity (`State`)**: Minimal reactive containers with `State.batch()`, auto-tracked `State.effect()`, and lazily activated derived states (`State.merge()`).
- **Lazy DOM lifecycle (`BrComponent`)**: Components instantiate DOM nodes on demand via `.element()` and clean up event listeners and subscriptions on `.remove()`.
- **Constructable Stylesheets & Design Tokens**: Built-in component styles use native `CSSStyleSheet` attached via `document.adoptedStyleSheets`, alongside global `:root` CSS variables for themes and motion preferences.
- **Zero runtime dependencies**: Pure TypeScript and browser standards.

## Getting Started

```bash
# Install dependencies
bun install

# Start the Vite dev server
bun run dev

# Type-check and build for production
bun run build

# Preview the production build
bun run preview
```

## Quick Start

```ts
import './styles/variables.scss'
import { BrButton } from './components/component'
import { State } from './utils/state'

function main(): void {
	const root = document.querySelector('#app') ?? document.body
	const count = new State(0)
	const label = State.merge(() => `Count: ${count.value}`)

	const btn = new BrButton(label, {
		variant: BrButton.Variant.Colored,
		size: BrButton.Size.Medium,
		onclick: () => count.set(v => v + 1)
	})

	const heading = document.createElement('h1')
	count.subscribe(v => {
		heading.textContent = `Clicks: ${v}`
	}, true)

	root.append(btn.element(), heading)
}

main()
```

## Documentation

- [Reactivity (`State`)](docs/state.md) — Reactive containers, `State.batch()`, `State.effect()`, and lazy `State.merge()`.
- [Components (`BrComponent`, `BrIcon`, `BrButton`)](docs/components.md) — Lazy DOM lifecycle, event binding, variants, sizes, and icons.
- [Theming & CSS Variables](docs/theming.md) — Global `:root` design tokens, `data-theme`, and `data-animation` attributes.
