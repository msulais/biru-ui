# Components (`src/components/`)

Lazy DOM component primitives built on native DOM APIs (`Element`, `Text`, `Comment`, `DocumentFragment`) and fine-grained `State` bindings.

## `ComponentArgs<T>` (`src/components/component/component.ts`)

```ts
export type ComponentArgs<T extends Element | Text | Comment | DocumentFragment = Element> = {
	ref?: (e: T | undefined) => unknown
	effect?: (ref: T) => unknown
	onCreate?: (ref: T) => unknown
	onRemove?: (ref: T) => unknown
}
```

Base configuration accepted by `BrComponent` and its subclasses:
- `ref` — Optional callback ref (`(e: T | undefined) => unknown`), similar to SolidJS `ref`, invoked with the created DOM node after `onCreate` hooks (and before `effect`) in `.element()`, and invoked with `undefined` after cleanup when `.remove()` tears down the node.
- `effect` — Optional callback run via `State.effect()` when `.element()` creates the node. Automatically tracks any `State` read via `.value`, re-runs with the node reference when tracked states change, and automatically unsubscribes when `.remove()` is called.
- `onCreate` / `onRemove` — Optional lifecycle callbacks invoked with the node reference when `.element()` instantiates it or `.remove()` tears it down.

## `BrComponent<T extends Element | Text | Comment | DocumentFragment = Element>` (`src/components/component/component.ts`)

Base wrapper for deferred DOM node instantiation and lifecycle management.

```ts
import { BrComponent } from '../components/component/component'
import { State } from '../utils/state'

const count = new State(0)

const text = new BrComponent(() => document.createTextNode(''), {
	effect: (node) => {
		node.textContent = `Count: ${count.value}`
	},
})

document.body.append(text.element())
```

### Methods

- `new BrComponent(element: () => T, args?: ComponentArgs<T>)` — Stores a DOM factory function and optional `ComponentArgs<T>`.
- `.element(): T` — Creates and caches the DOM node on first call, runs `onCreate` listeners, invokes `ref` with the node, and starts the auto-tracked `effect`. Subsequent calls return the cached node until `.remove()`.
- `.elementIfConnected(): T | undefined` — Returns the cached DOM node only if it has already been created and is currently connected to the document (`isConnected === true`), without triggering lazy creation.
- `.nodes(): Node[]` — Returns all DOM nodes owned by the component (defaults to `[this.element()]`; overridden by multi-node components like `BrFragment`).
- `.remove(): void` — Runs `onRemove` listeners, detaches the DOM node when supported, clears the cached reference, runs cleanup callbacks (including stopping `effect`), and invokes `ref(undefined)` if the node had been created.
- `.onCreate(fn: (ref: T) => unknown): () => boolean` — Registers a hook invoked after `.element()` creates the node; returns an unsubscribe callback.
- `.onRemove(fn: (ref: T) => unknown): () => boolean` — Registers a hook invoked when `.remove()` tears down the component; returns an unsubscribe callback.

## `BrElement<K extends BrElementTag>` (`src/components/element/element.ts`)

```ts
new BrElement<K extends BrElementTag = keyof HTMLElementTagNameMap>(
	tag: BrElementTagInput<K>,
	options?: BrElementOptions<K>,
	children?: OptionalComponentChildren,
	defaultKey?: symbol
)
```

Extends `BrComponent<BrElementTarget<K>>` to wrap any standard HTML tag (`HTMLElementTagNameMap`), SVG tag (`SVGElementTagNameMap`), custom element tag, or lazy tag factory (`() => K`) with reactive `id`, `className`, `attributes`, `style`, declarative `events`, optional XML `namespace`, and `children` management alongside all `ComponentArgs` (`ref`, `effect`, `onCreate`, `onRemove`). Element-backed components (`BrConfig`, `BrButton`, `BrCard`, `BrIcon`, `BrLink`, `BrLinkButton`, `BrHeading`, `BrPopover`, etc.) extend `BrElement` and pass their `defaultKey`. Base `<p>` typography (`font-size: var(--br-config-font-size-xxs)`) is scoped under `.br:config` in `src/components/config/config.scss`.

```ts
import { BrElement } from '../components/element/element'
import { State } from '../utils/state'

const active = new State(false)
const items = new State([
	new BrElement('li', {}, ['First']),
	new BrElement('li', {}, ['Second']),
])

const panel = new BrElement('section', {
	id: 'feature-panel',
	className: State.computed(() => ['card', active.value && 'is-active']),
	attributes: {
		'data-panel': 'summary',
		'aria-expanded': active,
	},
	style: {
		padding: '1rem',
	},
}, [
	new BrElement('h2', {}, ['Items']),
	new BrElement('ul', {}, items),
])
```

### `BrElementOptions<K>`

