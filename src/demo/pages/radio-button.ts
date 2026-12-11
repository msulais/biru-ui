import type { DemoPage } from '../types'
import { RadioButtonChecked } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrRadioButton, type BrRadioButtonSize } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'
import { BrElement } from '../../components/element/element'

/** Demo page definition for `BrRadioButton`. */
export const radioButtonPage: DemoPage = {
	id: 'radio-button',
	category: 'Form Controls',
	title: 'Radio Button',
	subtitle: 'BrRadioButton',
	icon: RadioButtonChecked,
	keywords: ['radio', 'group', 'exclusive', 'name', 'form', 'select'],
	description: 'Mutually exclusive radio control scoped by its required name attribute '
		+ 'and ancestor form/root, automatically syncing peer checked States.',
	api: {
		importFrom: './components/radio-button/radio-button',
		exports: [
			'BrRadioButton',
			'type BrRadioButtonOptions',
			'type BrRadioButtonParts',
			'type BrRadioButtonSize',
			'type BrRadioButtonDefaultOptions',
		],
		signatures: [
			'new BrRadioButton(options: BrRadioButtonOptions, children?: OptionalComponentChildren)',
			'new BrRadioButton.Default(defaults: BrRadioButtonDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'label'>",
		extendsPageId: 'element',
		domElement: '<label class="br:radio-button"> > <input type="radio" name> + <span aria-hidden="true">',
		rootClass: 'br:radio-button',
		stylesheet: 'src/components/radio-button/radio-button.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrRadioButton } from './components/radio-button/radio-button'",
		'',
		'const isLight = new State(true)',
		'const isDark = new State(false)',
		'',
		"const lightOpt = new BrRadioButton({",
		"\tname: 'theme',",
		"\tvalue: 'light',",
		'\tchecked: isLight,',
		"}, ['Light'])",
		"const darkOpt = new BrRadioButton({",
		"\tname: 'theme',",
		"\tvalue: 'dark',",
		'\tchecked: isDark,',
		"}, ['Dark'])",
		'',
		'document.body.append(lightOpt.element(), darkOpt.element())',
		'// Imperative select: darkOpt.select()',
	].join('\n'),
	guides: [
		{
			title: 'Group Scoping & Mutual Exclusion',
			paragraphs: [
				'`BrRadioButton` matches native HTML radio grouping: peers share mutual exclusion '
					+ 'when they have the same non-empty `name` inside the same ancestor `<form>`, '
					+ 'or the same root tree (`getRootNode()`) when outside a `<form>`.',
				'Selecting an option via click, `.select()`, or reactive `checked.set(true)` '
					+ 'unchecks all active peers and updates their `checked` `State`s inside `State.batch()`.',
			],
			callouts: [
				{
					variant: 'warning',
					title: 'Non-empty name is required',
					text: 'Constructing `BrRadioButton` without a valid `name` (or updating a reactive '
						+ '`name` State to an empty/whitespace string) throws a `TypeError`.',
				},
			],
		},
	],
	inheritsArgs: "BrElementOptions<'label'>",
	options: [
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Label component array rendered inside the trailing <span>.',
		},
		{
			name: 'name (required)',
			type: 'StateData<string>',
			description: 'Non-empty group identifier; throws TypeError if empty or whitespace-only.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrRadioButtonSize>',
			defaultValue: "'medium'",
			description: 'Size preset written to br:size: small (16px circle) or medium (20px circle).',
		},
		{
			name: 'checked',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way selection state; true unchecks same-group peers.',
		},
		{
			name: 'value',
			type: 'OptionalStateData<string>',
			defaultValue: "'on'",
			description: 'Submitted form value when selected.',
		},
		{
			name: 'id',
			type: 'OptionalStateData<string>',
			description: 'Input id attribute (removed when empty or undefined).',
		},
		{
			name: 'disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables this individual radio option.',
		},
		{
			name: 'required',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Marks the radio group control as required.',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'ARIA labeling attributes applied directly to <input type="radio">.',
		},
		{
			name: 'ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Applies error styling via aria-invalid="true" on <input>.',
		},
		{
			name: 'parts',
			type: 'BrRadioButtonParts',
			description: 'Optional BrElementOptions for internal input, indicator, and content elements.',
		},
	],
	methods: [
		{ name: 'input', signature: 'radio.input', returns: 'HTMLInputElement | undefined', description: 'Underlying `<input type="radio">` element when instantiated.' },
		{ name: 'checked', signature: 'radio.checked (get / set)', returns: 'boolean', description: 'Gets or sets selection; `true` unchecks same-group peers inside `State.batch()`.' },
		{ name: 'name', signature: 'radio.name', returns: 'string', description: 'Required non-empty form control `name`.' },
		{ name: 'value', signature: 'radio.value', returns: 'string', description: 'Configured form `value` (defaults to `\'on\'` when unset).' },
		{ name: 'select', signature: 'radio.select()', returns: 'void', description: 'Selects this option (`this.checked = true`) and unchecks same-group peers.' },
	],
	constants: [
		{
			name: 'BrRadioButton.Classes & Attributes',
			entries: [
				{ key: 'Classes.RadioButton', value: "'br:radio-button'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
			],
		},
		{
			name: 'BrRadioButton.Size',
			entries: [
				{ key: 'Small', value: "'small'" },
				{ key: 'Medium', value: "'medium'" },
			],
		},
	],
	accessibility: {
		keyboard: [
			{ keys: ['ArrowUp', 'ArrowLeft'], description: 'Moves selection to the previous radio button in the same `name` group.' },
			{ keys: ['ArrowDown', 'ArrowRight'], description: 'Moves selection to the next radio button in the same `name` group.' },
			{ keys: ['Space'], description: 'Selects the focused radio button if unselected.' },
		],
	},
	related: ['checkbox', 'switch', 'combobox', 'state'],
	render: () => {
		const optLight = new State(true)
		const optDark = new State(false)
		const optSystem = new State(false)
		const size = new State<BrRadioButtonSize>(BrRadioButton.Size.Medium)
		const disabled = new State(false)
		const invalid = new State(false)

		const radioLight = new BrRadioButton({
			name: 'demo-radio-choice',
			value: 'light',
			size,
			checked: optLight,
			disabled,
			ariaInvalid: invalid,
		}, ['Light'])
		const radioDark = new BrRadioButton({
			name: 'demo-radio-choice',
			value: 'dark',
			size,
			checked: optDark,
			disabled,
			ariaInvalid: invalid,
		}, ['Dark'])
		const radioSystem = new BrRadioButton({
			name: 'demo-radio-choice',
			value: 'system',
			size,
			checked: optSystem,
			disabled,
			ariaInvalid: invalid,
		}, ['System'])

		const sizeRadios = [
			{ label: 'Small', value: BrRadioButton.Size.Small },
			{ label: 'Medium', value: BrRadioButton.Size.Medium },
		].map(opt => {
			const radioChecked = new State(opt.value === BrRadioButton.Size.Medium)
			radioChecked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-radio-size',
				value: opt.value,
				checked: radioChecked,
			}, [opt.label])
		})

		const selectedLabel = State.computed(() => {
			if (optLight.value) {
				return 'Light'
			}
			if (optDark.value) {
				return 'Dark'
			}
			if (optSystem.value) {
				return 'System'
			}
			return 'None'
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [
					el('div', {
						attrs: { 'data-demo': 'stack-tight' },
					}, [radioLight, radioDark, radioSystem]),
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => `Selected option: ${selectedLabel.value} • size=${size.value}`),
					]),
				],
				controls: [
					controlField('Size', sizeRadios),
					controlField('Imperative .select()', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => radioLight.select() },
						}, ['Select Light']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => radioDark.select() },
						}, ['Select Dark']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => radioSystem.select() },
						}, ['Select System']),
					]),
					controlField('Validation & State', [
						new BrSwitch({
							name: 'demo-radio-disabled',
							checked: disabled,
						}, ['Disabled']),
						new BrSwitch({
							name: 'demo-radio-invalid',
							checked: invalid,
						}, ['Invalid (error)']),
					]),
				],
			}),
		])
	},
}
