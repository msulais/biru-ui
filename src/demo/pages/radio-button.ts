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
	description: 'Mutually exclusive radio control scoped by its required name attribute '
		+ 'and ancestor form/root, automatically syncing peer checked States.',
	example: [
		"import { State } from './utils/state'",
		"import { BrRadioButton } from './components/radio-button'",
		"import { BrText } from './components/text'",
		'',
		'const isLight = new State(true)',
		'const isDark = new State(false)',
		'',
		"const lightOpt = new BrRadioButton([new BrText('Light')], {",
		"\tname: 'theme',",
		"\tvalue: 'light',",
		'\tchecked: isLight,',
		'})',
		"const darkOpt = new BrRadioButton([new BrText('Dark')], {",
		"\tname: 'theme',",
		"\tvalue: 'dark',",
		'\tchecked: isDark,',
		'})',
		'',
		'document.body.append(lightOpt.element(), darkOpt.element())',
		'// Imperative select: darkOpt.select()',
	].join('\n'),
	options: [
		{
			name: 'name (required)',
			type: 'StateData<string>',
			description: 'Non-empty group identifier; throws TypeError if empty.',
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
			name: 'disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables this individual radio option.',
		},
		{
			name: 'ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Applies error styling via aria-invalid="true".',
		},
	],
	render: () => {
		const optLight = new State(true)
		const optDark = new State(false)
		const optSystem = new State(false)
		const disabled = new State(false)
		const invalid = new State(false)

		const radioLight = new BrRadioButton([new BrText('Light')], {
			name: 'demo-radio-choice',
			value: 'light',
			checked: optLight,
			disabled,
			ariaInvalid: invalid,
		})
		const radioDark = new BrRadioButton([new BrText('Dark')], {
			name: 'demo-radio-choice',
			value: 'dark',
			checked: optDark,
			disabled,
			ariaInvalid: invalid,
		})
		const radioSystem = new BrRadioButton([new BrText('System')], {
			name: 'demo-radio-choice',
			value: 'system',
			checked: optSystem,
			disabled,
			ariaInvalid: invalid,
		})

		const selectedLabel = State.merge(() => {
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

		return el('div', [
			playground({
				preview: [
					el('div', [radioLight, radioDark, radioSystem], {
						attrs: { 'data-demo': 'stack-tight' },
					}),
				],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => `Selected option: ${selectedLabel.value}`)),
					]),
				],
				controls: [
					controlField('Imperative .select()', [
						new BrButton([new BrText('Select Light')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => radioLight.select() },
						}),
						new BrButton([new BrText('Select Dark')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => radioDark.select() },
						}),
						new BrButton([new BrText('Select System')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => radioSystem.select() },
						}),
					]),
					controlField('Validation & State', [
						new BrSwitch([new BrText('Disabled')], {
							name: 'demo-radio-disabled',
							checked: disabled,
						}),
						new BrSwitch([new BrText('Invalid (error)')], {
							name: 'demo-radio-invalid',
							checked: invalid,
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
