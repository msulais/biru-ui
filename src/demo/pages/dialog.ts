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
	keywords: ['dialog', 'modal', 'showModal', 'alertdialog', 'confirm', 'returnValue'],
	description: 'Modal <dialog> component opened via showModal() with optional header '
		+ 'and footer slots, Escape dismissibility, and promise-based return values.',
	api: {
		importFrom: './components/dialog',
		exports: [
			'BrDialog',
			'type BrDialogOptions',
			'type BrDialogParts',
			'type BrDialogOpenOptions',
		],
		signatures: [
			'new BrDialog(options: BrDialogOptions, children: OptionalStateData<StateData<BrComponent<any>>[]>)',
			'BrDialog.open(dialog: BrDialog, options?: BrDialogOpenOptions): Promise<string>',
		],
		extends: "BrElement<'dialog'>",
		extendsPageId: 'element',
		domElement: '<dialog class="br:dialog"> > [<header>] + <section> + [<footer>]',
		rootClass: 'br:dialog',
		stylesheet: 'src/components/dialog.scss',
	},
	example: [
		"import { BrButton } from './components/button'",
		"import { BrDialog } from './components/dialog'",
		"import { BrHeading } from './components/heading'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrText } from './components/text'",
		'',
		'const dialog: BrDialog = new BrDialog({',
		'\tdismissible: true,',
		'\theader: [',
		"\t\tnew BrHeading({ level: BrHeading.Level.H5 }, [new BrText('Confirm')]),",
		'\t],',
		'\tfooter: [',
		'\t\tnew BrButton({',
		'\t\t\tvariant: [BrButton.Variant.Outlined],',
		"\t\t\tevents: { click: () => dialog.close('cancel') },",
		"\t\t}, [new BrText('Cancel')]),",
		'\t\tnew BrButton({',
		'\t\t\tvariant: [BrButton.Variant.Filled],',
		"\t\t\tevents: { click: () => dialog.close('confirm') },",
		"\t\t}, [new BrText('Confirm')]),",
		'\t],',
		'}, [',
		"\tnew BrParagraph({}, [new BrText('Proceed with this action?')]),",
		'])',
		'',
		'const openBtn = new BrButton({',
		'\tevents: {',
		'\t\tclick: async () => {',
		'\t\t\tconst result = await BrDialog.open(dialog)',
		'\t\t\tconsole.log(result)',
		'\t\t},',
		'\t},',
		"}, [new BrText('Open Dialog')])",
	].join('\n'),
	guides: [
		{
			title: 'Modal Slots & Lazy Promise Workflow',
			paragraphs: [
				'`BrDialog` opens via native `showModal()`, automatically sets `aria-modal="true"`, '
					+ 'and structures its content into an optional `<header>`, a scrollable `<section>` '
					+ 'hosting `children`, and an optional right-aligned `<footer>`. Empty or undefined '
					+ 'header/footer slots are omitted from the DOM.',
				'Call `await BrDialog.open(dialog, { container })` to mount an unconnected dialog '
					+ 'lazily, resolve with `dialog.returnValue` when closed, wait for closing CSS '
					+ 'animations, and clean up via `.remove()`.',
			],
			callouts: [
				{
					variant: 'info',
					title: 'Backdrop clicks stay modal',
					text: 'Clicking outside the dialog backdrop never closes `BrDialog`. Only '
						+ '`.close(returnValue?)` or pressing `Escape` (when `dismissible: true`) '
						+ 'closes the modal. Use `BrDrawer` if you also want outside backdrop dismissal.',
				},
			],
		},
	],
	inheritsArgs: "BrElementOptions<'dialog'>",
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Body components rendered inside the scrollable <section>.',
		},
		{
			name: 'header / footer',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Optional reactive header and right-aligned footer slot arrays (omitted when empty).',
		},
		{
			name: 'id',
			type: 'OptionalStateData<string>',
			description: 'Element id attribute (useful for declarative commandfor invokers).',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way reactive modal open State<boolean> synchronized on native close events.',
		},
		{
			name: 'dismissible',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Whether Escape (cancel event) may dismiss the dialog.',
		},
		{
			name: 'role',
			type: "OptionalStateData<'dialog' | 'alertdialog'>",
			description: 'Optional WAI-ARIA dialog role attribute override.',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'Accessible naming and description attributes on <dialog>.',
		},
		{
			name: 'parts',
			type: 'BrDialogParts',
			description: 'Optional BrElementOptions for internal header, section, and footer elements.',
		},
	],
	methods: [
		{ name: 'isOpen', signature: 'dialog.isOpen', returns: 'boolean', description: 'Whether the underlying `<dialog>` is currently open.' },
		{ name: 'returnValue', signature: 'dialog.returnValue', returns: 'string', description: 'Value passed to the most recent `close(returnValue)` call.' },
		{ name: 'show', signature: 'dialog.show()', returns: 'void', description: 'Opens modally via `showModal()` (deferred on microtask if detached) and syncs `open`.' },
		{ name: 'close', signature: 'dialog.close(returnValue?: string)', returns: 'void', description: 'Closes the dialog via `close(returnValue)` and syncs `open`.' },
		{ name: 'open', signature: 'BrDialog.open(dialog: BrDialog, options?: BrDialogOpenOptions)', returns: 'Promise<string>', isStatic: true, description: 'Lazily mounts if unconnected, opens modally, waits for closing transitions, unmounts, and resolves `returnValue`.' },
	],
	constants: [
		{
			name: 'BrDialog.Classes & Role',
			entries: [
				{ key: 'Classes.Dialog', value: "'br:dialog'" },
				{ key: 'Role.Dialog / AlertDialog', value: "'dialog' / 'alertdialog'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'aria-modal="true"', description: 'Automatically applied alongside top-layer inertness via native `showModal()`.' },
			{ attr: 'role="alertdialog"', description: 'Recommended for destructive or urgent confirmation dialogs.' },
		],
		keyboard: [
			{ keys: ['Escape'], description: 'Dismisses the dialog unless `dismissible` is `false` (cancels native `cancel` event).' },
			{ keys: ['Tab'], description: 'Cycles focus strictly within the top-layer modal dialog.' },
		],
	},
	related: ['drawer', 'popover', 'button', 'component'],
	render: () => {
		const role = new State<_DialogRole>(BrDialog.Role.Dialog)
		const dismissible = new State(true)
		const showHeader = new State(true)
		const showFooter = new State(true)
		const lastResult = new State('none')

		const dialog: BrDialog = new BrDialog({
			header: State.computed<StateData<BrComponent<any>>[]>(() => (
				showHeader.value
					? [new BrHeading({ level: BrHeading.Level.H5 }, [new BrText('Confirm Action')])]
					: []
			)),
			footer: State.computed<StateData<BrComponent<any>>[]>(() => (
				showFooter.value
					? [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => dialog.close('cancel') },
						}, [new BrText('Cancel')]),
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: () => dialog.close('confirm') },
						}, [new BrText('Confirm')]),
					]
					: []
			)),
			role,
			dismissible,
			ariaLabel: 'Confirm action dialog',
		}, [
			new BrParagraph({}, [
				new BrText('This modal dialog mounts lazily via BrDialog.open() '
					+ 'and resolves its Promise with your chosen returnValue.'),
			]),
		])

		const roleDialog = new State(true)
		const roleAlert = new State(false)
		roleDialog.subscribe(v => v && role.set(BrDialog.Role.Dialog))
		roleAlert.subscribe(v => v && role.set(BrDialog.Role.AlertDialog))

		return el('div', {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				dialog.remove()
			},
		}, [
			playground({
				preview: [
					new BrButton({
						variant: [BrButton.Variant.Filled],
						events: {
							click: async () => {
								const result = await BrDialog.open(dialog)
								lastResult.set(result || 'dismissed')
							},
						},
					}, [new BrText('Open Dialog')]),
				],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`Last result: ${lastResult.value} • role=${role.value}`
							+ ` • dismissible=${dismissible.value}`
						))),
					]),
				],
				controls: [
					controlField('Role', [
						new BrRadioButton({
							name: 'demo-dialog-role',
							value: 'dialog',
							checked: roleDialog,
						}, [new BrText('dialog')]),
						new BrRadioButton({
							name: 'demo-dialog-role',
							value: 'alertdialog',
							checked: roleAlert,
						}, [new BrText('alertdialog')]),
					]),
					controlField('Slots & Behavior', [
						new BrSwitch({
							name: 'demo-dialog-header',
							checked: showHeader,
						}, [new BrText('Show header')]),
						new BrSwitch({
							name: 'demo-dialog-footer',
							checked: showFooter,
						}, [new BrText('Show footer')]),
						new BrSwitch({
							name: 'demo-dialog-dismissible',
							checked: dismissible,
						}, [new BrText('Escape dismissible')]),
					]),
				],
			}),
		])
	},
}
