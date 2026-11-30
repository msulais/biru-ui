import type { DemoPage } from '../types'
import { FormatListBulleted } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

/** Demo page definition for `BrRadioButton`. */
export const radioButtonPage: DemoPage = {
	id: 'radio-button',
	category: 'Form Controls',
	title: 'Radio Button',
	subtitle: 'BrRadioButton',
	icon: FormatListBulleted,
	keywords: ['radio', 'group', 'exclusive', 'name', 'form', 'select'],
	description: 'Mutually exclusive radio control scoped by its required name attribute '
		+ 'and ancestor form/root, automatically syncing peer checked States.',
	api: {
		importFrom: './components/radio-button',
		exports: ['BrRadioButton', 'type BrRadioButtonOptions', 'type BrRadioButtonParts'],
		signatures: [
			'new BrRadioButton(options: BrRadioButtonOptions, children?: OptionalStateData<StateData<BrComponent<any>>[]>)',
		],
		extends: "BrElement<'label'>",
		extendsPageId: 'element',
		domElement: '<label class="br:radio-button"> > <input type="radio" name> + <span aria-hidden="true">',
		rootClass: 'br:radio-button',
		stylesheet: 'src/components/radio-button.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrRadioButton } from './components/radio-button'",
		"import { BrText } from './components/text'",
		'',
		'const isLight = new State(true)',
		'const isDark = new State(false)',
		'',
		"const lightOpt = new BrRadioButton({",
		"\tname: 'theme',",
		"\tvalue: 'light',",
		'\tchecked: isLight,',
		"}, [new BrText('Light')])",
		"const darkOpt = new BrRadioButton({",
		"\tname: 'theme',",
		"\tvalue: 'dark',",
		'\tchecked: isDark,',
		"}, [new BrText('Dark')])",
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
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Label component array rendered inside the trailing <span>.',
		},
		{
			name: 'name (required)',
			type: 'StateData<string>',
			description: 'Non-empty group identifier; throws TypeError if empty or whitespace-only.',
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
			name: 'BrRadioButton.Classes',
			entries: [{ key: 'RadioButton', value: "'br:radio-button'" }],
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
		const disabled = new State(false)
		const invalid = new State(false)

		const radioLight = new BrRadioButton({
			name: 'demo-radio-choice',
			value: 'light',
			checked: optLight,
			disabled,
			ariaInvalid: invalid,
		}, [new BrText('Light')])
		const radioDark = new BrRadioButton({
			name: 'demo-radio-choice',
			value: 'dark',
			checked: optDark,
			disabled,
			ariaInvalid: invalid,
		}, [new BrText('Dark')])
		const radioSystem = new BrRadioButton({
			name: 'demo-radio-choice',
			value: 'system',
			checked: optSystem,
			disabled,
			ariaInvalid: invalid,
		}, [new BrText('System')])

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
					new BrParagraph({}, [
						new BrText(State.computed(() => `Selected option: ${selectedLabel.value}`)),
					]),
				],
				controls: [
					controlField('Imperative .select()', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => radioLight.select() },
						}, [new BrText('Select Light')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => radioDark.select() },
						}, [new BrText('Select Dark')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => radioSystem.select() },
						}, [new BrText('Select System')]),
					]),
					controlField('Validation & State', [
						new BrSwitch({
							name: 'demo-radio-disabled',
							checked: disabled,
						}, [new BrText('Disabled')]),
						new BrSwitch({
							name: 'demo-radio-invalid',
							checked: invalid,
						}, [new BrText('Invalid (error)')]),
					]),
				],
			}),
		])
	},
}
