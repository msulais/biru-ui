# Biru UI

Biru UI is a lightweight, zero-VDOM reactive UI library built with vanilla TypeScript, native DOM APIs, and Constructable Stylesheets (`CSSStyleSheet`).

## Features

- **Fine-grained reactivity (`State`)**: Minimal reactive containers with `State.batch()`, auto-tracked `State.effect()`, and lazily activated derived states (`State.merge()`).
- **Lazy DOM lifecycle (`BrComponent`)**: Components instantiate DOM nodes on demand via `.element()` and clean up event listeners and subscriptions on `.remove()`.
- **Constructable Stylesheets**: Built-in component styles use native `CSSStyleSheet` attached via `document.adoptedStyleSheets`.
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

## API Reference

### Reactivity (`src/utils/state.ts`)

#### `StateData<T>`

```ts
export type StateData<T> = T | State<T>
```

Allows component inputs and options to accept either a plain static value or a reactive `State<T>`.

#### `State<T>`

- `new State<T>(defaultValue: T)` — Creates a reactive state container initialized with `defaultValue`.
- `.value` — Reads the current value. Automatically registers as a dependency inside `State.effect()`, and computes on demand when read from a sleeping `State.merge()`.
- `.set(v: T | ((v: T) => T), notify = true): void` — Updates the value (skipping notification when `Object.is(newValue, current)` is true).
- `.notify(): void` — Notifies all subscribers with the current value, or queues notification when called inside `State.batch()`.
- `.subscribe(fn: (value: T) => unknown, immediate = false): () => void` — Registers a listener and returns an unsubscribe function. Passing `immediate = true` invokes `fn` right away. For `State.merge()`, the first subscriber wakes up its upstream effect.
- `.unsubscribe(fn: (value: T) => unknown): void` — Removes a listener. For `State.merge()`, removing the last subscriber puts the derived state back to sleep.
- `State.batch(callback: () => unknown): void` — Groups multiple `.set()` calls so each affected state notifies subscribers once when the outermost batch finishes.
- `State.effect(callback: () => unknown): () => void` — Runs `callback` immediately and re-runs it whenever any `State` accessed via `.value` changes, returning a stop function.
- `State.merge<T>(callback: () => T): State<T>` — Creates a lazily activated derived `State<T>` that stays unsubscribed from upstream states until at least one subscriber is attached.

---

### Components (`src/components/component.ts`)

#### `ComponentArgs`

```ts
export type ComponentArgs = { style?: CSSStyleSheet } & ComponentEventHandlers
```

Base options accepted by `BrComponent` subclasses, allowing a custom `CSSStyleSheet` to adopt alongside any `GlobalEventHandlersEventMap` handler prefixed with `on` (e.g., `onclick`, `oninput`, `onkeydown`).

#### `BrComponent<T extends Element | Text | Comment = Element>`

Base wrapper for lazy DOM creation and lifecycle management.

- `new BrComponent(element: () => T, args?: ComponentArgs)` — Stores a DOM node factory and optional `ComponentArgs`.
- `.element(): T` — Creates and caches the DOM node on first call, adopts `args.style` onto `document.adoptedStyleSheets`, binds `on*` event handlers, and runs `onCreate` listeners.
- `.remove(): void` — Removes the DOM node, detaches bound event listeners, clears the cached reference, and runs `onRemove` listeners.
- `.onCreate(fn: (v: T) => unknown): () => boolean` — Registers a mount hook invoked when `.element()` creates the node.
- `.onRemove(fn: () => unknown): () => boolean` — Registers a teardown hook invoked when `.remove()` runs.

#### `BrIcon`

```ts
new BrIcon(icon: StateData<number | string>, args?: ComponentArgs)
```

Extends `BrComponent<HTMLElement>` and renders `<i class="br-icon">` with `data-icon` set to `String(v)` and text content set when `v` is a `string`. Reactively updates when given a `State<number | string>`.

#### `BrButton`

```ts
new BrButton(label: StateData<string>, options?: BrButtonOptions)
```

Extends `BrComponent<HTMLButtonElement>` with support for reactive labels, variants, sizes, and icons:

- **`BrButtonOptions`** (`ComponentArgs` + optional reactive fields):
	- `variant?: StateData<BrButtonVariant | BrButtonVariant[] | undefined>`
	- `size?: StateData<BrButtonSize | undefined>`
	- `leadingIcon?: StateData<BrIcon | undefined>`
	- `trailingIcon?: StateData<BrIcon | undefined>`
- **`BrButton.Variant`**:
	- `Filled` (`1`, default)
	- `Tonal` (`2`)
	- `Colored` (`3`)
	- `Transparent` (`4`)
	- `Outlined` (`5`)
- **`BrButton.Size`**:
	- `Small` (`1`)
	- `Medium` (`2`, default)
	- `Large` (`3`)
