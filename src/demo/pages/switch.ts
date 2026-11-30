import type { DemoPage } from '../types'
import { Settings } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrParagraph } from '../../components/paragraph'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground, sectionBlock } from '../helpers'

/** Demo page definition for `BrSwitch`. */
export const switchPage: DemoPage = {
	id: 'switch',
	category: 'Form Controls',
	title: 'Switch',
	subtitle: 'BrSwitch',
	icon: Settings,
	keywords: ['switch', 'toggle', 'role="switch"', 'boolean', 'checkbox', 'form'],
	description: 'Binary toggle switch rendering <input type="checkbox" role="switch"> '
		+ 'with a spring-animated pill track and two-way checked State synchronization.',
	api: {
		importFrom: './components/switch',
		exports: ['BrSwitch', 'type BrSwitchOptions', 'type BrSwitchParts'],
		signatures: [
			'new BrSwitch(options: BrSwitchOptions, children?: OptionalStateData<StateData<BrComponent<any>>[]>)',
		],
		extends: "BrElement<'label'>",
		extendsPageId: 'element',
		domElement: '<label class="br:switch"> > <input type="checkbox" role="switch"> + <span aria-hidden="true">',
		rootClass: 'br:switch',
		stylesheet: 'src/components/switch.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrSwitch } from './components/switch'",
		"import { BrText } from './components/text'",
		'',
		'const notifications = new State(true)',
		'const disabled = new State(false)',
		'',
		"const notifySwitch = new BrSwitch({",
		"\tname: 'notifications',",
		'\tchecked: notifications,',
		'\tdisabled,',
		"}, [new BrText('Enable notifications')])",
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
					+ 'animates via `--g-duration-transition`. Use `BrSwitch` for immediate binary '
					+ 'settings (dark mode, notifications) and `BrCheckBox` for form confirmations or '
					+ 'indeterminate parent/child trees.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'label'>",
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Optional trailing label components rendered inside a <span>.',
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
			name: 'BrSwitch.Classes',
			entries: [{ key: 'Switch', value: "'br:switch'" }],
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
		const disabled = new State(false)
		const invalid = new State(false)

		const mainSwitch = new BrSwitch({
			name: 'demo-notifications',
			checked: enabled,
			disabled,
			ariaInvalid: invalid,
		}, [new BrText('Enable notifications')])

		const autoSave = new State(true)
		const telemetry = new State(false)
		const compact = new State(false)

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [mainSwitch],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`checked=${enabled.value} • disabled=${disabled.value}`
							+ ` • invalid=${invalid.value}`
						))),
					]),
				],
				controls: [
					controlField('Options', [
						new BrSwitch({
							name: 'demo-sw-disabled',
							checked: disabled,
						}, [new BrText('Disabled')]),
						new BrSwitch({
							name: 'demo-sw-invalid',
							checked: invalid,
						}, [new BrText('Invalid (error)')]),
					]),
					controlField('Imperative API', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => mainSwitch.toggle() },
						}, [new BrText('mainSwitch.toggle()')]),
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
					}, [new BrText('Auto-save changes')]),
					new BrSwitch({
						name: 'demo-pref-telemetry',
						checked: telemetry,
					}, [new BrText('Share anonymous metrics')]),
					new BrSwitch({
						name: 'demo-pref-compact',
						checked: compact,
					}, [new BrText('Compact density')]),
				]),
			]),
		])
	},
}