Extends `ComponentArgs<BrElementTarget<K>>` with optional reactive fields:
- `id?: BrElementIdOption` — Static or reactive `id` attribute (`string | undefined | State<string | undefined>`). Empty strings or `undefined` remove `id`. Takes precedence over `attributes.id`.
- `className?: BrElementClassNameOption` — Space-separated string or array of class tokens (`string | readonly (string | undefined | null | false)[]`, or a `State` wrapping one). Diffs only managed tokens on updates so classes added manually via `classList` are preserved.
- `attributes?: BrElementAttributesOption` — Static or reactive `Record<string, BrElementAttributeEntry>` where each entry may be `string`, `number`, `boolean`, `undefined`, or a `State`. Boolean `true` sets `""` (empty attribute), while `false` and `undefined` remove the attribute. Replacing an outer `State` attribute record removes stale managed attributes and unsubscribes stale inner attribute states.
- `style?: StyleOption` — Optional inline CSS property record (merged per property with scoped `.Default` styles when `defaultKey` is provided). Both the entire record and individual property values may be reactive `State` instances; setting a property or style record to `undefined` removes previously applied properties and unsubscribes stale property states.
- `events?: BrElementEvents` — Optional DOM event listener map typed from `GlobalEventHandlersEventMap` (for example `click`, `input`, `keydown`). Listeners are attached in `.element()` and detached in `.remove()`.
- `namespace?: string` — Optional XML namespace URI for `document.createElementNS()`. SVG-only tags (`svg`, `path`, `circle`, etc.) automatically use `'http://www.w3.org/2000/svg'` unless overridden.
- `children?: OptionalComponentChildren` — Optional static or reactive child list (`BrComponent`, `string`, `number`, `null`, `undefined`, a run-once `() => ComponentChild` function, or a `State` of those; booleans are not accepted). `null` and `undefined` render nothing. Function children run once on mount and auto-dispose their `State.effect()`, `subscribe()`, and `State.onCleanup()` registrations on unmount (see [docs/state.md](./state.md#function-components-with-effects-or-subscribers) for examples). Reactive `string`/`number` `State` items update their text node in place without remounting siblings, and `BrFragment` children are flattened automatically. Omitting `children` preserves DOM content written inside `onCreate`.

### Properties & Inherited / Subclass Methods

- `BrElement.createId(): string` — Static helper generating unique base-32 element IDs (`ID1`, `ID2`, …, `IDa`, …, `ID10`).
- `.tag: K` — Tag name passed to `document.createElement` (or resolved from a lazy tag factory).
- `.style: BrElementStyleMap` — Reactive proxy returning a `State<string | undefined>` per CSS property (camelCase keys normalize to kebab-case; custom properties `--*` stay unchanged). Returns the exact `State` passed in `options.style[prop]` when present, or lazily creates and binds a managed `State` otherwise. Direct DOM edits via `.elementIfConnected()` do not notify `State` subscribers.
- `.attributes: BrElementAttributeMap` — Reactive proxy returning a `State<BrElementAttributeValue | undefined>` per HTML/SVG attribute name. Preserves the exact `State` from `options.attributes[name]` when present, or lazily creates and binds a managed `State` otherwise.
- `.element(): BrElementTarget<K>` — Lazily creates and caches the typed DOM element, applying `attributes`, `id`, `className`, `children`, `style`, `events`, `onCreate`, `ref`, and `effect`.
- `.elementIfConnected(): BrElementTarget<K> | undefined` — Inherited from `BrComponent`; returns the element only when already created and connected to the document.
- `.nodes(): Node[]` — Returns `[this.element()]`, creating the DOM element on first call.
- `.remove(): void` — Removes child components, detaches the element, and unsubscribes all attribute, class, id, style, event, effect, and child listeners cleanly so `.element()` can reopen later.
- `protected onChildrenUpdate(): void` — Optional subclass hook invoked after reactive child updates re-render into the element (used by `BrPopover` to reposition when open).

### Building Custom Components

Extend `BrElement` to create reusable class components that can be passed directly into `children` (`new Counter(...)`) with automatic mount/unmount cleanup:

```ts
import { BrElement, State, type BrElementOptions } from '@biru/biru-ui'

type CounterOptions = BrElementOptions<'button'> & {
	initial?: number
}

class Counter extends BrElement<'button'> {
	constructor(options: CounterOptions = {}) {
		const { initial = 0, ...rest } = options
		const count = new State(initial)

		super('button', {
			...rest,
			effect: () => {
				console.log(count.value)
			},
			events: {
				...rest.events,
				click: (ev) => {
					count.set(v => v + 1)
					rest.events?.click?.(ev)
				},
			},
		}, ['Count: ', count])
	}
}

new BrElement('div', {}, [
	new Counter({ initial: 5 }),
])
```

If a subclass needs multiple `State.effect()` or `.subscribe()` calls, group them in `State.scope()` inside `onCreate` and dispose in `onRemove`:

```ts
let dispose: (() => void) | undefined
this.onCreate(() => {
	dispose = State.scope(() => {
		State.effect(() => console.log(count.value))
	}).dispose
})
this.onRemove(() => {
	dispose?.()
	dispose = undefined
})
```

To support scoped `<MyComponent>.Default` providers on a custom `BrElement` subclass, create a scope with `createDefaultScope()`, pass `scope.key` as the 4th argument to `super(...)`, and call `scope.resolve(options)` (or `scope.current()`) inside `onCreate`:

```ts
import {
	BrElement,
	State,
	createDefaultScope,
	type BrDefaultProvider,
	type BrElementOptions,
	type OptionalStateData,
} from '@biru/biru-ui'

type CounterOptions = BrElementOptions<'button'> & {
	step?: OptionalStateData<number>
}
type CounterDefaults = Pick<CounterOptions, 'style' | 'step'>

const _counterDefault = createDefaultScope<CounterDefaults>('counter:default')

class Counter extends BrElement<'button'> {
	public static readonly Default: BrDefaultProvider<CounterDefaults> = _counterDefault.Default

	#options: CounterOptions
	#step: OptionalStateData<number> = 1

	constructor(options: CounterOptions = {}) {
		const count = new State(0)
		super('button', {
			...options,
			events: {
				...options.events,
				click: (ev) => {
					const step = this.#step instanceof State ? this.#step.value : (this.#step ?? 1)
					count.set(v => v + step)
					options.events?.click?.(ev)
				},
			},
		}, ['Count: ', count], _counterDefault.key)

		this.#options = options
		this.onCreate(() => {
			const resolved = _counterDefault.resolve(this.#options)
			this.#step = resolved?.step ?? 1
		})
	}
}

new Counter.Default({ step: 5, style: { padding: '0.5rem 1rem' } }, {}, [
	new Counter(),            // inherits step = 5 and padding
	new Counter({ step: 2 }), // overrides step = 2, inherits padding
])
```

To build a custom portal (like `BrMenu`, `BrDialog`, or `BrPopover`) that attaches inside the active `BrConfig` only while open and detaches cleanly after closing animations, use `BrConfig.current()`, `afterAnimations()`, and `this.remove()`:

```ts
import {
	BrButton,
	BrConfig,
	BrElement,
	afterAnimations,
	type BrElementOptions,
	type OptionalComponentChildren,
} from '@biru/biru-ui'

class CustomPortal extends BrElement<'div'> {
	#el?: HTMLDivElement
	#token = 0

	constructor(
		options: BrElementOptions<'div'> = {},
		children?: OptionalComponentChildren
	) {
		super('div', {
			...options,
			attributes: { popover: 'manual', ...options.attributes },
		}, children)

		this.onCreate((el) => {
			this.#el = el
		})
		this.onRemove(() => {
			this.#el = undefined
		})
	}

	public open(container?: ParentNode): void {
		this.#token++
		const target = container ?? BrConfig.current()?.element() ?? document.body
		const el = this.element()

		if (!el.isConnected) {
			target.append(el)
		}

		el.showPopover?.()
	}

	public close(): void {
		const el = this.#el
		if (!el) {
			return
		}

		const token = ++this.#token
		el.hidePopover?.()

		afterAnimations(el, () => {
			if (token === this.#token) {
				this.remove()
			}
		})
	}
}

const portal = new CustomPortal({ className: 'my-portal' }, [
	new BrElement('p', {}, ['Mounted only while open!']),
	new BrButton({ events: { click: () => portal.close() } }, ['Close']),
])

new BrButton({
	events: {
		click: (ev) => {
			const host = BrConfig.current(ev.currentTarget)?.element()
			portal.open(host)
		},
	},
}, ['Open Portal'])
```

## `BrConfig` (`src/components/config/config.ts`)

```ts
new BrConfig(
	options?: BrConfigOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrElement<'div'>` to render `<div class="br:config">`, scoping all Biru UI design tokens (`--br-config-*`), base element resets, color scheme (`br:theme`), motion preferences (`br:animation`), UI density (`br:density`), and canvas background (`br:background`) to its subtree without polluting `:root` or sibling frameworks. Multiple `BrConfig` islands can coexist on one page or nest inside each other, and Top Layer overlays (`BrPopover`, `BrMenu`, `BrTooltip`, `BrDialog`, `BrDrawer`, `BrSnackBar`, `BrImage` previews) automatically mount inside their enclosing/active `BrConfig` container.

> **Important:** Always wrap everything in `BrConfig` as the root when using Biru UI's styled components. `BrConfig` is only optional if you are building your own design from scratch using only `BrComponent` and `BrElement`.

### `BrConfigOptions`

Extends `BrElementOptions<'div'>` with:
- `theme?: OptionalStateData<'system' | 'light' | 'dark'>` — Controls `br:theme` (defaults to `'system'`).
- `animation?: OptionalStateData<'system' | 'on' | 'off'>` — Controls `br:animation` (defaults to `'system'`).
- `density?: OptionalStateData<'auto' | 'compact' | 'comfortable'>` — Controls `br:density` (defaults to `'auto'`, resolving comfortable density via `(pointer: coarse)`).
- `direction?: OptionalStateData<'auto' | 'ltr' | 'rtl'>` — Controls `br:direction` and resolved `dir` (`'ltr' | 'rtl'`), defaulting to `'auto'` (derived from `locale`).
- `background?: OptionalStateData<boolean>` — Paints `rgb(var(--br-config-color-background))` when `true` (default), or sets `br:background="false"` for a transparent background when `false`.
- `accent?: OptionalStateData<BrConfigColor>` — Static or reactive seed color (`#hex`, `rgb(...)`, `hsl(...)`, or `RgbColor`) used to auto-generate WCAG-contrasted `--br-config-color-accent-light`, `--br-config-color-on-accent-light`, `--br-config-color-accent-dark`, and `--br-config-color-on-accent-dark` inline variables on `.br:config` via `generateAccentPalette()`.
- `locale?: LocaleInput | ReadableState<LocaleInput | undefined>` — Static or reactive full/partial locale pack (e.g. `enUS`, `idID`, or custom JSON overrides) scoped to all descendant components (defaults to `enUS`, inheriting from enclosing `BrConfig` scopes). See [docs/localization.md](./localization.md).
- `onThemeChange?: (theme: BrConfigResolvedTheme) => unknown` — Invoked when the effective resolved theme (`'light' | 'dark'`) changes, including `prefers-color-scheme` changes in `'system'` mode.
- `onAnimationChange?: (animation: BrConfigResolvedAnimation) => unknown` — Invoked when the effective resolved motion mode (`'on' | 'off'`) changes, including `prefers-reduced-motion` changes in `'system'` mode.
- `onDensityChange?: (density: BrConfigResolvedDensity) => unknown` — Invoked when the effective resolved density (`'compact' | 'comfortable'`) changes, including `(pointer: coarse)` changes in `'auto'` mode.
- `onDirectionChange?: (direction: LocaleDirection) => unknown` — Invoked when the effective resolved direction (`'ltr' | 'rtl'`) changes.
- `onBackgroundChange?: (background: boolean) => unknown` — Invoked when the effective `background` flag changes.
- `onAccentChange?: (accent: RgbColor | undefined) => unknown` — Invoked when the effective resolved accent RGB color changes.
- `onLocaleChange?: (locale: Locale) => unknown` — Invoked when the effective resolved `Locale` changes.
- `onChange?: (snapshot: BrConfigSnapshot) => unknown` — Invoked when any effective resolved `BrConfig` value changes (coalesces under `State.batch()`).

### Instance Getters & Methods

- `.currentTheme: BrConfigResolvedTheme` — Reactive getter returning the effective resolved theme (`'light' | 'dark'`).
- `.isCurrentThemeLight: boolean` — Reactive getter returning the effective light-theme state (`prefers-color-scheme` when `theme` is `'system'`).
- `.currentAnimation: BrConfigResolvedAnimation` — Reactive getter returning the effective resolved motion mode (`'on' | 'off'`).
- `.isCurrentAnimationOn: boolean` — Reactive getter returning the effective motion state (`prefers-reduced-motion` when `animation` is `'system'`).
- `.currentDensity: BrConfigResolvedDensity` — Reactive getter returning the effective resolved density (`'compact' | 'comfortable'`).
- `.isCurrentDensityComfortable: boolean` — Reactive getter returning the effective comfortable density state (`(pointer: coarse)` when `density` is `'auto'`).
- `.currentDirection: LocaleDirection` — Reactive getter returning the effective resolved direction (`'ltr' | 'rtl'`).
- `.isCurrentDirectionRtl: boolean` — Reactive getter returning `true` when `currentDirection` resolves to `'rtl'`.
- `.currentBackground: boolean` — Reactive getter returning the effective painted-background flag.
- `.currentAccent: RgbColor | undefined` — Reactive getter returning the effective resolved accent seed color.
- `.currentLocale: Locale` — Reactive getter returning the effective resolved `Locale` for this scope (auto-tracks inside `State.computed()` and `State.effect()`).
- `.snapshot: BrConfigSnapshot` — Reactive getter returning all effective resolved config values as a single object.
- `.transitionDuration(duration = 200): number` — Returns `duration` when `isCurrentAnimationOn` is `true`, or `0` when motion is disabled.
- `.onThemeChange(fn, immediate?)`, `.onAnimationChange(fn, immediate?)`, `.onDensityChange(fn, immediate?)`, `.onDirectionChange(fn, immediate?)`, `.onBackgroundChange(fn, immediate?)`, `.onAccentChange(fn, immediate?)`, `.onLocaleChange(fn, immediate?)`, `.onChange(fn, immediate?)` — Imperative change listeners returning an unsubscribe function (`() => void`). Pass `immediate = true` to invoke `fn` right away with the current resolved value.

### Static Members

- `BrConfig.current(hint?: Node | EventTarget | null): BrConfig | undefined` — Resolves the active enclosing `BrConfig` instance from the render stack (`onCreate`, `ref`, `effect`, surviving `withoutDefaults()`), from a DOM node/event target `hint`, or from the sole connected root `BrConfig`.
- `BrConfig.Default` — Scoped default provider (`BrConfigDefaultOptions`: `'style' | 'theme' | 'animation' | 'density' | 'direction' | 'background' | 'accent' | 'locale'`).
- `BrConfig.Classes` — `{ Config: 'br:config' }`.
- `BrConfig.Attributes` — `{ Theme: 'br:theme', Animation: 'br:animation', Density: 'br:density', Direction: 'br:direction', Background: 'br:background' }`.
- `BrConfig.CSSVars` — `{ AccentLight: '--br-config-color-accent-light', OnAccentLight: '--br-config-color-on-accent-light', AccentDark: '--br-config-color-accent-dark', OnAccentDark: '--br-config-color-on-accent-dark' }`.
- `BrConfig.Tokens` — Scoped `var(--br-config-*)` token references grouped by `{ Colors, Durations, FontFamilies, FontSizes, Radii, Shadows, Spaces, Transitions }`.
- `BrConfig.Theme` — `{ System: 'system', Light: 'light', Dark: 'dark' }`.
- `BrConfig.Animation` — `{ System: 'system', On: 'on', Off: 'off' }`.
- `BrConfig.Density` — `{ Auto: 'auto', Compact: 'compact', Comfortable: 'comfortable' }`.
- `BrConfig.Direction` — `{ Auto: 'auto', Ltr: 'ltr', Rtl: 'rtl' }`.

## `BrTable` (`src/components/table/table.ts`)

```ts
new BrTable<T>(options: BrTableOptions<T>)
```

Extends `BrElement<'div'>` to render `<div class="br:table"><table>...</table></div>`. Supports typed row objects (`T`), opt-in column resizing (`resizable`, default `false`), column reordering (`reorderable`, default `false`), column visibility toggling (`hideable`, default `false`), column sorting (`sortable` per column, with automatic primitive comparison or custom `(a, b) => number` comparators and `manualSort` for server-side sorting), single/multiple row selection (`selectable`), cell and row background colors (`cellColor`, `rowColor`, `colorVariant`), sticky headers, striped/bordered/hoverable styling, compact cell padding with `2.5rem` (`40px`) minimum row height in comfortable density, and i18n `labels`.

### `BrTableOptions<T>`

Extends `BrElementOptions<'div'>` with:
- `columns: OptionalStateData<readonly BrTableColumn<T>[]>` — Column definitions (`id`, `label`, optional `header`, `field`, `cell`, `cellColor`, `width`, `minWidth`, `maxWidth`, `align`, `sortable`, `hidden`, `hideable`, `tooltip`).
- `data: OptionalStateData<readonly T[]>` — Typed row object array.
- `rowKey?: (row: T, index: number) => BrTableRowKey` — Stable row identifier (defaults to row index).
- `rowOptions?: (row: T, index: number) => BrElementOptions<'tr'>` — Per-row element options.
- `colorVariant?: OptionalStateData<BrTableColorVariant>` — Default visual style for colored cells and rows: `'tonal'` (soft tinted background with normal readable text, default) or `'filled'` (exact solid background with auto-contrasted `#000`/`#fff` text).
- `rowColor?: (row: T, index: number) => BrTableColorRef | null | undefined` — Resolves a CSS color (`#hex`, `rgb(...)`, `hsl(...)`, `RgbColor`) or `{ color, variant }` for an entire `<tr>`. Cells with `column.cellColor` cleanly override the row color.
- `isRowSelectable?: (row: T, index: number) => boolean` — Per-row selectability predicate (defaults to `true`); non-selectable rows render an empty selection cell without `aria-selected` and are ignored by selection methods and Select All.
- `resizable?: OptionalStateData<boolean>` — Enables `table-layout: fixed`, `<colgroup>` direct DOM column resizing, pointer/keyboard resize handles (`role="separator"`), double-click auto-fit, width dialog, and a trailing `width: auto` filler column (default `false`).
- `reorderable?: OptionalStateData<boolean>` — Adds a column reorder dialog with drag-and-drop and keyboard reordering (default `false`).
- `hideable?: OptionalStateData<boolean>` — Adds per-column visibility checkboxes in the header menu (default `false`).
- `columnOrder?: OptionalStateData<readonly string[]>` — Controlled or two-way `State` of column IDs defining display order.
- `hiddenColumnIds?: OptionalStateData<readonly string[]>` — Controlled or two-way `State` of hidden column IDs.
- `selectable?: OptionalStateData<'single' | 'multiple' | false>` — Enables radio (`single`) or checkbox + select-all (`multiple`) row selection (default `false`).
- `selectedKeys?: OptionalStateData<readonly BrTableRowKey[]>` — Controlled or two-way `State` of selected row keys.
- `sort?: OptionalStateData<BrTableSort | null>` — Controlled or two-way `State` of the active sort (`{ columnId, direction }`).
- `manualSort?: OptionalStateData<boolean>` — Disables client-side sorting while still updating `aria-sort` and firing `onSortChange` (default `false`).
- `stickyHeader / striped / bordered / hoverable` — Visual and layout modifiers (`hoverable` defaults to `true`, others `false`).
- `caption / ariaLabel / ariaLabelledBy / ariaDescribedBy` — Accessible table caption and ARIA attributes applied to `<table>`.
- `empty?: OptionalComponentChildren` — Custom empty-state content when `data` is empty.
- `labels?: OptionalStateData<BrTableLabels>` — Localizable strings for built-in menus, dialogs, and ARIA controls.
- `onRowClick / onSortChange / onSelectionChange / onColumnResize / onColumnOrderChange / onColumnVisibilityChange` — Event callbacks.
- `parts?: BrTableParts` — Element options for internal `table`, `thead`, and `tbody` elements.

### Methods & Static Members

- `.setColumnWidth(columnId, width)` / `.fitColumnWidth(columnId)` / `.fitAllColumns()`
- `.setColumnHidden(columnId, hidden)` / `.setColumnOrder(columnIds)` / `.resetColumns()`
- `.setSort(sort)` / `.setSelectedKeys(keys)` / `.clearSelection()`
- Getters: `.columnOrder`, `.hiddenColumnIds`, `.visibleColumnIds`, `.visibleColumns`, `.columnWidths`, `.sortedData`, `.resizable`, `.sort`, `.selectedKeys`
- `BrTable.Default` — Scoped default provider (`BrTableDefaultOptions`).
- `BrTable.Classes`, `BrTable.Attributes`, `BrTable.Align`, `BrTable.ColorVariant`, `BrTable.SortDirection`, `BrTable.SelectionMode`.
- `calculateTableColumnWidth(text, padding?)` — Helper for estimating initial column pixel widths.

## `BrFragment` (`src/components/fragment/fragment.ts`)

```ts
new BrFragment(
	options: BrFragmentOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrComponent<DocumentFragment>` to group multiple child nodes between start and end `Comment` boundary markers (`<!-- br:fragment -->` and `<!-- /br:fragment -->`) without adding a wrapper DOM element. Preserves CSS direct-child combinators (`>`) and structural selectors (`:first-child`, `:last-child`, `+`) while supporting static or reactive `children` lists, reactive `State` child slots, and nested fragments.

```ts
import { BrFragment } from '../components/fragment/fragment'
import { State } from '../utils/state'

const items = new State(['First', 'Second'])
const fragment = new BrFragment({ label: 'items' }, items)

document.body.append(fragment.element())
// Or mount explicitly via live nodes:
// document.body.append(...fragment.nodes())
```

### Methods & Getters

- `.element(): DocumentFragment` — Lazily creates the `DocumentFragment` populated with `[startMarker, ...childNodes, endMarker]`. Note that appending a `DocumentFragment` empties it into the target parent per standard DOM semantics.
- `.nodes(): Node[]` — Lazily creates the fragment if needed and returns `[startMarker, ...childNodes, endMarker]` (flattening nested fragments).
- `.startMarker: Comment | undefined` — Opening `Comment` boundary marker when created, or `undefined` when unmounted.
- `.endMarker: Comment | undefined` — Closing `Comment` boundary marker when created, or `undefined` when unmounted.
- `.remove(): void` — Unsubscribes reactive child/slot listeners, removes child components and both boundary `Comment` markers, and tears down `effect`/`onRemove` hooks cleanly. Calling `.element()` or `.nodes()` afterward reopens cleanly.

### `BrFragmentOptions`

Extends `ComponentArgs<DocumentFragment>` with:
- `label?: string` — Optional marker text for the start/end `Comment` nodes (defaults to `'br:fragment'`).

## Scoped Defaults — `BrDefault` & `<Component>.Default` (`src/components/default/default.ts`)

```ts
new BrButton.Default(
	defaults: BrButtonDefaultOptions,
	options: BrFragmentOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrFragment` to propagate scoped default options down a static or reactive component subtree between comment boundary markers (`<!-- br:button:default -->` / `<!-- /br:button:default -->`) without adding a wrapper DOM element.

```ts
import { BrButton } from '../components/button/button'
import { State } from '../utils/state'

const size = new State(BrButton.Size.Small)

// Uses built-in medium size outside BrButton.Default
const mediumBtn = new BrButton({}, ['Medium'])

// Descendant BrButtons inherit small + tonal unless overridden explicitly
const toolbar = new BrButton.Default({
	size,
	variant: [BrButton.Variant.Tonal],
}, {}, [
	new BrButton({}, ['Small + Tonal']),
	new BrButton({
		size: BrButton.Size.Large,
	}, ['Explicit Large + Tonal']),
])
```

### Resolution Rules & Helpers

- **Precedence**: Explicit option on the component instance > nearest `<Component>.Default` > outer `<Component>.Default` > built-in component fallback.
- **Reactive `State` support**: Inherited `State` defaults update descendants reactively; an instance `State` override whose value becomes `undefined` falls back to the inherited default.
- **Style merging**: Inherited and explicit `style` records merge per CSS property rather than replacing the entire inline style map.
- **Dynamic subtrees**: `BrFragment`, `BrIf`, `BrFor`, `BrView`, `BrViews`, reactive `State` child slots, input adornment slots, and `BrComponent` `effect` runs preserve the enclosing default scopes automatically.
- **Internal chrome isolation**: Composite widgets (`BrCheckBox`, `BrComboBox`, `BrComboBoxItem`) isolate internal icons, search inputs, and popovers via `withoutDefaults()` while user children and slots inherit outer defaults.
- **Built-in `.Default` providers**: `BrButton.Default`, `BrLinkButton.Default`, `BrToggleButton.Default`, `BrLink.Default`, `BrCard.Default`, `BrHeading.Default`, `BrIcon.Default`, `BrCheckBox.Default`, `BrRadioButton.Default`, `BrSwitch.Default`, `BrSlider.Default`, `BrInput.Default`, `BrMultiLineInput.Default`, `BrComboBox.Default`, `BrComboBoxItem.Default`, `BrComboBoxGroup.Default`, `BrColorPickerView.Default`, `BrColorPicker.Default`, `BrDatePickerView.Default`, `BrDatePicker.Default`, `BrDateInput.Default`, `BrTimePicker.Default`, `BrTimeInput.Default`, `BrCircularProgressIndicator.Default`, `BrLinearProgressIndicator.Default`, `BrSkeleton.Default`, `BrSnackBar.Default`, `BrPopover.Default`, `BrTooltip.Default`, `BrMenu.Default`, `BrSubMenu.Default`, `BrMenuItem.Default`, `BrMenuItemCheckBox.Default`, `BrMenuItemRadio.Default`, `BrMenuItemDivider.Default`, `BrMenuItemHeader.Default`, `BrDialog.Default`, `BrDrawer.Default`, `BrImage.Default`, and `BrVideo.Default`.
- **Custom components (`createDefaultScope<T>(defaultLabel?)`)**: Returns `{ key, Default, current, resolve }` so custom `BrComponent` subclasses can expose their own `.Default` provider.

## Context Provider — `BrContext` & `createContext` (`src/components/context/context.ts`)

```ts
const UserContext = createContext<State<string>>(new State('guest'), 'user')

new UserContext.Provider(
	value: T,
	options?: BrContextProviderOptions,
	children?: BrContextChildren
)

new UserContext.Consumer(
	options: BrContextConsumerOptions,
	render: (value: T) => OptionalComponentChildren
)
```

Extends `BrFragment` to propagate any typed value (primitives, objects, services, or `State` signals) down a static, reactive, or lazily-created component subtree between comment boundary markers (`<!-- br:context -->` / `<!-- /br:context -->`) without introducing a wrapper DOM element.

```ts
import { BrElement, createContext, State } from 'biru-ui'

const ThemeContext = createContext<State<'light' | 'dark'>>(new State('light'), 'theme')
const theme = new State<'light' | 'dark'>('dark')

const app = new ThemeContext.Provider(theme, {}, [
	new ThemeContext.Consumer({}, (activeTheme) => [
		new BrElement('p', {}, [State.computed(() => `Theme: ${activeTheme.value}`)]),
	]),
	new BrElement('div', {
		effect: (el) => {
			el.dataset.theme = ThemeContext.current().value
		},
	}),
])
```

### API & Behavior

- **`createContext<T>(defaultValue?, label?)`**: Returns a `BrContextScope<T>` containing `{ key, defaultValue, Provider, Consumer, current, has, with }`.
- **`Provider`**: Accepts `value`, optional `BrFragmentOptions`, and `children` (either `OptionalComponentChildren` or a lazy `() => OptionalComponentChildren` factory evaluated while the provider's context is active). Nested providers shadow outer providers, and explicit `undefined` / falsy values override `defaultValue`.
- **`Consumer`**: Lazily invokes `render(value)` during mount with the nearest provided value (or `defaultValue`) and supports returning static or reactive `State<ComponentChildren>` lists.
- **`.current()` / `.has()`**: Read the nearest active context value (or `defaultValue`) and check whether a `Provider` (or `.with()`) is active during `onCreate`, `ref`, `effect`, `Consumer`, lazy `Provider` factories, `BrIf`, `BrFor`, or `BrView` render callbacks.
- **`.with(value, fn)`**: Imperatively runs `fn()` with `value` active on the context stack and restores the previous context even if `fn` throws.
- **Ambient preservation**: Context keys are automatically registered via `preserveDefaultKey()`, so they survive `withoutDefaults()` boundaries inside composite widgets.

## `BrIf<T>` (`src/components/if/if.ts`)

```ts
new BrIf<T>(
	when: StateData<T>,
	options: BrIfOptions,
	children: BrIfChildren<T> | BrIfKeyedChildren<T>
)
```

Extends `BrFragment` to lazily mount either a truthy `children` branch or an optional falsy `fallback` branch between `<!-- br:if -->` / `<!-- /br:if -->` boundary markers. Supports reactive truthy narrowing (`Truthy<T>`), automatic teardown of unmounted branches, and optional `keyed: true` remounting on truthy value changes.

```ts
import { BrIf } from '../components/if/if'
import { State } from '../utils/state'

type User = { name: string }
const user = new State<User | undefined>(undefined)

// Non-keyed (default): keeps DOM mounted across truthy changes and updates `u` reactively
const greeting = new BrIf(user, {
	fallback: () => ['Guest'],
}, (u) => [
	State.computed(() => `Hi, ${u.value.name}`),
])

// Keyed: remounts whenever `user` changes to a different truthy value
const keyedGreeting = new BrIf(user, {
	keyed: true,
}, (u) => [
	`Hi, ${u.name}`,
])
```

### Types & Options

- **`Truthy<T>`**: `Exclude<T, false | 0 | '' | null | undefined>`
- **`BrIfChildren<T>`**: `ComponentChildren | ((value: State<Truthy<T>>) => ComponentChildren)` — Truthy branch in non-keyed mode (`keyed` omitted or `false`). Subsequent truthy updates update the narrowed `State<Truthy<T>>` in place without remounting.
- **`BrIfKeyedChildren<T>`**: `ComponentChildren | ((value: Truthy<T>) => ComponentChildren)` — Truthy branch when `keyed: true`. Receives the raw `Truthy<T>` value and remounts whenever `!Object.is(prev, next)`.
- **`BrIfFallback`**: `ComponentChildren | (() => ComponentChildren)` — Optional branch rendered while `when` is falsy.
- **`BrIfOptions`**: Extends `BrFragmentOptions` with:
	- `fallback?: BrIfFallback` — Static child list or factory mounted when `when` is falsy.
	- `keyed?: boolean` — When `true`, remounts the truthy branch whenever `when` changes to a different truthy value (defaults to `false`).
	- `label?: string` — Optional marker text for the start/end `Comment` nodes (defaults to `'br:if'`).

### When to Use `BrIf` vs. `State.computed()`

- Use `State.computed()` for simple single-node switches (for example toggling between two strings or two components on a boolean flag).
- Use `BrIf` when you need:
	- **Preserved DOM on truthy-to-truthy updates** — For `State<User | undefined>`, `BrIf` keeps the branch mounted when `user` changes from one truthy value to another and updates the narrowed `State<Truthy<T>>` in place, whereas a `State.computed()` returning a new component tears down and remounts the subtree (losing focus, scroll position, transitions, and local state).
	- **Automatic truthy narrowing** — Narrows `State<T | null | undefined>` to `State<Truthy<T>>` (or raw `Truthy<T>` with `keyed: true`).
	- **Multi-node or empty branches without a wrapper element** — Swaps sibling lists or renders nothing between comment markers without introducing an extra DOM wrapper.

## `BrFor<T>` (`src/components/for/for.ts`)

```ts
new BrFor<T>(
	each: BrForEach<T>,
	options: BrForOptions<T>,
	render: BrForRender<T>
)
```

Keyed reactive list control-flow primitive anchored between `<!-- br:for -->` / `<!-- /br:for -->` `Comment` markers. Reuses existing item subtrees across additions, removals, and reorders, updating each entry's reactive `item: State<T>` and `index: State<number>` inside `State.batch()`, and optionally renders `fallback` when `each` is empty or `undefined`.

```ts
import { BrElement } from '../components/element/element'
import { BrFor } from '../components/for/for'
import { State } from '../utils/state'

// Primitive list (default: keyed by item identity via Object.is)
const names = new State(['Alice', 'Bob'])
const list = new BrFor(names, {}, (name, index) => (
	new BrElement('li', {}, [
		State.computed(() => `${index.value + 1}. `),
		name,
	])
))

// Immutable object list keyed by stable ID with empty fallback
type User = { id: number, name: string }
const users = new State<User[]>([{ id: 1, name: 'Alice' }])
const userRows = new BrFor(users, {
	key: (u) => u.id,
	fallback: () => [new BrElement('p', {}, ['No users yet.'])],
}, (user) => (
	State.computed(() => user.value.name)
))

// Multi-node items (array return without wrapper element)
type Entry = { term: string, def: string }
const entries = new State<Entry[]>([])
const defs = new BrFor(entries, {
	key: (e) => e.term,
}, (entry) => [
	State.computed(() => `${entry.value.term}: `),
	State.computed(() => entry.value.def),
])
```

### Methods & Getters

- `.element(): DocumentFragment` — Lazily creates the `DocumentFragment` populated with `[startMarker, ...activeChildNodes, endMarker]`.
- `.nodes(): Node[]` — Lazily creates the fragment and returns `[startMarker, ...activeChildNodes, endMarker]`.
- `.startMarker: Comment | undefined` — Opening `Comment` boundary marker when created, or `undefined` when unmounted.
- `.endMarker: Comment | undefined` — Closing `Comment` boundary marker when created, or `undefined` when unmounted.
- `.remove(): void` — Unsubscribes `each`, tears down mounted entries, fallback, boundary markers, and `effect` / `onRemove` hooks cleanly so the list can reopen later.

### Types & Options

- **`BrForEach<T>`**: `OptionalStateData<T[]> | OptionalStateData<readonly T[]>` — Static or reactive array input (`T[]`, `readonly T[]`, `State<T[]>`, `State<readonly T[]>`, or `undefined`).
- **`BrForItem`**: `ComponentChild | ComponentChildren` — Single child or child list returned by `render`.
- **`BrForRender<T>`**: `(item: State<T>, index: State<number>) => BrForItem` — Item renderer receiving reactive `item` and `index` states.
- **`BrForFallback`**: `ComponentChildren | (() => ComponentChildren)` — Optional branch rendered while `each` is `[]` or `undefined`.
- **`BrForOptions<T>`**: Extends `BrFragmentOptions` with:
	- `key?: (item: T, index: number) => unknown` — Key selector used to match and reuse entries across updates (defaults to item identity; pass `(_, i) => i` for index-keyed updates). Duplicate keys reuse existing entries in FIFO order.
	- `fallback?: BrForFallback` — Static child list or factory mounted when `each` is empty or `undefined`.
	- `label?: string` — Optional marker text for the start/end `Comment` nodes (defaults to `'br:for'`).

### Keying & Reconciliation

`BrFor` matches entries by key using a `Map` (`SameValueZero` equality; duplicate keys reuse in FIFO order). `key` controls whether an existing row is **reused** or **remounted**:

- **Key matches** — Keeps the existing DOM/component subtree (does **not** re-run `render()`), moves nodes if reordered, and runs `item.set(nextItem)` and `index.set(nextIndex)` inside `State.batch()`. Unchanged items/indices skip notifications via `Object.is`.
- **Key does not match** — Unmounts the old entry and calls `render()` to mount a new subtree.

| Mode | Lookup Key | Recommended For |
| :--- | :--- | :--- |
| **Omitted (`{}`)** | `item` itself (value for primitives, reference for objects) | Static lists or simple primitive lists (`string[]`, `number[]`). Immutable object updates will remount rows because the object reference changes. |
| **Stable ID (`key: (u) => u.id`)** | Returned ID | **Default for object lists.** Preserves DOM nodes, focus, transitions, and local component state across immutable updates and reorders. |
| **Index (`key: (_, i) => i`)** | Array index | Editable primitive lists (e.g. inputs bound to `string[]`) so editing a value updates `item` in place without unmounting/blurring the input. Avoid for reordered stateful rows. |

#### Updating Object Properties on Reused Rows

When a row is reused via a matching `key`, `render()` is **not** called again. For property changes (e.g. updating `user.name` on `{ id, name }`) to reflect in the DOM, **read fields reactively** inside `render` (e.g. `State.computed(() => user.value.name)`) rather than statically (`user.value.name`), and trigger updates in either of two ways:

1. **In-place mutation + `users.notify()`** — Consistent with `State.notify()` propagation in `docs/state.md`, an explicit `.notify()` on the list propagates to reused object/array `item` states so `State.computed(() => user.value.name)` updates in place while unchanged primitive outputs deduplicate via `Object.is` without touching the DOM.
2. **Immutable replacement + `users.set(...)`** — Replacing only the changed object (`{ ...u, name: 'Alicia' }`) notifies only that row's `item` state without re-evaluating `State.computed` on unchanged rows.

```ts
const users = new State([{ id: 1, name: 'Alice' }])

new BrFor(users, { key: (u) => u.id }, (user) => (
	new BrElement('li', {}, [
		// Updates in place when name changes
		State.computed(() => user.value.name),
	])
))

// Option 1: In-place mutation + notify() (reuses <li>, updates only changed text)
users.value[0].name = 'Alicia'
users.notify()

// Option 2: Immutable replacement + set() (only notifies row id=1)
users.set(users.value.map(u => u.id === 1 ? { ...u, name: 'Alicia' } : u))
```

### When to Use `BrFor` vs. `State.computed()`

- Passing `State.computed(() => items.value.map(...))` as a container's `children` clears and recreates **all** child DOM subtrees on every list change, wiping out local state, input focus, scroll position, and CSS transitions even on unchanged rows.
- Use `BrFor` for any dynamic list that adds, removes, reorders, or edits items: it performs keyed reconciliation to reuse unchanged subtrees, moves reordered nodes in place without detaching them, updates each row's reactive `item` and `index` states in a `State.batch()`, and supports multi-node rows plus an empty `fallback` without wrapper elements.

## `BrTransition` (`src/components/transition/transition.ts`)

```ts
new BrTransition(options?: BrTransitionOptions, children?: BrTransitionChildren)
```

Comment-anchored (`<!-- br:transition --> ... <!-- /br:transition -->`) enter, leave, and branch-switch transition primitive with zero wrapper DOM. Applies `[br:transition]` and `[br:transition-phase]` attributes directly to child elements and waits for active animations (`afterAnimations()`) before unmounting or hiding leaving nodes.

```ts
import { BrCard, BrTransition, State } from '@biru/biru-ui'

const open = new State(true)
const step = new State('overview')

const panel = new BrTransition({
	when: open,
	preset: BrTransition.Preset.SlideUp,
}, () => [
	new BrCard({}, ['Animated panel']),
])

const switcher = new BrTransition({
	key: step,
	mode: BrTransition.Mode.OutIn,
	preset: BrTransition.Preset.Fade,
}, () => [
	new BrCard({}, [`Step: ${step.value}`]),
])
```

### `BrTransitionOptions`

Extends `BrFragmentOptions` (`ref`, `effect`, `onCreate`, `onRemove`, `label`):
- `when?: OptionalStateData<unknown>` — Optional condition evaluated by JS truthiness. When omitted, children stay active and animate on `appear`, `key`, or reactive child `State` swaps.
- `key?: OptionalStateData<unknown>` — Reactive key; changing its value (`!Object.is`) leaves the current branch and mounts a fresh branch.
- `fallback?: BrTransitionFallback` — Optional branch rendered while `when` is falsy.
- `preset?: OptionalStateData<BrTransitionPreset>` — Built-in preset (`'fade'` default, `'scale'`, `'slide-up'`, `'slide-down'`, `'slide-left'`, `'slide-right'`, `'collapse'`, `'none'`). Automatically respects `BrConfig`'s `--br-config-duration-transition` and `prefers-reduced-motion`.
- `mode?: OptionalStateData<BrTransitionMode>` — Branch switch mode (`'simultaneous'` default, `'out-in'`, `'in-out'`).
- `axis?: OptionalStateData<BrTransitionAxis>` — Measured axis for `collapse` (`'vertical'` default or `'horizontal'`).
- `appear?: OptionalStateData<boolean>` — Runs enter transition on initial mount when `true` (default `false`).
- `keepMounted?: OptionalStateData<boolean>` — When `true`, toggles `hidden` after leave instead of unmounting, preserving inner DOM state.
- `duration`, `delay`, `easing`, `distance`, `scale` — Optional reactive per-instance overrides applied as CSS custom properties / timing function during transitions.
- `onBeforeEnter`, `onEnter`, `onAfterEnter`, `onBeforeLeave`, `onLeave`, `onAfterLeave` — Lifecycle hooks; returning a `Promise` or Web `Animation` from `onEnter` / `onLeave` awaits completion and auto-cancels on interruption or teardown.
- `BrTransition.Default` — Scoped default provider for `preset`, `mode`, `axis`, `appear`, `keepMounted`, `duration`, `easing`, `delay`, `distance`, and `scale`.

## `BrIcon` (`src/components/icon/icon.ts`)

```ts
new BrIcon(icon: StateData<string>, options?: BrIconOptions)
```

Extends `BrElement<'svg'>` to render a 24x24 `<svg viewBox="0 0 24 24">` containing a `<path>` element. Pass either a named path import from `src/enums/icons.enum.ts` (for tree-shaking) or any custom SVG path string, statically or wrapped in a `State<string>`. Styles are loaded from `src/components/icon/icon.scss` using the `.br:icon` class selector (`1.25rem` / `20px` width/height, `fill: currentColor`). Icons follow their surrounding text color without independent opacity reduction — only dimming when the surrounding text itself uses reduced opacity (such as muted secondary items or disabled controls) or when hidden (`opacity: 0`).

```ts
import { BrIcon } from '../components/icon/icon'
import { Add, Check } from '../enums/icons.enum'
import { State } from '../utils/state'

const staticIcon = new BrIcon(Add)
const reactiveIcon = new BrIcon(new State(Check))
const customIcon = new BrIcon('M2 2h12v12H2z')
```

### `BrIconOptions`

Alias of `BrElementOptions<'svg'>`.

### Static Constants

- **`BrIcon.Classes`**:
	- `Icon`: `'br:icon'`

## `manageChildren` (`src/components/_utils.ts`)

```ts
manageChildren(
	children: OptionalComponentChildren,
	refs: BrComponent<any>[],
	subscribers: (() => void)[],
	childSubscribers: Map<number, () => void>,
	updateHTMLStructure: () => unknown
): void
```

Internal child synchronization helper used by container components. Normalizes `BrComponent`, `string`, `number`, and reactive `State` children via `mountChildSlot()`, updates reactive primitive text states in place, swaps displaced child components, cleans up stale subscriptions, and triggers `updateHTMLStructure` when child structure changes.

## `renderChildren` (`src/components/_utils.ts`)

```ts
renderChildren(container: ParentNode, refs: BrComponent<any>[]): void
```

Flattens `refs` via `.nodes()` and calls `container.replaceChildren(...)` so container components render both single-node components and multi-node components such as `BrFragment`.

## `syncRange` & `clearRange` (`src/components/_utils.ts`)

```ts
syncRange(start: Comment, end: Comment, nextNodes: Node[]): void
clearRange(start: Comment | undefined, end: Comment | undefined): void
```

Shared `Comment`-boundary DOM reconciliation helpers used by `BrFragment` and `BrFor`. `syncRange` removes stale nodes strictly between `start` and `end` and inserts backwards from `end` without detaching unchanged in-place nodes; `clearRange` removes any remaining nodes strictly between `start` and `end`.

## `BrButton` (`src/components/button/button.ts`)

```ts
new BrButton(
	options: BrButtonOptions,
	children: OptionalComponentChildren
)
```

Extends `BrElement<'button'>` with support for static or reactive child lists, `id`, `className`, `attributes`, visual `br:variant` attributes, and `br:size` presets. Styles are loaded from `src/components/button/button.scss` using the `.br:button` class selector, scaling from compact (`2rem` default height, `0.25rem` radius, `14px` font) to comfortable density (`2.5rem` default height, `1.25rem` radius, `16px` font) under `br:density="comfortable"` or `br:density="auto"` on `(pointer: coarse)`.

```ts
import { BrButton } from '../components/button/button'
import { State } from '../utils/state'

const label = new State('Save')
const button = new BrButton({
	variant: [BrButton.Variant.Colored],
	size: BrButton.Size.Medium,
	events: {
		click: () => {
			label.set('Saved')
		}
	}
}, [label])
```

### `BrButtonOptions`

Extends `BrElementOptions<'button'>` with optional reactive fields:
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
	- `Icon`: `'icon'` (1:1 square aspect ratio matching the active `BrButton.Size`)
- **`BrButton.Size`**:
	- `Small`: `'small'`
	- `Medium`: `'medium'`
	- `Large`: `'large'`
- **`BrButton.Type`**:
	- `Button`: `'button'`
	- `Submit`: `'submit'`
	- `Reset`: `'reset'`

## `BrHeading` (`src/components/heading/heading.ts`)

```ts
new BrHeading(
	options: BrHeadingOptions,
	children: OptionalComponentChildren
)
```

Extends `BrElement<BrHeadingTag>` to render a semantic `<h1>`–`<h6>` heading element with static or reactive child lists, `id`, `className`, and `attributes`. Styles are loaded from `src/components/heading/heading.scss` using `.br:heading` with `&:is(h1)`–`&:is(h6)` tag selectors mapped to `--br-config-font-size-xxl` down to `--br-config-font-size-m`.

```ts
import { BrHeading } from '../components/heading/heading'

const title = new BrHeading({}, ['Page Title'])
const subtitle = new BrHeading({
	level: BrHeading.Level.H2,
}, ['Section'])
```

### `BrHeadingOptions`

Extends `BrElementOptions<BrHeadingTag>` with optional heading level:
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

## `BrLink` (`src/components/link/link.ts`)

```ts
new BrLink(
	options: BrLinkOptions,
	children: OptionalComponentChildren
)
```

Extends `BrElement<'a'>` to render a simple `<a>` anchor element with static or reactive child lists, `id`, `className`, `attributes`, and reactive link attributes. Styles are loaded from `src/components/link/link.scss` using the `.br:link` class selector.

```ts
import { BrLink } from '../components/link/link'

const link = new BrLink({
	href: 'https://example.com/docs',
	target: BrLink.Target.Blank,
	rel: 'noopener noreferrer',
}, ['Documentation'])
```

### `BrLinkOptions`

Extends `BrElementOptions<'a'>` and `RouterLinkOptions` with optional reactive fields:
- `href?: OptionalStateData<string>` — Target URL for the `href` attribute (removed when `undefined`). Resolved through `router.resolve()` when `router` is configured.
- `target?: OptionalStateData<BrLink.Target | string>` — Anchor browsing context (`_self`, `_blank`, `_parent`, `_top`, or a custom target name; removed when empty or `undefined`).
- `rel?: OptionalStateData<string>` — Relationship string written to `rel` (removed when empty or `undefined`).
- `download?: OptionalStateData<boolean | string>` — Sets `download=""` when `true`, `download="<filename>"` when a string, or removes the attribute when `false`/`undefined`.
- `router?: Router | boolean` — Enables SPA click interception and active `aria-current` tracking (`true` uses `Router.default`).
- `replace?: boolean` — Replaces the current history entry instead of pushing when navigating via SPA click.
- `exact?: boolean` — Whether active `aria-current` matching requires an exact path match (defaults to `true`; set `false` for prefix matching).
- `ariaCurrent?: string | false` — Value written to `aria-current` while active (defaults to `'page'`; pass `false` to disable automatic `aria-current`).

### Static Constants

- **`BrLink.Classes`**:
	- `Link`: `'br:link'`
- **`BrLink.Target`**:
	- `Self`: `'_self'`
	- `Blank`: `'_blank'`
	- `Parent`: `'_parent'`
	- `Top`: `'_top'`

## `BrLinkButton` (`src/components/link-button/link-button.ts`)

```ts
new BrLinkButton(
	options: BrLinkButtonOptions,
	children: OptionalComponentChildren
)
```

Extends `BrElement<'a'>` to render an `<a>` element styled identically to `BrButton` by reusing `src/components/button/button.scss` (`.br:button`). When `disabled` is `true`, `aria-disabled="true"` is set and `href` is removed to prevent navigation.

```ts
import { BrLinkButton } from '../components/link-button/link-button'

const cta = new BrLinkButton({
	href: '/getting-started',
	variant: [BrLinkButton.Variant.Filled],
	size: BrLinkButton.Size.Medium,
}, ['Get Started'])
```

### `BrLinkButtonOptions`

Extends `BrLinkOptions` with optional reactive button fields:
- `variant?: OptionalStateData<_Variant[]>` — List of `BrLinkButton.Variant` values joined by spaces into the `br:variant` attribute. Defaults to `[BrButton.Variant.Colored]` (`'colored'`) when omitted or `undefined`, and removes `br:variant` when explicitly `[]`.
- `size?: OptionalStateData<_Size>` — Single `BrLinkButton.Size` preset written to the `br:size` attribute (removed when `undefined`).
- `disabled?: OptionalStateData<boolean>` — Disables the link button via `aria-disabled="true"` and removes `href` while `true` (defaults to `false`).

### Static Constants

- **`BrLinkButton.Attributes`**: Re-exports `BrButton.Attributes` (`Variant`, `Size`)
- **`BrLinkButton.Classes`**: Re-exports `BrButton.Classes` (`Button`)
- **`BrLinkButton.Variant`**: Re-exports `BrButton.Variant` (`Filled`, `Tonal`, `Colored`, `Transparent`, `Outlined`, `Icon`)
- **`BrLinkButton.Size`**: Re-exports `BrButton.Size` (`Small`, `Medium`, `Large`)
- **`BrLinkButton.Target`**: `Self`, `Blank`, `Parent`, `Top`

## `BrToggleButton` (`src/components/toggle-button/toggle-button.ts`)

```ts
new BrToggleButton(
	options?: BrToggleButtonOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrElement<'label'>` to render a `<label class="br:button">` styled identically to `BrButton` via `src/components/button/button.scss`, wrapping a full-bleed visually hidden `<input type="checkbox">` overlay (`pointer-events: auto`) followed by direct button children. While unchecked, `br:variant` uses `options.variant`. When checked, `br:variant` switches to `'filled'` (or `'icon filled'` when `BrToggleButton.Variant.Icon` is included) and restores the configured variant tokens upon unchecking.

```ts
import { Bookmark } from '../enums/icons.enum'
import { BrIcon } from '../components/icon/icon'
import { BrToggleButton } from '../components/toggle-button/toggle-button'
import { State } from '../utils/state'

const bookmarked = new State(false)
const toggleBtn = new BrToggleButton({
	name: 'bookmark',
	variant: [BrToggleButton.Variant.Outlined],
	size: BrToggleButton.Size.Medium,
	checked: bookmarked,
}, [
	new BrIcon(Bookmark),
	State.computed(() => (bookmarked.value ? 'Bookmarked' : 'Bookmark')),
])
```

### Methods & Getters

- `.input: HTMLInputElement | undefined` — Underlying `<input type="checkbox">` element when instantiated.
- `.checked: boolean` (get / set) — Reads or updates the checked state, syncs any reactive `checked` `State`, and updates `br:variant`.
- `.name: string` — Configured form control `name`.
- `.value: string` — Configured form control `value` (defaults to `'on'` when unset).
- `.toggle(force?: boolean): boolean` — Toggles `checked` (or forces it to `force`) and returns the resulting boolean.

### `BrToggleButtonOptions`

Extends `Omit<BrElementOptions<'label'>, 'id'>` with optional reactive fields (routing `id` exclusively to the inner `<input>`):
- `checked?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` synchronized on native `change` events.
- `variant?: OptionalStateData<BrToggleButtonVariant[]>` — Unchecked `BrToggleButton.Variant` tokens joined into `br:variant` (switches to `filled` when checked, preserving `icon` if present).
- `size?: OptionalStateData<BrToggleButtonSize>` — Single `BrToggleButton.Size` preset written to `br:size`.
- `id?: OptionalStateData<string>` — Forwarded to the inner `<input>` element.
- `name?: OptionalStateData<string>` — Forwarded to the inner `<input>` element.
- `value?: OptionalStateData<string>` — Form submission value on `<input>` (defaults to `'on'`).
- `disabled?: OptionalStateData<boolean>` — Disables the inner `<input>` and applies muted button styling.
- `required?: OptionalStateData<boolean>` — Sets `required` on the inner `<input>`.
- `ariaLabel?: OptionalStateData<string>` — Maps to `aria-label` on `<input>`.
- `ariaLabelledBy?: OptionalStateData<string>` — Maps to `aria-labelledby` on `<input>`.
- `ariaDescribedBy?: OptionalStateData<string>` — Maps to `aria-describedby` on `<input>`.
- `ariaInvalid?: OptionalStateData<boolean>` — Sets `aria-invalid="true"` on `<input>` and applies error border/focus styling.
- `parts?: BrToggleButtonParts` — Optional descendant `BrElementOptions` (`{ input?: BrElementOptions<'input'> }`).

### Static Constants

- **`BrToggleButton.Default`**: Scoped defaults provider (`style`, `size`, `variant`, `name`, `disabled`, `required`, `ariaDescribedBy`, `ariaInvalid`)
- **`BrToggleButton.Attributes`**: Re-exports `BrButton.Attributes` (`Variant`, `Size`)
- **`BrToggleButton.Classes`**: Re-exports `BrButton.Classes` (`Button`)
- **`BrToggleButton.Variant`**: Re-exports `BrButton.Variant` (`Filled`, `Tonal`, `Colored`, `Transparent`, `Outlined`, `Icon`)
- **`BrToggleButton.Size`**: Re-exports `BrButton.Size` (`Small`, `Medium`, `Large`)

## `BrPopover` (`src/components/popover/popover.ts`)

```ts
new BrPopover(
	options: BrPopoverOptions,
	children: OptionalComponentChildren
)
```

Extends `BrComponent<DocumentFragment>` as a lazy, comment-anchored wrapper around the native HTML Popover API (`<div popover>`). Place `BrPopover` inside component `children`: while closed it renders only comment markers (`<!--br:popover-->` / `<!--/br:popover-->`) with zero child DOM nodes; on open it mounts `<div popover>` and its children in-place inside the enclosing `DefaultsMap` and `BrContext`, anchors to an element (`anchor` or `source`) or falls back to the last tracked pointer coordinate, and flips/clamps within the viewport using the 25-preset placement grid (`BrPopover.Position`). Supports instance `.open(options?)`, `.close()`, `.toggle(options?)`, and `.reposition()` methods alongside optional two-way `open: State<boolean>` synchronization via native `toggle` events. Styles are loaded from `src/components/popover/popover.scss` using `.br:popover` (`left: var(--br-popover-x)`, `top: var(--br-popover-y)`, `inset: auto`, `margin: 0`), `&:popover-open`, `transition-behavior: allow-discrete`, and `@starting-style`. Custom `left`, `top`, or `inset` styles passed via `style` or CSS override the computed CSS variables.

```ts
import { BrElement } from '../components/element/element'
import { BrPopover } from '../components/popover/popover'
import { State } from '../utils/state'

const open = new State(false)
const popover = new BrPopover({
	id: 'info-popover',
	mode: BrPopover.Mode.Auto,
	open,
	role: BrPopover.Role.Dialog,
	ariaLabel: 'Information',
	position: BrPopover.Position.CenterBottomToRight,
	gap: 8,
}, ['Popover content'])

// Mount popover inside component children (renders only comment markers while closed)
const root = new BrElement('div', {}, [popover])

// Open via State or instance .open() (omit anchor/source to position at the pointer)
await popover.open({ anchor: triggerElement })
```

### Positioning Precedence & Viewport Updates

When open, `BrPopover` resolves its base target in the following order:
1. Per-open `anchor` passed to `.open()` or `.toggle()`.
2. Per-open `source` (`ShowPopoverOptions`).
3. Per-open `pointer` (`{ x, y }`).
4. Native invoker `source` captured from `beforetoggle` / `toggle`.
5. Constructor `anchor` option (supports reactive `State`).
6. Constructor `pointer` option (supports reactive `State`).
7. Last tracked document `pointermove` / `pointerdown` coordinate snapshotted when opening.

While one or more popovers are open, `BrPopover` listens to `window` `resize` and capture-phase `scroll` events (ignoring scrolls originating inside the popover itself) to keep coordinates aligned, detaching both listeners once all popovers close.

### Methods & Getters

- `.isOpen: boolean` — Whether the popover is currently open in the top layer.
- `.popoverElement: HTMLDivElement | undefined` — Active `<div popover>` DOM element while open, or `undefined` when closed.
- `.open(options?: BrPopoverOpenOptions): Promise<void>` — Lazily mounts `<div popover>` and its children in-place inside the captured defaults scope, opens via `showPopover()`, applies any anchor/pointer/placement overrides, waits for closing animations on close, tears down the DOM, and resolves. Calling `.open()` while already open updates placement if options are passed and returns the active promise.
- `.close(): void` — Closes the popover via `hidePopover()` (preserving computed `--br-popover-x` / `--br-popover-y` during exit transitions), tears down the DOM after animations settle, and updates `open` if reactive.
- `.toggle(options?: BrPopoverToggleOptions | boolean): boolean` — Toggles the popover open/closed and returns the resulting open state.
- `.reposition(): void` — Recomputes and applies `--br-popover-x`, `--br-popover-y`, `--br-popover-margin`, `--br-popover-min-width`, `--br-popover-origin-x`, `--br-popover-origin-y`, and `--br-popover-scale` while the popover is open and connected. For anchored popovers, `--br-popover-scale` compares popover size against anchor size along the placement axis (width for vertical `Center*` placements, height for horizontal `Left*`/`Right*` placements): larger popovers scale up (`< 1` → `1`), smaller popovers reverse (`> 1` → `1`), and equal-sized popovers omit scaling (`1`).

### Placement & Open Option Types

- **`BrPopoverAnchor`**: `Element | BrComponent<any>` — Raw DOM element or `BrComponent` whose `.element()` is measured as the anchor rect.
- **`BrPopoverPoint`**: `{ x: number, y: number }` — Viewport coordinate pair in pixels.
- **`BrPopoverPosition`**: `(typeof BrPopover.Position)[keyof typeof BrPopover.Position]` — Union of the 25 `BrPopover.Position` presets.
- **`BrPopoverOpenOptions`**: Extends `ShowPopoverOptions` (`source?: HTMLElement`) with optional per-open overrides:
	- `anchor?: BrPopoverAnchor`
	- `pointer?: BrPopoverPoint`
	- `position?: BrPopoverPosition`
	- `gap?: number`
	- `padding?: number`
	- `margin?: number`
	- `matchAnchorWidth?: boolean`
- **`BrPopoverToggleOptions`**: `TogglePopoverOptions & BrPopoverOpenOptions` — Combines native `force` / `source` with per-open placement overrides.

### `BrPopoverOptions`

Extends `BrElementOptions<'div'>` (inheriting reactive `id`, `className`, and `attributes`) with optional reactive fields:
- `mode?: OptionalStateData<'auto' | 'manual' | 'hint'>` — Native `popover` attribute mode; invalid or `undefined` values fall back to `BrPopover.Mode.Auto` (`'auto'`).
- `open?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` controlling open state (syncs on native `toggle` events).
- `role?: OptionalStateData<_Role>` — WAI-ARIA `role` attribute (`BrPopover.Role` or custom role string; removed when empty or `undefined`).
- `ariaLabel?: OptionalStateData<string>` — Maps to `aria-label` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Maps to `aria-labelledby` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Maps to `aria-describedby` (removed when empty or `undefined`).
- `anchor?: OptionalStateData<BrPopoverAnchor>` — Element or `BrComponent` used as the anchor target.
- `pointer?: OptionalStateData<BrPopoverPoint>` — Explicit viewport `{ x, y }` coordinate used when no anchor is active.
- `position?: OptionalStateData<BrPopoverPosition>` — Placement preset from `BrPopover.Position`; defaults to `BrPopover.Position.CenterBottom` (`'center-bottom'`).
- `gap?: OptionalStateData<number>` — Distance in px between the anchor/pointer and the popover on outside placements (defaults to `8`; invalid or negative values fall back to `8`).
- `padding?: OptionalStateData<number>` — Alignment offset in px on edge-aligned placements (defaults to `0`; invalid or negative values fall back to `0`).
- `margin?: OptionalStateData<number>` — Minimum viewport edge margin in px and `--br-popover-margin` override (defaults to `8`; invalid or negative values fall back to `8`).
- `matchAnchorWidth?: OptionalStateData<boolean>` — Defaults to `false` on `BrPopover` (`true` on `BrMenu` and `BrComboBox`). When `true`, sets `--br-popover-min-width` to the anchor's width for above, center, and bottom (`Center*`) placements (clamped to `calc(100dvw - var(--br-popover-margin) * 2)`). Left/right placements and pointer-only popovers clear `--br-popover-min-width`.

### Static Constants

- **`BrPopover.Classes`**:
	- `Popover`: `'br:popover'`
- **`BrPopover.CSSVars`**:
	- `X`: `'--br-popover-x'`
	- `Y`: `'--br-popover-y'`
	- `Margin`: `'--br-popover-margin'`
	- `MinWidth`: `'--br-popover-min-width'`
	- `OriginX`: `'--br-popover-origin-x'`
	- `OriginY`: `'--br-popover-origin-y'`
	- `Scale`: `'--br-popover-scale'`
- **`BrPopover.Mode`**:
	- `Auto`: `'auto'`
	- `Manual`: `'manual'`
	- `Hint`: `'hint'`
- **`BrPopover.Role`**:
	- `Dialog`: `'dialog'`
	- `Menu`: `'menu'`
	- `Listbox`: `'listbox'`
	- `Tooltip`: `'tooltip'`
	- `Region`: `'region'`
	- `Status`: `'status'`
- **`BrPopover.Position`** (25 placement presets):
	- Left column: `LeftTop` (`'left-top'`), `LeftCenterToBottom` (`'left-center-to-bottom'`), `LeftCenter` (`'left-center'`), `LeftCenterToTop` (`'left-center-to-top'`), `LeftBottom` (`'left-bottom'`)
	- Right column: `RightTop` (`'right-top'`), `RightCenterToBottom` (`'right-center-to-bottom'`), `RightCenter` (`'right-center'`), `RightCenterToTop` (`'right-center-to-top'`), `RightBottom` (`'right-bottom'`)
	- Center column (top/bottom edges): `CenterTopToRight` (`'center-top-to-right'`), `CenterTop` (`'center-top'`), `CenterTopToLeft` (`'center-top-to-left'`), `CenterBottomToRight` (`'center-bottom-to-right'`), `CenterBottom` (`'center-bottom'`), `CenterBottomToLeft` (`'center-bottom-to-left'`)
	- Center overlay presets: `CenterCenterLeftTop` (`'center-center-left-top'`), `CenterCenterLeft` (`'center-center-left'`), `CenterCenterLeftBottom` (`'center-center-left-bottom'`), `CenterCenterTop` (`'center-center-top'`), `CenterCenter` (`'center-center'`), `CenterCenterBottom` (`'center-center-bottom'`), `CenterCenterRightTop` (`'center-center-right-top'`), `CenterCenterRight` (`'center-center-right'`), `CenterCenterRightBottom` (`'center-center-right-bottom'`)

## `BrTooltip` (`src/components/tooltip/tooltip.ts`)

```ts
new BrTooltip(
	options: BrTooltipOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrFragment` to attach hover, touch long-press, and keyboard (`:focus-visible`) tooltip behavior directly onto wrapped trigger elements without inserting any wrapper DOM nodes. Lazily mounts an internal `BrPopover` (`role="tooltip"`, using `popover="hint"` when supported or `"manual"` fallback—and `"manual"` during touch long-press so releasing a finger never prematurely light-dismisses it—so open `auto` popovers are never light-dismissed) only while open. Defaults to plain-text `content` and pointer-based positioning (`target: BrTooltip.Target.Pointer`, `position: BrTooltip.Position.CenterTop`, `gap: 16`), with opt-in `BrTooltip.Target.Anchor` (`gap: 8`), optional rich `BrComponent` children (`[br:rich]`), anchored touch long-press (at least `450ms`, suppressing trailing `contextmenu`/`click` on release, auto-closing after `1500ms` on release by default like Android, or staying open until outside tap/`Escape` when `interactive: true`), keyboard `:focus-visible` anchor fallback, optional `interactive` hover bridge, `Escape` dismissal without moving focus, token-safe `aria-describedby` / `aria-labelledby` linking, and `BrTooltip.Default`. Styles are loaded from `src/components/tooltip/tooltip.scss`.

```ts
import { BrButton } from '../components/button/button'
import { BrElement } from '../components/element/element'
import { BrTooltip } from '../components/tooltip/tooltip'

// Plain-text pointer default (no wrapper DOM element)
const plainTip = new BrTooltip({
	content: 'Save changes',
}, [
	new BrButton({}, ['Save']),
])

// Opt-in anchor mode with rich content
const richTip = new BrTooltip({
	target: BrTooltip.Target.Anchor,
	position: BrTooltip.Position.CenterBottom,
	content: ['Save ', new BrElement('kbd', {}, ['Ctrl+S'])],
}, [
	new BrButton({}, ['Save As']),
])
```

### Methods & Getters

- `.isOpen: boolean` — Whether the tooltip popover is currently open.
- `.popover: BrPopover | undefined` — Lazily created internal `BrPopover` instance once opened, or `undefined` while idle.
- `.show(options?: BrTooltipShowOptions): void` — Opens the tooltip immediately, optionally overriding `anchor` or `pointer`.
- `.hide(): void` — Closes the tooltip immediately and restores any linked trigger ARIA attributes.
- `.reposition(): void` — Recomputes tooltip placement while open.

### `BrTooltipOptions`

Extends `BrFragmentOptions` with optional reactive fields:
- `content?: BrTooltipContent` — Plain text, reactive `State`, or rich `ComponentChild` array (empty/undefined suppresses opening).
- `open?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` controlling open state.
- `disabled?: OptionalStateData<boolean>` — Disables opening and closes immediately when set `true`.
- `target?: OptionalStateData<BrTooltipTarget>` — `'pointer'` (default) or `'anchor'` for hover triggers; `:focus-visible` and touch long-press always anchor to the trigger element.
- `position?: OptionalStateData<BrTooltipPosition>` — Any `BrPopover.Position` preset (defaults to `BrTooltip.Position.CenterTop`).
- `gap?: OptionalStateData<number>` — Spacing in px from pointer/anchor (defaults to `16` for pointer, `8` for anchor).
- `padding?: OptionalStateData<number>` / `margin?: OptionalStateData<number>` — Alignment offset and viewport margin forwarded to `BrPopover`.
- `openDelay?: OptionalStateData<number>` — Hover open delay in ms (defaults to `450`; touch long-press uses `Math.max(450, openDelay)` so quick taps are never hijacked).
- `closeDelay?: OptionalStateData<number>` — Hover close delay in ms (defaults to `0`, or `100` when `interactive` is `true`; non-interactive touch long-press auto-closes after `Math.max(1500, closeDelay)` ms on release).
- `followPointer?: OptionalStateData<boolean>` — Continuously updates coordinates on `pointermove` while open in pointer mode.
- `interactive?: OptionalStateData<boolean>` — Sets `br:interactive` (`pointer-events: auto`) and keeps the tooltip open while hovered.
- `closeOnClick?: OptionalStateData<boolean>` — Closes immediately on `pointerdown` / `click` (defaults to `true`).
- `ariaMode?: OptionalStateData<BrTooltipAriaMode>` — `'describedby'` (default), `'labelledby'`, or `'none'`, preserving pre-existing ARIA ID tokens.
- `container?: OptionalStateData<ParentNode>` — Optional mount target for the lazy tooltip popover (defaults to `document.body`; useful inside fullscreen elements).
- `style?: StyleOption` / `parts?: BrTooltipParts` — Inline styles and `BrElementOptions<'div'>` for the internal `tooltip` popover element.

### Static Constants & Scoped Defaults

- **`BrTooltip.Default`**: Scoped default provider (`BrTooltipDefaultOptions`: `style`, `disabled`, `target`, `position`, `gap`, `padding`, `margin`, `openDelay`, `closeDelay`, `followPointer`, `interactive`, `closeOnClick`, `ariaMode`, `container`). Rich `content` components inherit outer `.Default` providers while internal `BrPopover` chrome is isolated via `withoutDefaults()`.
- **`BrTooltip.Classes`**: `Popover` (`'br:popover'`), `Tooltip` (`'br:tooltip'`)
- **`BrTooltip.Attributes`**: `Interactive` (`'br:interactive'`), `Rich` (`'br:rich'`), `Target` (`'br:target'`)
- **`BrTooltip.Target`**: `Pointer` (`'pointer'`), `Anchor` (`'anchor'`)
- **`BrTooltip.AriaMode`**: `DescribedBy` (`'describedby'`), `LabelledBy` (`'labelledby'`), `None` (`'none'`)
- **`BrTooltip.Position`**: Re-exported `BrPopover.Position` (25 presets)

## `BrDialog` (`src/components/dialog/dialog.ts`)

```ts
new BrDialog(
	options: BrDialogOptions,
	children: OptionalComponentChildren
)
```

Extends `BrComponent<DocumentFragment>` as a lazy, comment-anchored modal `<dialog>` opened via `showModal()`, with `aria-modal="true"` applied automatically. Place `BrDialog` inside component `children`: while closed it renders only comment markers (`<!--br:dialog-->` / `<!--/br:dialog-->`) with zero child DOM nodes; on open it mounts `<dialog>` and its children in-place inside the enclosing `DefaultsMap` and `BrContext`. Content is structured into an optional `<header>`, a scrollable `<section>` (body `children`), and an optional right-aligned `<footer>`. Supports instance `.open()` / `.close(returnValue?)` alongside two-way `open: State<boolean>` synchronization and configurable Escape dismissal (`dismissible`); clicking outside the dialog backdrop does not close it. Styles are loaded from `src/components/dialog/dialog.scss` using `.br:dialog`, `& > header`, `& > section`, `& > footer`, `&::backdrop`, `&[open]`, and `@starting-style`.

```ts
import { BrButton } from '../components/button/button'
import { BrDialog } from '../components/dialog/dialog'
import { BrElement } from '../components/element/element'
import { BrHeading } from '../components/heading/heading'
import { State } from '../utils/state'

const open = new State(false)
const dialog = new BrDialog({
	header: [new BrHeading({ level: BrHeading.Level.H3 }, ['Delete item'])],
	footer: [
		new BrButton({
			variant: [BrButton.Variant.Outlined],
			events: { click: () => dialog.close('cancel') },
		}, ['Cancel']),
		new BrButton({
			variant: [BrButton.Variant.Filled],
			events: { click: () => dialog.close('delete') },
		}, ['Delete']),
	],
	open,
	role: BrDialog.Role.AlertDialog,
	ariaLabel: 'Delete confirmation',
}, [
	new BrElement('p', {}, ['This action cannot be undone.']),
])

// Place dialog inside component children, then open via open.set(true) or dialog.open()
const root = new BrElement('div', {}, [dialog])
const result = await dialog.open()
```

### Methods & Getters

- `.isOpen: boolean` — Whether the underlying `<dialog>` is currently open.
- `.dialogElement: HTMLDialogElement | undefined` — Active `<dialog>` DOM element while open, or `undefined` when closed.
- `.returnValue: string` — Value passed to the most recent `close(returnValue)` call.
- `.open(): Promise<string>` — Lazily mounts `<dialog>` and its children in-place inside the captured defaults scope, opens modally via `showModal()`, waits for closing CSS animations, tears down the DOM, and resolves with `returnValue`.
- `.close(returnValue?: string): void` — Closes the dialog via `close(returnValue)` and updates `open` if reactive.

### `BrDialogOptions`

Extends `BrElementOptions<'dialog'>` with optional reactive fields (keeping `parts.*` attributes/IDs intact when top-level options are `undefined`):
- `header?: OptionalComponentChildren` — Optional child components or text rendered inside `<header>` above `<section>` (omitted from DOM when empty or `undefined`).
- `footer?: OptionalComponentChildren` — Optional right-aligned child components or text rendered inside `<footer>` below `<section>` (omitted from DOM when empty or `undefined`).
- `id?: OptionalStateData<string>` — Element `id` attribute (removed when empty or `undefined`).
- `open?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` controlling open state (syncs on native `close` events).
- `dismissible?: OptionalStateData<boolean>` — Whether Escape (`cancel` event) may dismiss the dialog (defaults to `true`). Clicking outside the dialog backdrop never closes the dialog.
- `role?: OptionalStateData<'dialog' | 'alertdialog'>` — Optional WAI-ARIA `role` override (`BrDialog.Role.Dialog` or `BrDialog.Role.AlertDialog`; removed when `undefined` or invalid).
- `ariaLabel?: OptionalStateData<string>` — Maps to `aria-label` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Maps to `aria-labelledby` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Maps to `aria-describedby` (removed when empty or `undefined`).
- `parts?: BrDialogParts` — Optional `BrElementOptions` (`header`, `section`, `footer`) for the internal structural elements (never including the root `<dialog>` itself).

### Static Constants

- **`BrDialog.Classes`**:
	- `Dialog`: `'br:dialog'`
- **`BrDialog.Role`**:
	- `Dialog`: `'dialog'`
	- `AlertDialog`: `'alertdialog'`

## `BrDrawer` (`src/components/drawer/drawer.ts`)

```ts
new BrDrawer(
	options: BrDrawerOptions,
	children: OptionalComponentChildren
)
```

Extends `BrComponent<DocumentFragment>` as a lazy, comment-anchored slide-over modal `<dialog>` opened via `showModal()`, with `aria-modal="true"` and `br:side` (`'left'`, `'right'`, `'top'`, or `'bottom'`) applied automatically. Place `BrDrawer` inside component `children`: while closed it renders only comment markers (`<!--br:drawer-->` / `<!--/br:drawer-->`) and loads its `<dialog>` and children only when open, inheriting `DefaultsMap` and `BrContext` from its tree position. Content is structured into an optional sticky `<header>`, a scrollable `<section>` (body `children`), and an optional right-aligned `<footer>`. Supports instance `.open()`, `.close(returnValue?)`, and `.toggle(force?)` alongside two-way `open: State<boolean>` synchronization and configurable Escape + backdrop click dismissal (`dismissible`, ignoring drags that originate inside the drawer). Styles are loaded from `src/components/drawer/drawer.scss` using `.br:drawer`, `&[br\:side=left|right|top|bottom]`, `& > header`, `& > section`, `& > footer`, `&::backdrop`, `&[open]`, and `@starting-style`.

```ts
import { BrButton } from '../components/button/button'
import { BrDrawer } from '../components/drawer/drawer'
import { BrElement } from '../components/element/element'
import { BrHeading } from '../components/heading/heading'
import { State } from '../utils/state'

const open = new State(false)
const drawer = new BrDrawer({
	side: BrDrawer.Side.Left,
	header: [new BrHeading({ level: BrHeading.Level.H5 }, ['Menu'])],
	footer: [
		new BrButton({
			variant: [BrButton.Variant.Outlined],
			events: { click: () => drawer.close('close') },
		}, ['Close']),
	],
	open,
	role: BrDrawer.Role.Dialog,
	ariaLabel: 'Navigation menu',
}, [
	new BrElement('p', {}, ['Slide-over navigation or detail panel.']),
])

const root = new BrElement('div', {}, [drawer])
const result = await drawer.open()
```

### Methods & Getters

- `.isOpen: boolean` — Whether the underlying `<dialog>` is currently open.
- `.drawerElement: HTMLDialogElement | undefined` — Active `<dialog>` DOM element while open, or `undefined` when closed.
- `.returnValue: string` — Value passed to the most recent `close(returnValue)` call.
- `.side: BrDrawerSide` — Resolved edge placement (`'left'`, `'right'`, `'top'`, or `'bottom'`; defaults to `'left'`).
- `.open(): Promise<string>` — Lazily mounts `<dialog>` and its children in-place inside the captured defaults scope, opens modally via `showModal()`, waits for closing CSS animations, tears down the DOM, and resolves with `returnValue`.
- `.close(returnValue?: string): void` — Closes the drawer via `close(returnValue)` and updates `open` if reactive.
- `.toggle(force?: boolean): boolean` — Toggles the drawer open or closed (or sets it to `force`) and returns the resulting open state.

### `BrDrawerOptions`

Extends `BrElementOptions<'dialog'>` with optional reactive fields (keeping `parts.*` attributes/IDs intact when top-level options are `undefined`):
- `side?: OptionalStateData<'left' | 'right' | 'top' | 'bottom'>` — Viewport edge preset (`BrDrawer.Side.*`; invalid or `undefined` values fall back to `BrDrawer.Side.Left`).
- `header?: OptionalComponentChildren` — Optional child components or text rendered inside `<header>` above `<section>` (omitted from DOM when empty or `undefined`).
- `footer?: OptionalComponentChildren` — Optional right-aligned child components or text rendered inside `<footer>` below `<section>` (omitted from DOM when empty or `undefined`).
- `id?: OptionalStateData<string>` — Element `id` attribute (removed when empty or `undefined`).
- `open?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` controlling open state (syncs on native `close` events).
- `dismissible?: OptionalStateData<boolean>` — Whether Escape (`cancel` event) and outside backdrop clicks dismiss the drawer (defaults to `true`). Dragging from inside the drawer onto the backdrop does not dismiss it.
- `role?: OptionalStateData<'dialog' | 'alertdialog'>` — Optional WAI-ARIA `role` override (`BrDrawer.Role.Dialog` or `BrDrawer.Role.AlertDialog`; removed when `undefined` or invalid).
- `ariaLabel?: OptionalStateData<string>` — Maps to `aria-label` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Maps to `aria-labelledby` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Maps to `aria-describedby` (removed when empty or `undefined`).
- `parts?: BrDrawerParts` — Optional `BrElementOptions` (`header`, `section`, `footer`) for the internal structural elements (never including the root `<dialog>` itself).

### Static Constants

- **`BrDrawer.Attributes`**:
	- `Side`: `'br:side'`
- **`BrDrawer.Classes`**:
	- `Drawer`: `'br:drawer'`
- **`BrDrawer.CSSVars`**:
	- `Size`: `'--br-drawer-size'`
- **`BrDrawer.Side`**:
	- `Left`: `'left'`
	- `Right`: `'right'`
	- `Top`: `'top'`
	- `Bottom`: `'bottom'`
- **`BrDrawer.Role`**:
	- `Dialog`: `'dialog'`
	- `AlertDialog`: `'alertdialog'`

## `BrCheckBox` (`src/components/checkbox/checkbox.ts`)

```ts
new BrCheckBox(
	options: BrCheckBoxOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrElement<'label'>` to render a `<label>` (at least `24px` / `1.5rem` tall and wide) wrapping an accessible `<input type="checkbox">` (`BrElement<'input'>`), a CSS-styled indicator box (`BrElement<'span'>`) containing a `BrIcon` rendered with `Icons.Check` (`src/enums/icons.enum.ts`), and an optional trailing `<span>` (`BrElement<'span'>`) for label `children`. Supports two-way reactive `checked` and `indeterminate` `State` bindings via native `change` events alongside `toggle()`. Styles are loaded from `src/components/checkbox/checkbox.scss` using `.br:checkbox`, `&[br:size=small]` (`16px` / `1rem` indicator box, `12px` / `0.75rem` icon, and `--br-config-font-size-s`), `&:has(> input[type="checkbox"]:disabled)`, `&:checked + span`, `&:indeterminate + span`, `&:focus-visible + span`, and `&[aria-invalid="true"]`.

```ts
import { BrCheckBox } from '../components/checkbox/checkbox'
import { State } from '../utils/state'

const accepted = new State(false)
const checkbox = new BrCheckBox({
	name: 'terms',
	value: 'yes',
	checked: accepted,
	required: true,
}, ['Accept terms'])
```

### Methods & Getters

- `.input: HTMLInputElement | undefined` — Underlying `<input type="checkbox">` element when instantiated.
- `.checked: boolean` — Gets or sets the checkbox checked state (syncing `options.checked` if reactive).
- `.indeterminate: boolean` — Gets or sets the checkbox indeterminate state (syncing `options.indeterminate` if reactive).
- `.name: string` — Configured form control `name`.
- `.value: string` — Configured form control `value` (defaults to `'on'` when unset).
- `.toggle(force?: boolean): boolean` — Toggles `checked` (or sets it to `force`), clears `indeterminate` inside `State.batch()`, and returns the resulting boolean.

### `BrCheckBoxOptions`

Extends `Omit<BrElementOptions<'label'>, 'id'>` (forwarding `className`, `attributes`, `style`, `events`, `effect`, `onCreate`, and `onRemove` to `<label>`) with optional reactive fields applied to the inner `<input>` and `parts`:
- `id?: OptionalStateData<string>` — Input `id` attribute (removed when empty or `undefined`).
- `name?: OptionalStateData<string>` — Input `name` attribute (removed when empty or `undefined`).
- `value?: OptionalStateData<string>` — Input `value` attribute (removed when `undefined`, letting DOM default to `'on'`).
- `size?: OptionalStateData<BrCheckBoxSize>` — Size preset written to `br:size` on `<label>`: `'small'` (`16px` indicator box) or `'medium'` (`20px` indicator box, default).
- `checked?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` controlling `input.checked` (syncs on `change` events).
- `indeterminate?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` controlling `input.indeterminate` (syncs on `change` events).
- `disabled?: OptionalStateData<boolean>` — Disables the checkbox control (`input.disabled`).
- `required?: OptionalStateData<boolean>` — Marks the checkbox as required (`input.required`).
- `ariaLabel?: OptionalStateData<string>` — Maps to `aria-label` on `<input>` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Maps to `aria-labelledby` on `<input>` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Maps to `aria-describedby` on `<input>` (removed when empty or `undefined`).
- `ariaInvalid?: OptionalStateData<boolean>` — Sets `aria-invalid="true"` on `<input>` when `true` (removed otherwise).
- `parts?: BrCheckBoxParts` — Optional `BrElementOptions` for internal child elements:
	- `input?: BrElementOptions<'input'>`
	- `indicator?: BrElementOptions<'span'>`
	- `content?: BrElementOptions<'span'>`

### Static Constants

- **`BrCheckBox.Attributes`**:
	- `Size`: `'br:size'`
- **`BrCheckBox.Classes`**:
	- `CheckBox`: `'br:checkbox'`
- **`BrCheckBox.Size`**:
	- `Small`: `'small'`
	- `Medium`: `'medium'`

## `BrRadioButton` (`src/components/radio-button/radio-button.ts`)

```ts
new BrRadioButton(
	options: BrRadioButtonOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrElement<'label'>` to render a `<label>` (at least `24px` / `1.5rem` tall and wide) wrapping an accessible `<input type="radio" name="...">`, a CSS-styled indicator circle `<span aria-hidden="true">` (with an animated `::after` center dot when checked), and an optional trailing `<span>` for label `children`. Requires a non-empty `[name]` attribute (throws `TypeError` when `name` is missing, empty, or whitespace-only) and maintains mutual exclusion across active `BrRadioButton` instances sharing the same `name` and `<form>` (or root node outside a `<form>`), syncing both peer DOM `checked` properties and reactive `checked` `State`s inside `State.batch()`. Styles are loaded from `src/components/radio-button/radio-button.scss` using `.br:radio-button`, `&[br:size=small]` (`16px` / `1rem` indicator circle and `--br-config-font-size-s`), `&:has(> input[type="radio"][name]:disabled)`, `&:checked + span`, `&:focus-visible + span`, and `&[aria-invalid="true"]`.

```ts
import { BrRadioButton } from '../components/radio-button/radio-button'
import { State } from '../utils/state'

const isMonthly = new State(true)
const isYearly = new State(false)

const monthly = new BrRadioButton({
	name: 'billing',
	value: 'monthly',
	checked: isMonthly,
}, ['Monthly'])
const yearly = new BrRadioButton({
	name: 'billing',
	value: 'yearly',
	checked: isYearly,
}, ['Yearly'])
```

### Methods & Getters

- `.input: HTMLInputElement | undefined` — Underlying `<input type="radio">` element when instantiated.
- `.checked: boolean` — Gets or sets selection state; setting `true` unchecks same-group peers inside `State.batch()`.
- `.name: string` — Required non-empty form control `name`.
- `.value: string` — Configured form control `value` (defaults to `'on'` when unset).
- `.select(): void` — Selects this radio button (`this.checked = true`) and unchecks same-group peers.

### `BrRadioButtonOptions`

Extends `BrElementOptions<'label'>` with a required `name` and optional reactive fields applied to the inner `<input>` (top-level `id` routes exclusively to `<input>`, and omitted top-level options leave `parts.input` intact):
- `name: StateData<string>` — Required non-empty `[name]` attribute grouping radio buttons (throws `TypeError` if empty or whitespace-only).
- `id?: OptionalStateData<string>` — Input `id` attribute (removed when empty or `undefined`).
- `value?: OptionalStateData<string>` — Input `value` attribute (removed when `undefined`, letting DOM default to `'on'`).
- `size?: OptionalStateData<BrRadioButtonSize>` — Size preset written to `br:size` on `<label>`: `'small'` (`16px` indicator circle) or `'medium'` (`20px` indicator circle, default).
- `checked?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` controlling `input.checked` (syncs on `change` events and peer selection).
- `disabled?: OptionalStateData<boolean>` — Disables the radio control (`input.disabled`).
- `required?: OptionalStateData<boolean>` — Marks the radio group control as required (`input.required`).
- `ariaLabel?: OptionalStateData<string>` — Maps to `aria-label` on `<input>` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Maps to `aria-labelledby` on `<input>` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Maps to `aria-describedby` on `<input>` (removed when empty or `undefined`).
- `ariaInvalid?: OptionalStateData<boolean>` — Sets `aria-invalid="true"` on `<input>` when `true` (removed otherwise).
- `parts?: BrRadioButtonParts` — Optional `BrElementOptions` (`input`, `indicator`, `content`) for the internal `<input>`, indicator `<span>`, and label content `<span>` (never including the root `<label>`).

### Static Constants

- **`BrRadioButton.Attributes`**:
	- `Size`: `'br:size'`
- **`BrRadioButton.Classes`**:
	- `RadioButton`: `'br:radio-button'`
- **`BrRadioButton.Size`**:
	- `Small`: `'small'`
	- `Medium`: `'medium'`

## `BrSwitch` (`src/components/switch/switch.ts`)

```ts
new BrSwitch(
	options: BrSwitchOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrElement<'label'>` to render a `<label>` (at least `24px` / `1.5rem` tall and wide) wrapping an accessible `<input type="checkbox" role="switch">`, an empty CSS-styled pill track `<span aria-hidden="true">` (`36×20px` / `2.25×1.25rem` medium, `28×16px` / `1.75×1rem` small) with an animated `::after` sliding thumb, and an optional trailing `<span>` for label `children`. Supports two-way reactive `checked` `State` binding via native `change` events alongside `.toggle()`. Styles are loaded from `src/components/switch/switch.scss` using `.br:switch`, `&[br:size=small]` (`28×16px` / `1.75×1rem` track, `8px` / `0.5rem` thumb, and `--br-config-font-size-s`), `&:has(> input[type="checkbox"][role="switch"]:disabled)`, `&:checked + span`, `&:focus-visible + span`, and `&[aria-invalid="true"]`.

```ts
import { BrSwitch } from '../components/switch/switch'
import { State } from '../utils/state'

const darkMode = new State(false)
const toggle = new BrSwitch({
	name: 'dark-mode',
	checked: darkMode,
}, ['Dark mode'])
```

### Methods & Getters

- `.input: HTMLInputElement | undefined` — Underlying `<input type="checkbox" role="switch">` element when instantiated.
- `.checked: boolean` — Gets or sets the switch state (syncing `options.checked` if reactive).
- `.name: string` — Configured form control `name`.
- `.value: string` — Configured form control `value` (defaults to `'on'` when unset).
- `.toggle(force?: boolean): boolean` — Toggles `checked` (or forces it to `force`) and returns the resulting boolean.

### `BrSwitchOptions`

Extends `BrElementOptions<'label'>` with optional reactive fields applied to the inner `<input>` (top-level `id` routes exclusively to `<input>`, and omitted top-level options leave `parts.input` intact):
- `id?: OptionalStateData<string>` — Input `id` attribute (removed when empty or `undefined`).
- `name?: OptionalStateData<string>` — Input `name` attribute (removed when empty or `undefined`).
- `value?: OptionalStateData<string>` — Input `value` attribute (removed when `undefined`, letting DOM default to `'on'`).
- `size?: OptionalStateData<BrSwitchSize>` — Size preset written to `br:size` on `<label>`: `'small'` (`28×16px` track) or `'medium'` (`36×20px` track, default).
- `checked?: OptionalStateData<boolean>` — Initial or two-way reactive `State<boolean>` controlling `input.checked` (syncs on `change` events).
- `disabled?: OptionalStateData<boolean>` — Disables the switch control (`input.disabled`).
- `required?: OptionalStateData<boolean>` — Marks the switch as required (`input.required`).
- `ariaLabel?: OptionalStateData<string>` — Maps to `aria-label` on `<input>` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Maps to `aria-labelledby` on `<input>` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Maps to `aria-describedby` on `<input>` (removed when empty or `undefined`).
- `ariaInvalid?: OptionalStateData<boolean>` — Sets `aria-invalid="true"` on `<input>` when `true` (removed otherwise).
- `parts?: BrSwitchParts` — Optional `BrElementOptions` (`input`, `indicator`, `content`) for the internal `<input>`, track `<span>`, and label content `<span>` (never including the root `<label>`).

### Static Constants

- **`BrSwitch.Attributes`**:
	- `Size`: `'br:size'`
- **`BrSwitch.Classes`**:
	- `Switch`: `'br:switch'`
- **`BrSwitch.Size`**:
	- `Small`: `'small'`
	- `Medium`: `'medium'`

## `BrSlider` (`src/components/slider/slider.ts`)

```ts
new BrSlider(options?: BrSliderOptions)
new BrSlider.Default(defaults: BrSliderDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)
```

Extends `BrElement<'div'>` to render a range slider `<div class="br:slider">` wrapping an overlaid native `<input type="range">` (`opacity: 0`), a rounded pill track `<div>` with an accent fill `<span>`, a double-ring animated thumb `<span>`, optional tick marks (`[br:ticks]`), and an optional floating value tooltip (`[br:tooltip]`). Automatically clamps and snaps values to `[min, max]` and `step` (including decimal steps without floating-point drift and `step="any"`), updates `--br-slider-progress` on `[0, 1]`, syncs on both `input` and `change` events, and re-clamps when reactive `min`, `max`, or `step` states change. Supports `horizontal` and `vertical` orientations (`aria-orientation`), scoped `BrSlider.Default`, and `parts`. Styles are loaded from `src/components/slider/slider.scss`.

```ts
import { BrSlider } from '../components/slider/slider'
import { State } from '../utils/state'

const volume = new State(50)
const slider = new BrSlider({
	min: 0,
	max: 100,
	step: 5,
	value: volume,
	ticks: 10,
	tickPlacement: BrSlider.TickPlacement.Both,
	tooltip: true,
	formatTooltip: v => `${v}%`,
	ariaLabel: 'Volume',
	ariaValueText: State.computed(() => `${volume.value}%`),
})
```

### Methods & Getters

- `.input: HTMLInputElement | undefined` — Underlying `<input type="range">` element when instantiated.
- `.min: number` — Effective lower bound (defaults to `0`).
- `.max: number` — Effective upper bound (defaults to `100`).
- `.step: number | 'any'` — Effective step increment (defaults to `1`).
- `.orientation: BrSliderOrientation` — Resolved slider orientation (`'horizontal'` or `'vertical'`).
- `.value: number` — Gets or sets the clamped/stepped numeric slider value (syncing `options.value`).
- `.progress: number` — Normalized slider progress in `[0, 1]`.
- `.stepUp(count?: number): number` — Increments `value` by `count` steps (default `1`, clamped to `[min, max]`) and returns the resulting value.
- `.stepDown(count?: number): number` — Decrements `value` by `count` steps (default `1`, clamped to `[min, max]`) and returns the resulting value.
- `.focus(options?: FocusOptions): void` / `.blur(): void` — Forwards focus or blur to the underlying `<input type="range">`.

### `BrSliderOptions`

Extends `Omit<BrElementOptions<'div'>, 'id'>` with optional reactive fields:
- `id?: OptionalStateData<string>` — Input `id` attribute (routed to `<input>`, removed when empty or `undefined`).
- `name?: OptionalStateData<string>` — Input `name` attribute (removed when empty or `undefined`).
- `min?: OptionalStateData<number>` — Minimum numeric value (defaults to `0`).
- `max?: OptionalStateData<number>` — Maximum numeric value (defaults to `100`).
- `step?: OptionalStateData<BrSliderStep>` — Step increment (`number > 0` or `'any'`; defaults to `1`).
- `value?: OptionalStateData<number>` — Initial or two-way reactive `State<number>` value (defaults to the clamped midpoint between `min` and `max`; syncs on `input` and `change` events).
- `orientation?: OptionalStateData<BrSliderOrientation>` — Axis orientation written to `aria-orientation` (`'horizontal'` or `'vertical'`, defaults to `'horizontal'`).
- `ticks?: OptionalStateData<boolean | number>` — Enables tick marks using numeric `step` (when `true`) or a positive interval number (capped at 100 intervals).
- `tickPlacement?: OptionalStateData<BrSliderTickPlacement>` — Placement relative to the track (`'top'`, `'bottom'`, or `'both'`, defaults to `'both'`).
- `tooltip?: OptionalStateData<boolean>` — Enables a floating value tooltip on hover, drag, and `:focus-visible`.
- `formatTooltip?: (value: number) => string` — Optional tooltip value formatter (defaults to `String(value)`).
- `disabled?: OptionalStateData<boolean>` — Disables the slider control (`input.disabled`).
- `ariaLabel?: OptionalStateData<string>` — Maps to `aria-label` on `<input>` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Maps to `aria-labelledby` on `<input>` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Maps to `aria-describedby` on `<input>` (removed when empty or `undefined`).
- `ariaValueText?: OptionalStateData<string>` — Maps to `aria-valuetext` on `<input>` (removed when empty or `undefined`).
- `ariaInvalid?: OptionalStateData<boolean>` — Sets `aria-invalid="true"` on `<input>` when `true` (removed otherwise).
- `inputEvents?: InputEventMap` — DOM event listeners attached directly to the inner `<input type="range">`.
- `parts?: BrSliderParts` — Optional `BrElementOptions` for internal `input`, `track`, `fill`, `thumb`, `ticks`, and `tooltip` elements.

### Static Constants

- **`BrSlider.Classes`**:
	- `Slider`: `'br:slider'`
- **`BrSlider.Attributes`**:
	- `Ticks`: `'br:ticks'`
	- `Tooltip`: `'br:tooltip'`
- **`BrSlider.CSSVars`**:
	- `Progress`: `'--br-slider-progress'`
	- `TrackSize`: `'--br-slider-track-size'`
	- `ThumbSize`: `'--br-slider-thumb-size'`
	- `DotSize`: `'--br-slider-dot-size'`
- **`BrSlider.Orientation`**:
	- `Horizontal`: `'horizontal'`
	- `Vertical`: `'vertical'`
- **`BrSlider.TickPlacement`**:
	- `Top`: `'top'`
	- `Bottom`: `'bottom'`
	- `Both`: `'both'`

## `BrInput` (`src/components/input/input.ts`)

```ts
new BrInput(options?: BrInputOptions)
```

Extends `BrElement<'div'>` to render a pure single-line `<div class="br:input">` container wrapping a permanently mounted `<input>` alongside optional `leading` and `trailing` adornment slot `<div>`s (omitted when empty). Clicking empty wrapper space or non-interactive adornments forwards focus to `<input>`, while interactive slot children (such as `BrButton`) stay clickable without `<label>` conflict. Supports `outlined` (default), `tonal`, and `transparent` variants, `small`/`medium`/`large` sizes, bottom borders with an animated `2px` accent bottom indicator on focus/active (switching to the error color when `aria-invalid="true"`), two-way `value: State<string>` binding on `input` and `change` without resetting caret position, and `inputEvents` bound directly to `<input>`. Styles are loaded from `src/components/input/input.scss` (sharing `src/components/_input.scss`).

```ts
import { Close, Search } from '../enums/icons.enum'
import { BrButton } from '../components/button/button'
import { BrIcon } from '../components/icon/icon'
import { BrInput } from '../components/input/input'
import { State } from '../utils/state'

const query = new State('')
const searchInput = new BrInput({
	name: 'search',
	value: query,
	type: BrInput.Type.Search,
	placeholder: 'Search...',
	leading: new BrIcon(Search),
	trailing: State.computed(() => (
		query.value
			? new BrButton({
				variant: [BrButton.Variant.Icon],
				size: BrButton.Size.Small,
				events: { click: () => query.set('') },
			}, [new BrIcon(Close)])
			: undefined
	)),
})
```

### Methods & Getters

- `.input: HTMLInputElement | undefined` — Underlying `<input>` element when instantiated.
- `.value: string` — Gets or sets the input string value (caret-safe no-op when unchanged; syncs `options.value` if reactive).
- `.name: string` — Configured form control `name`.
- `.type: BrInputType` — Resolved `<input>` `type` preset (defaults to `'text'`).
- `.focus(options?: FocusOptions): void` — Focuses the underlying `<input>`.
- `.blur(): void` — Blurs the underlying `<input>`.
- `.select(): void` — Selects text inside the underlying `<input>`.
- `.checkValidity(): boolean` — Delegates to `input.checkValidity()`.
- `.reportValidity(): boolean` — Delegates to `input.reportValidity()`.

### `BrInputOptions`

Extends `BrElementOptions<'div'>` (via shared `BaseInputOptions` in `src/components/_input.ts`, routing top-level `id` exclusively to `<input>` and keeping `parts.*` attributes/IDs intact when top-level options are `undefined`) with optional fields:
- `value?: OptionalStateData<string>` — Initial or two-way reactive `State<string>` value synced on `input` and `change`.
- `type?: OptionalStateData<BrInputType>` — Text/data entry `<input>` type (`BrInput.Type.*`; defaults to `'text'`).
- `variant?: OptionalStateData<InputVariant>` — Container variant (`'outlined'`, `'tonal'`, `'transparent'`; defaults to `'outlined'`).
- `size?: OptionalStateData<InputSize>` — Container size (`'small'`, `'medium'`, `'large'`; defaults to `'medium'`).
- `leading?: InputSlot` / `trailing?: InputSlot` — Single child (`BrComponent`, `string`, `number`, or `State`) or array (static or `State`-wrapped) rendered in optional `<div>` slots around `<input>`.
- `id?: OptionalStateData<string>` / `name?: OptionalStateData<string>` / `placeholder?: OptionalStateData<string>` / `autocomplete?: OptionalStateData<string>` / `pattern?: OptionalStateData<string>` / `list?: OptionalStateData<string>` — Applied to `<input>` (removed when empty or `undefined`).
- `min?: OptionalStateData<string | number>` / `max?: OptionalStateData<string | number>` / `step?: OptionalStateData<string | number>` — Numeric/date input bounds and step applied to `<input>`.
- `minLength?: OptionalStateData<number>` / `maxLength?: OptionalStateData<number>` — Character length bounds (`minlength` / `maxlength`).
- `disabled?: OptionalStateData<boolean>` / `readOnly?: OptionalStateData<boolean>` / `required?: OptionalStateData<boolean>` / `spellcheck?: OptionalStateData<boolean>` / `autofocus?: OptionalStateData<boolean>` — Boolean control flags applied to `<input>`.
- `inputMode?: OptionalStateData<BrInputMode>` — Virtual keyboard hint (`BrInput.InputMode.*`).
- `ariaLabel?: OptionalStateData<string>` / `ariaLabelledBy?: OptionalStateData<string>` / `ariaDescribedBy?: OptionalStateData<string>` / `ariaInvalid?: OptionalStateData<boolean>` — Accessibility attributes on `<input>`.
- `inputEvents?: InputEventMap` — Event listeners attached directly to the inner `<input>` (for non-bubbling events like `focus`, `blur`, `invalid`, `select`), keeping `events` on the outer wrapper `<div>`.
- `parts?: BrInputParts` — Optional `BrElementOptions` (`leading`, `input`, `trailing`) for the internal slot containers and `<input>` element (never including the root wrapper `<div>`).

### Static Constants

- **`BrInput.Classes`**: `Input` (`'br:input'`)
- **`BrInput.Attributes`**: `Variant` (`'br:variant'`), `Size` (`'br:size'`)
- **`BrInput.Variant`**: `Outlined` (`'outlined'`), `Tonal` (`'tonal'`), `Transparent` (`'transparent'`)
- **`BrInput.Size`**: `Small` (`'small'`), `Medium` (`'medium'`), `Large` (`'large'`)
- **`BrInput.Type`**: `Text`, `Email`, `Password`, `Search`, `Tel`, `Url`, `Number`, `Date`, `Time`, `DateTimeLocal`, `Month`, `Week`
- **`BrInput.InputMode`**: `None`, `Text`, `Decimal`, `Numeric`, `Tel`, `Search`, `Email`, `Url`

## `BrMultiLineInput` (`src/components/multi-line-input/multi-line-input.ts`)

```ts
new BrMultiLineInput(options?: BrMultiLineInputOptions)
```

Extends `BrElement<'div'>` to render a pure non-resizable multi-line `<div class="br:multi-line-input">` container (`resize: none`) wrapping a permanently mounted `<textarea>` alongside inline `leading` and `trailing` adornment slots with configurable vertical alignment (`align`), line limits (`lines`, `minLines`, `maxLines` driven by CSS custom properties and `lh` units), optional pure-CSS `autoResize` (`field-sizing: content`), and bottom borders with an animated `2px` accent bottom indicator on focus/active (switching to the error color when `aria-invalid="true"`). Styles are loaded from `src/components/multi-line-input/multi-line-input.scss` (sharing `src/components/_input.scss`).

```ts
import { AddCircle, ArrowForward } from '../enums/icons.enum'
import { BrButton } from '../components/button/button'
import { BrIcon } from '../components/icon/icon'
import { BrMultiLineInput } from '../components/multi-line-input/multi-line-input'
import { State } from '../utils/state'

const message = new State('')
const composer = new BrMultiLineInput({
	name: 'message',
	value: message,
	lines: 1,
	minLines: 1,
	maxLines: 6,
	autoResize: true,
	align: BrMultiLineInput.Align.Bottom,
	placeholder: 'Write a message...',
	leading: new BrButton({
		variant: [BrButton.Variant.Icon],
		size: BrButton.Size.Small,
	}, [new BrIcon(AddCircle)]),
	trailing: new BrButton({
		variant: [BrButton.Variant.Icon, BrButton.Variant.Filled],
		size: BrButton.Size.Small,
	}, [new BrIcon(ArrowForward)]),
})
```

### Methods & Getters

- `.textarea: HTMLTextAreaElement | undefined` — Underlying `<textarea>` element when instantiated.
- `.value: string` — Gets or sets the textarea string value (caret-safe no-op when unchanged; syncs `options.value`).
- `.name: string` — Configured form control `name`.
- `.align: BrMultiLineInputAlign` — Resolved slot alignment (`'top'`, `'center'`, or `'bottom'`; defaults to `'top'`).
- `.lines: number` — Resolved default visible line count (defaults to `3`), clamped within `[minLines, maxLines]`.
- `.minLines: number | undefined` — Normalized minimum visible line count (`>= 1` integer), or `undefined`.
- `.maxLines: number | undefined` — Normalized maximum visible line count (`>= 1` integer, at least `minLines`), or `undefined`.
- `.autoResize: boolean` — Whether pure-CSS `field-sizing: content` auto-resize is active (defaults to `false`).
- `.focus(options?: FocusOptions): void` / `.blur(): void` / `.select(): void` / `.checkValidity(): boolean` / `.reportValidity(): boolean` — Delegates directly to `<textarea>`.

### `BrMultiLineInputOptions`

Extends `BaseInputOptions` (`src/components/_input.ts`, extending `BrElementOptions<'div'>` while routing `id` to `<textarea>`, sharing `value`, `variant`, `size`, `leading`, `trailing`, `id`, `name`, `placeholder`, `disabled`, `readOnly`, `required`, `minLength`, `maxLength`, `autocomplete`, `spellcheck`, `autofocus`, ARIA fields, and `inputEvents`, and keeping `parts.*` attributes/IDs intact when top-level options are `undefined`) with:
- `lines?: OptionalStateData<number>` — Default visible line count (`>= 1` integer; defaults to `3`) applied via `--br-multi-line-input-lines`.
- `minLines?: OptionalStateData<number>` — Minimum visible line count (`>= 1` integer) applied via `--br-multi-line-input-min-lines`.
- `maxLines?: OptionalStateData<number>` — Maximum visible line count (`>= 1` integer, clamped to at least `minLines`) applied via `--br-multi-line-input-max-lines`.
- `cols?: OptionalStateData<number>` — Positive integer `cols` attribute on `<textarea>`.
- `wrap?: OptionalStateData<BrMultiLineInputWrap>` — Text wrapping mode (`'soft'` or `'hard'`).
- `align?: OptionalStateData<BrMultiLineInputAlign>` — Vertical slot alignment (`'top'`, `'center'`, `'bottom'`; defaults to `'top'`).
- `autoResize?: OptionalStateData<boolean>` — Enables pure-CSS `field-sizing: content` growth bounded by `minLines`/`lines` and `maxLines` (defaults to `false`).
- `parts?: BrMultiLineInputParts` — Optional `BrElementOptions` (`leading`, `textarea`, `trailing`) for the internal slot containers and `<textarea>` element (never including the root wrapper `<div>`).

### Static Constants

- **`BrMultiLineInput.Classes`**: `MultiLineInput` (`'br:multi-line-input'`)
- **`BrMultiLineInput.Attributes`**: `Variant` (`'br:variant'`), `Size` (`'br:size'`), `Align` (`'br:align'`), `AutoResize` (`'br:auto-resize'`)
- **`BrMultiLineInput.CSSVars`**: `Lines` (`'--br-multi-line-input-lines'`), `MinLines` (`'--br-multi-line-input-min-lines'`), `MaxLines` (`'--br-multi-line-input-max-lines'`)
- **`BrMultiLineInput.Variant`**: `Outlined`, `Tonal`, `Transparent`
- **`BrMultiLineInput.Size`**: `Small`, `Medium`, `Large`
- **`BrMultiLineInput.Align`**: `Top` (`'top'`), `Center` (`'center'`), `Bottom` (`'bottom'`)
- **`BrMultiLineInput.Wrap`**: `Soft` (`'soft'`), `Hard` (`'hard'`)

## `BrComboBox`, `BrComboBoxItem`, & `BrComboBoxGroup` (`src/components/combobox/combobox.ts`)

```ts
new BrComboBox<T>(
	options: BrComboBoxOptions<T>,
	children: OptionalComponentChildren
)
new BrComboBoxItem<T>(
	options: BrComboBoxItemOptions<T>,
	children: OptionalComponentChildren
)
new BrComboBoxGroup(
	label: StateData<string>,
	options: BrComboBoxGroupOptions,
	children: OptionalComponentChildren
)
```

Custom single-select combobox built without `<select>`. `BrComboBox` extends `BrElement<'div'>`, `BrComboBoxItem` extends `BrElement<'button'>`, and `BrComboBoxGroup` extends `BrElement<'div'>` (with `parts` supporting internal descendants without referencing each component's root element, and preserving `parts.*` attributes/IDs when top-level options are `undefined`). Combines a `BrInput`-styled `<button role="combobox">` trigger (with optional `leading` slot, placeholder support, rotating `ArrowKeyboardDown` indicator, and optional `<input type="hidden">` form value sync) with an embedded `BrPopover` (`mode: 'auto'`) hosting a scrollable `[role="listbox"]` of `BrButton`-styled `BrComboBoxItem` options (`role="option"`, `tabindex="-1"`, and trailing `Check` icon) and an optional sticky `BrInput` search bar at the top of the popover when `searchable: true` (using `br:size="medium"` inside the popover for `medium`/`large` comboboxes and `br:size="small"` throughout when `size: 'small'`). Styles are loaded from `src/components/combobox/combobox.scss` using `.br:combobox`, `button[role="combobox"]`, `.br:popover`, `[role="listbox"]`, `[role="group"]`, `.br:button[role="option"]`, `[br\:active]`, `[aria-selected="true"]`, and `[role="status"]`.

```ts
import { Home, Settings } from '../enums/icons.enum'
import { BrComboBox, BrComboBoxGroup, BrComboBoxItem } from '../components/combobox/combobox'
import { BrIcon } from '../components/icon/icon'
import { State } from '../utils/state'

const selected = new State<string | undefined>('home')
const combo = new BrComboBox({
	name: 'page',
	value: selected,
	searchable: true,
	placeholder: 'Select a page...',
}, [
	new BrComboBoxGroup('General', {}, [
		new BrComboBoxItem({ value: 'home' }, [new BrIcon(Home), 'Home']),
		new BrComboBoxItem({
			value: 'settings',
			keywords: ['preferences'],
		}, [new BrIcon(Settings), 'Settings']),
	]),
])
```

### Keyboard Behavior

- **Closed (trigger focused)**: `Enter`, `Space`, `ArrowDown`, and `Alt+ArrowDown` open the popover and highlight the selected (or first enabled) item; `ArrowUp` opens to the selected (or last enabled) item; `Home`/`End` open to the first/last enabled item; printable characters open and seed search (`searchable: true`) or run type-ahead (`searchable: false`).
- **Open (`searchable: false`)**: `ArrowDown`/`ArrowUp` wrap across visible enabled items (skipping disabled), `PageUp`/`PageDown` jump by `10` clamped to bounds, `Home`/`End` jump to first/last enabled item, `Enter`/`Space` select and return focus to trigger, `Escape` closes without changing value and restores focus, `Tab` closes and advances focus, and printable characters run 500ms type-ahead with repeated-char cycling.
- **Open (`searchable: true`)**: Focus moves into the search `<input>` (`role="combobox"`, `aria-autocomplete="list"`); `ArrowDown`/`ArrowUp`/`PageUp`/`PageDown`/`Alt+ArrowUp`/`Enter`/`Escape`/`Tab` manage navigation, selection, and focus return while `Space` and character keys type directly into the search bar (`Home`/`End` navigate items only when the search query is empty).

### Methods & Getters

- **`BrComboBox`**:
	- `.trigger: HTMLButtonElement | undefined` — Underlying trigger `<button role="combobox">` element.
	- `.popover: BrPopover | undefined` — Embedded `BrPopover` instance hosting the listbox.
	- `.searchInput: BrInput | undefined` — Inner `BrInput` (`'small'` or `'medium'`) when `searchable` is active and mounted.
	- `.value: T | undefined` — Gets or sets the selected value (syncing `options.value` and hidden `<input>`).
	- `.selectedItem: BrComboBoxItem<T> | undefined` — Currently selected `BrComboBoxItem` matching `.value`.
	- `.items: BrComboBoxItem<T>[]` — All mounted `BrComboBoxItem` instances in DOM order.
	- `.isOpen: boolean` / `.disabled: boolean` / `.searchable: boolean` / `.name: string`
	- `.open(): void` / `.close(): void` / `.toggle(force?: boolean): boolean` / `.focus(options?: FocusOptions): void` / `.blur(): void`
- **`BrComboBoxItem`**: `.value: T`, `.label: string`, `.keywords: readonly string[]`, `.disabled: boolean`, `.selected: boolean`, `.active: boolean`, `.itemId: string`.
- **`BrComboBoxGroup`**: `.label: string`.

### Parts Types (`BrComboBoxParts`, `BrComboBoxItemParts`, `BrComboBoxGroupParts`)

- `BrComboBoxOptions.parts?: BrComboBoxParts` — Optional `BrElementOptions` for internal `trigger`, `leading`, `value`, `listbox`, `empty`, and `hiddenInput` elements.
- `BrComboBoxItemOptions.parts?: BrComboBoxItemParts` — Optional `BrElementOptions` for internal `content` (`<span>`).
- `BrComboBoxGroupOptions.parts?: BrComboBoxGroupParts` — Optional `BrElementOptions` for internal `heading` and `body` elements.

### Static Constants

- **`BrComboBox.Classes`**: `ComboBox` (`'br:combobox'`)
- **`BrComboBox.Attributes`**: `Variant` (`'br:variant'`), `Size` (`'br:size'`), `Placeholder` (`'br:placeholder'`)
- **`BrComboBox.Variant`**: `Outlined`, `Tonal` (default), `Transparent`
- **`BrComboBox.Size`**: `Small`, `Medium`, `Large`
- **`BrComboBoxItem.Classes`**: `Button` (`'br:button'`)
- **`BrComboBoxItem.Attributes`**: `Active` (`'br:active'`), `Size` (`'br:size'`)

## `BrCircularProgressIndicator` (`src/components/circular-progress-indicator/circular-progress-indicator.ts`)

```ts
new BrCircularProgressIndicator(options?: BrCircularProgressIndicatorOptions)
```

Extends `BrElement<'div'>` to render a reactive circular `role="progressbar"` progress indicator (`<div class="br:circular-progress-indicator">`) using inline SVG track and progress circles (`src/components/circular-progress-indicator/circular-progress-indicator.scss`). Supports both indeterminate spinning (when `value` is `undefined`, writing `br:indeterminate` and omitting `aria-valuenow`) and clamped determinate progress in `[min, max]`.

```ts
import { BrCircularProgressIndicator } from '../components/circular-progress-indicator/circular-progress-indicator'
import { State } from '../utils/state'

const progress = new State<number | undefined>(undefined)

const spinner = new BrCircularProgressIndicator({
	value: progress,
	size: BrCircularProgressIndicator.Size.Medium,
	ariaLabel: 'Uploading media',
})

document.body.append(spinner.element())
progress.set(64)
```

### Getters

- `.min` / `.max` / `.value` / `.progress` / `.isIndeterminate` / `.size` — Current numeric bounds, clamped `value`, normalized `progress` (`[0, 1]`), indeterminate state, and active size preset.

### `BrCircularProgressIndicatorOptions`

Extends `BrElementOptions<'div'>`:
- `value?: OptionalStateData<number>` — Determinate progress value (`undefined` renders indeterminate).
- `min?: OptionalStateData<number>` / `max?: OptionalStateData<number>` — Numeric bounds (`0` and `100` defaults).
- `size?: OptionalStateData<BrCircularProgressIndicatorSize>` — `'small' | 'medium' | 'large'` (`'medium'` default).
- `hideTrack?: OptionalStateData<boolean>` — Hides the background track circle (`false` default).
- `ariaLabel?: OptionalStateData<string>` / `ariaLabelledBy?: OptionalStateData<string>` / `ariaDescribedBy?: OptionalStateData<string>` / `ariaValueText?: OptionalStateData<string>` — Accessible progressbar labels (`ariaLabel` defaults to `'Loading'` when no label attributes are given).

### Static Constants

- **`BrCircularProgressIndicator.Default`** — Scoped `.Default` provider (`'style' | 'min' | 'max' | 'size' | 'hideTrack' | 'ariaLabel'`).
- **`BrCircularProgressIndicator.Classes`**: `CircularProgressIndicator` (`'br:circular-progress-indicator'`)
- **`BrCircularProgressIndicator.Attributes`**: `Size` (`'br:size'`), `Indeterminate` (`'br:indeterminate'`), `HideTrack` (`'br:hide-track'`)
- **`BrCircularProgressIndicator.CSSVars`**: `Progress` (`'--br-circular-progress'`), `Size` (`'--br-circular-progress-size'`), `Thickness` (`'--br-circular-progress-thickness'`)
- **`BrCircularProgressIndicator.Size`**: `Small` (`'small'`), `Medium` (`'medium'`), `Large` (`'large'`)

## `BrLinearProgressIndicator` (`src/components/linear-progress-indicator/linear-progress-indicator.ts`)

```ts
new BrLinearProgressIndicator(options?: BrLinearProgressIndicatorOptions)
```

Extends `BrElement<'div'>` to render a horizontal `role="progressbar"` progress track (`<div class="br:linear-progress-indicator">`) with nested secondary buffer and primary indicator bars (`src/components/linear-progress-indicator/linear-progress-indicator.scss`). Supports indeterminate dual-bar animation (when `value` is `undefined`), determinate `value` progress, and optional `buffer` progress in `[min, max]`, using `ease-in-out` timing for both determinate progress/buffer transitions and the indeterminate sweep.

```ts
import { BrLinearProgressIndicator } from '../components/linear-progress-indicator/linear-progress-indicator'
import { State } from '../utils/state'

const value = new State(35)
const buffer = new State(70)

const bar = new BrLinearProgressIndicator({
	value,
	buffer,
	size: BrLinearProgressIndicator.Size.Small,
	ariaLabel: 'Stream buffering',
})

document.body.append(bar.element())
```

### Getters

- `.min` / `.max` / `.value` / `.buffer` / `.progress` / `.bufferProgress` / `.isIndeterminate` / `.size` / `.hideTrack` — Current bounds, clamped `value`/`buffer`, normalized `[0, 1]` ratios, indeterminate state, size preset, and track visibility.

### `BrLinearProgressIndicatorOptions`

Extends `BrElementOptions<'div'>`:
- `value?: OptionalStateData<number>` / `buffer?: OptionalStateData<number>` — Primary determinate value (`undefined` for indeterminate) and secondary buffered value.
- `min?: OptionalStateData<number>` / `max?: OptionalStateData<number>` — Numeric bounds (`0` and `100` defaults).
- `size?: OptionalStateData<BrLinearProgressIndicatorSize>` — `'small' | 'medium' | 'large'` (`'medium'` default).
- `hideTrack?: OptionalStateData<boolean>` — Hides the background track; the `buffer` bar stays visible (`false` default).
- `ariaLabel?: OptionalStateData<string>` / `ariaLabelledBy?: OptionalStateData<string>` / `ariaDescribedBy?: OptionalStateData<string>` / `ariaValueText?: OptionalStateData<string>` — Accessible progressbar labels (`ariaLabel` defaults to `'Loading'`).

### Static Constants

- **`BrLinearProgressIndicator.Default`** — Scoped `.Default` provider (`'style' | 'min' | 'max' | 'size' | 'hideTrack' | 'ariaLabel'`).
- **`BrLinearProgressIndicator.Classes`**: `LinearProgressIndicator` (`'br:linear-progress-indicator'`)
- **`BrLinearProgressIndicator.Attributes`**: `Size` (`'br:size'`), `Indeterminate` (`'br:indeterminate'`), `HideTrack` (`'br:hide-track'`)
- **`BrLinearProgressIndicator.CSSVars`**: `Progress` (`'--br-linear-progress'`), `Buffer` (`'--br-linear-progress-buffer'`), `Height` (`'--br-linear-progress-height'`)
- **`BrLinearProgressIndicator.Size`**: `Small` (`'small'`), `Medium` (`'medium'`), `Large` (`'large'`)

## `BrSkeleton` (`src/components/skeleton/skeleton.ts`)

```ts
new BrSkeleton(options?: BrSkeletonOptions, children?: OptionalComponentChildren)
```

Extends `BrElement<'div'>` to render a content-shaped loading placeholder (`<div class="br:skeleton">`, styled in `src/components/skeleton/skeleton.scss`) supporting `text`, `rectangular`, `rounded`, and `circular` variants, `shimmer`/`pulse`/`none` animations (respecting `BrConfig` `br:animation` and `prefers-reduced-motion`), multi-line text stacks (`lines`, `lastLineWidth`), responsive `aspectRatio`, and layout-preserving `children` wrapping (`loading` hides children with `visibility: hidden`, `aria-hidden="true"`, and `inert` while loading, then reveals them when `false`).

```ts
import { BrButton, BrSkeleton, State } from '@biru/biru-ui'

// Standalone multi-line text placeholder
const paragraph = new BrSkeleton({
	variant: BrSkeleton.Variant.Text,
	lines: 3,
	lastLineWidth: '60%',
})

// Layout-preserving wrapper around live content
const loading = new State(true)
const action = new BrSkeleton({ loading }, [
	new BrButton({ variant: [BrButton.Variant.Filled] }, ['Save changes']),
])

document.body.append(paragraph.element(), action.element())
```

### Getters

- `.variant` / `.animation` / `.loading` / `.lines` / `.inline` / `.hasChildren` — Resolved shape preset, animation mode, loading state, normalized line count, inline flag, and whether wrapped user children are currently mounted.

### `BrSkeletonOptions`

Extends `BrElementOptions<'div'>`:
- `variant?: OptionalStateData<BrSkeletonVariant>` — `'text' | 'rectangular' | 'rounded' | 'circular'` (`'text'` default).
- `animation?: OptionalStateData<BrSkeletonAnimation>` — `'shimmer' | 'pulse' | 'none'` (`'shimmer'` default).
- `loading?: OptionalStateData<boolean>` — Shows the skeleton while `true`; reveals wrapped `children` or hides standalone placeholders when `false` (`true` default).
- `width?: OptionalStateData<number | string>` / `height?: OptionalStateData<number | string>` — Optional CSS dimensions (numbers normalize to `px`; strings pass through verbatim).
- `aspectRatio?: OptionalStateData<string>` — CSS `aspect-ratio` (e.g. `'16 / 9'`) for responsive standalone placeholders.
- `radius?: OptionalStateData<number | string>` — Overrides border radius via `--br-skeleton-border-radius`.
- `lines?: OptionalStateData<number>` — Number of stacked skeleton lines rendered when standalone (`1` default; ignored while `children` are mounted).
- `lastLineWidth?: OptionalStateData<number | string>` — Width of the final line when `lines > 1` (`'65%'` default via `--br-skeleton-last-line-width`).
- `inline?: OptionalStateData<boolean>` — Uses `inline-block` (`inline-flex` for multi-line) layout with `vertical-align: middle` (`false` default).
- `ariaLabel?: OptionalStateData<string>` / `ariaLabelledBy?: OptionalStateData<string>` / `ariaDescribedBy?: OptionalStateData<string>` — Optional accessible loading announcement; promotes root from decorative `aria-hidden="true"` to `role="status"` and `aria-busy="true"` while loading.

### Static Constants

- **`BrSkeleton.Default`** — Scoped `.Default` provider (`'style' | 'variant' | 'animation' | 'loading' | 'width' | 'height' | 'aspectRatio' | 'radius' | 'lines' | 'lastLineWidth' | 'inline' | 'ariaLabel'`).
- **`BrSkeleton.Classes`**: `Skeleton` (`'br:skeleton'`)
- **`BrSkeleton.Attributes`**: `Variant` (`'br:variant'`), `Animation` (`'br:animation'`), `Loading` (`'br:loading'`), `Lines` (`'br:lines'`), `Inline` (`'br:inline'`), `HasChildren` (`'br:has-children'`), `AspectRatio` (`'br:aspect-ratio'`)
- **`BrSkeleton.CSSVars`**: `Width` (`'--br-skeleton-width'`), `Height` (`'--br-skeleton-height'`), `AspectRatio` (`'--br-skeleton-aspect-ratio'`), `BorderRadius` (`'--br-skeleton-border-radius'`), `LineGap` (`'--br-skeleton-line-gap'`), `LastLineWidth` (`'--br-skeleton-last-line-width'`), `BaseColor` (`'--br-skeleton-color'`), `HighlightColor` (`'--br-skeleton-highlight-color'`)
- **`BrSkeleton.Variant`**: `Text` (`'text'`), `Rectangular` (`'rectangular'`), `Rounded` (`'rounded'`), `Circular` (`'circular'`)
- **`BrSkeleton.Animation`**: `Shimmer` (`'shimmer'`), `Pulse` (`'pulse'`), `None` (`'none'`)

## `BrSnackBar` (`src/components/snackbar/snackbar.ts`)

```ts
new BrSnackBar(
	options: BrSnackBarOptions,
	children?: OptionalComponentChildren
)
```

Lazy, comment-anchored transient feedback snackbar (`BrComponent<DocumentFragment>`) placed inside component `children`. While closed it renders only comment markers (`<!--br:snackbar-->` / `<!--/br:snackbar-->`); on open it mounts its snackbar DOM (inheriting `DefaultsMap` and `BrContext` from its tree position) into a shared top-layer `popover="manual"` stack host per `(container, position)` with `maxVisible` queueing, auto-dismiss timers, hover/focus pause, built-in close button, Escape dismissal, and ARIA live-region announcements.

### Static Helpers

- `BrSnackBar.dismissAll(returnValue?: string): void` — Closes all open and queued snackbars.
- `BrSnackBar.maxVisible` — Global fallback stack cap (`3` default).

### Instance Methods & Properties

- `snackbar.isOpen` / `snackbar.snackbarElement` / `snackbar.returnValue` / `snackbar.position` / `snackbar.variant` / `snackbar.dismissible` / `snackbar.maxVisible`
- `snackbar.open(): Promise<string>` — Mounts into the shared viewport stack host for its `position`, queues when `maxVisible` is reached, starts its auto-dismiss timer, waits for exit transitions on close, unmounts its DOM, and resolves with `returnValue`.
- `snackbar.close(returnValue?)` / `snackbar.toggle(force?)` / `snackbar.pause()` / `snackbar.resume()`

### `BrSnackBarOptions`

Extends `BrElementOptions<'div'>`:
- `open?: OptionalStateData<boolean>` — Two-way reactive open state (`false` default).
- `duration?: OptionalStateData<number>` — Auto-dismiss delay in ms (`4000` default; `0` or `Infinity` for persistent).
- `pauseOnHover?: OptionalStateData<boolean>` — Pause auto-dismiss on pointer hover or focus-within (`true` default).
- `position?: OptionalStateData<BrSnackBarPosition>` — Viewport stack anchor (`'bottom-center'` default).
- `variant?: OptionalStateData<BrSnackBarVariant>` — `'default' | 'accent' | 'error'` (`'default'` default).
- `dismissible?: OptionalStateData<boolean>` — Renders built-in close button and enables Escape dismissal (`true` default).
- `closeLabel?: OptionalStateData<string>` — `aria-label` for the built-in close button (`'Dismiss'` default).
- `maxVisible?: OptionalStateData<number>` — Max concurrently visible snackbars in its stack host (`3` default).
- `role?: OptionalStateData<BrSnackBarRole>` — `'status'` (`aria-live="polite"`) or `'alert'` (`aria-live="assertive"`).
- `ariaLabel?: OptionalStateData<string>` — Optional `aria-label` on the snackbar root.
- `leading?: OptionalComponentChildren` / `actions?: OptionalComponentChildren` — Optional leading slot and trailing action buttons.
- `parts?: BrSnackBarParts` — Options for internal `leading`, `content`, `actions`, `footer`, and `close` elements.

### Static Constants

- **`BrSnackBar.Default`** — Scoped `.Default` provider (`'style' | 'duration' | 'pauseOnHover' | 'position' | 'variant' | 'dismissible' | 'closeLabel' | 'maxVisible' | 'role'`).
- **`BrSnackBar.Classes`**: `Host` (`'br:snackbar-host'`), `SnackBar` (`'br:snackbar'`)
- **`BrSnackBar.Attributes`**: `Open` (`'br:open'`), `Position` (`'br:position'`), `Variant` (`'br:variant'`)
- **`BrSnackBar.Position`**: `TopLeft`, `TopCenter`, `TopRight`, `BottomLeft`, `BottomCenter`, `BottomRight`
- **`BrSnackBar.Variant`**: `Default` (`'default'`), `Accent` (`'accent'`), `Error` (`'error'`)
- **`BrSnackBar.Role`**: `Status` (`'status'`), `Alert` (`'alert'`)

## `BrMenu`, `BrSubMenu`, and Menu Items (`src/components/menu/menu.ts`)

```ts
new BrMenu(options?: BrMenuOptions, children?: OptionalComponentChildren)
new BrSubMenu(options: BrSubMenuOptions, children?: OptionalComponentChildren)
new BrMenuItem(options?: BrMenuItemOptions, children?: OptionalComponentChildren)
new BrMenuItemCheckBox(options?: BrMenuItemCheckBoxOptions, children?: OptionalComponentChildren)
new BrMenuItemRadio(options: BrMenuItemRadioOptions, children?: OptionalComponentChildren)
new BrMenuItemDivider(options?: BrMenuItemDividerOptions)
new BrMenuItemHeader(options?: BrMenuItemHeaderOptions, children?: OptionalComponentChildren)
```

Extends `BrPopover` (`role="menu"`) with full keyboard navigation (`ArrowUp`/`ArrowDown`, `Home`/`End`, `ArrowRight`/`ArrowLeft` for nested submenus, typeahead character jump), hover/click nested `BrSubMenu` popovers, and structured menu items (`src/components/menu/menu.scss`). `BrMenuItem` renders `<button>` or `<a>` (when `href` is set); `BrMenuItemCheckBox` renders a `role="menuitemcheckbox"` button with a `Check` icon indicator; `BrMenuItemRadio` is a standalone `role="menuitemradio"` button grouped by required `name` whose checked indicator is a simple dot (`[br:indicator]`). Selecting any item closes the menu tree by default (`closeOnSelect: true`).

```ts
import {
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrSubMenu,
} from '../components/menu/menu'
import { State } from '../utils/state'

const loop = new State(false)
const rate1x = new State(true)
const rate2x = new State(false)

const menu: BrMenu = new BrMenu({ size: BrMenu.Size.Small }, [
	new BrMenuItemHeader({}, ['Playback']),
	new BrMenuItemCheckBox({ checked: loop }, ['Loop']),
	new BrSubMenu({ label: 'Speed' }, [
		new BrMenuItemRadio({ name: 'speed', value: '1', checked: rate1x }, ['Normal']),
		new BrMenuItemRadio({ name: 'speed', value: '2', checked: rate2x }, ['2x']),
	]),
	new BrMenuItemDivider(),
	new BrMenuItem({ destructive: true, closeOnSelect: false }, ['Reset']),
])

// Mount menu inside component children, then open via menu.open()
await menu.open({ anchor: triggerButton })
```

### Options & Highlights

- **`BrMenu`** (`extends BrPopover`, omits `role`): adds `size?: OptionalStateData<BrMenuSize>` (`'small' | 'medium'`; `'small'` scales menu items to `1.5rem` and descendant `.br:icon` icons to `1rem`), `closeOnSelect?: OptionalStateData<boolean>` (`true` default), `onClose?: () => unknown`. Exposes `.size`, `.closeOnSelect`, `.registerSubMenu(subMenu)`, `.closeChildSubMenus(except?)`, `.closeTree()`, `.focusFirstItem()`, instance `.open(options?: BrMenuOpenOptions)` / `.close()` inherited from `BrPopover`, and static `.Default`, `.Classes`, `.Attributes`, `.Size`, `.Mode`, `.Position`. When any direct item or submenu trigger has a `leading` slot or `indicator`, sibling `BrMenuItem` and `BrSubMenu` triggers automatically align to the text column unless `indent: false` is set, while `BrMenuItemHeader` stays left-aligned.
- **`BrSubMenu`** (`extends BrElement<'div'>`): `label` (required), `leading?`, `trailing?`, `disabled?`, `indent?: OptionalStateData<boolean>`, `open?`, `position?`, `gap?`, `size?`, `closeOnSelect?`, `ariaLabel?`, `parts?` (`trigger`, `leading`, `content`, `trailing`). Exposes `.trigger`, `.menu`, `.isOpen`, `.openMenu(focusFirst?)`, `.closeMenu(restoreFocus?)`. Its nested `BrMenu` is comment-anchored inside the submenu and loads lazily only when opened.
- **`BrMenuItem`** (`extends BrElement<'button' | 'a'>`): `leading?`, `trailing?`, `disabled?`, `closeOnSelect?`, `destructive?`, `indent?: OptionalStateData<boolean>`, `href?`, `target?`, `rel?`, `download?`, `onSelect?`, `parts?`. Exposes `.disabled`.
- **`BrMenuItemCheckBox`** (`extends BrElement<'button'>`): `checked?`, `disabled?`, `closeOnSelect?`, `trailing?`, `onChange?`, `parts?`. Exposes `.checked` (get/set) and `.toggle(force?)`.
- **`BrMenuItemRadio`** (`extends BrElement<'button'>`): `name` (required, mutually exclusive per owning menu/root), `value?`, `checked?`, `disabled?`, `closeOnSelect?`, `trailing?`, `onChange?`, `parts?`. Exposes `.name`, `.value`, `.checked` (get/set), and `.select()`.
- **`BrMenuItemDivider`** (`extends BrElement<'hr'>`, `role="separator"`) & **`BrMenuItemHeader`** (`extends BrElement<'div'>`, `role="presentation"`).
- All 7 classes expose static `.Default` providers and isolate internal check/chevron icons inside `withoutDefaults()`.

## `BrVideo` (`src/components/video/video.ts`)

```ts
new BrVideo(options?: BrVideoOptions)
```

Extends `BrElement<'div'>` to render a custom-controlled HTML5 video player (`<div class="br:video" role="region" tabindex="0">`) wrapping `<video>`, an optional `overlay` slot (`[br:slot="overlay"]`), a canvas interaction stage (`[br:layer="stage"]` with buffering `BrCircularProgressIndicator`, error retry view, tap-to-toggle playback, and touchscreen double-tap seek feedback pills), a floating card HUD control bar (`[br:layer="controls"]` with buffered/buffering `BrLinearProgressIndicator`, hover timestamp tooltip, `BrSlider` scrubber, Play/Pause/Replay, floating volume `BrPopover` (Mute toggle + horizontal `BrSlider`), clickable remaining-time toggle, Captions, themed Settings `BrMenu` with nested `BrSubMenu` quality/playback-speed radio groups, Picture-in-Picture, Fullscreen, and `BrTooltip` hints on all control buttons), and scoped `BrVideo.Default` support. Internal controls are mounted inside `withoutDefaults()` so outer `.Default` providers do not alter player chrome, and both the card HUD and settings menu follow the active page light/dark theme. Styles are loaded from `src/components/video/video.scss`.

```ts
import { BrVideo } from '../components/video/video'
import { State } from '../utils/state'

const playing = new State(false)
const currentTime = new State(0)

const player = new BrVideo({
	src: 'https://www.redmerah.com/_astro/271161_small.COr5lnGv.mp4',
	aspectRatio: '16 / 9',
	playing,
	currentTime,
	allowDownload: true,
})

document.body.append(player.element())
```

### Methods & Getters

- `.videoElement: HTMLVideoElement | undefined` — Underlying `<video>` element when mounted.
- `.isPlaying` / `.isPaused` / `.isEnded` / `.isBuffering` / `.isMuted` / `.isFullscreen` — Live `boolean` state getters.
- `.duration` / `.currentTime` / `.volume` / `.playbackRate` / `.buffered` — Live numeric/range media getters.
- `.play(): Promise<void>` / `.pause(): void` / `.togglePlay(): void` — Playback controls (restarting from `0` when ended).
- `.seek(seconds: number): void` / `.seekBy(delta: number): void` — Clamped timeline seeking.
- `.toggleMute(): void` / `.toggleFullscreen(): Promise<void>` / `.togglePip(): Promise<void>` — Audio, fullscreen (on `.br:video`), and Picture-in-Picture controls.

### `BrVideoOptions`

Extends `BrElementOptions<'div'>` with optional reactive fields:
- `src?: OptionalStateData<string>` / `sources?: OptionalStateData<readonly BrVideoSource[]>` / `tracks?: OptionalStateData<readonly BrVideoTrack[]>` — Media source URL, `<source>` list, and subtitle/caption `<track>` descriptors.
- `poster?: OptionalStateData<string>` / `preload?: OptionalStateData<BrVideoPreload>` / `fit?: OptionalStateData<BrVideoFit>` / `aspectRatio?: OptionalStateData<string>` — Poster, preload (`'metadata'` default), object-fit (`'contain' | 'cover' | 'fill'`), and CSS `aspect-ratio`.
- `autoplay?: OptionalStateData<boolean>` / `loop?: OptionalStateData<boolean>` / `playsInline?: OptionalStateData<boolean>` / `crossOrigin?: OptionalStateData<BrVideoCrossOrigin>` — Native `<video>` behavior flags (`playsInline` defaults to `true`).
- `playing?: OptionalStateData<boolean>` / `currentTime?: OptionalStateData<number>` / `volume?: OptionalStateData<number>` / `muted?: OptionalStateData<boolean>` / `playbackRate?: OptionalStateData<number>` / `fullscreen?: OptionalStateData<boolean>` — Two-way reactive `State` bindings.
- `controls?: OptionalStateData<boolean | BrVideoControlsMode>` — `'custom'` (or `true`, default), `'native'`, or `false`.
- `autoHideDelay?: OptionalStateData<number>` — HUD inactivity hide delay in ms while playing (`2500` default; `0` disables; controls stay visible when paused).
- `playbackRates?: OptionalStateData<readonly number[]>` / `seekStep?: OptionalStateData<number>` / `doubleTapSeek?: OptionalStateData<number>` — Speed presets (`[0.5, 0.75, 1, 1.25, 1.5, 2]`), Arrow seek step (`5`s), and J/L or touch double-tap seek step (`10`s).
- `allowFullscreen?: OptionalStateData<boolean>` / `allowPip?: OptionalStateData<boolean>` / `allowSpeed?: OptionalStateData<boolean>` / `allowDownload?: OptionalStateData<boolean>` — Feature toggles (`allowDownload` defaults to `false`; others default to `true`).
- `overlay?: OptionalComponentChildren` / `parts?: BrVideoParts` — Custom overlay slot and per-part `BrElementOptions` (`video`, `controls`, `overlay`).
- `ariaLabel?: OptionalStateData<string>` / `ariaLabelledBy?: OptionalStateData<string>` / `ariaDescribedBy?: OptionalStateData<string>` — Region landmark accessibility labels (`ariaLabel` defaults to `'Video player'`).

### Static Constants

- **`BrVideo.Classes`**: `Video` (`'br:video'`)
- **`BrVideo.Attributes`**: `State` (`'br:state'`), `Controls` (`'br:controls'`), `Fit` (`'br:fit'`)
- **`BrVideo.State`**: `Idle` (`'idle'`), `Playing` (`'playing'`), `Paused` (`'paused'`), `Ended` (`'ended'`), `Error` (`'error'`)
- **`BrVideo.Fit`**: `Contain` (`'contain'`), `Cover` (`'cover'`), `Fill` (`'fill'`)
- **`BrVideo.Preload`**: `None` (`'none'`), `Metadata` (`'metadata'`), `Auto` (`'auto'`)
- **`BrVideo.Controls`**: `Custom` (`'custom'`), `Native` (`'native'`)

## `BrImage` (`src/components/image/image.ts`)

```ts
new BrImage(options?: BrImageOptions)
```

Extends `BrElement<'figure'>` to render a responsive `<figure class="br:image">` wrapping `[br:frame] > <picture> > <img>`, layered placeholder (`[br:layer="placeholder"]` with reduced-motion-aware `[br:skeleton]` shimmer, blurred `placeholderSrc` LQIP, or custom `placeholder` slot), error fallback (`[br:layer="fallback"]` with `BrokenImage` icon and optional Retry `BrButton`, or custom `fallback` slot), optional `[br:slot="overlay"]`, optional `<figcaption>` (`caption`), opt-in modal lightbox `<dialog class="br:image-preview">` (`preview: true`) with zoom/pan/download HUD, and scoped `BrImage.Default` support. Built-in fallback and lightbox controls are isolated via `withoutDefaults()`, while user-provided `placeholder`, `fallback`, `overlay`, and `caption` slots inherit outer `.Default` providers. Styles are loaded from `src/components/image/image.scss`.

```ts
import { BrImage } from '../components/image/image'

const photo = new BrImage({
	src: '/assets/hero.png',
	alt: 'Hero artwork',
	aspectRatio: '16 / 9',
	fit: BrImage.Fit.Cover,
	preview: true,
	allowDownload: true,
	caption: ['Click to open lightbox preview.'],
})

document.body.append(photo.element())
```

### Methods & Getters

- `.imageElement: HTMLImageElement | undefined` — Underlying `<img>` element when mounted.
- `.state` / `.isLoading` / `.isLoaded` / `.isError` — Live loading lifecycle status (`'idle' | 'loading' | 'loaded' | 'error'`).
- `.naturalWidth` / `.naturalHeight` / `.currentSrc` — Intrinsic dimensions and effective image URL.
- `.isPreviewOpen` / `.zoom` — Live lightbox open state and current zoom multiplier.
- `.reload(): void` — Resets `fallbackSrc` state and reloads the primary image source.
- `.openPreview(): void` / `.closePreview(): void` / `.togglePreview(): void` — Programmatic lightbox controls.
- `.zoomIn(): void` / `.zoomOut(): void` / `.resetZoom(): void` — Lightbox zoom controls clamped to `[minZoom, maxZoom]`.

### `BrImageOptions`

Extends `BrElementOptions<'figure'>` with optional reactive fields:
- `src?: OptionalStateData<string>` / `srcSet?: OptionalStateData<string>` / `sizes?: OptionalStateData<string>` / `sources?: OptionalStateData<readonly BrImageSource[]>` — Primary URL, `<img>` responsive candidates, and `<picture>` `<source>` descriptors.
- `alt?: OptionalStateData<string>` / `width?: OptionalStateData<number | string>` / `height?: OptionalStateData<number | string>` — Accessible alt text (`''` default) and intrinsic dimensions.
- `loading?: OptionalStateData<BrImageLoading>` / `decoding?: OptionalStateData<BrImageDecoding>` / `fetchPriority?: OptionalStateData<BrImageFetchPriority>` — Native browser hints (`'eager'` and `'async'` defaults).
- `crossOrigin?: OptionalStateData<BrImageCrossOrigin>` / `referrerPolicy?: OptionalStateData<ReferrerPolicy>` / `draggable?: OptionalStateData<boolean>` — CORS, referrer policy, and drag behavior.
- `fit?: OptionalStateData<BrImageFit>` / `position?: OptionalStateData<string>` / `aspectRatio?: OptionalStateData<string>` / `fade?: OptionalStateData<boolean>` — Object-fit (`'contain'` default), `--br-image-position` (`'center'`), `--br-image-aspect-ratio`, and load fade-in (`true` default; disabled on instant cache hits).
- `placeholderSrc?: OptionalStateData<string>` / `placeholder?: OptionalComponentChildren` — Blurred LQIP image URL or custom loading slot.
- `fallbackSrc?: OptionalStateData<string>` / `fallback?: OptionalComponentChildren` / `retryable?: OptionalStateData<boolean>` — Single automatic fallback URL attempt on primary error, custom error slot, and Retry button toggle (`true` default).
- `overlay?: OptionalComponentChildren` / `caption?: OptionalComponentChildren` / `parts?: BrImageParts` — Optional overlay slot inside `[br:frame]`, `<figcaption>` below it, and per-part `BrElementOptions` (`frame`, `img`, `overlay`, `caption`).
- `preview?: OptionalStateData<boolean>` / `previewSrc?: OptionalStateData<string>` / `previewOpen?: OptionalStateData<boolean>` / `allowDownload?: OptionalStateData<boolean>` / `minZoom?: OptionalStateData<number>` / `maxZoom?: OptionalStateData<number>` / `zoomStep?: OptionalStateData<number>` — Opt-in lightbox preview (`false` default), optional high-res URL, two-way open `State`, download button (`false` default), and zoom bounds (`1`, `4`, `0.5`).
- `ariaLabel?: OptionalStateData<string>` / `ariaLabelledBy?: OptionalStateData<string>` / `ariaDescribedBy?: OptionalStateData<string>` — Accessible labels on `<figure>`.

### Static Constants

- **`BrImage.Classes`**: `Image` (`'br:image'`), `Preview` (`'br:image-preview'`)
- **`BrImage.Attributes`**: `State` (`'br:state'`), `Fit` (`'br:fit'`), `Preview` (`'br:preview'`), `Fade` (`'br:fade'`)
- **`BrImage.CSSVars`**: `AspectRatio` (`'--br-image-aspect-ratio'`), `Position` (`'--br-image-position'`)
- **`BrImage.State`**: `Idle` (`'idle'`), `Loading` (`'loading'`), `Loaded` (`'loaded'`), `Error` (`'error'`)
- **`BrImage.Fit`**: `Contain` (`'contain'`), `Cover` (`'cover'`), `Fill` (`'fill'`), `None` (`'none'`), `ScaleDown` (`'scale-down'`)
- **`BrImage.Loading`**: `Eager` (`'eager'`), `Lazy` (`'lazy'`)
- **`BrImage.Decoding`**: `Async` (`'async'`), `Sync` (`'sync'`), `Auto` (`'auto'`)
- **`BrImage.FetchPriority`**: `High` (`'high'`), `Low` (`'low'`), `Auto` (`'auto'`)

## `BrCard` (`src/components/card/card.ts`)

```ts
new BrCard(
	options?: BrCardOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrElement<'div'>` to render a simple `<div class="br:card">` box container holding direct static or reactive `children` without fixed internal slots. Supports `elevated` (translucent, stackable `rgba(var(--br-config-color-surface-layer))` fill with subtle border and `--br-config-shadow-1`) and `outlined` (transparent background with crisp border and no resting shadow) surface variants, optional `interactive` background-color hover/active feedback with `Enter` / `Space` keyboard activation, and scoped `BrCard.Default` defaults. Styles are loaded from `src/components/card/card.scss`.

```ts
import { BrCard } from '../components/card/card'
import { BrElement } from '../components/element/element'
import { BrHeading } from '../components/heading/heading'

const card = new BrCard({
	variant: BrCard.Variant.Elevated,
	interactive: true,
	ariaLabel: 'Open release notes',
	events: {
		click: () => console.log('Card activated'),
	},
}, [
	new BrHeading({ level: BrHeading.Level.H5 }, ['Release Notes']),
	new BrElement('p', {}, ['Direct children without fixed slots.']),
])

document.body.append(card.element())
```

### Interactive Behavior

- Setting `interactive: true` applies `br:interactive` (shifting `background-color` on hover/active without changing border, shadow, or transform) and non-destructively adds `tabindex="0"` and `role="button"` unless explicit `role` or `attributes.tabindex` / `attributes.role` values are already present.
- Pressing `Enter` or `Space` while focused triggers `.click()` on the card, while ignoring modifier keys (`Ctrl`/`Meta`/`Alt`), `defaultPrevented` events, and key events originating inside nested interactive descendants (`button`, `a`, `input`, `textarea`, `select`, `label`, `summary`, ARIA interactive roles, `[tabindex]`, or `[contenteditable]`).

### `BrCardOptions`

Extends `BrElementOptions<'div'>` with optional reactive fields:
- `variant?: OptionalStateData<BrCardVariant>` — Surface preset written to `br:variant`: `BrCard.Variant.Elevated` (`'elevated'`, default) or `BrCard.Variant.Outlined` (`'outlined'`). Invalid or `undefined` values fall back to `'elevated'`.
- `interactive?: OptionalStateData<boolean>` — Enables background-color hover/active feedback, `:focus-visible` ring, `tabindex="0"`, `role="button"`, and `Enter`/`Space` keyboard activation (defaults to `false`).
- `role?: OptionalStateData<string>` — Explicit ARIA `role` overriding the automatic `'button'` role in interactive mode.
- `ariaLabel?: OptionalStateData<string>` — Accessible label written to `aria-label` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Element ID list written to `aria-labelledby` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Element ID list written to `aria-describedby` (removed when empty or `undefined`).

### Static Constants & Scoped Defaults

- **`BrCard.Default`**: Scoped default provider (`BrCardDefaultOptions`: `style`, `variant`, `interactive`, `role`).
- **`BrCard.Classes`**: `Card` (`'br:card'`)
- **`BrCard.Attributes`**: `Variant` (`'br:variant'`), `Interactive` (`'br:interactive'`)
- **`BrCard.Variant`**: `Elevated` (`'elevated'`), `Outlined` (`'outlined'`)


## `BrToolBar` (`src/components/toolbar/toolbar.ts`)

```ts
new BrToolBar(
	options?: BrToolBarOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrElement<'div'>` to render a multipurpose `<div class="br:toolbar">` flexbox toolbar and app-bar container (`padding: 0.5rem`, no default background, border, or shadow) with optional `leading`, middle (`children`), and `trailing` slots and `horizontal` (default) or `vertical` orientation. Empty slots are omitted from the DOM, `[br:content]` grows and centers via `flex: 1 1 auto; justify-content: center`, and `[br:trailing]` anchors to the end via `margin-inline-start: auto` (`margin-block-start: auto` when `aria-orientation="vertical"`). Styles are loaded from `src/components/toolbar/toolbar.scss`.

```ts
import { BrButton } from '../components/button/button'
import { BrHeading } from '../components/heading/heading'
import { BrIcon } from '../components/icon/icon'
import { BrToolBar } from '../components/toolbar/toolbar'
import { Menu, Search, Settings } from '../enums/icons.enum'

const toolbar = new BrToolBar({
	ariaLabel: 'Application bar',
	leading: new BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Menu)]),
	trailing: [
		new BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Search)]),
		new BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Settings)]),
	],
}, [
	new BrHeading({ level: BrHeading.Level.H5 }, ['Biru UI']),
])

document.body.append(toolbar.element())
```

### Properties & Options (`BrToolBarOptions`)

- `.orientation: BrToolBarOrientation` — Getter returning the resolved orientation (`'horizontal'` or `'vertical'`).

Extends `BrElementOptions<'div'>` with optional reactive fields:
- `orientation?: OptionalStateData<BrToolBarOrientation>` — Flex direction reflected to `aria-orientation`: `BrToolBar.Orientation.Horizontal` (`'horizontal'`, default) or `BrToolBar.Orientation.Vertical` (`'vertical'`). Invalid or `undefined` values fall back to `'horizontal'`.
- `leading?: BrToolBarSlot` — Optional start-aligned single child, child list, or `State` rendered inside `[br:leading]`.
- `trailing?: BrToolBarSlot` — Optional end-aligned single child, child list, or `State` rendered inside `[br:trailing]`.
- `role?: OptionalStateData<string>` — ARIA `role` on `<div>` (defaults to `'toolbar'` unless `role` or `attributes.role` is set; empty string removes `role`).
- `ariaLabel?: OptionalStateData<string>` — Accessible label written to `aria-label` (removed when empty or `undefined`).
- `ariaLabelledBy?: OptionalStateData<string>` — Element ID list written to `aria-labelledby` (removed when empty or `undefined`).
- `ariaDescribedBy?: OptionalStateData<string>` — Element ID list written to `aria-describedby` (removed when empty or `undefined`).
- `parts?: BrToolBarParts` — Optional `BrElementOptions<'div'>` overrides for `leading`, `content`, and `trailing` slot containers.

### Static Constants, CSS Variables & Scoped Defaults

- **`BrToolBar.Default`**: Scoped default provider (`BrToolBarDefaultOptions`: `style`, `orientation`, `role`).
- **`BrToolBar.Classes`**: `ToolBar` (`'br:toolbar'`)
- **`BrToolBar.Attributes`**: `Leading` (`'br:leading'`), `Content` (`'br:content'`), `Trailing` (`'br:trailing'`)
- **`BrToolBar.CSSVars`**: `Gap` (`'--br-toolbar-gap'`)
- **`BrToolBar.Orientation`**: `Horizontal` (`'horizontal'`), `Vertical` (`'vertical'`)


## `BrScrollArea` (`src/components/scroll-area/scroll-area.ts`)

```ts
new BrScrollArea(
	options?: BrScrollAreaOptions,
	children?: OptionalComponentChildren
)
```

Extends `BrElement<'div'>` to render a horizontal or vertical scroll wrapper (`<div class="br:scroll-area">`) with a scrollable `[br:viewport]`, inner `[br:content]`, and start/end overflow arrow buttons (`[br:control="start"]`, `[br:control="end"]`) that appear automatically when content overflows. Supports `overlay` (default, floating over edge fade masks with zero layout shift) and `inline` (flex sibling) control placement, native scrollbar visibility presets, RTL horizontal scrolling, optional mouse-wheel horizontal scrolling, and reduced-motion-aware smooth scrolling. Styles are loaded from `src/components/scroll-area/scroll-area.scss`.

```ts
import { BrButton } from '../components/button/button'
import { BrScrollArea } from '../components/scroll-area/scroll-area'

const tags = ['All', 'Design', 'Layout', 'Forms', 'Overlays', 'Feedback', 'Media', 'Routing']

const strip = new BrScrollArea({
	ariaLabel: 'Category filters',
}, tags.map(label => new BrButton({ variant: [BrButton.Variant.Tonal] }, [label])))

document.body.append(strip.element())
```

### Properties, Methods & Options (`BrScrollAreaOptions`)

- `.orientation: BrScrollAreaOrientation` — Resolved orientation (`'horizontal'` or `'vertical'`).
- `.controls: BrScrollAreaControls` — Resolved arrow visibility mode (`'auto'`, `'always'`, or `'never'`).
- `.controlsPlacement: BrScrollAreaControlsPlacement` — Resolved control placement (`'overlay'` or `'inline'`).
- `.scrollbar: BrScrollAreaScrollbar` — Resolved scrollbar preset (`'hidden'`, `'auto'`, or `'thin'`).
- `.viewportElement: HTMLDivElement | undefined` — Underlying scrollable `[br:viewport]` element.
- `.canScrollStart: boolean` / `.canScrollEnd: boolean` — Whether the viewport can currently scroll toward the start or end edge.
- `.scrollBy(delta: number, smooth?: boolean): void` — Scrolls by a logical pixel `delta` along the active axis (RTL-aware).
- `.scrollTo(offset: number, smooth?: boolean): void` — Scrolls to a logical pixel `offset` from the start edge.
- `.scrollToStart(smooth?: boolean): void` / `.scrollToEnd(smooth?: boolean): void` — Scrolls to the start or end edge.
- `.scrollPrevious(smooth?: boolean): void` / `.scrollNext(smooth?: boolean): void` — Scrolls one `step` toward the start or end edge.
- `.refresh(): void` — Manually recalculates overflow state and updates root/control attributes.

Extends `BrElementOptions<'div'>` with optional reactive fields:
- `orientation?: OptionalStateData<BrScrollAreaOrientation>` — Scroll axis reflected to `aria-orientation`: `'horizontal'` (default) or `'vertical'`.
- `controls?: OptionalStateData<BrScrollAreaControls>` — Arrow button visibility mode: `'auto'` (default, show only when scrollable in that direction), `'always'` (always visible, disabled at edges), or `'never'` (omits arrow buttons).
- `controlsPlacement?: OptionalStateData<BrScrollAreaControlsPlacement>` — Arrow button placement: `'overlay'` (default) or `'inline'`.
- `scrollbar?: OptionalStateData<BrScrollAreaScrollbar>` — Native scrollbar visibility: `'hidden'` (default), `'auto'`, or `'thin'`.
- `fade?: OptionalStateData<boolean>` — Enables CSS `mask-image` edge fades on overflowing edges (`true` by default).
- `step?: OptionalStateData<number>` — Pixel scroll distance per arrow click (defaults to 75% of the viewport size along the active axis).
- `wheelScroll?: OptionalStateData<boolean>` — Maps vertical mouse-wheel deltas to horizontal scrolling when `orientation="horizontal"` and the area can scroll in that direction (`false` by default).
- `smooth?: OptionalStateData<boolean>` — Enables smooth scrolling (`true` by default; automatically falls back to `'auto'` when `prefers-reduced-motion: reduce` or `BrConfig` `br:animation="off"` is active).
- `startLabel?: OptionalStateData<string>` / `endLabel?: OptionalStateData<string>` — Custom `aria-label` strings for start/end arrow buttons (default: `'Scroll left'`/`'Scroll right'` or `'Scroll up'`/`'Scroll down'`).
- `startIcon?: OptionalStateData<string>` / `endIcon?: OptionalStateData<string>` — Custom SVG path data for start/end arrow icons (default: `ChevronLeft`/`ChevronRight` or `ArrowKeyboardUp`/`ArrowKeyboardDown`).
- `role`, `ariaLabel`, `ariaLabelledBy`, `ariaDescribedBy` — Optional reactive ARIA attributes on the root `<div>`.
- `onScroll?: (ev: Event) => unknown` — Invoked on viewport `scroll` events.
- `onOverflowChange?: (state: BrScrollAreaOverflowState) => unknown` — Invoked whenever `canScrollStart` or `canScrollEnd` changes.
- `parts?: BrScrollAreaParts` — Optional element options for `viewport`, `content`, `startControl`, and `endControl`.

### Static Constants, CSS Variables & Scoped Defaults

- **`BrScrollArea.Default`**: Scoped default provider (`BrScrollAreaDefaultOptions`: `style`, `orientation`, `controls`, `controlsPlacement`, `scrollbar`, `fade`, `step`, `wheelScroll`, `smooth`).
- **`BrScrollArea.Classes`**: `ScrollArea` (`'br:scroll-area'`)
- **`BrScrollArea.Attributes`**: `Viewport` (`'br:viewport'`), `Content` (`'br:content'`), `Control` (`'br:control'`), `Controls` (`'br:controls'`), `ControlsPlacement` (`'br:controls-placement'`), `Scrollbar` (`'br:scrollbar'`), `Fade` (`'br:fade'`), `CanScrollStart` (`'br:can-scroll-start'`), `CanScrollEnd` (`'br:can-scroll-end'`)
- **`BrScrollArea.CSSVars`**: `Gap` (`'--br-scroll-area-gap'`), `ControlSize` (`'--br-scroll-area-control-size'`), `ControlOffset` (`'--br-scroll-area-control-offset'`), `FadeSize` (`'--br-scroll-area-fade-size'`)
- **`BrScrollArea.Orientation`**: `Horizontal` (`'horizontal'`), `Vertical` (`'vertical'`)
- **`BrScrollArea.Controls`**: `Auto` (`'auto'`), `Always` (`'always'`), `Never` (`'never'`)
- **`BrScrollArea.ControlsPlacement`**: `Overlay` (`'overlay'`), `Inline` (`'inline'`)
- **`BrScrollArea.Scrollbar`**: `Hidden` (`'hidden'`), `Auto` (`'auto'`), `Thin` (`'thin'`)


## `BrTabs`, `BrTab`, `BrTabPanel` (`src/components/tabs/tabs.ts`)

```ts
new BrTabs<T extends string = string>(
	options?: BrTabsOptions<T>,
	children?: OptionalComponentChildren
)
new BrTab<T extends string = string>(
	options?: BrTabOptions<T>,
	children?: OptionalComponentChildren
)
new BrTabPanel(
	options?: BrTabPanelOptions,
	children?: BrTabPanelChildren
)
```

TabList navigation strip (`<div class="br:tabs">` wrapping `[role="tablist"]`), accessible tab buttons (`<button type="button" role="tab" class="br:tab">`), and decoupled comment-anchored tab panels (`BrTabPanel`, extending `BrComponent<DocumentFragment>` so `<div role="tabpanel" class="br:tab-panel">` is only added to the DOM when selected) with a sliding accent indicator, automatic `id` / `aria-controls` / `aria-labelledby` wiring regardless of mount order, and zero layout shift when active labels bold. Styles are loaded from `src/components/tabs/tabs.scss`.

```ts
import { BrElement } from '../components/element/element'
import { BrTab, BrTabPanel, BrTabs } from '../components/tabs/tabs'

const panelHome = new BrTabPanel({}, [new BrElement('p', {}, ['Home content'])])
const panelKeep = new BrTabPanel({ keepMounted: true }, () => [
	new BrElement('p', {}, ['Mounted on first select and preserved with hidden']),
])

const tabs = new BrTabs({}, [
	new BrTab({ value: 'home', panel: panelHome }, ['Home']),
	new BrTab({ value: 'keep', panel: panelKeep }, ['Keep Mounted']),
])

document.body.append(tabs.element(), panelHome.element(), panelKeep.element())
```

### `BrTabsOptions<T>` & Members

- **Members**: `.value` (get/set), `.selectedTab`, `.tabs`, `.orientation`, `.size`, `.variant`, `.activation`, `.select(target, ev?)`, plus `BrTabs.Default`.
- **Options**: `value` (controlled or `State`), `orientation` (`'horizontal' | 'vertical'`), `size` (`'small' | 'medium' | 'large'`), `variant` (`'transparent' | 'subtle'`), `activation` (`'automatic' | 'manual'`), `leading` / `trailing` slots, `ariaLabel*`, `onChange`, `parts`.
- **Keyboard**: `ArrowLeft` / `ArrowRight` (or `ArrowUp` / `ArrowDown` when `vertical`) and `Home` / `End` wrap across enabled tabs (`automatic` activates immediately; `manual` moves focus until `Enter` or `Space`).

### `BrTabOptions<T>` & `BrTabPanelOptions`

- **`BrTab`**: `value`, `panel`, `selected`, `disabled`, `leading` / `trailing` slots, `ariaLabel`, `ariaDescribedBy`, `onSelect`, `parts`, plus `.select()`, `.tabId`, and `BrTab.Default`.
- **`BrTabPanel`**: `keepMounted` (default `false` — unmounts `<div role="tabpanel">` from DOM on leave; `true` keeps previously selected panels in DOM with `hidden`), `active`, `label`, `ariaLabel*`, and static/reactive children `[...]` or lazy factory `() => [...]`, plus `.mounted`, `.panelElement`, `.startMarker`, `.endMarker`, `.panelId`, and `BrTabPanel.Default`.


## `BrColorPickerView` (`src/components/color-picker-view/color-picker-view.ts`)

```ts
new BrColorPickerView(options?: BrColorPickerViewOptions)
```

Extends `BrElement<'div'>` to render an inline `<div class="br:color-picker-view">` color picker with a 2D saturation/brightness spectrum (`role="slider"`), hue and optional `alpha` sliders, live preview chip with browser `EyeDropper` and clipboard copy actions, `HEX` / `RGB` / `HSL` format switching with a single color input, and optional `swatches`. Styles are loaded from `src/components/color-picker-view/color-picker-view.scss`.

- **Options**: `value` (`'#01427f'`), `format` (`'hex' | 'rgb' | 'hsl'`), `alpha` (`false`), `swatches`, `eyedropper` (`true`), `copyable` (`true`), `disabled`, `readOnly`, `ariaLabel*`, `onChange`, `parts`, plus `BrColorPickerView.Default`.
- **Members**: `.value` (get/set), `.rgba`, `.hsv`, `.hsl`, `.format` (get/set), `.pickFromScreen()`.

## `BrColorPicker` (`src/components/color-picker/color-picker.ts`)

```ts
new BrColorPicker(options?: BrColorPickerOptions)
picker.open(options?: BrColorPickerOpenOptions): Promise<void>
```

Extends `BrPopover` to present `BrColorPickerView` inside a `<div popover role="dialog" class="br:popover br:color-picker">`. Styles are loaded from `src/components/color-picker/color-picker.scss`.

- **Options**: All `BrPopoverOptions` (`anchor`, `pointer`, `position`, `gap`, `mode`, `open`) plus `BrColorPickerViewOptions` (`value`, `format`, `alpha`, `swatches`, `eyedropper`, `copyable`, `disabled`, `readOnly`, `onChange`, `viewParts`), `onClose`, and `BrColorPicker.Default`.
- **Members**: `.view`, `.value` (get/set), `.rgba`, `.format` (get/set).

## `BrDatePickerView` (`src/components/date-picker-view/date-picker-view.ts`)

```ts
new BrDatePickerView(options?: BrDatePickerViewOptions)
```

Extends `BrElement<'div'>` to render an inline `<div class="br:date-picker-view">` calendar widget with localized weekday headers, 6×7 civil date grid (`role="grid"`), month/year/decade drill-down, single-date (`selectionMode: 'single'`) or range (`selectionMode: 'range'`) selection with hover preview, `selectable: false` read-only viewing, `min`/`max` bounds, custom `isDateDisabled`, roving keyboard navigation, and optional Today/Clear footer. Styles are loaded from `src/components/date-picker-view/date-picker-view.scss`.

- **Options**: `value` (`Date | undefined`, normalized to local midnight), `range` (`DateRange`, `[Date | undefined, Date | undefined]`), `selectionMode` (`'single' | 'range'`), `selectable` (`true`), `view` (`'days' | 'months' | 'years'`), `focusedDate` (`Date`), `min` (`Date`), `max` (`Date`), `isDateDisabled` (`(date: Date) => boolean`), `firstDayOfWeek`, `locale`, `showTodayButton`, `showClearButton`, `disabled`, `ariaLabel*`, `onSelect` (`(value: Date | undefined, range?: DateRange) => unknown`), `onNavigate`, `parts`, plus `BrDatePickerView.Default`.
- **Members**: `.value`, `.range`, `.view`, `.selectionMode`, `.selectable`, `.displayYear`, `.displayMonth`, `.goToDate(date: Date)`, `.goToToday()`, `.previous()`, `.next()`, `.clear()`.

## `BrDatePicker` (`src/components/date-picker/date-picker.ts`)

```ts
new BrDatePicker(options?: BrDatePickerOptions)
picker.open(options?: BrDatePickerOpenOptions): Promise<void>
```

Extends `BrPopover` to present `BrDatePickerView` inside a `<div popover role="dialog" class="br:popover br:date-picker">`, automatically resetting to `'days'` view on open and optionally closing on selection (`closeOnSelect`, default `true`). Styles are loaded from `src/components/date-picker/date-picker.scss`.

- **Members**: `.view`, `.value` (`Date | undefined` get/set), `.range` (`DateRange` get/set), plus `BrDatePicker.Default`.

## `BrDateInput` (`src/components/date-input/date-input.ts`)

```ts
new BrDateInput(options?: BrDateInputOptions)
```

Extends `BrElement<'div'>` to render a `BrInput`-styled segmented keyboard date input (`<div class="br:date-input">`) in unambiguous `DD MMM YYYY` format (`day`/`month`/`year` `role="spinbutton"` segments with localized short month abbreviations), supporting smart digit auto-advance, alphabetic month type-ahead, leap-year clamping, clipboard paste parsing (`YYYY-MM-DD`, `DD MMM YYYY`, `DD/MM/YYYY`), `leading`/`trailing` adornment slots, hidden `<input type="hidden">` form submission (`YYYY-MM-DD`), and an optional trailing `BrDatePicker` trigger (`picker: true`). Styles are loaded from `src/components/date-input/date-input.scss`.

- **Options**: `id`, `name`, `value` (`Date | undefined`), `min` (`Date`), `max` (`Date`), `isDateDisabled` (`(date: Date) => boolean`), `locale`, `firstDayOfWeek`, `size`, `variant`, `leading`, `trailing`, `picker`, `showTodayButton`, `showClearButton`, `pickerPosition`, `disabled`, `readOnly`, `required`, `ariaLabel*`, `ariaInvalid`, `onChange` (`(value: Date | undefined) => unknown`), `parts`, plus `BrDateInput.Default`.
- **Members**: `.value`, `.picker`, `.isPickerOpen`, `.openPicker()`, `.closePicker()`, `.focus()`, `.blur()`, `.clear()`, `.checkValidity()`.

## `BrTimePicker` (`src/components/time-picker/time-picker.ts`)

```ts
new BrTimePicker(options?: BrTimePickerOptions)
picker.open(options?: BrTimePickerOpenOptions): Promise<void>
```

Extends `BrPopover` to render a multi-column scroll-wheel time picker (`<div popover role="dialog" class="br:popover br:time-picker">`) supporting `12` (`AM`/`PM`) and `24` hour cycles, optional seconds (`showSeconds`), configurable `minuteStep`/`secondStep`, `min`/`max` bounds, keyboard column navigation, and Confirm/Cancel footer or `liveUpdate: true`. Styles are loaded from `src/components/time-picker/time-picker.scss`.

- **Options**: All `BrPopoverOptions` plus `value` (`HH:mm` or `HH:mm:ss`), `hourCycle` (`12 | 24`), `showSeconds`, `minuteStep`, `secondStep`, `min`, `max`, `liveUpdate`, `disabled`, `onChange`, `onConfirm`, `onCancel`, `onClose`, `parts`, plus `BrTimePicker.Default`.
- **Members**: `.value` (get/set), `.confirm()`, `.cancel()`.

## `BrTimeInput` (`src/components/time-input/time-input.ts`)

```ts
new BrTimeInput(options?: BrTimeInputOptions)
```

Extends `BrElement<'div'>` to render a `BrInput`-styled segmented keyboard time input (`<div class="br:time-input">`) with `hour`/`minute`/`second`/`period` `role="spinbutton"` segments, `12`/`24` hour cycles, `A`/`P` period shortcuts, smart digit auto-advance, paste parsing, `leading`/`trailing` slots, hidden `<input type="hidden">` form submission, and an optional trailing `BrTimePicker` trigger (`picker: true`). Styles are loaded from `src/components/time-input/time-input.scss`.

- **Options**: `id`, `name`, `value`, `hourCycle`, `showSeconds`, `minuteStep`, `secondStep`, `min`, `max`, `size`, `variant`, `leading`, `trailing`, `picker`, `pickerLiveUpdate`, `pickerPosition`, `disabled`, `readOnly`, `required`, `ariaLabel*`, `ariaInvalid`, `onChange`, `parts`, plus `BrTimeInput.Default`.
- **Members**: `.value`, `.picker`, `.isPickerOpen`, `.openPicker()`, `.closePicker()`, `.focus()`, `.blur()`, `.clear()`, `.checkValidity()`.


## `BrExpander` (`src/components/expander/expander.ts`)

```ts
new BrExpander(options?: BrExpanderOptions, children?: OptionalComponentChildren)
```

Extends `BrElement<'details'>` to render a native `<details class="br:expander">` disclosure with `<summary>` and a body content wrapper (`[br:content]`). Accordion exclusivity is handled natively by the browser via the `name` attribute. Styles are loaded from `src/components/expander/expander.scss`.

- **Options**: `title`, `subtitle`, `leading`, `trailing` (`BrExpanderSlot`), `open` (`OptionalStateData<boolean>`), `name` (`OptionalStateData<string>`), `hideIcon` (`OptionalStateData<boolean>`, hides the default rotating chevron indicator), `disabled`, `variant` (`'elevated' | 'outlined' | 'tonal' | 'transparent'`), `size` (`'small' | 'medium'`), `ariaLabel`, `ariaLabelledBy`, `ariaDescribedBy`, `onToggle` (`(open: boolean, ev: Event) => unknown`), `parts`, plus `BrExpander.Default`.
- **Members**: `.expand()`, `.collapse()`, `.toggle()`.

## `BrFilePickerArea` (`src/components/file-picker-area/file-picker-area.ts`)

```ts
new BrFilePickerArea(options?: BrFilePickerAreaOptions, children?: OptionalComponentChildren)
```

Extends `BrElement<'div'>` to render a drag-and-drop and click-to-browse file picker zone (`<div class="br:file-picker-area">`) backed by a hidden `<input type="file">`. Supports folder selection via `directory: true` (`webkitdirectory` and recursive directory drag-and-drop via `webkitGetAsEntry()`), returning a flat `File[]` with `File.webkitRelativePath` populated. Optionally renders a built-in `BrList` (`showFileList: true`) with remove buttons, collapsing folder selections to their top-level folder name. Styles are loaded from `src/components/file-picker-area/file-picker-area.scss`.

- **Options**: `files` (`OptionalStateData<File[]>`), `directory`, `multiple`, `append`, `accept`, `maxSize`, `maxFiles`, `showFileList`, `disabled`, `variant` (`'outlined' | 'tonal'`), `name`, `labels`, `children` (`OptionalComponentChildren`, rendered inside the dropzone below the default prompt for custom buttons or actions), `ariaLabel`, `ariaLabelledBy`, `ariaDescribedBy`, `onChange` (`(files: File[]) => unknown`), `onReject` (`(rejections: BrFilePickerRejection[]) => unknown`), `parts`, plus `BrFilePickerArea.Default`.
- **Members**: `.files` (`File[]`), `.open()`, `.clear()`.

## `BrList`, `BrListItem`, `BrListDivider` (`src/components/list/list.ts`)

```ts
new BrList(options?: BrListOptions, children?: OptionalComponentChildren)
new BrListItem(options?: BrListItemOptions, children?: OptionalComponentChildren)
new BrListDivider(options?: BrListDividerOptions)
```

Simple non-interactive unordered list (`<ul class="br:list">`) and list item (`<li class="br:list-item">`) components. `BrListItem` renders primary `children` alongside optional `leading`, `subtitle`, and `trailing` slots. Styles are loaded from `src/components/list/list.scss`.

- **`BrList` options**: `variant` (`'transparent' | 'outlined' | 'elevated'`), `size` (`'small' | 'medium'`), `dividers`, `interactive`, `ariaLabel`, `ariaLabelledBy`, `ariaDescribedBy`, plus `BrList.Default`.
- **`BrListItem` options**: `leading`, `subtitle`, `trailing` (`BrListSlot`), `interactive`, `role`, `ariaLabel`, `ariaDescribedBy`, `parts`, plus `BrListItem.Default`.
- **`BrListDivider`**: Renders `<li class="br:list-divider" role="separator">`.

## `BrNavigationRail` & `BrNavigationRailItem` (`src/components/navigation-rail/navigation-rail.ts`)

```ts
new BrNavigationRail(options?: BrNavigationRailOptions<T>, children?: OptionalComponentChildren)
new BrNavigationRailItem(options: BrNavigationRailItemOptions<T>, children?: OptionalComponentChildren)
```

Material Design 3 inspired navigation rail (`<div class="br:navigation-rail">`) backed by a single `<dialog br:panel>` that stays inline on wide viewports (`collapsed` / `expanded`) and opens as a modal drawer below `modalBreakpoint` (default `'37.5rem'`, or `false` to disable). Uses a circle active indicator around the icon (or automatic initials when no icon is provided) in collapsed mode and a full-row pill indicator matching `BrButton`'s border radius in expanded/modal modes. Supports `push` and `overlay` expanded layouts, optional `hideLabel` (collapsed mode only, with `BrTooltip` fallback), two-level tree navigation (inline expansion when expanded/modal, `BrPopover` flyout menu when collapsed), optional router integration, and any external button trigger via `.toggle()` and `.bindTrigger()`. Styles are loaded from `src/components/navigation-rail/navigation-rail.scss`.

- **`BrNavigationRail` options**: `mode` (`'collapsed' | 'expanded'`), `open` (modal drawer open state), `value`, `layout` (`'push' | 'overlay'`), `hideLabel`, `hideHeaderBorder`, `hideFooterBorder`, `modalBreakpoint` (`string | false`, default `'37.5rem'`), `side` (`'left' | 'right'`), `size` (`'small' | 'medium'`), `dismissible`, `router` / `replace` / `exact` / `ariaCurrent`, `header`, `footer`, `ariaLabel`, `ariaLabelledBy`, `ariaDescribedBy`, `onChange`, `parts`, plus `BrNavigationRail.Default`.
- **`BrNavigationRail` members**: `.mode`, `.resolvedMode`, `.isModal` (`State<boolean>`), `.isOpen`, `.isExpanded`, `.layout`, `.side`, `.size`, `.hideLabel`, `.hideHeaderBorder`, `.hideFooterBorder`, `.value`, `.toggle()`, `.expand()`, `.collapse()`, `.show()`, `.close()`, `.bindTrigger(target)`.
- **`BrNavigationRailItem` options**: `label` (required), `icon` (`string | BrComponent`), `initials`, `value`, `href`, `target`, `rel`, `download`, `router` / `replace` / `exact` / `ariaCurrent`, `selected`, `disabled`, `badge` (`boolean | number | string`), `expanded`, `onSelect`, `parts`, plus `BrNavigationRailItem.Default`.
- **`BrNavigationRailItem` members**: `.label`, `.value`, `.disabled`, `.hasChildren`, `.isPage`, `.expanded`, `.isSelected`, `.isFlyoutOpen`, `.controlElement`, `.childItems`, `.toggleExpanded(force?)`, `.closeFlyout(restoreFocus?)`.

## `BrFilterChip` & `BrInputChip` (`src/components/chip/chip.ts`)

```ts
new BrFilterChip(options?: BrFilterChipOptions, children?: OptionalComponentChildren)
new BrInputChip(options?: BrInputChipOptions, children?: OptionalComponentChildren)
```

Material Design 3 filter and input chip components. Styles are loaded from `src/components/chip/chip.scss` using `.br:chip`, scaling from compact (`1.5rem` height, `0.75rem` pill radius, `1rem` icon, `14px` font) to comfortable density following Material 3's chip spec (`2rem` / 32px height, `0.5rem` / 8px radius, `1.25rem` / 20px icon, `14px` font). Both chip types support `outlined` (default) and `tonal` variants and switch to an accent fill when `selected`.

- **`BrFilterChip`** (`<label class="br:chip">`): Wraps a native `<input type="checkbox">` for form semantics and automatically renders a leading checkmark icon when selected (replacing any `leading` icon; disable with `showCheckmark: false`).
  - **Options**: `id` (routed to `<input>`), `name`, `value`, `variant` (`'outlined' | 'tonal'`), `selected`, `disabled`, `required`, `showCheckmark` (default `true`), `leading`, `trailing` (`BrChipSlot`), `ariaLabel`, `ariaLabelledBy`, `ariaDescribedBy`, `ariaInvalid`, `onChange` (`(selected: boolean, ev?: Event) => unknown`), `parts`, plus `BrFilterChip.Default`.
  - **Members**: `.input`, `.selected`, `.name`, `.value`, `.disabled`, `.toggle(force?)`, `.focus(options?)`.
- **`BrInputChip`** (`<div class="br:chip">`): Represents a discrete user input item (tag, contact, or applied filter) with a primary `<button br:action>` (clickable and optionally selectable via `selectable` / `selected`, exposing `aria-pressed`), an optional `leading` icon or circular avatar slot, and an optional trailing `<button br:remove>` (rendered when `removable` is `true` or `onRemove` is provided). Clicking the remove button or pressing `Backspace`/`Delete` emits `onRemove` only and never self-removes the element.
  - **Options**: `value`, `variant` (`'outlined' | 'tonal'`), `selected`, `selectable`, `removable`, `disabled`, `leading` (`BrChipSlot`), `ariaLabel`, `ariaLabelledBy`, `ariaDescribedBy`, `labels` (`{ remove?: string }`, defaulting to `locale.common.remove`), `onClick`, `onSelect`, `onRemove`, `parts`, plus `BrInputChip.Default`.
  - **Members**: `.action`, `.removeButton`, `.selected`, `.value`, `.disabled`, `.toggle(force?)`, `.focus(options?)`.


## Data Charts — `BrBarChart`, `BrLineChart`, `BrPieChart`, `BrScatterChart`

All chart components share a zero-dependency reactive SVG core (`src/components/_chart.ts`) backed by a single lazy shared `ResizeObserver`, nice-number axis scaling, locale-aware formatting, `BrConfig` theme/accent tokens, interactive series legends, hover tooltips, and click/keyboard selection.

### `BrBarChart` (`src/components/bar-chart/bar-chart.ts`)

```ts
import { BrBarChart } from 'biru-ui'

const barChart = new BrBarChart({
	title      : 'Monthly Active Users',
	categories : ['Jan', 'Feb', 'Mar', 'Apr'],
	orientation: BrBarChart.Orientation.Vertical,
	stacked    : false,
	showValues : true,
	series     : [
		{ name: 'Desktop', data: [120, 148, 136, 172] },
		{ name: 'Mobile', data: [84, 96, 112, 128] },
	],
	onSelect   : (sel) => console.log(sel.category, sel.seriesName, sel.value),
})
```

### `BrLineChart` (`src/components/line-chart/line-chart.ts`)

```ts
import { BrLineChart } from 'biru-ui'

const lineChart = new BrLineChart({
	title : 'Weekly Revenue',
	labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
	curve : BrLineChart.Curve.Smooth,
	area  : true,
	series: [
		{ name: 'Revenue', data: [42, 56, 51, 68, 82] },
		{ name: 'Expenses', data: [30, 34, null, 41, 46], dashed: true },
	],
})
```

### `BrPieChart` (`src/components/pie-chart/pie-chart.ts`)

```ts
import { BrPieChart } from 'biru-ui'

const donutChart = new BrPieChart({
	title      : 'Acquisition Channels',
	innerRadius: 0.6,
	centerLabel: 'Visits',
	showLabels : true,
	data       : [
		{ label: 'Organic', value: 420 },
		{ label: 'Direct', value: 260 },
		{ label: 'Referral', value: 185 },
	],
})
```

### `BrScatterChart` (`src/components/scatter-chart/scatter-chart.ts`)

```ts
import { BrScatterChart } from 'biru-ui'

const bubbleChart = new BrScatterChart({
	title : 'Engagement vs Satisfaction',
	xAxis : { label: 'Engagement (%)' },
	yAxis : { label: 'Satisfaction (%)' },
	series: [
		{
			name: 'Web Apps',
			data: [
				{ x: 32, y: 82, size: 340, label: 'Dashboard' },
				{ x: 64, y: 91, size: 520, label: 'Storefront' },
			],
		},
	],
})
```

### `BrRadarChart` (`src/components/radar-chart/radar-chart.ts`)

```ts
import { BrRadarChart } from 'biru-ui'

const radarChart = new BrRadarChart({
	title    : 'Framework Scorecard',
	axes     : ['Speed', 'Reliability', 'Accessibility', 'DX', 'Bundle Size'],
	max      : 100,
	gridShape: BrRadarChart.GridShape.Polygon,
	series   : [
		{ name: 'Biru UI', data: [95, 92, 94, 90, 98] },
		{ name: 'Baseline', data: [72, 80, 76, 84, 62] },
	],
})
```

### `BrGaugeChart` (`src/components/gauge-chart/gauge-chart.ts`)

```ts
import { BrGaugeChart } from 'biru-ui'

const gaugeChart = new BrGaugeChart({
	title     : 'Service Health',
	label     : 'Uptime',
	value     : 82,
	target    : 90,
	variant   : BrGaugeChart.Variant.Semi,
	thresholds: [
		{ value: 0, color: '#ef4444' },
		{ value: 50, color: '#f59e0b' },
		{ value: 75, color: '#10b981' },
	],
	format    : (v) => `${v}%`,
})
```

### `BrHeatmapChart` (`src/components/heatmap-chart/heatmap-chart.ts`)

```ts
import { BrHeatmapChart } from 'biru-ui'

const heatmapChart = new BrHeatmapChart({
	title     : 'Weekly Traffic Density',
	xLabels   : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
	yLabels   : ['Morning', 'Afternoon', 'Evening'],
	showValues: true,
	data      : [
		[18, 42, 64, 58, 49],
		[52, 78, 92, 86, 74],
		[28, 36, 46, 52, 61],
	],
})
```

### `BrSparkline` (`src/components/sparkline/sparkline.ts`)

```ts
import { BrSparkline } from 'biru-ui'

const sparkline = new BrSparkline({
	data   : [14, 18, 16, 24, 29, 34, 42, 48],
	variant: BrSparkline.Variant.Area,
	width  : 140,
	height : 36,
})
```

### `BrWysiwygEditor` (`src/components/wysiwyg-editor/wysiwyg-editor.ts`)

Rich-text WYSIWYG HTML editor built on native `contenteditable` and `Selection`/`Range` APIs with allowlist HTML sanitization, top and/or floating toolbars, links, images (URL + upload/paste/drop), tables, multi-column layout blocks, printable page breaks, and undo/redo history.

```ts
import { BrWysiwygEditor, State } from 'biru-ui'

const content = new State('<h2>Notes</h2><p>Edit <strong>formatted</strong> HTML.</p>')

const editor = new BrWysiwygEditor({
	value        : content,
	toolbar      : BrWysiwygEditor.Toolbar.Both,
	placeholder  : 'Start writing...',
	onImageUpload: async (file) => URL.createObjectURL(file),
	onChange     : (html) => console.log(html),
})

document.body.append(editor.element())
```
