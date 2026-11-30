import type { StateData } from '../../utils/state'
import type { DemoPage } from '../types'
import type { BrDrawerSide } from '../../components/drawer'
import { Close, ViewColumn } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrDrawer } from '../../components/drawer'
import { BrHeading } from '../../components/heading'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

const SIDES: { label: string, value: BrDrawerSide }[] = [
	{ label: 'Left', value: BrDrawer.Side.Left },
	{ label: 'Right', value: BrDrawer.Side.Right },
	{ label: 'Top', value: BrDrawer.Side.Top },
	{ label: 'Bottom', value: BrDrawer.Side.Bottom },
]

/** Demo page definition for `BrDrawer`. */
export const drawerPage: DemoPage = {
	id: 'drawer',
	category: 'Overlays',
	title: 'Drawer',
	subtitle: 'BrDrawer',
	icon: ViewColumn,
	keywords: ['drawer', 'sheet', 'sidebar', 'slide', 'dialog', 'modal', 'side'],
	description: 'Slide-over modal drawer anchored to left, right, top, or bottom viewport '
		+ 'edges. Powers the responsive mobile sidebar in this documentation app.',
	api: {
		importFrom: './components/drawer',
		exports: [
			'BrDrawer',
			'type BrDrawerOptions',
			'type BrDrawerParts',
			'type BrDrawerOpenOptions',
			'type BrDrawerSide',
		],
		signatures: [
			'new BrDrawer(options: BrDrawerOptions, children: OptionalStateData<StateData<BrComponent<any>>[]>)',
			'BrDrawer.open(drawer: BrDrawer, options?: BrDrawerOpenOptions): Promise<string>',
		],
		extends: "BrElement<'dialog'>",
		extendsPageId: 'element',
		domElement: '<dialog class="br:drawer" br:side="..."> > [<header>] + <section> + [<footer>]',
		rootClass: 'br:drawer',
		stylesheet: 'src/components/drawer.scss',
	},
	example: [
		"import { BrButton } from './components/button'",
		"import { BrDrawer } from './components/drawer'",
		"import { BrHeading } from './components/heading'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrText } from './components/text'",
		'',
		'const drawer: BrDrawer = new BrDrawer({',
		'\tside: BrDrawer.Side.Right,',
		'\tdismissible: true,',
		'\theader: [',
		"\t\tnew BrHeading({ level: BrHeading.Level.H5 }, [new BrText('Settings')]),",
		'\t],',
		'\tfooter: [',
		'\t\tnew BrButton({',
		'\t\t\tvariant: [BrButton.Variant.Outlined],',
		"\t\t\tevents: { click: () => drawer.close('dismiss') },",
		"\t\t}, [new BrText('Close')]),",
		'\t],',
		'}, [',
		"\tnew BrParagraph({}, [new BrText('Drawer body content.')]),",
		'])',
		'',
		'const openBtn = new BrButton({',
		'\tevents: {',
		'\t\tclick: () => BrDrawer.open(drawer),',
		'\t},',
		"}, [new BrText('Open Drawer')])",
	].join('\n'),
	guides: [
		{
			title: 'Edge Placement, Sizing & Drag-Safe Backdrop Dismissal',
			paragraphs: [
				'`BrDrawer` renders a native modal `<dialog>` with `br:side` set to `left`, `right`, '
					+ '`top`, or `bottom`. Override the panel width or height using `--br-drawer-size` '
					+ 'via inline `style` or CSS.',
				'When `dismissible: true` (default), both `Escape` and clicking outside on the '
					+ 'backdrop close the drawer. Pointer drags that start inside the drawer and '
					+ 'release on the backdrop are tracked and ignored so text selection never '
					+ 'accidentally closes the panel.',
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
			name: 'side',
			type: "OptionalStateData<'left' | 'right' | 'top' | 'bottom'>",
			defaultValue: "'left'",
			description: 'Viewport edge from which the drawer slides in (br:side attribute).',
		},
		{
			name: 'header / footer',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Optional sticky header and right-aligned footer slot component lists.',
		},
		{
			name: 'id',
			type: 'OptionalStateData<string>',
			description: 'Optional element id attribute.',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way reactive open state synchronized with show()/close()/toggle().',
		},
		{
			name: 'dismissible',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Allows Escape and outside backdrop clicks to dismiss the drawer.',
		},
		{
			name: 'role',
			type: "OptionalStateData<'dialog' | 'alertdialog'>",
			description: 'Optional WAI-ARIA role attribute.',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'Accessible naming and description attributes on <dialog>.',
		},
		{
			name: 'parts',
			type: 'BrDrawerParts',
			description: 'Optional BrElementOptions for internal header, section, and footer elements.',
		},
	],
	methods: [
		{ name: 'isOpen', signature: 'drawer.isOpen', returns: 'boolean', description: 'Whether the drawer `<dialog>` is currently open.' },
		{ name: 'returnValue', signature: 'drawer.returnValue', returns: 'string', description: 'Value passed to the most recent `close(returnValue)` call.' },
		{ name: 'side', signature: 'drawer.side', returns: 'BrDrawerSide', description: 'Resolved edge placement (`\'left\'`, `\'right\'`, `\'top\'`, or `\'bottom\'`).' },
		{ name: 'show', signature: 'drawer.show()', returns: 'void', description: 'Opens modally via `showModal()` and syncs reactive `open`.' },
		{ name: 'close', signature: 'drawer.close(returnValue?: string)', returns: 'void', description: 'Closes via `close(returnValue)` and syncs reactive `open`.' },
		{ name: 'toggle', signature: 'drawer.toggle(force?: boolean)', returns: 'boolean', description: 'Toggles the drawer open/closed (or forces `force`) and returns resulting state.' },
		{ name: 'open', signature: 'BrDrawer.open(drawer: BrDrawer, options?: BrDrawerOpenOptions)', returns: 'Promise<string>', isStatic: true, description: 'Lazily mounts if disconnected, opens modally, waits for closing animations, tears down, and resolves `returnValue`.' },
	],
	constants: [
		{
			name: 'BrDrawer Constants',
			entries: [
				{ key: 'Classes.Drawer', value: "'br:drawer'" },
				{ key: 'Attributes.Side', value: "'br:side'" },
				{ key: 'CSSVars.Size', value: "'--br-drawer-size'" },
				{ key: 'Side', value: "Left ('left'), Right ('right'), Top ('top'), Bottom ('bottom')" },
				{ key: 'Role', value: "Dialog ('dialog'), AlertDialog ('alertdialog')" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'aria-modal="true"', description: 'Applied automatically on `<dialog>` via native `showModal()`.' },
		],
		keyboard: [
			{ keys: ['Escape'], description: 'Closes the drawer when `dismissible` is `true`.' },
			{ keys: ['Tab'], description: 'Traps focus inside the open modal drawer.' },
		],
	},
	related: ['dialog', 'popover', 'router', 'link-button'],
	render: () => {
		const side = new State<BrDrawerSide>(BrDrawer.Side.Right)
		const dismissible = new State(true)
		const showHeader = new State(true)
		const showFooter = new State(true)
		const lastResult = new State('none')

		const drawer: BrDrawer = new BrDrawer({
			side,
			dismissible,
			ariaLabel: 'Example drawer',
			header: State.computed<StateData<BrComponent<any>>[]>(() => (
				showHeader.value
					? [
						new BrHeading({
							level: BrHeading.Level.H5,
						}, [new BrText('Drawer Panel')]),
						new BrButton({
							variant: [BrButton.Variant.Icon, BrButton.Variant.Transparent],
							events: { click: () => drawer.close('close-button') },
						}, [new BrIcon(Close)]),
					]
					: []
			)),
			footer: State.computed<StateData<BrComponent<any>>[]>(() => (
				showFooter.value
					? [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => drawer.close('dismiss') },
						}, [new BrText('Dismiss')]),
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: () => drawer.close('apply') },
						}, [new BrText('Apply')]),
					]
					: []
			)),
		}, [
			new BrParagraph({}, [
				new BrText('Inspect edge placement, backdrop dismissal, and sticky slots. '
					+ 'Resize the window below 48rem to see BrDrawer power the app navigation!'),
			]),
		])

		const sideRadios = SIDES.map(s => {
			const checked = new State(s.value === BrDrawer.Side.Right)
			checked.subscribe(v => v && side.set(s.value))
			return new BrRadioButton({
				name: 'demo-drawer-side',
				value: s.value,
				checked,
			}, [new BrText(s.label)])
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				drawer.remove()
			},
		}, [
			playground({
				preview: [
					new BrButton({
						variant: [BrButton.Variant.Filled],
						events: {
							click: async () => {
								const result = await BrDrawer.open(drawer)
								lastResult.set(result || 'dismissed')
							},
						},
					}, [new BrText('Open Drawer')]),
				],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`Last result: ${lastResult.value} • side=${side.value}`
							+ ` • dismissible=${dismissible.value}`
						))),
					]),
				],
				controls: [
					controlField('Side', sideRadios),
					controlField('Slots & Behavior', [
						new BrSwitch({
							name: 'demo-drawer-header',
							checked: showHeader,
						}, [new BrText('Show header')]),
						new BrSwitch({
							name: 'demo-drawer-footer',
							checked: showFooter,
						}, [new BrText('Show footer')]),
						new BrSwitch({
							name: 'demo-drawer-dismissible',
							checked: dismissible,
						}, [new BrText('Backdrop & Escape dismissible')]),
					]),
				],
			}),
		])
	},
}
