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

## `BrParagraph` (`src/components/paragraph.ts`)

```ts
new BrParagraph(
	children: OptionalStateData<StateData<BrComponent<any>>[]>,
	options?: BrParagraphOptions
)
```

Extends `BrComponent<HTMLParagraphElement>` to render a `<p>` element with static or reactive child component arrays. Styles are loaded from `src/components/paragraph.scss` using the `.br:paragraph` class selector (`--g-font-size-xxs`, `--g-color-on-surface`, `line-height: 1.5`).

```ts
import { BrParagraph } from '../components/paragraph'
import { BrText } from '../components/text'
import { State } from '../utils/state'

const copy = new State('Hello from Biru UI.')
const paragraph = new BrParagraph([new BrText(copy)])
```

### `BrParagraphOptions`

Alias of `ComponentArgs<HTMLParagraphElement>`.

### Static Constants

- **`BrParagraph.Classes`**:
	- `Paragraph`: `'br:paragraph'`

## `BrHeading` (`src/components/heading.ts`)

```ts
new BrHeading(
	children: OptionalStateData<StateData<BrComponent<any>>[]>,
	options?: BrHeadingOptions
)
```

Extends `BrComponent<HTMLHeadingElement>` to render a semantic `<h1>`–`<h6>` heading element with static or reactive child component arrays. Styles are loaded from `src/components/heading.scss` using `.br:heading` with `&:is(h1)`–`&:is(h6)` tag selectors mapped to `--g-font-size-xxl` down to `--g-font-size-m`.

```ts
import { BrHeading } from '../components/heading'
import { BrText } from '../components/text'

const title = new BrHeading([new BrText('Page Title')])
const subtitle = new BrHeading([new BrText('Section')], {
	level: BrHeading.Level.H2,
})
```

### `BrHeadingOptions`

Extends `ComponentArgs<HTMLHeadingElement>` with optional heading level:
- `level?: 1 | 2 | 3 | 4 | 5 | 6` — Heading level (`1`–`6`, or `BrHeading.Level.H1`–`BrHeading.Level.H6`) determining the created `<h1>`–`<h6>` tag; defaults to `BrHeading.Level.H1` (`1`) when omitted or invalid.

### Static Constants

- **`BrHeading.Classes`**:
	- `Heading`: `'br:heading'`
- **`BrHeading.Level`**:
	- `H1`: `1`
	- `H2`: `2`
	- `H3`: `3`
	- `H4`: `4`
	- `H5`: `5`
	- `H6`: `6`

## `BrLink` (`src/components/link.ts`)

```ts
new BrLink(
	children: OptionalStateData<StateData<BrComponent<any>>[]>,
	options?: BrLinkOptions
)
```

Extends `BrComponent<HTMLAnchorElement>` to render a simple `<a>` anchor element with static or reactive child component arrays and reactive link attributes. Styles are loaded from `src/components/link.scss` using the `.br:link` class selector.

```ts
import { BrLink } from '../components/link'
import { BrText } from '../components/text'

const link = new BrLink([new BrText('Documentation')], {
	href: 'https://example.com/docs',
	target: BrLink.Target.Blank,
	rel: 'noopener noreferrer',
})
```

### `BrLinkOptions`

Extends `ComponentArgs<HTMLAnchorElement>` with optional reactive fields:
- `href?: OptionalStateData<string>` — Target URL for the `href` attribute (removed when `undefined`).
- `target?: OptionalStateData<BrLink.Target | string>` — Anchor browsing context (`_self`, `_blank`, `_parent`, `_top`, or a custom target name; removed when empty or `undefined`).
- `rel?: OptionalStateData<string>` — Relationship string written to `rel` (removed when empty or `undefined`).
- `download?: OptionalStateData<boolean | string>` — Sets `download=""` when `true`, `download="<filename>"` when a string, or removes the attribute when `false`/`undefined`.

### Static Constants

- **`BrLink.Classes`**:
	- `Link`: `'br:link'`
- **`BrLink.Target`**:
	- `Self`: `'_self'`
	- `Blank`: `'_blank'`
	- `Parent`: `'_parent'`
	- `Top`: `'_top'`

## `BrLinkButton` (`src/components/link-button.ts`)

```ts
new BrLinkButton(
	children: OptionalStateData<StateData<BrComponent<any>>[]>,
	options?: BrLinkButtonOptions
)
```

Extends `BrComponent<HTMLAnchorElement>` to render an `<a>` element styled identically to `BrButton` by reusing `src/components/button.scss` (`.br:button`). When `disabled` is `true`, `aria-disabled="true"` is set and `href` is removed to prevent navigation.

```ts
import { BrLinkButton } from '../components/link-button'
import { BrText } from '../components/text'

const cta = new BrLinkButton([new BrText('Get Started')], {
	href: '/getting-started',
	variant: [BrLinkButton.Variant.Filled],
	size: BrLinkButton.Size.Medium,
})
```

### `BrLinkButtonOptions`

Extends `BrLinkOptions` with optional reactive button fields:
- `variant?: OptionalStateData<_Variant[]>` — List of `BrLinkButton.Variant` values joined by spaces into the `br:variant` attribute. Defaults to `[BrButton.Variant.Colored]` (`'colored'`) when omitted or `undefined`, and removes `br:variant` when explicitly `[]`.
- `size?: OptionalStateData<_Size>` — Single `BrLinkButton.Size` preset written to the `br:size` attribute (removed when `undefined`).
- `disabled?: OptionalStateData<boolean>` — Disables the link button via `aria-disabled="true"` and removes `href` while `true` (defaults to `false`).

### Static Constants

- **`BrLinkButton.Attributes`**: Re-exports `BrButton.Attributes` (`Variant`, `Size`)
- **`BrLinkButton.Classes`**: Re-exports `BrButton.Classes` (`Button`)
- **`BrLinkButton.Variant`**: Re-exports `BrButton.Variant` (`Filled`, `Tonal`, `Colored`, `Transparent`, `Outlined`)
- **`BrLinkButton.Size`**: Re-exports `BrButton.Size` (`Small`, `Medium`, `Large`)
- **`BrLinkButton.Target`**: `Self`, `Blank`, `Parent`, `Top`
