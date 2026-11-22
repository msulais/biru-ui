import type { DemoPage } from '../types'
import { CheckBox } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrCheckBox } from '../../components/checkbox'
import { BrParagraph } from '../../components/paragraph'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground, sectionBlock } from '../helpers'

/** Demo page definition for `BrCheckBox`. */
export const checkboxPage: DemoPage = {
	id: 'checkbox',
	category: 'Form Controls',
	title: 'CheckBox',
	subtitle: 'BrCheckBox',
	icon: CheckBox,
	description: 'Accessible <label>-wrapped checkbox control with custom indicator '
		+ 'icon, indeterminate state, validation styling, and two-way checked binding.',
	example: [
		"import { State } from './utils/state'",
		"import { BrCheckBox } from './components/checkbox'",
		"import { BrText } from './components/text'",
		'',
		'const checked = new State(false)',
		'const indeterminate = new State(true)',
		'const hasError = State.merge(() => !checked.value && !indeterminate.value)',
		'',
		"const acceptBox = new BrCheckBox([new BrText('Accept terms')], {",
		"\tname: 'terms',",
		"\tvalue: 'accepted',",
		'\tchecked,',
		'\tindeterminate,',
		'\tariaInvalid: hasError,',
		'})',
		'',
		'document.body.append(acceptBox.element())',
		'// Imperative toggle: acceptBox.toggle()',
	].join('\n'),
	options: [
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
			description: 'Disables interaction and applies grayscale opacity styling.',
		},
		{
			name: 'required',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Marks the underlying <input type="checkbox"> as required.',
		},
		{
			name: 'ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Applies aria-invalid="true" error colors when true.',
		},
		{
			name: 'name / value / id',
			type: 'OptionalStateData<string>',
			description: 'Form submission and label association attributes on <input>.',
		},
	],
	render: () => {
		const checked = new State(false)
		const indeterminate = new State(true)
		const disabled = new State(false)
		const invalid = new State(false)

		const mainBox = new BrCheckBox([new BrText('Accept terms & conditions')], {
			name: 'demo-terms',
			value: 'accepted',
			checked,
			indeterminate,
			disabled,
			ariaInvalid: invalid,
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

		const groupDemo = el('div', [
			new BrCheckBox([new BrText('Select all notifications')], {
				name: 'demo-group-all',
				checked: parentChecked,
				indeterminate: parentIndet,
			}),
			el('div', [
				new BrCheckBox([new BrText('Email digests')], {
					name: 'demo-group-email',
					checked: itemA,
				}),
				new BrCheckBox([new BrText('Release alerts')], {
					name: 'demo-group-release',
					checked: itemB,
				}),
				new BrCheckBox([new BrText('Security notices')], {
					name: 'demo-group-security',
					checked: itemC,
				}),
			], {
				attrs: { 'data-demo': 'nested-list' },
			}),
		], {
			attrs: { 'data-demo': 'stack-tight' },
		})

		return el('div', [
			playground({
				preview: [mainBox],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`checked=${checked.value} • indeterminate=${indeterminate.value}`
							+ ` • invalid=${invalid.value}`
						))),
					]),
				],
				controls: [
					controlField('Interactive Flags', [
						new BrSwitch([new BrText('Indeterminate')], {
							name: 'demo-cb-indet',
							checked: indeterminate,
						}),
						new BrSwitch([new BrText('Disabled')], {
							name: 'demo-cb-disabled',
							checked: disabled,
						}),
						new BrSwitch([new BrText('Invalid (error)')], {
							name: 'demo-cb-invalid',
							checked: invalid,
						}),
					]),
					controlField('Imperative API', [
						new BrButton([new BrText('mainBox.toggle()')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => mainBox.toggle() },
						}),
					]),
				],
			}),
			sectionBlock('Parent / Child Indeterminate Group', [groupDemo],
				'Parent checkbox reflects partial selection automatically using State.batch().'),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
