# Components (`src/components/`)

Lazy DOM component primitives built on native DOM APIs (`Element`, `Text`, `Comment`) and fine-grained `State` bindings.

## `ComponentArgs<T>` (`src/components/component.ts`)

```ts
export type ComponentArgs<T extends Element | Text | Comment = Element> = {
	style?: OptionalStateData<Record<string, OptionalStateData<string>>>
	effect?: (ref: T) => unknown
	onCreate?: (ref: T) => unknown
	onRemove?: (ref: T) => unknown
	events?: {
		[K in keyof GlobalEventHandlersEventMap]?: (ev: GlobalEventHandlersEventMap[K]) => unknown
	}
}
```

Base configuration accepted by `BrComponent` and its subclasses:
- `style` — Optional inline CSS property record (applied when the created node is an `Element`). Both the entire record and individual property values may be reactive `State` instances; setting a property or style record to `undefined` removes previously applied properties and unsubscribes stale property states.
- `effect` — Optional callback run via `State.effect()` when `.element()` creates the node. Automatically tracks any `State` read via `.value`, re-runs with the node reference when tracked states change, and automatically unsubscribes when `.remove()` is called.
- `onCreate` / `onRemove` — Optional lifecycle callbacks invoked with the node reference when `.element()` instantiates it or `.remove()` tears it down.
- `events` — Optional DOM event listener map typed from `GlobalEventHandlersEventMap` (for example `click`, `input`, `keydown`). Listeners are attached in `.element()` and detached in `.remove()`.

## `BrComponent<T extends Element | Text | Comment = Element>` (`src/components/component.ts`)

Base wrapper for deferred DOM node instantiation and lifecycle management.

```ts
import { BrComponent } from '../components/component'

const box = new BrComponent(() => document.createElement('div'), {
	style: {
		padding: '8px',
	},
	events: {
		click: () => {
			console.log('clicked')
		}
	}
})

document.body.append(box.element())
```

### Methods

- `new BrComponent(element: () => T, args?: ComponentArgs<T>)` — Stores a DOM factory function and optional `ComponentArgs<T>`.
- `.element(): T` — Creates and caches the DOM node on first call, binds reactive `style` properties, attaches `events` listeners, runs `onCreate` listeners, and starts the auto-tracked `effect`. Subsequent calls return the cached node until `.remove()`.
- `.remove(): void` — Runs `onRemove` listeners, removes managed inline styles and style subscriptions, detaches the DOM node, clears the cached reference, and runs cleanup callbacks (including stopping `effect` and removing `events` listeners).
- `.onCreate(fn: (ref: T) => unknown): () => boolean` — Registers a hook invoked after `.element()` creates the node; returns an unsubscribe callback.
- `.onRemove(fn: (ref: T) => unknown): () => boolean` — Registers a hook invoked when `.remove()` tears down the component; returns an unsubscribe callback.

## `BrText` (`src/components/text.ts`)

```ts
new BrText(text: StateData<string>, options?: ComponentArgs<Text>)
```

Extends `BrComponent<Text>` to wrap a reactive DOM `Text` node (`document.createTextNode('')`). When `text` is a `State<string>`, `.nodeValue` updates automatically on change and unsubscribes on `.remove()`.

## `BrIcon` (`src/components/icon.ts`)

```ts
new BrIcon(icon: StateData<string>, options?: BrIconOptions)
```

Extends `BrComponent<SVGSVGElement>` to render a 16x16 `<svg viewBox="0 0 16 16">` containing a `<path>` element. Pass either a named path import from `src/enums/icons.enum.ts` (for tree-shaking) or any custom SVG path string, statically or wrapped in a `State<string>`. Styles are loaded from `src/components/icon.scss` using the `.br:icon` class selector (`1rem` / `16px` width/height, `fill: currentColor`).

```ts
import { BrIcon } from '../components/icon'
import { Add, Check } from '../enums/icons.enum'
import { State } from '../utils/state'

const staticIcon = new BrIcon(Add)
const reactiveIcon = new BrIcon(new State(Check))
const customIcon = new BrIcon('M2 2h12v12H2z')
```

### `BrIconOptions`

Alias of `ComponentArgs<SVGSVGElement>`.

### Static Constants

- **`BrIcon.Namespace`**: `'http://www.w3.org/2000/svg'`
- **`BrIcon.ViewBox`**: `'0 0 16 16'`
- **`BrIcon.Classes`**:
	- `Icon`: `'br:icon'`

## `manageChildren` (`src/components/_utils.ts`)

```ts
manageChildren(
	children: OptionalStateData<StateData<BrComponent<any>>[]>,
	refs: BrComponent<any>[],
	subscribers: (() => void)[],
	childSubscribers: Map<State<BrComponent<any>>, () => void>,
	updateHTMLStructure: () => unknown
): void
```

Internal child synchronization helper used by container components. Subscribes to both outer `State`-wrapped child arrays and inner `State<BrComponent<any>>` slots, removes displaced child components, cleans up stale child subscriptions, and triggers `updateHTMLStructure` on changes.

## `BrButton` (`src/components/button.ts`)

```ts
new BrButton(
	children: OptionalStateData<StateData<BrComponent<any>>[]>,
	options?: BrButtonOptions
)
```

Extends `BrComponent<HTMLButtonElement>` with support for static or reactive child component arrays, visual `br:variant` attributes, and `br:size` presets. Styles are loaded from `src/components/button.scss` using the `.br:button` class selector.

```ts
import { BrButton } from '../components/button'
import { BrText } from '../components/text'
import { State } from '../utils/state'

const label = new State('Save')
const button = new BrButton([new BrText(label)], {
	variant: [BrButton.Variant.Colored],
	size: BrButton.Size.Medium,
	events: {
		click: () => {
			label.set('Saved')
		}
	}
})
```

### `BrButtonOptions`

Extends `ComponentArgs<HTMLButtonElement>` with optional reactive fields:
- `variant?: OptionalStateData<_Variant[]>` — List of `BrButton.Variant` values joined by spaces into the `br:variant` attribute (removed when empty or `undefined`).
- `size?: OptionalStateData<_Size>` — Single `BrButton.Size` preset written to the `br:size` attribute (removed when `undefined`).
- `type?: OptionalStateData<_Type>` — HTML button `type` (`'button'`, `'submit'`, or `'reset'`), defaulting to `BrButton.Type.Button` (`'button'`) when omitted or `undefined`.
- `disabled?: OptionalStateData<boolean>` — Boolean controlling the button's `disabled` property (defaults to `false`).

### Static Constants

- **`BrButton.Attributes`**:
	- `Variant`: `'br:variant'`
	- `Size`: `'br:size'`
- **`BrButton.Classes`**:
	- `Button`: `'br:button'`
- **`BrButton.Variant`**:
	- `Filled`: `'filled'`
	- `Tonal`: `'tonal'`
	- `Colored`: `'colored'`
	- `Transparent`: `'transparent'`
	- `Outlined`: `'outlined'`
- **`BrButton.Size`**:
	- `Small`: `'small'`
	- `Medium`: `'medium'`
	- `Large`: `'large'`
- **`BrButton.Type`**:
	- `Button`: `'button'`
	- `Submit`: `'submit'`
	- `Reset`: `'reset'`
