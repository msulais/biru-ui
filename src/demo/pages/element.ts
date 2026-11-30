import type { StateData } from '../../utils/state'
import type { BrComponent, StyleRecord } from '../../components/component'
import type { DemoPage } from '../types'
import { Add, Package2, RestartAlt } from '../../enums/icons.enum'
import { Colors } from '../../enums/css-variables'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrElement } from '../../components/element'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { codeTag, controlField, playground } from '../helpers'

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
		'className',
		'id',
		'children',
		'DOM',
		'wrapper',
	],
	description: 'Typed HTML element wrapper over `BrComponent` supporting any tag name, '
		+ 'reactive `id`, `className`, `attributes`, and reactive child component lists.',
	api: {
		importFrom: './components/element',
		exports: [
			'BrElement',
			'type BrElementOptions',
			'type BrElementAttributes',
			'type BrElementClassName',
		],
		signatures: [
			'new BrElement<K extends BrElementTag>(tag: K, options?: BrElementOptions<K>, children?: BrElementChildren)',
		],
		extends: 'BrComponent<BrElementTarget<K>>',
		extendsPageId: 'component',
		domElement: 'HTMLElementTagNameMap[K] | HTMLElement',
	},
	example: [
		{
			title: 'Typed HTML Element with Reactive Attributes & Children',
			code: [
				"import { State } from './utils/state'",
				"import { BrElement } from './components/element'",
				"import { BrText } from './components/text'",
				'',
				'const active = new State(false)',
				'const items = new State([',
				"\tnew BrElement('li', {}, [new BrText('First')]),",
				"\tnew BrElement('li', {}, [new BrText('Second')]),",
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
				"\tnew BrElement('h2', {}, [new BrText('Items')]),",
				"\tnew BrElement('ul', {}, items),",
				'])',
			].join('\n'),
		},
		{
			title: 'Reactive Attribute Records & Boolean Attributes',
			code: [
				"import { State } from './utils/state'",
				"import { BrElement } from './components/element'",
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
	],
	guides: [
		{
			title: 'Tag Inference & Typed DOM References',
			paragraphs: [
				'`BrElement` infers the exact DOM interface from `HTMLElementTagNameMap` so '
					+ '`new BrElement(\'a\', ...)` exposes `HTMLAnchorElement` in `onCreate`, `onRemove`, '
					+ '`effect`, and `.element()`, while custom element tags like `\'my-card\'` default '
					+ 'to `HTMLElement`.',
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
			description: 'Static or reactive map of HTML attributes (`string`, `number`, `boolean`, or `undefined`).',
		},
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Optional static or reactive child component list mounted via `manageChildren()`.',
		},
	],
	methods: [
		{
			name: 'tag',
			signature: 'el.tag',
			returns: 'K',
			description: 'Returns the HTML or custom tag name passed to the constructor.',
		},
		{
			name: 'element',
			signature: 'el.element()',
			returns: 'BrElementTarget<K>',
			description: 'Lazily creates and caches the DOM element, applying `id`, `className`, `attributes`, `children`, and `ComponentArgs`.',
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
	related: ['component', 'fragment', 'text', 'paragraph', 'default'],
	render: () => {
		const highlighted = new State(true)
		const busy = new State(false)
		const chipCounter = new State(2)
		const initialChips = (): StateData<BrComponent<any>>[] => [
			codeTag('Alpha'),
			codeTag('Beta'),
		]
		const chips = new State<StateData<BrComponent<any>>[]>(initialChips())

		const boxClassName = State.computed(() => [
			'demo-element-card',
			highlighted.value && 'is-highlighted',
		])

		const boxStyle = State.computed<StyleRecord>(() => ({
			border: highlighted.value
				? `2px solid rgb(${Colors.Accent})`
				: `1px solid rgba(${Colors.OnSurface}, 0.25)`,
			'background-color': highlighted.value
				? `rgba(${Colors.Accent}, 0.08)`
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
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`tag=<${previewBox.tag}> • id=#demo-element-preview • `
							+ `highlighted=${highlighted.value} • aria-busy=${busy.value} • `
							+ `children=${chips.value.length}`
						))),
					]),
				],
				controls: [
					controlField('Reactive Options', [
						new BrSwitch({
							name: 'demo-element-highlight',
							checked: highlighted,
						}, [new BrText('Highlight class & accent')]),
						new BrSwitch({
							name: 'demo-element-busy',
							checked: busy,
						}, [new BrText('aria-busy attribute')]),
					]),
					controlField('Reactive Children', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: addChip },
						}, [new BrIcon(Add), new BrText('Add chip')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: reset },
						}, [new BrIcon(RestartAlt), new BrText('Reset')]),
					]),
				],
			}),
		])
	},
}
