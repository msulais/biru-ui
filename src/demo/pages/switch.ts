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
	description: 'Binary toggle switch rendering <input type="checkbox" role="switch"> '
		+ 'with a spring-animated pill track and two-way checked State synchronization.',
	example: [
		"import { State } from './utils/state'",
		"import { BrSwitch } from './components/switch'",
		"import { BrText } from './components/text'",
		'',
		'const notifications = new State(true)',
		'const disabled = new State(false)',
		'',
		"const notifySwitch = new BrSwitch([new BrText('Enable notifications')], {",
		"\tname: 'notifications',",
		'\tchecked: notifications,',
		'\tdisabled,',
		'})',
		'',
		'document.body.append(notifySwitch.element())',
		'// Imperative toggle: notifySwitch.toggle()',
	].join('\n'),
	options: [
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
			name: 'ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Switches pill and thumb colors to error tokens.',
		},
		{
			name: 'required / name / value',
			type: 'OptionalStateData<string | boolean>',
			description: 'Native form input attributes applied to the inner switch.',
		},
	],
	render: () => {
		const enabled = new State(true)
		const disabled = new State(false)
		const invalid = new State(false)

		const mainSwitch = new BrSwitch([new BrText('Enable notifications')], {
			name: 'demo-notifications',
			checked: enabled,
			disabled,
			ariaInvalid: invalid,
		})

		const autoSave = new State(true)
		const telemetry = new State(false)
		const compact = new State(false)

		return el('div', [
			playground({
				preview: [mainSwitch],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`checked=${enabled.value} • disabled=${disabled.value}`
							+ ` • invalid=${invalid.value}`
						))),
					]),
				],
				controls: [
					controlField('Options', [
						new BrSwitch([new BrText('Disabled')], {
							name: 'demo-sw-disabled',
							checked: disabled,
						}),
						new BrSwitch([new BrText('Invalid (error)')], {
							name: 'demo-sw-invalid',
							checked: invalid,
						}),
					]),
					controlField('Imperative API', [
						new BrButton([new BrText('mainSwitch.toggle()')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => mainSwitch.toggle() },
						}),
					]),
				],
			}),
			sectionBlock('Preferences Panel Example', [
				el('div', [
					new BrSwitch([new BrText('Auto-save changes')], {
						name: 'demo-pref-autosave',
						checked: autoSave,
					}),
					new BrSwitch([new BrText('Share anonymous metrics')], {
						name: 'demo-pref-telemetry',
						checked: telemetry,
					}),
					new BrSwitch([new BrText('Compact density')], {
						name: 'demo-pref-compact',
						checked: compact,
					}),
				], {
					attrs: { 'data-demo': 'stack-tight' },
				}),
			]),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
