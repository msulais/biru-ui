import type { DemoPage } from '../types'
import { ToggleOn } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch, type BrSwitchSize } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'
import { BrElement } from '../../components/element/element'

/** Demo page definition for `BrSwitch`. */
export const switchPage: DemoPage = {
	id: 'switch',
	category: 'Form Controls',
	title: 'Switch',
	subtitle: 'BrSwitch',
	icon: ToggleOn,
	keywords: ['switch', 'toggle', 'role="switch"', 'boolean', 'checkbox', 'form'],
	description: 'Binary toggle switch rendering <input type="checkbox" role="switch"> '
		+ 'with a spring-animated pill track and two-way checked State synchronization.',
	api: {
		importFrom: './components/switch/switch',
		exports: [
			'BrSwitch',
			'type BrSwitchOptions',
			'type BrSwitchParts',
			'type BrSwitchSize',
			'type BrSwitchDefaultOptions',
		],
		signatures: [
			'new BrSwitch(options: BrSwitchOptions, children?: OptionalComponentChildren)',
			'new BrSwitch.Default(defaults: BrSwitchDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'label'>",
		extendsPageId: 'element',
		domElement: '<label class="br:switch"> > <input type="checkbox" role="switch"> + <span aria-hidden="true">',
		rootClass: 'br:switch',
		stylesheet: 'src/components/switch/switch.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrSwitch } from './components/switch/switch'",
		'',
		'const notifications = new State(true)',
		'const disabled = new State(false)',
		'',
		"const notifySwitch = new BrSwitch({",
		"\tname: 'notifications',",
		'\tchecked: notifications,',
		'\tdisabled,',
		"}, ['Enable notifications'])",
		'',
		'document.body.append(notifySwitch.element())',
		'// Imperative toggle: notifySwitch.toggle()',
	].join('\n'),
	guides: [
		{
			title: 'Switch vs CheckBox Semantics',
			paragraphs: [
				'`BrSwitch` wraps a native `<input type="checkbox" role="switch">` paired with '
					+ 'a decorative pill track (`<span aria-hidden="true">`) whose `::after` thumb '
					+ 'animates via `--br-config-duration-transition`. Use `BrSwitch` for immediate binary '
					+ 'settings (dark mode, notifications) and `BrCheckBox` for form confirmations or '
					+ 'indeterminate parent/child trees.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'label'>",
	options: [
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Optional trailing label components rendered inside a <span>.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrSwitchSize>',
			defaultValue: "'medium'",
			description: 'Size preset written to br:size: small (16px track height) or medium (20px track height).',
		},
		{
			name: 'checked',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Initial or two-way reactive toggle State<boolean>.',
		},
		{
			name: 'disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables pointer/keyboard toggling.',
		},
		{
			name: 'required',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Marks the switch as required for form constraint validation.',
		},
		{
			name: 'id / name / value',
			type: 'OptionalStateData<string>',
			description: 'Native form input attributes applied to the inner switch (value defaults to "on").',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'ARIA labeling attributes applied directly to the inner `<input>`.',
		},
		{
			name: 'ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Switches pill and thumb colors to error tokens when true.',
		},
		{
			name: 'parts',
			type: 'BrSwitchParts',
			description: 'Optional BrElementOptions for internal input, indicator, and content elements.',
		},
	],
	methods: [
		{ name: 'input', signature: 'sw.input', returns: 'HTMLInputElement | undefined', description: 'Underlying `<input type="checkbox" role="switch">` element.' },
		{ name: 'checked', signature: 'sw.checked (get / set)', returns: 'boolean', description: 'Gets or sets the switch state and syncs `options.checked`.' },
		{ name: 'name', signature: 'sw.name', returns: 'string', description: 'Configured form control `name`.' },
		{ name: 'value', signature: 'sw.value', returns: 'string', description: 'Configured form `value` (defaults to `\'on\'` when unset).' },
		{ name: 'toggle', signature: 'sw.toggle(force?: boolean)', returns: 'boolean', description: 'Toggles `checked` (or forces `force`) and returns the resulting boolean.' },
	],
	constants: [
		{
			name: 'BrSwitch.Classes & Attributes',
			entries: [
				{ key: 'Classes.Switch', value: "'br:switch'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
			],
		},
		{
			name: 'BrSwitch.Size',
			entries: [
				{ key: 'Small', value: "'small'" },
				{ key: 'Medium', value: "'medium'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="switch"', description: 'Announces on/off switch semantics on top of native `<input type="checkbox">`.' },
			{ attr: 'aria-invalid="true"', description: 'Set on `<input>` while `ariaInvalid` is `true`.' },
		],
		keyboard: [
			{ keys: ['Space'], description: 'Toggles the switch on/off while focused.' },
		],
	},
	related: ['checkbox', 'radio-button', 'theming', 'component'],
	render: () => {
		const enabled = new State(true)
		const size = new State<BrSwitchSize>(BrSwitch.Size.Medium)
		const disabled = new State(false)
		const invalid = new State(false)

		const mainSwitch = new BrSwitch({
			name: 'demo-notifications',
			size,
			checked: enabled,
			disabled,
			ariaInvalid: invalid,
		}, ['Enable notifications'])

		const sizeRadios = [
			{ label: 'Small', value: BrSwitch.Size.Small },
			{ label: 'Medium', value: BrSwitch.Size.Medium },
		].map(opt => {
			const radioChecked = new State(opt.value === BrSwitch.Size.Medium)
			radioChecked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-sw-size',
				value: opt.value,
				checked: radioChecked,
			}, [opt.label])
		})

		const autoSave = new State(true)
		const telemetry = new State(false)
		const compact = new State(false)

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [mainSwitch],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`size=${size.value} • checked=${enabled.value}`
							+ ` • disabled=${disabled.value} • invalid=${invalid.value}`
						)),
					]),
				],
				controls: [
					controlField('Size', sizeRadios),
					controlField('Options', [
						new BrSwitch({
							name: 'demo-sw-disabled',
							checked: disabled,
						}, ['Disabled']),
						new BrSwitch({
							name: 'demo-sw-invalid',
							checked: invalid,
						}, ['Invalid (error)']),
					]),
					controlField('Imperative API', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => mainSwitch.toggle() },
						}, ['mainSwitch.toggle()']),
					]),
				],
			}),
			sectionBlock('Preferences Panel Example', [
				el('div', {
					attrs: { 'data-demo': 'stack-tight' },
				}, [
					new BrSwitch({
						name: 'demo-pref-autosave',
						checked: autoSave,
					}, ['Auto-save changes']),
					new BrSwitch({
						name: 'demo-pref-telemetry',
						checked: telemetry,
					}, ['Share anonymous metrics']),
					new BrSwitch({
						name: 'demo-pref-compact',
						checked: compact,
					}, ['Compact density']),
				]),
			]),
		])
	},
}
