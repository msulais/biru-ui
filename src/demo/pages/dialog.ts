import type { StateData } from '../../utils/state'
import type { DemoPage } from '../types'
import { CoPresent } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrHeading } from '../../components/heading'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { BrDialog } from '../../components/dialog'
import { controlField, el, playground } from '../helpers'

type _DialogRole = (typeof BrDialog.Role)[keyof typeof BrDialog.Role]

/** Demo page definition for `BrDialog`. */
export const dialogPage: DemoPage = {
	id: 'dialog',
	category: 'Overlays',
	title: 'Dialog',
	subtitle: 'BrDialog',
	icon: CoPresent,
	description: 'Modal <dialog> component opened via showModal() with optional header '
		+ 'and footer slots, Escape dismissibility, and promise-based return values.',
	example: [
		"import { BrButton } from './components/button'",
		"import { BrDialog } from './components/dialog'",
		"import { BrHeading } from './components/heading'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrText } from './components/text'",
		'',
		'const dialog: BrDialog = new BrDialog([',
		"\tnew BrParagraph([new BrText('Proceed with this action?')]),",
		'], {',
		'\tdismissible: true,',
		'\theader: [',
		"\t\tnew BrHeading([new BrText('Confirm')], { level: BrHeading.Level.H5 }),",
		'\t],',
		'\tfooter: [',
		"\t\tnew BrButton([new BrText('Cancel')], {",
		'\t\t\tvariant: [BrButton.Variant.Outlined],',
		"\t\t\tevents: { click: () => dialog.close('cancel') },",
		'\t\t}),',
		"\t\tnew BrButton([new BrText('Confirm')], {",
		'\t\t\tvariant: [BrButton.Variant.Filled],',
		"\t\t\tevents: { click: () => dialog.close('confirm') },",
		'\t\t}),',
		'\t],',
		'})',
		'',
		"const openBtn = new BrButton([new BrText('Open Dialog')], {",
		'\tevents: {',
		'\t\tclick: async () => {',
		'\t\t\tconst result = await BrDialog.open(dialog)',
		'\t\t\tconsole.log(result)',
		'\t\t},',
		'\t},',
		'})',
	].join('\n'),
	options: [
		{
			name: 'header / footer',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Optional reactive header and right-aligned footer slot arrays.',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way reactive modal open State<boolean>.',
		},
		{
			name: 'dismissible',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Allows Escape key dismissal (backdrop clicks stay modal).',
		},
		{
			name: 'role',
			type: "OptionalStateData<'dialog' | 'alertdialog'>",
			description: 'Optional WAI-ARIA dialog role attribute.',
		},
	],
	render: () => {
		const role = new State<_DialogRole>(BrDialog.Role.Dialog)
		const dismissible = new State(true)
		const showHeader = new State(true)
		const showFooter = new State(true)
		const lastResult = new State('none')

		const dialog: BrDialog = new BrDialog([
			new BrParagraph([
				new BrText('This modal dialog mounts lazily via BrDialog.open() '
					+ 'and resolves its Promise with your chosen returnValue.'),
			]),
		], {
			header: State.merge<StateData<BrComponent<any>>[]>(() => (
				showHeader.value
					? [new BrHeading([new BrText('Confirm Action')], { level: BrHeading.Level.H5 })]
					: []
			)),
			footer: State.merge<StateData<BrComponent<any>>[]>(() => (
				showFooter.value
					? [
						new BrButton([new BrText('Cancel')], {
							variant: [BrButton.Variant.Outlined],
							events: { click: () => dialog.close('cancel') },
						}),
						new BrButton([new BrText('Confirm')], {
							variant: [BrButton.Variant.Filled],
							events: { click: () => dialog.close('confirm') },
						}),
					]
					: []
			)),
			role,
			dismissible,
			ariaLabel: 'Confirm action dialog',
		})

		const roleDialog = new State(true)
		const roleAlert = new State(false)
		roleDialog.subscribe(v => v && role.set(BrDialog.Role.Dialog))
		roleAlert.subscribe(v => v && role.set(BrDialog.Role.AlertDialog))

		return el('div', [
			playground({
				preview: [
					new BrButton([new BrText('Open Dialog')], {
						variant: [BrButton.Variant.Filled],
						events: {
							click: async () => {
								const result = await BrDialog.open(dialog)
								lastResult.set(result || 'dismissed')
							},
						},
					}),
				],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`Last result: ${lastResult.value} • role=${role.value}`
							+ ` • dismissible=${dismissible.value}`
						))),
					]),
				],
				controls: [
					controlField('Role', [
						new BrRadioButton([new BrText('dialog')], {
							name: 'demo-dialog-role',
							value: 'dialog',
							checked: roleDialog,
						}),
						new BrRadioButton([new BrText('alertdialog')], {
							name: 'demo-dialog-role',
							value: 'alertdialog',
							checked: roleAlert,
						}),
					]),
					controlField('Slots & Behavior', [
						new BrSwitch([new BrText('Show header')], {
							name: 'demo-dialog-header',
							checked: showHeader,
						}),
						new BrSwitch([new BrText('Show footer')], {
							name: 'demo-dialog-footer',
							checked: showFooter,
						}),
						new BrSwitch([new BrText('Escape dismissible')], {
							name: 'demo-dialog-dismissible',
							checked: dismissible,
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				dialog.remove()
			},
		})
	},
}
