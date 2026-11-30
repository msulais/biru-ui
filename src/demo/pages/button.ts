import type { StateData } from '../../utils/state'
import type { DemoPage } from '../types'
import { AccountBalance, AddCircle } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrCheckBox } from '../../components/checkbox'
import { BrComponent } from '../../components/component'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground, sectionBlock } from '../helpers'

type _Variant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]
type _Size = (typeof BrButton.Size)[keyof typeof BrButton.Size]

const VARIANTS: { label: string, value: _Variant }[] = [
	{ label: 'Filled', value: BrButton.Variant.Filled },
	{ label: 'Tonal', value: BrButton.Variant.Tonal },
	{ label: 'Colored', value: BrButton.Variant.Colored },
	{ label: 'Transparent', value: BrButton.Variant.Transparent },
	{ label: 'Outlined', value: BrButton.Variant.Outlined },
	{ label: 'Icon', value: BrButton.Variant.Icon },
]

const SIZES: { label: string, value: _Size }[] = [
	{ label: 'Small', value: BrButton.Size.Small },
	{ label: 'Medium', value: BrButton.Size.Medium },
	{ label: 'Large', value: BrButton.Size.Large },
]

/** Demo page definition for `BrButton`. */
export const buttonPage: DemoPage = {
	id: 'button',
	category: 'Actions',
	title: 'Button',
	subtitle: 'BrButton',
	icon: AddCircle,
	keywords: ['button', 'click', 'submit', 'reset', 'variant', 'filled', 'tonal', 'outlined', 'icon'],
	description: 'Interactive <button> component with composable br:variant attributes, '
		+ 'size presets, disabled states, and reactive child lists.',
	api: {
		importFrom: './components/button',
		exports: ['BrButton', 'type BrButtonOptions', 'type BrButtonDefaultOptions'],
		signatures: [
			'new BrButton(options: BrButtonOptions, children: OptionalStateData<StateData<BrComponent<any>>[]>)',
			'new BrButton.Default(defaults: BrButtonDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: 'BrComponent<HTMLButtonElement>',
		extendsPageId: 'component',
		domElement: '<button>',
		rootClass: 'br:button',
		stylesheet: 'src/components/button.scss',
	},
	example: [
		"import { AddCircle } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrButton } from './components/button'",
		"import { BrIcon } from './components/icon'",
		"import { BrText } from './components/text'",
		'',
		'const count = new State(0)',
		'const disabled = new State(false)',
		'',
		'const saveBtn = new BrButton({',
		'\tvariant: [BrButton.Variant.Filled],',
		'\tsize: BrButton.Size.Medium,',
		'\tdisabled,',
		'\tevents: {',
		'\t\tclick: () => count.set(v => v + 1),',
		'\t},',
		'}, [',
		'\tnew BrIcon(AddCircle),',
		'\tnew BrText(State.computed(() => `Save (${count.value})`)),',
		'])',
		'',
		'document.body.append(saveBtn.element())',
	].join('\n'),
	guides: [
		{
			title: 'Composable Variant Tokens & Square Icon Buttons',
			paragraphs: [
				'Pass multiple `BrButton.Variant` tokens together in `options.variant` — they are '
					+ 'joined by spaces into `br:variant`, allowing combinations such as '
					+ '`[BrButton.Variant.Tonal, BrButton.Variant.Colored]` or '
					+ '`[BrButton.Variant.Icon, BrButton.Variant.Filled]`.',
				'Unlike native `<button>`, `BrButton` defaults `type` to `\'button\'` when '
					+ 'omitted so buttons placed inside forms never trigger accidental submits.',
			],
		},
	],
	inheritsArgs: 'ComponentArgs<HTMLButtonElement>',
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Static or reactive list of child components (icons, text, reactive slots).',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<_Variant[]>',
			description: 'Combinable presets joined into br:variant: filled, tonal, colored, transparent, outlined, icon.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<_Size>',
			defaultValue: "'medium'",
			description: 'Height and icon scale preset written to br:size: small, medium, or large.',
		},
		{
			name: 'type',
			type: 'OptionalStateData<_Type>',
			defaultValue: "'button'",
			description: 'Native HTML button type: button, submit, or reset.',
		},
		{
			name: 'disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables pointer and keyboard activation and applies muted styling.',
		},
	],
	constants: [
		{
			name: 'BrButton.Classes & Attributes',
			entries: [
				{ key: 'Classes.Button', value: "'br:button'" },
				{ key: 'Attributes.Variant', value: "'br:variant'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
			],
		},
		{
			name: 'BrButton.Variant',
			entries: [
				{ key: 'Filled', value: "'filled'" },
				{ key: 'Tonal', value: "'tonal'" },
				{ key: 'Colored', value: "'colored'" },
				{ key: 'Transparent', value: "'transparent'" },
				{ key: 'Outlined', value: "'outlined'" },
				{ key: 'Icon', value: "'icon'", note: '1:1 square ratio matching active Size' },
			],
		},
		{
			name: 'BrButton.Size & BrButton.Type',
			entries: [
				{ key: 'Size.Small / Medium / Large', value: "'small' / 'medium' / 'large'" },
				{ key: 'Type.Button / Submit / Reset', value: "'button' / 'submit' / 'reset'" },
			],
		},
	],
	accessibility: {
		summary: 'Uses native `<button>` semantics for focusability, disabled state, and keyboard activation.',
		aria: [
			{ attr: 'disabled', description: 'Native HTML disabled attribute preventing focus and click dispatch.' },
			{ attr: 'aria-label', description: 'Recommended via `onCreate` when using `BrButton.Variant.Icon` without visible text.' },
		],
		keyboard: [
			{ keys: ['Enter'], description: 'Activates the button (`click` event).' },
			{ keys: ['Space'], description: 'Activates the button on keyup.' },
		],
	},
	related: ['default', 'link-button', 'icon', 'dialog', 'component'],
	render: () => {
		const count = new State(0)
		const disabled = new State(false)
		const withIcon = new State(true)
		const withLabel = new State(true)
		const activeSize = new State<_Size>(BrButton.Size.Medium)
		const variantStates = new Map<_Variant, State<boolean>>([
			[BrButton.Variant.Filled, new State(true)],
			[BrButton.Variant.Tonal, new State(false)],
			[BrButton.Variant.Colored, new State(false)],
			[BrButton.Variant.Transparent, new State(false)],
			[BrButton.Variant.Outlined, new State(false)],
			[BrButton.Variant.Icon, new State(false)],
		])

		const activeVariants = State.computed(() => (
			VARIANTS
				.filter(v => variantStates.get(v.value)?.value)
				.map(v => v.value)
		))

		const labelText = State.computed(() => `Action (${count.value})`)
		const previewChildren = State.computed<StateData<BrComponent<any>>[]>(() => {
			const items: BrComponent<any>[] = []
			if (withIcon.value) {
				items.push(new BrIcon(AccountBalance))
			}
			if (withLabel.value) {
				items.push(new BrText(labelText))
			}
			return items
		})

		const previewBtn = new BrButton({
			variant: activeVariants,
			size: activeSize,
			disabled,
			onCreate: (ref) => ref.setAttribute('aria-label', 'Button preview'),
			events: {
				click: () => count.set(v => v + 1),
			},
		}, previewChildren)

		const variantChecks = VARIANTS.map(v => (
			new BrCheckBox({
				name: `demo-btn-var-${v.value}`,
				checked: variantStates.get(v.value),
			}, [new BrText(v.label)])
		))

		const sizeRadios = SIZES.map(s => {
			const checked = new State(s.value === BrButton.Size.Medium)
			checked.subscribe(v => v && activeSize.set(s.value))
			return new BrRadioButton({
				name: 'demo-button-size',
				value: s.value,
				checked,
			}, [new BrText(s.label)])
		})

		const matrixButtons = VARIANTS.map(v => (
			v.value === BrButton.Variant.Icon
				? new BrButton({
					variant: [BrButton.Variant.Icon, BrButton.Variant.Outlined],
					size: BrButton.Size.Medium,
					onCreate: (ref) => ref.setAttribute('aria-label', 'Icon variant'),
				}, [
					new BrIcon(AccountBalance),
				])
				: new BrButton({
					variant: [v.value],
					size: BrButton.Size.Medium,
				}, [
					new BrIcon(AccountBalance),
					new BrText(v.label),
				])
		))

		return el('div', [
			playground({
				preview: [previewBtn],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`Variants: [${activeVariants.value.join(', ') || 'none'}] • `
							+ `Size: ${activeSize.value} • Clicks: ${count.value}`
						))),
					]),
				],
				controls: [
					controlField('Variants (composable)', variantChecks),
					controlField('Size', sizeRadios),
					controlField('State & Content', [
						new BrSwitch({
							name: 'demo-btn-icon',
							checked: withIcon,
						}, [new BrText('Leading icon')]),
						new BrSwitch({
							name: 'demo-btn-label',
							checked: withLabel,
						}, [new BrText('Show label')]),
						new BrSwitch({
							name: 'demo-btn-disabled',
							checked: disabled,
						}, [new BrText('Disabled')]),
					]),
				],
			}),
			sectionBlock('Variant Gallery', [
				el('div', matrixButtons, { attrs: { 'data-demo': 'row-wrap' } }),
			], 'Single-variant presets rendered side by side for quick contrast.'),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
