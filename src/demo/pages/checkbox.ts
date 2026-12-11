import type { DemoPage } from '../types'
import { CheckBox } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrCheckBox, type BrCheckBoxSize } from '../../components/checkbox/checkbox'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'
import { BrElement } from '../../components/element/element'

/** Demo page definition for `BrCheckBox`. */
export const checkboxPage: DemoPage = {
	id: 'checkbox',
	category: 'Form Controls',
	title: 'CheckBox',
	subtitle: 'BrCheckBox',
	icon: CheckBox,
	keywords: ['checkbox', 'checked', 'indeterminate', 'toggle', 'form', 'input'],
	description: 'Accessible <label>-wrapped checkbox control with custom indicator '
		+ 'icon, indeterminate state, validation styling, and two-way checked binding.',
	api: {
		importFrom: './components/checkbox/checkbox',
		exports: [
			'BrCheckBox',
			'type BrCheckBoxOptions',
			'type BrCheckBoxParts',
			'type BrCheckBoxSize',
			'type BrCheckBoxDefaultOptions',
		],
		signatures: [
			'new BrCheckBox(options: BrCheckBoxOptions, children?: OptionalComponentChildren)',
			'new BrCheckBox.Default(defaults: BrCheckBoxDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'label'>",
		extendsPageId: 'element',
		domElement: '<label class="br:checkbox"> > <input type="checkbox"> + <span aria-hidden="true">',
		rootClass: 'br:checkbox',
		stylesheet: 'src/components/checkbox/checkbox.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrCheckBox } from './components/checkbox/checkbox'",
		'',
		'const checked = new State(false)',
		'const indeterminate = new State(true)',
		'const hasError = State.computed(() => !checked.value && !indeterminate.value)',
		'',
		'const acceptBox = new BrCheckBox({',
		"\tname: 'terms',",
		"\tvalue: 'accepted',",
		'\tchecked,',
		'\tindeterminate,',
		'\tariaInvalid: hasError,',
		"}, ['Accept terms'])",
		'',
		'document.body.append(acceptBox.element())',
		'// Imperative toggle: acceptBox.toggle()',
	].join('\n'),
	guides: [
		{
			title: 'Permanent Input Mounting & Two-Way Sync',
			paragraphs: [
				'`BrCheckBox` keeps the inner `<input type="checkbox">` and indicator `<span '
					+ 'aria-hidden="true">` (hosting `Icons.Check`) permanently mounted inside `<label>`. '
					+ 'Updating reactive label `children` only swaps the trailing label `<span>` without '
					+ 'losing focus or breaking native `<label>` click association.',
				'Native `change` events sync both `checked` and `indeterminate` inside a single '
					+ '`State.batch()`, and `.toggle(force?)` explicitly clears `indeterminate`.',
			],
		},
	],
	inheritsArgs: "Omit<BrElementOptions<'label'>, 'id'>",
	options: [
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Optional trailing label components rendered inside a <span>.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrCheckBoxSize>',
			defaultValue: "'medium'",
			description: 'Size preset written to br:size: small (16px box) or medium (20px box).',
		},
		{
			name: 'checked',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Initial or two-way reactive checked State<boolean>.',
		},
		{
			name: 'indeterminate',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Displays mixed horizontal dash indicator and syncs on change.',
		},
		{
			name: 'disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables interaction and applies muted styling via :has(:disabled).',
		},
		{
			name: 'required',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Marks the underlying <input type="checkbox"> as required.',
		},
		{
			name: 'id / name / value',
			type: 'OptionalStateData<string>',
			description: 'Form submission and label association attributes on <input> (value defaults to "on").',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'ARIA labeling and description attributes applied directly to <input>.',
		},
		{
			name: 'ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Applies aria-invalid="true" error colors on <input> when true.',
		},
		{
			name: 'parts',
			type: '{ input?: BrElementOptions<\'input\'>, indicator?: BrElementOptions<\'span\'>, content?: BrElementOptions<\'span\'> }',
			description: 'BrElementOptions forwarded to the internal <input>, indicator <span>, and trailing content <span>.',
		},
	],
	methods: [
		{ name: 'input', signature: 'cb.input', returns: 'HTMLInputElement | undefined', description: 'Underlying `<input type="checkbox">` element when instantiated.' },
		{ name: 'checked', signature: 'cb.checked (get / set)', returns: 'boolean', description: 'Gets or sets checked state and syncs reactive `options.checked`.' },
		{ name: 'indeterminate', signature: 'cb.indeterminate (get / set)', returns: 'boolean', description: 'Gets or sets indeterminate state and syncs reactive `options.indeterminate`.' },
		{ name: 'name', signature: 'cb.name', returns: 'string', description: 'Configured form control `name` attribute.' },
		{ name: 'value', signature: 'cb.value', returns: 'string', description: 'Configured form `value` (defaults to `\'on\'` when unset).' },
		{ name: 'toggle', signature: 'cb.toggle(force?: boolean)', returns: 'boolean', description: 'Toggles `checked` (or forces `force`), clears `indeterminate` in `State.batch()`, and returns it.' },
	],
	constants: [
		{
			name: 'BrCheckBox.Classes & Attributes',
			entries: [
				{ key: 'Classes.CheckBox', value: "'br:checkbox'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
			],
		},
		{
			name: 'BrCheckBox.Size',
			entries: [
				{ key: 'Small', value: "'small'" },
				{ key: 'Medium', value: "'medium'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'aria-hidden="true"', description: 'Set on the visual indicator box so screen readers announce only the `<input>` and label text.' },
			{ attr: 'aria-invalid="true"', description: 'Applied to `<input>` when `ariaInvalid` is `true`.' },
		],
		keyboard: [
			{ keys: ['Space'], description: 'Toggles checkbox state while `<input type="checkbox">` is focused.' },
		],
	},
	related: ['switch', 'radio-button', 'input', 'element', 'state'],
	render: () => {
		const checked = new State(false)
		const indeterminate = new State(true)
		const size = new State<BrCheckBoxSize>(BrCheckBox.Size.Medium)
		const disabled = new State(false)
		const invalid = new State(false)

		const mainBox = new BrCheckBox({
			name: 'demo-terms',
			value: 'accepted',
			size,
			checked,
			indeterminate,
			disabled,
			ariaInvalid: invalid,
		}, ['Accept terms & conditions'])

		const sizeRadios = [
			{ label: 'Small', value: BrCheckBox.Size.Small },
			{ label: 'Medium', value: BrCheckBox.Size.Medium },
		].map(opt => {
			const radioChecked = new State(opt.value === BrCheckBox.Size.Medium)
			radioChecked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-cb-size',
				value: opt.value,
				checked: radioChecked,
			}, [opt.label])
		})

		const itemA = new State(true)
		const itemB = new State(false)
		const itemC = new State(false)
		const childStates = [itemA, itemB, itemC]
		const parentChecked = new State(false)
		const parentIndet = new State(true)
		let syncing = false

		for (const child of childStates) {
			child.subscribe(() => {
				if (!syncing) {
					syncing = true
					const count = childStates.filter(c => c.value).length
					State.batch(() => {
						parentChecked.set(count === childStates.length)
						parentIndet.set(count > 0 && count < childStates.length)
					})
					syncing = false
				}
			})
		}

		parentChecked.subscribe(next => {
			if (!syncing) {
				syncing = true
				State.batch(() => {
					childStates.forEach(c => c.set(next))
					parentIndet.set(false)
				})
				syncing = false
			}
		})

		const groupDemo = el('div', {
			attrs: { 'data-demo': 'stack-tight' },
		}, [
			new BrCheckBox({
				name: 'demo-group-all',
				checked: parentChecked,
				indeterminate: parentIndet,
			}, ['Select all notifications']),
			el('div', {
				attrs: { 'data-demo': 'nested-list' },
			}, [
				new BrCheckBox({
					name: 'demo-group-email',
					checked: itemA,
				}, ['Email digests']),
				new BrCheckBox({
					name: 'demo-group-release',
					checked: itemB,
				}, ['Release alerts']),
				new BrCheckBox({
					name: 'demo-group-security',
					checked: itemC,
				}, ['Security notices']),
			]),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [mainBox],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`size=${size.value} • checked=${checked.value}`
							+ ` • indeterminate=${indeterminate.value} • invalid=${invalid.value}`
						)),
					]),
				],
				controls: [
					controlField('Size', sizeRadios),
					controlField('Interactive Flags', [
						new BrSwitch({
							name: 'demo-cb-indet',
							checked: indeterminate,
						}, ['Indeterminate']),
						new BrSwitch({
							name: 'demo-cb-disabled',
							checked: disabled,
						}, ['Disabled']),
						new BrSwitch({
							name: 'demo-cb-invalid',
							checked: invalid,
						}, ['Invalid (error)']),
					]),
					controlField('Imperative API', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => mainBox.toggle() },
						}, ['mainBox.toggle()']),
					]),
				],
			}),
			sectionBlock('Parent / Child Indeterminate Group', [groupDemo],
				'Parent checkbox reflects partial selection automatically using State.batch().'),
		])
	},
}
