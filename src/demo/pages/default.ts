import type { DemoPage } from '../types'
import { SettingsApplication } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrCheckBox } from '../../components/checkbox/checkbox'
import { BrIf } from '../../components/if/if'
import { BrInput } from '../../components/input/input'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'
import { BrElement } from '../../components/element/element'

type _Size = (typeof BrButton.Size)[keyof typeof BrButton.Size]
type _Variant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

const SIZES: { label: string, value: _Size }[] = [
	{ label: 'Small', value: BrButton.Size.Small },
	{ label: 'Medium', value: BrButton.Size.Medium },
	{ label: 'Large', value: BrButton.Size.Large },
]

/** Documentation and interactive playground for `BrDefault` and `<Component>.Default`. */
export const defaultPage: DemoPage = {
	id: 'default',
	category: 'Foundations',
	title: 'Scoped Defaults',
	subtitle: 'BrDefault · <Component>.Default',
	icon: SettingsApplication,
	keywords: [
		'default',
		'BrDefault',
		'createDefaultScope',
		'BrButton.Default',
		'BrInput.Default',
		'default style',
		'context',
		'inherited',
		'scope',
	],
	description: 'Comment-anchored scoped default providers (`<Component>.Default`) that '
		+ 'propagate reactive visual and behavioral defaults down a component subtree without '
		+ 'inserting wrapper DOM elements.',
	api: {
		importFrom: './components/default/default',
		exports: [
			'BrDefault',
			'createDefaultScope',
			'type BrDefaultScope',
			'type BrDefaultProvider',
			'type BrDefaultChildren',
			'type BrDefaultProviderOptions',
		],
		signatures: [
			'new <Component>.Default(defaults: T, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
			'createDefaultScope<T extends { style?: StyleOption }>(defaultLabel?: string): BrDefaultScope<T>',
		],
		extends: 'BrFragment',
		extendsPageId: 'fragment',
		domElement: 'DocumentFragment + Comment markers (<!--br:*:default-->)',
	},
	example: [
		{
			title: 'Scoped Component Defaults (<Component>.Default)',
			code: [
				"import { State } from './utils/state'",
				"import { BrButton } from './components/button/button'",
				"import { BrInput } from './components/input/input'",
				'',
				'const disabled = new State(false)',
				'',
				'// Uses built-in medium size outside any Default provider',
				"const standalone = new BrButton({}, ['Medium (default)'])",
				'',
				'// All descendant BrButtons inherit small + tonal unless overridden',
				'const toolbar = new BrButton.Default({',
				'\tsize: BrButton.Size.Small,',
				'\tvariant: [BrButton.Variant.Tonal],',
				'\tdisabled,',
				'}, {}, [',
				"\tnew BrButton({}, ['Inherited Small']),",
				'\tnew BrButton({',
				'\t\tsize: BrButton.Size.Large,',
				"\t}, ['Explicit Large']),",
				'])',
				'',
				'const formInputs = new BrInput.Default({',
				'\tsize: BrInput.Size.Small,',
				'\tvariant: BrInput.Variant.Tonal,',
				'}, {}, [',
				"\tnew BrInput({ placeholder: 'First name' }),",
				"\tnew BrInput({ placeholder: 'Last name' }),",
				'])',
				'',
				'document.body.append(standalone.element(), toolbar.element(), formInputs.element())',
			].join('\n'),
		},
		{
			title: 'Authoring Custom Scoped Defaults with createDefaultScope()',
			code: [
				"import type { ComponentArgs } from './components/component/component'",
				"import { BrComponent } from './components/component/component'",
				"import { createDefaultScope } from './components/default/default'",
				'',
				'type BadgeOptions = ComponentArgs<HTMLSpanElement> & {',
				"\ttone?: 'neutral' | 'accent'",
				'}',
				"type BadgeDefaultOptions = Pick<BadgeOptions, 'style' | 'tone'>",
				'',
				"const badgeDefault = createDefaultScope<BadgeDefaultOptions>('app:badge:default')",
				'',
				'export class Badge extends BrComponent<HTMLSpanElement> {',
				'\tstatic Default = badgeDefault.Default',
				'',
				'\tconstructor(label: string, options?: BadgeOptions) {',
				"\t\tsuper(() => document.createElement('span'), options, badgeDefault.key)",
				'\t\tsuper.onCreate((el) => {',
				'\t\t\tconst opt = badgeDefault.resolve(options)',
				"\t\t\tel.dataset.tone = opt?.tone ?? 'neutral'",
				'\t\t\tel.textContent = label',
				'\t\t})',
				'\t}',
				'}',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'How Lazy Mounting Enables Array Syntax',
			paragraphs: [
				'In JavaScript, child expressions inside `[new BrButton(...)]` run before '
					+ 'the enclosing `new BrButton.Default(...)` constructor. Because `BrComponent` '
					+ 'defers DOM creation until `.element()` / `.nodes()`, parents mount top-down '
					+ 'and push their merged defaults map onto an internal stack before each child\'s '
					+ '`#onCreate` hook executes.',
				'Control-flow and slot primitives (`BrFragment`, `BrIf`, `BrFor`, `BrView`, '
					+ '`BrViews`, `manageChildren`, and input slots) snapshot the active defaults '
					+ 'map on mount so components inserted asynchronously later inherit the exact '
					+ 'same defaults.',
			],
		},
		{
			title: 'Precedence, Nesting & Internal Chrome Isolation',
			bullets: [
				{
					term: 'Override priority',
					text: 'Explicit instance option > nearest `<Component>.Default` > outer '
						+ '`<Component>.Default` > built-in component fallback.',
				},
				{
					term: 'Per-property style merging',
					text: 'Default `style` records merge per CSS property with instance `style` '
						+ 'records, preserving reactive `State` bindings on both.',
				},
				{
					term: 'Internal chrome isolation',
					text: 'Composite controls such as `BrCheckBox` and `BrComboBox` isolate '
						+ 'their internal icons, search input, and listbox popover via '
						+ '`withoutDefaults()`, while user-supplied children and adornment slots '
						+ 'continue inheriting outer defaults.',
				},
			],
		},
		{
			title: 'Built-in `.Default` Providers',
			table: {
				headers: ['Provider', 'Inheritable Options'],
				rows: [
					['BrButton.Default', 'style, size, variant, type, disabled'],
					['BrLinkButton.Default', 'style, size, variant, disabled, target, rel, download, router, replace, exact, ariaCurrent'],
					['BrToggleButton.Default', 'style, size, variant, name, disabled, required, ariaDescribedBy, ariaInvalid'],
					['BrLink.Default', 'style, target, rel, download, router, replace, exact, ariaCurrent'],
					['BrCard.Default', 'style, variant, interactive, role'],
					['BrHeading.Default', 'style, level'],
					['BrIcon.Default', 'style'],
					['BrCheckBox.Default / BrSwitch.Default', 'style, name, disabled, required, ariaDescribedBy, ariaInvalid'],
					['BrRadioButton.Default', 'style, disabled, required, ariaDescribedBy, ariaInvalid'],
					['BrSlider.Default', 'style, min, max, step, disabled, ariaDescribedBy, ariaInvalid'],
					['BrInput.Default', 'style, type, inputMode, size, variant, placeholder, disabled, readOnly, required, minLength, maxLength, pattern, min, max, step, autocomplete, spellcheck, ariaDescribedBy, ariaInvalid'],
					['BrMultiLineInput.Default', 'style, size, variant, placeholder, lines, minLines, maxLines, cols, wrap, align, autoResize, disabled, readOnly, required, minLength, maxLength, autocomplete, spellcheck, ariaDescribedBy, ariaInvalid'],
					['BrComboBox.Default', 'style, variant, size, placeholder, disabled, required, searchable, searchPlaceholder, emptyText, position, gap, ariaDescribedBy, ariaInvalid'],
					['BrComboBoxItem.Default / BrComboBoxGroup.Default', 'style, disabled (item) · style (group)'],
					['BrPopover.Default', 'style, mode, role, position, gap, padding, margin'],
					['BrTooltip.Default', 'style, disabled, target, position, gap, padding, margin, openDelay, closeDelay, followPointer, interactive, closeOnClick, ariaMode, container'],
					['BrDialog.Default / BrDrawer.Default', 'style, dismissible, role · plus side (drawer)'],
				],
			},
		},
	],
	inheritsArgs: 'BrFragmentOptions',
	options: [
		{
			name: 'defaults',
			type: 'T (e.g. BrButtonDefaultOptions)',
			description: 'Scoped default option values (static or `State`-wrapped) propagated to matching descendants.',
		},
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Static or reactive child component list rendered between start and end Comment markers.',
		},
		{
			name: 'options.label',
			type: 'string',
			defaultValue: "'br:<component>:default'",
			description: 'Customizes the opening and closing HTML Comment boundary marker text.',
		},
	],
	methods: [
		{
			name: 'createDefaultScope',
			signature: 'createDefaultScope<T>(defaultLabel?: string)',
			returns: 'BrDefaultScope<T>',
			description: 'Creates an isolated `{ key, Default, current, resolve }` scope descriptor for a component.',
			isStatic: true,
		},
		{
			name: 'scope.resolve',
			signature: 'scope.resolve(options?)',
			returns: 'TOptions | undefined',
			description: 'Merges inherited scope defaults with explicit `options`, merging `style` per CSS property.',
		},
		{
			name: 'scope.current',
			signature: 'scope.current()',
			returns: 'Partial<T> | undefined',
			description: 'Reads the currently active merged defaults record for the scope during mounting.',
		},
	],
	related: ['context', 'component', 'fragment', 'button', 'input'],
	render: () => {
		const scopeSize = new State<_Size>(BrButton.Size.Small)
		const tonal = new State(true)
		const outlined = new State(false)
		const scopeDisabled = new State(false)
		const showExtra = new State(true)

		const scopeVariant = State.computed<_Variant[]>(() => {
			const list: _Variant[] = []
			if (tonal.value) {
				list.push(BrButton.Variant.Tonal)
			}
			if (outlined.value) {
				list.push(BrButton.Variant.Outlined)
			}
			return list
		})

		const sizeRadios = SIZES.map(s => {
			const checked = new State(s.value === BrButton.Size.Small)
			checked.subscribe(v => v && scopeSize.set(s.value))
			return new BrRadioButton({
				name: 'demo-default-size',
				value: s.value,
				checked,
			}, [s.label])
		})

		const outsideBtn = new BrButton({}, ['Outside (Medium)'])

		const scopedGroup = new BrButton.Default({
			size: scopeSize,
			variant: scopeVariant,
			disabled: scopeDisabled,
		}, {}, [
			new BrButton({}, ['Inherited #1']),
			new BrButton({}, ['Inherited #2']),
			new BrIf(showExtra, {}, () => [
				new BrButton({}, ['Dynamic (BrIf)']),
			]),
			new BrButton({
				size: BrButton.Size.Large,
				variant: [BrButton.Variant.Filled],
			}, ['Override (Filled Large)']),
		])

		const nestedInputs = new BrInput.Default({
			size: BrInput.Size.Small,
			variant: BrInput.Variant.Tonal,
			disabled: scopeDisabled,
		}, {}, [
			new BrInput({ placeholder: 'Inherited small tonal #1' }),
			new BrInput({ placeholder: 'Inherited small tonal #2' }),
			new BrInput({
				placeholder: 'Explicit large outlined',
				size: BrInput.Size.Large,
				variant: BrInput.Variant.Outlined,
			}),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [
					el('div', {
						attrs: { 'data-demo': 'row-wrap' },
					}, [outsideBtn, scopedGroup]),
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`BrButton.Default -> size=${scopeSize.value} • `
							+ `variant=[${scopeVariant.value.join(', ') || 'none'}] • `
							+ `disabled=${scopeDisabled.value}`
						)),
					]),
				],
				controls: [
					controlField('Scoped Default Size', sizeRadios),
					controlField('Scoped Default Variant', [
						new BrCheckBox({
							name: 'demo-default-tonal',
							checked: tonal,
						}, ['Tonal']),
						new BrCheckBox({
							name: 'demo-default-outlined',
							checked: outlined,
						}, ['Outlined']),
					]),
					controlField('Scope Behavior', [
						new BrSwitch({
							name: 'demo-default-disabled',
							checked: scopeDisabled,
						}, ['Disable scope']),
						new BrSwitch({
							name: 'demo-default-dynamic',
							checked: showExtra,
						}, ['Mount dynamic BrIf button']),
					]),
				],
			}),
			sectionBlock('Scoped Form Inputs (BrInput.Default)', [
				el('div', { attrs: { 'data-demo': 'row-wrap' } }, [nestedInputs]),
			], 'Descendant BrInput controls inherit small tonal styling unless overridden locally.'),
		])
	},
}
