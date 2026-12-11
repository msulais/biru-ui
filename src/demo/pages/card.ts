import type { DemoPage } from '../types'
import type { BrCardVariant } from '../../components/card/card'
import { ViewAgenda } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrCard } from '../../components/card/card'
import { BrElement } from '../../components/element/element'
import { BrHeading } from '../../components/heading/heading'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANTS: { label: string, value: BrCardVariant }[] = [
	{ label: 'Elevated', value: BrCard.Variant.Elevated },
	{ label: 'Outlined', value: BrCard.Variant.Outlined },
]

/** Demo page definition for `BrCard`. */
export const cardPage: DemoPage = {
	id: 'card',
	category: 'Layout',
	title: 'Card',
	subtitle: 'BrCard',
	icon: ViewAgenda,
	keywords: [
		'card',
		'surface',
		'container',
		'box',
		'elevated',
		'outlined',
		'interactive',
		'layout',
	],
	description: 'Simple box card container (<div>) hosting direct children with elevated '
		+ 'surface layer and outlined variants, plus optional interactive background-color hover '
		+ 'and keyboard activation.',
	api: {
		importFrom: './components/card/card',
		exports: [
			'BrCard',
			'type BrCardVariant',
			'type BrCardOptions',
			'type BrCardDefaultOptions',
		],
		signatures: [
			'new BrCard(options?: BrCardOptions, children?: OptionalComponentChildren)',
			'new BrCard.Default(defaults: BrCardDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:card">',
		rootClass: 'br:card',
		stylesheet: 'src/components/card/card.scss',
	},
	example: [
		{
			title: 'Basic & Interactive Cards',
			code: [
				"import { State } from './utils/state'",
				"import { BrCard } from './components/card/card'",
				"import { BrElement } from './components/element/element'",
				"import { BrHeading } from './components/heading/heading'",
				'',
				'const clicks = new State(0)',
				'',
				'const card = new BrCard({',
				'\tvariant: BrCard.Variant.Elevated,',
				'\tinteractive: true,',
				'\tariaLabel: \'Open project summary\',',
				'\tevents: {',
				'\t\tclick: () => clicks.set(v => v + 1),',
				'\t},',
				'}, [',
				'\tnew BrHeading({ level: BrHeading.Level.H5 }, [\'Project Summary\']),',
				'\tnew BrElement(\'p\', {}, [State.computed(() => `Activations: ${clicks.value}`)]),',
				'])',
				'',
				'document.body.append(card.element())',
			].join('\n'),
		},
		{
			title: 'Scoped Defaults with BrCard.Default',
			code: [
				"import { BrCard } from './components/card/card'",
				"import { BrElement } from './components/element/element'",
				'',
				'const grid = new BrCard.Default({',
				'\tvariant: BrCard.Variant.Outlined,',
				'\tinteractive: true,',
				'}, {}, [',
				'\tnew BrCard({}, [new BrElement(\'p\', {}, [\'First item\'])]),',
				'\tnew BrCard({}, [new BrElement(\'p\', {}, [\'Second item\'])]),',
				'\tnew BrCard({ variant: BrCard.Variant.Elevated }, [',
				'\t\tnew BrElement(\'p\', {}, [\'Elevated override\']),',
				'\t]),',
				'])',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Variants & Direct Children',
			paragraphs: [
				'`BrCard` renders a `<div class="br:card">` container with fixed '
					+ '`1rem` padding and no imposed internal slots — pass any `BrElement`, '
					+ '`BrHeading`, text, or reactive `State` children directly.',
				'The default `elevated` variant uses `rgba(var(--br-config-color-surface-layer))` (a '
					+ 'translucent theme-adaptive fill with a subtle border and `--br-config-shadow-1`) so '
					+ 'stacked elevated cards remain visually distinct, while `outlined` uses a '
					+ 'transparent background with a higher-contrast border and no shadow.',
			],
		},
		{
			title: 'Interactive Background Feedback & Keyboard Safety',
			paragraphs: [
				'Setting `interactive: true` adds `br:interactive`, `tabindex="0"`, and '
					+ '`role="button"` (unless an explicit `role` or `attributes.tabindex`/`role` '
					+ 'is provided), shifts `background-color` subtly on `:hover` and `:active`, '
					+ 'and triggers `.click()` on `Enter` or `Space`.',
				'Key presses originating inside nested buttons, links, inputs, or other focusable '
					+ 'descendants are ignored so child controls remain independently operable.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Optional static or reactive child nodes rendered directly inside `<div>`.',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<BrCardVariant>',
			defaultValue: "'elevated'",
			description: 'Surface style written to `br:variant`: `elevated` (`rgba(var(--br-config-color-surface-layer))`) or `outlined`.',
		},
		{
			name: 'interactive',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Enables background-color hover/active feedback, focus-visible ring, `tabindex="0"`, `role="button"`, and Enter/Space activation.',
		},
		{
			name: 'role',
			type: 'OptionalStateData<string>',
			description: 'Optional explicit ARIA role overriding the automatic `button` role in interactive mode.',
		},
		{
			name: 'ariaLabel',
			type: 'OptionalStateData<string>',
			description: 'Accessible label written to `aria-label` on `<div>`.',
		},
		{
			name: 'ariaLabelledBy',
			type: 'OptionalStateData<string>',
			description: 'Space-separated element IDs written to `aria-labelledby`.',
		},
		{
			name: 'ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'Space-separated element IDs written to `aria-describedby`.',
		},
	],
	constants: [
		{
			name: 'BrCard.Classes & Attributes',
			entries: [
				{ key: 'Classes.Card', value: "'br:card'" },
				{ key: 'Attributes.Variant', value: "'br:variant'" },
				{ key: 'Attributes.Interactive', value: "'br:interactive'" },
			],
		},
		{
			name: 'BrCard.Variant',
			entries: [
				{ key: 'Variant.Elevated', value: "'elevated'" },
				{ key: 'Variant.Outlined', value: "'outlined'" },
			],
		},
	],
	accessibility: {
		summary: 'Renders `<div>` by default and promotes interactive cards to focusable `role="button"` controls unless overridden.',
		aria: [
			{ attr: 'role', description: 'Automatically set to `"button"` while `interactive: true` unless `role` or `attributes.role` is specified.' },
			{ attr: 'tabindex', description: 'Automatically set to `"0"` while `interactive: true` unless `attributes.tabindex` is specified.' },
			{ attr: 'aria-label / aria-labelledby / aria-describedby', description: 'Forwards accessible naming and description attributes to `<div>`.' },
		],
		keyboard: [
			{ keys: ['Enter'], context: 'Interactive card focused', description: 'Dispatches a `click` event on the card when focus is not inside a nested interactive control.' },
			{ keys: ['Space'], context: 'Interactive card focused', description: 'Prevents page scroll and dispatches a `click` event on the card.' },
		],
	},
	related: ['element', 'default', 'button', 'dialog'],
	render: () => {
		const variant = new State<BrCardVariant>(BrCard.Variant.Elevated)
		const interactive = new State(true)
		const activations = new State(0)
		const nestedClicks = new State(0)

		const variantRadios = VARIANTS.map(v => {
			const checked = new State(v.value === BrCard.Variant.Elevated)
			checked.subscribe(on => on && variant.set(v.value))
			return new BrRadioButton({
				name: 'demo-card-variant',
				value: v.value,
				checked,
			}, [v.label])
		})

		const demoCard = new BrCard({
			variant,
			interactive,
			style: {
				'max-width': '24rem',
				width: '100%',
			},
			events: {
				click: () => activations.set(v => v + 1),
			},
		}, [
			el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
				new BrHeading({ level: BrHeading.Level.H5 }, ['Biru UI Release Notes']),
				new BrElement('p', {}, [
					'A simple `<div>` surface holding direct children without fixed slots.',
				]),
				el('div', { attrs: { 'data-demo': 'row-wrap' } }, [
					new BrButton({
						size: BrButton.Size.Small,
						variant: [BrButton.Variant.Tonal],
						events: {
							click: (ev) => {
								ev.stopPropagation()
								nestedClicks.set(v => v + 1)
							},
						},
					}, [
						State.computed(() => `Nested Action (${nestedClicks.value})`),
					]),
				]),
			]),
		])

		const comparisonGrid = el('div', {
			style: {
				display: 'grid',
				gap: '1rem',
				'grid-template-columns': 'repeat(auto-fit, minmax(14rem, 1fr))',
			},
		}, [
			new BrCard({
				variant: BrCard.Variant.Elevated,
			}, [
				el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
					new BrHeading({ level: BrHeading.Level.H6 }, ['Elevated']),
					new BrElement('p', {}, [
						'Uses `rgba(var(--br-config-color-surface-layer))` with subtle border and `--br-config-shadow-1`.',
					]),
				]),
			]),
			new BrCard({
				variant: BrCard.Variant.Outlined,
			}, [
				el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
					new BrHeading({ level: BrHeading.Level.H6 }, ['Outlined']),
					new BrElement('p', {}, [
						'Transparent surface with a crisp border and zero resting box shadow.',
					]),
				]),
			]),
		])

		const stackedCards = new BrCard({
			variant: BrCard.Variant.Elevated,
		}, [
			el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
				new BrHeading({ level: BrHeading.Level.H6 }, ['Level 1 (Outer Elevated Card)']),
				new BrCard({
					variant: BrCard.Variant.Elevated,
				}, [
					el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
						new BrHeading({ level: BrHeading.Level.H6 }, ['Level 2 (Nested Elevated Card)']),
						new BrCard({
							variant: BrCard.Variant.Elevated,
							interactive: true,
						}, [
							el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
								new BrHeading({ level: BrHeading.Level.H6 }, [
									'Level 3 (Interactive Nested Card)',
								]),
								new BrElement('p', {}, [
									'Translucent `rgba(var(--br-config-color-surface-layer))` layers visibly in light and dark themes.',
								]),
							]),
						]),
					]),
				]),
			]),
		])

		const scopedCards = new BrCard.Default({
			variant: BrCard.Variant.Outlined,
		}, {}, [
			el('div', {
				style: {
					display: 'grid',
					gap: '0.75rem',
					'grid-template-columns': 'repeat(auto-fit, minmax(12rem, 1fr))',
				},
			}, [
				new BrCard({}, [
					new BrElement('p', {}, ['Inherited outlined']),
				]),
				new BrCard({}, [
					new BrElement('p', {}, ['Inherited outlined']),
				]),
				new BrCard({
					variant: BrCard.Variant.Elevated,
				}, [
					new BrElement('p', {}, ['Overridden elevated']),
				]),
			]),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [demoCard],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`variant=${variant.value} • interactive=${interactive.value} • `
							+ `activations=${activations.value}`
						)),
					]),
				],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Behavior', [
						new BrSwitch({
							name: 'demo-card-interactive',
							checked: interactive,
						}, ['Interactive (hover background & Enter/Space)']),
					]),
				],
			}),
			sectionBlock(
				'Variant Comparison',
				[comparisonGrid],
				'Side-by-side comparison of elevated (rgba(var(--br-config-color-surface-layer))) and outlined cards.'
			),
			sectionBlock(
				'Stacked Elevated Cards',
				[stackedCards],
				'Nested elevated cards stay visually distinct across levels using translucent --br-config-color-surface-layer fills.'
			),
			sectionBlock(
				'Scoped Defaults (BrCard.Default)',
				[scopedCards],
				'Descendant BrCards inherit variant, interactive, role, and style from BrCard.Default.'
			),
		])
	},
}
