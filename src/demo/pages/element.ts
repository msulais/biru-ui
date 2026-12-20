import type { StyleRecord } from '../../components/component/component'
import type { DemoPage } from '../types'
import { Add, Package2, RestartAlt } from '../../enums/icons.enum'
import { BrConfig } from '../../components/config/config'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import { BrSwitch } from '../../components/switch/switch'
import { codeTag, controlField, playground } from '../helpers'
import type { ComponentChildren } from '../../components/_utils'

/** Documentation and interactive playground for `BrElement`. */
export const elementPage: DemoPage = {
	id: 'element',
	category: 'Foundations',
	title: 'Element',
	subtitle: 'BrElement',
	icon: Package2,
	keywords: [
		'BrElement',
		'element',
		'html',
		'tag',
		'div',
		'attributes',
		'style',
		'elementIfConnected',
		'className',
		'id',
		'children',
		'DOM',
		'wrapper',
	],
	description: 'Typed HTML and SVG element wrapper over `BrComponent` supporting any tag name, '
		+ 'reactive `id`, `className`, `attributes`, `style`, declarative `events`, and reactive '
		+ 'child component lists.',
	api: {
		importFrom: './components/element/element',
		exports: [
			'BrElement',
			'type BrElementOptions',
			'type BrElementAttributes',
			'type BrElementAttributeMap',
			'type BrElementStyleMap',
			'type BrElementClassName',
			'type BrElementEvents',
		],
		signatures: [
			'new BrElement<K extends BrElementTag>(tag: BrElementTagInput<K>, options?: BrElementOptions<K>, children?: OptionalComponentChildren, defaultKey?: symbol)',
		],
		extends: 'BrComponent<BrElementTarget<K>>',
		extendsPageId: 'component',
		domElement: 'HTMLElementTagNameMap[K] | SVGElementTagNameMap[K] | HTMLElement',
	},
	example: [
		{
			title: 'Typed HTML Element with Reactive Attributes & Children',
			code: [
				"import { State } from './utils/state'",
				"import { BrElement } from './components/element/element'",
				'',
				'const active = new State(false)',
				'const items = new State([',
				"\tnew BrElement('li', {}, ['First']),",
				"\tnew BrElement('li', {}, ['Second']),",
				'])',
				'',
				"const panel = new BrElement('section', {",
				"\tid: 'feature-panel',",
				"\tclassName: State.computed(() => ['card', active.value && 'is-active']),",
				'\tattributes: {',
				"\t\t'data-panel': 'summary',",
				"\t\t'aria-expanded': active,",
				'\t},',
				'}, [',
				"\tnew BrElement('h2', {}, ['Items']),",
				"\tnew BrElement('ul', {}, items),",
				'])',
			].join('\n'),
		},
		{
			title: 'Reactive Attribute Records & Boolean Attributes',
			code: [
				"import { State } from './utils/state'",
				"import { BrElement } from './components/element/element'",
				'',
				'const busy = new State(true)',
				'const attrs = new State({',
				"\t'data-mode': 'compact',",
				'\thidden: false,',
				'})',
				'',
				"const box = new BrElement('div', {",
				'\tattributes: attrs,',
				'})',
				'',
				'// Boolean `true` sets empty attribute; `false` / `undefined` removes it',
				"const status = new BrElement('div', {",
				'\tattributes: {',
				'\t\t\'data-loading\': busy,',
				'\t\t\'data-count\': 3,',
				'\t},',
				'})',
			].join('\n'),
		},
		{
			title: 'Lazy Function Children & Empty Slots',
			code: [
				"import { State } from './utils/state'",
				"import { BrButton } from './components/button/button'",
				"import { BrIf } from './components/if/if'",
				'',
				'const Counter = () => {',
				'\tconst count = new State(0)',
				'\tState.onCleanup(() => console.log(\'Counter unmounted\'))',
				'\treturn new BrButton({',
				'\t\tevents: { click: () => count.set(v => v + 1) },',
				"\t}, ['Count: ', count])",
				'}',
				'',
				'const show = new State(true)',
				"// `null` / `undefined` render nothing; function children run once per mount",
				'const view = new BrIf(show, { fallback: [null] }, () => [Counter])',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Tag Inference & Typed DOM References',
			paragraphs: [
				'`BrElement` infers the exact DOM interface from `HTMLElementTagNameMap` and '
					+ '`SVGElementTagNameMap` so `new BrElement(\'a\', ...)` exposes `HTMLAnchorElement` '
					+ 'and `new BrElement(\'svg\', ...)` exposes `SVGSVGElement` (created via '
					+ '`document.createElementNS`), while custom element tags like `\'my-card\'` default '
					+ 'to `HTMLElement`. Pass `namespace` to override the XML namespace explicitly.',
			],
		},
		{
			title: 'Reactive Inline `style` & Declarative `events`',
			paragraphs: [
				'Both `options.style` itself and individual CSS property entries accept `State` '
					+ 'instances (using kebab-case CSS property names or custom properties like '
					+ '`--my-var`). Setting a property or the entire `style` object to `undefined` '
					+ 'removes previously applied inline properties and releases stale subscriptions.',
				'You can also read, subscribe to, or mutate individual properties imperatively via '
					+ '`el.style[prop]` and `el.attributes[name]`. Each returns a `State` (reusing the '
					+ 'exact `State` passed in constructor options when present, or lazily creating one '
					+ 'otherwise; camelCase CSS keys normalize to kebab-case). Direct DOM edits via '
					+ '`el.elementIfConnected()` act as a low-level escape hatch and do not notify '
					+ '`State` subscribers.',
				'`options.events` attaches DOM event listeners typed from `GlobalEventHandlersEventMap` '
					+ 'on `.element()` and detaches them automatically on `.remove()`.',
			],
		},
		{
			title: 'Reactive `id`, `className`, and `attributes`',
			paragraphs: [
				'`id` sets or removes the element `id` attribute (empty strings and `undefined` '
					+ 'remove it) and takes precedence over `attributes.id`. `className` accepts a '
					+ 'space-separated string or an array of tokens (ignoring falsy items) and diffs '
					+ 'only managed tokens so classes added manually via `classList` are preserved.',
				'`attributes` supports `string`, `number`, `boolean`, `undefined`, and `State` '
					+ 'values for both individual keys and the entire attribute record. Boolean `true` '
					+ 'writes `""` (empty attribute), while `false` or `undefined` removes the '
					+ 'attribute. Omitting `children` leaves DOM content written in `onCreate` intact.',
			],
		},
		{
			title: 'Empty (`null` / `undefined`) & Function Children',
			paragraphs: [
				'Any `children` slot accepts `null` or `undefined` to render nothing (booleans are '
					+ 'not accepted). Pass function components as functions in `children` so their '
					+ '`State.effect()`, `subscribe()`, and `State.onCleanup()` auto-dispose on unmount.',
			],
			code: [
				{
					title: 'No Props',
					code: [
						'const Counter = () => {',
						'\tconst count = new State(0)',
						'\tState.effect(() => console.log(count.value))',
						'\treturn new BrButton({',
						'\t\tevents: { click: () => count.set(v => v + 1) },',
						"\t}, ['Count: ', count])",
						'}',
						'',
						"new BrElement('div', {}, [Counter])     // auto-disposes",
						"// new BrElement('div', {}, [Counter()]) // leaks effect",
					].join('\n'),
				},
				{
					title: 'With Props (Recommended)',
					code: [
						'const Counter = (props: { initial?: number }) => () => {',
						'\tconst count = new State(props.initial ?? 0)',
						'\tState.effect(() => console.log(count.value))',
						'\treturn new BrButton({',
						'\t\tevents: { click: () => count.set(v => v + 1) },',
						"\t}, ['Count: ', count])",
						'}',
						'',
						"new BrElement('div', {}, [Counter({ initial: 5 })]) // auto-disposes",
					].join('\n'),
				},
				{
					title: 'With Props (Plain Function)',
					code: [
						'const PlainCounter = (props: { initial?: number }) => {',
						'\tconst count = new State(props.initial ?? 0)',
						'\tState.effect(() => console.log(count.value))',
						'\treturn new BrButton({',
						'\t\tevents: { click: () => count.set(v => v + 1) },',
						"\t}, ['Count: ', count])",
						'}',
						'',
						"new BrElement('div', {}, [() => PlainCounter({ initial: 5 })]) // auto-disposes",
						"// new BrElement('div', {}, [PlainCounter({ initial: 5 })])    // leaks effect",
					].join('\n'),
				},
			],
		},
		{
			title: 'Building Custom Components',
			paragraphs: [
				'Extend `BrElement` to create reusable class components that pass directly into '
					+ '`children` (`new Counter(...)`) with automatic mount/unmount cleanup. '
					+ 'Pair with `createDefaultScope()` to expose `<MyComponent>.Default` providers '
					+ 'and read inherited defaults inside `onCreate`.',
			],
			code: [
				{
					title: 'Minimal `BrElement` Subclass',
					code: [
						"type CounterOptions = BrElementOptions<'button'> & { initial?: number }",
						'',
						"class Counter extends BrElement<'button'> {",
						'\tconstructor(options: CounterOptions = {}) {',
						'\t\tconst { initial = 0, ...rest } = options',
						'\t\tconst count = new State(initial)',
						'',
						"\t\tsuper('button', {",
						'\t\t\t...rest,',
						'\t\t\teffect: () => console.log(count.value),',
						'\t\t\tevents: {',
						'\t\t\t\t...rest.events,',
						'\t\t\t\tclick: (ev) => {',
						'\t\t\t\t\tcount.set(v => v + 1)',
						'\t\t\t\t\trest.events?.click?.(ev)',
						'\t\t\t\t},',
						'\t\t\t},',
						"\t\t}, ['Count: ', count])",
						'\t}',
						'}',
						'',
						"new BrElement('div', {}, [new Counter({ initial: 5 })])",
					].join('\n'),
				},
				{
					title: 'Scoped Defaults with `createDefaultScope()`',
					code: [
						"type CounterOptions = BrElementOptions<'button'> & { step?: OptionalStateData<number> }",
						"type CounterDefaults = Pick<CounterOptions, 'style' | 'step'>",
						'',
						"const _counterDefault = createDefaultScope<CounterDefaults>('counter:default')",
						'',
						"class Counter extends BrElement<'button'> {",
						'\tpublic static readonly Default = _counterDefault.Default',
						'\t#options: CounterOptions',
						'\t#step: OptionalStateData<number> = 1',
						'',
						'\tconstructor(options: CounterOptions = {}) {',
						'\t\tconst count = new State(0)',
						"\t\tsuper('button', {",
						'\t\t\t...options,',
						'\t\t\tevents: {',
						'\t\t\t\t...options.events,',
						'\t\t\t\tclick: (ev) => {',
						'\t\t\t\t\tconst step = this.#step instanceof State ? this.#step.value : (this.#step ?? 1)',
						'\t\t\t\t\tcount.set(v => v + step)',
						'\t\t\t\t\toptions.events?.click?.(ev)',
						'\t\t\t\t},',
						'\t\t\t},',
						"\t\t}, ['Count: ', count], _counterDefault.key)",
						'\t\tthis.#options = options',
						'\t\tthis.onCreate(() => {',
						'\t\t\tthis.#step = _counterDefault.resolve(this.#options)?.step ?? 1',
						'\t\t})',
						'\t}',
						'}',
						'',
						"new Counter.Default({ step: 5 }, {}, [new Counter(), new Counter({ step: 2 })])",
					].join('\n'),
				},
				{
					title: 'Custom Portal (Attach on Open, Detach on Close)',
					code: [
						"class CustomPortal extends BrElement<'div'> {",
						'\t#el?: HTMLDivElement',
						'\t#token = 0',
						'',
						'\tconstructor(options: BrElementOptions<\'div\'> = {}, children?: OptionalComponentChildren) {',
						"\t\tsuper('div', {",
						'\t\t\t...options,',
						"\t\t\tattributes: { popover: 'manual', ...options.attributes },",
						'\t\t}, children)',
						'\t\tthis.onCreate((el) => { this.#el = el })',
						'\t\tthis.onRemove(() => { this.#el = undefined })',
						'\t}',
						'',
						'\tpublic open(container?: ParentNode): void {',
						'\t\tthis.#token++',
						'\t\tconst target = container ?? BrConfig.current()?.element() ?? document.body',
						'\t\tconst el = this.element()',
						'\t\tif (!el.isConnected) {',
						'\t\t\ttarget.append(el)',
						'\t\t}',
						'\t\tel.showPopover?.()',
						'\t}',
						'',
						'\tpublic close(): void {',
						'\t\tconst el = this.#el',
						'\t\tif (!el) {',
						'\t\t\treturn',
						'\t\t}',
						'\t\tconst token = ++this.#token',
						'\t\tel.hidePopover?.()',
						'\t\tafterAnimations(el, () => {',
						'\t\t\tif (token === this.#token) {',
						'\t\t\t\tthis.remove()',
						'\t\t\t}',
						'\t\t})',
						'\t}',
						'}',
					].join('\n'),
				},
			],
		},
	],
	inheritsArgs: 'ComponentArgs<BrElementTarget<K>>',
	options: [
		{
			name: 'id',
			type: 'string | undefined | State<string | undefined>',
			description: 'Static or reactive `id` attribute (takes precedence over `attributes.id`).',
		},
		{
			name: 'className',
			type: 'BrElementClassName | undefined | State<BrElementClassName | undefined>',
			description: 'Space-separated string or array of class tokens; diffs managed tokens reactively.',
		},
		{
			name: 'attributes',
			type: 'BrElementAttributes | undefined | State<BrElementAttributes | undefined>',
			description: 'Static or reactive map of HTML/SVG attributes (`string`, `number`, `boolean`, or `undefined`).',
		},
		{
			name: 'style',
			type: 'StyleOption',
			description: 'Static or reactive inline CSS property record (supports reactive record and per-property `State` values, merged with scoped defaults).',
		},
		{
			name: 'events',
			type: 'BrElementEvents',
			description: 'Declarative DOM event listener map bound in `.element()` and detached automatically on `.remove()`.',
		},
		{
			name: 'namespace',
			type: 'string',
			description: 'Optional XML namespace URI for `document.createElementNS()` (SVG-only tags use the SVG namespace automatically).',
		},
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Optional static or reactive child list (components, strings, numbers, `null`, `undefined`, run-once `() => ComponentChild` factories, or `State` slots) mounted via `manageChildren()`.',
		},
	],
	methods: [
		{
			name: 'createId',
			signature: 'BrElement.createId()',
			returns: 'string',
			description: 'Static helper generating unique base-32 element IDs (`ID1`, `ID2`, ..., `IDa`, ..., `ID10`).',
		},
		{
			name: 'tag',
			signature: 'el.tag',
			returns: 'K',
			description: 'Returns the HTML or custom tag name passed to the constructor.',
		},
		{
			name: 'style',
			signature: 'el.style',
			returns: 'BrElementStyleMap',
			description: 'Reactive proxy returning a `State<string | undefined>` per CSS property (reuses `options.style` `State` instances and normalizes camelCase to kebab-case).',
		},
		{
			name: 'attributes',
			signature: 'el.attributes',
			returns: 'BrElementAttributeMap',
			description: 'Reactive proxy returning a `State<BrElementAttributeValue | undefined>` per HTML/SVG attribute name (reuses `options.attributes` `State` instances).',
		},
		{
			name: 'element',
			signature: 'el.element()',
			returns: 'BrElementTarget<K>',
			description: 'Lazily creates and caches the DOM element, applying `id`, `className`, `attributes`, `children`, and `ComponentArgs`.',
		},
		{
			name: 'elementIfConnected',
			signature: 'el.elementIfConnected()',
			returns: 'BrElementTarget<K> | undefined',
			description: 'Returns the cached DOM element only if already created and connected (`isConnected === true`), without triggering lazy creation.',
		},
		{
			name: 'nodes',
			signature: 'el.nodes()',
			returns: 'Node[]',
			description: 'Returns `[this.element()]`, creating the DOM element on first call.',
		},
		{
			name: 'remove',
			signature: 'el.remove()',
			returns: 'void',
			description: 'Detaches the element, removes child components, and unsubscribes all attribute, class, id, style, event, and child listeners.',
		},
	],
	related: ['component', 'fragment', 'default', 'heading'],
	render: () => {
		const highlighted = new State(true)
		const busy = new State(false)
		const chipCounter = new State(2)
		const initialChips = (): ComponentChildren => [
			codeTag('Alpha'),
			codeTag('Beta'),
		]
		const chips = new State(initialChips())

		const boxClassName = State.computed(() => [
			'demo-element-card',
			highlighted.value && 'is-highlighted',
		])

		const boxStyle = State.computed<StyleRecord>(() => ({
			border: highlighted.value
				? `2px solid rgb(${BrConfig.Tokens.Colors.Accent})`
				: `1px solid rgba(${BrConfig.Tokens.Colors.OnSurface}, 0.25)`,
			'background-color': highlighted.value
				? `rgba(${BrConfig.Tokens.Colors.Accent}, 0.08)`
				: 'transparent',
			'border-radius': '0.375rem',
			padding: '0.75rem 1rem',
			display: 'flex',
			'flex-wrap': 'wrap',
			gap: '0.5rem',
			'align-items': 'center',
		}))

		const previewBox = new BrElement('section', {
			id: 'demo-element-preview',
			className: boxClassName,
			attributes: {
				'data-tone': State.computed(() => highlighted.value ? 'accent' : 'neutral'),
				'aria-busy': busy,
			},
			style: boxStyle,
		}, chips)

		const addChip = () => {
			const next = chipCounter.value + 1
			chipCounter.set(next)
			chips.set([...chips.value, codeTag(`Item ${next}`)])
		}

		const reset = () => {
			highlighted.set(true)
			busy.set(false)
			chipCounter.set(2)
			chips.set(initialChips())
		}

		return new BrElement('div', {
			attributes: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [previewBox],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`tag=<${previewBox.tag}> • id=#demo-element-preview • `
							+ `highlighted=${highlighted.value} • aria-busy=${busy.value} • `
							+ `children=${chips.value.length}`
						)),
					]),
				],
				controls: [
					controlField('Reactive Options', [
						new BrSwitch({
							name: 'demo-element-highlight',
							checked: highlighted,
						}, ['Highlight class & accent']),
						new BrSwitch({
							name: 'demo-element-busy',
							checked: busy,
						}, ['aria-busy attribute']),
					]),
					controlField('Reactive Children', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: addChip },
						}, [new BrIcon(Add), 'Add chip']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: reset },
						}, [new BrIcon(RestartAlt), 'Reset']),
					]),
				],
			}),
		])
	},
}
