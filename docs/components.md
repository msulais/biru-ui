# Components (`src/components/component.ts`)

Lazy DOM component primitives built on native `Element` APIs and Constructable Stylesheets (`CSSStyleSheet`).

## `ComponentArgs`

```ts
export type ComponentArgs = { style?: CSSStyleSheet } & ComponentEventHandlers
```

Base configuration accepted by `BrComponent` and its subclasses:
- `style` — Optional `CSSStyleSheet` automatically adopted onto `document.adoptedStyleSheets` once when mounted.
- `on<EventName>` — Optional event listeners typed from `GlobalEventHandlersEventMap` (for example `onclick`, `oninput`, `onkeydown`). Listeners are bound on `.element()` and cleaned up on `.remove()`.

## `BrComponent<T extends Element | Text | Comment = Element>`

Base wrapper for deferred DOM node instantiation and lifecycle management.

```ts
import { BrComponent } from '../components/component'

const box = new BrComponent(() => document.createElement('div'), {
	onclick: () => {
		console.log('clicked')
	}
})

document.body.append(box.element())
```

### Methods

- `new BrComponent(element: () => T, args?: ComponentArgs)` — Stores a DOM factory function and optional `ComponentArgs`.
- `.element(): T` — Creates and caches the DOM node on first call, adopts `args.style`, binds `on*` event listeners, and runs `onCreate` listeners. Subsequent calls return the cached node until `.remove()`.
- `.remove(): void` — Removes the DOM node, detaches bound event listeners, clears the cached reference, and runs `onRemove` listeners.
- `.onCreate(fn: (v: T) => unknown): () => boolean` — Registers a hook invoked after `.element()` creates the node; returns an unsubscribe callback.
- `.onRemove(fn: () => unknown): () => boolean` — Registers a hook invoked when `.remove()` tears down the component; returns an unsubscribe callback.

## `BrIcon`

```ts
new BrIcon(icon: StateData<number | string>, args?: ComponentArgs)
```

Extends `BrComponent<HTMLElement>` and renders `<i class="br-icon">` with `data-icon` set to `String(v)` and text content set when `v` is a `string`. Updates reactively when given a `State<number | string>`.

## `BrButton` (`src/components/button.ts`)

```ts
new BrButton(label: StateData<string>, options?: BrButtonOptions)
```

Extends `BrComponent<HTMLButtonElement>` with support for static or reactive labels, visual variants, size presets, and leading/trailing `BrIcon` elements.

```ts
import { BrButton } from '../components/button'
import { BrIcon } from '../components/component'
import { State } from '../utils/state'

const label = new State('Save')
const button = new BrButton(label, {
	variant: BrButton.Variant.Colored,
	size: BrButton.Size.Medium,
	leadingIcon: new BrIcon('check'),
	onclick: () => {
		label.set('Saved')
	}
})
```

### `BrButtonOptions`

Extends `ComponentArgs` with optional reactive fields:
- `variant?: StateData<BrButtonVariant | BrButtonVariant[] | undefined>`
- `size?: StateData<BrButtonSize | undefined>`
- `leadingIcon?: StateData<BrIcon | undefined>`
- `trailingIcon?: StateData<BrIcon | undefined>`

### `BrButton.Variant`

- `Filled` (`1`, default)
- `Tonal` (`2`)
- `Colored` (`3`)
- `Transparent` (`4`)
- `Outlined` (`5`)

### `BrButton.Size`

- `Small` (`1`)
- `Medium` (`2`, default)
- `Large` (`3`)
