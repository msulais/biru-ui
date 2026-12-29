import type { DemoPage } from '../types'
import type { BrMenuSize } from '../../components/menu/menu'
import {
	ContentPaste,
	Delete,
	Edit,
	Hd,
	Menu,
} from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import {
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrSubMenu,
} from '../../components/menu/menu'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const SIZE_OPTIONS: { label: string, value: BrMenuSize }[] = [
	{ label: 'Small', value: BrMenu.Size.Small },
	{ label: 'Medium', value: BrMenu.Size.Medium },
]

/** Demo page definition for `BrMenu` and its item/submenu family. */
export const menuPage: DemoPage = {
	id: 'menu',
	category: 'Overlays',
	title: 'Menu',
	subtitle: 'BrMenu · BrSubMenu · BrMenuItem*',
	icon: Menu,
	keywords: [
		'menu',
		'submenu',
		'menuitem',
		'menuitemcheckbox',
		'menuitemradio',
		'divider',
		'header',
		'context',
		'dropdown',
	],
	description: 'Popover-backed WAI-ARIA menu with nested submenus, action items, '
		+ 'checkbox items, name-grouped dot radio items, headers, dividers, and '
		+ 'keyboard navigation.',
	api: {
		importFrom: './components/menu/menu',
		exports: [
			'BrMenu',
			'BrSubMenu',
			'BrMenuItem',
			'BrMenuItemCheckBox',
			'BrMenuItemRadio',
			'BrMenuItemDivider',
			'BrMenuItemHeader',
			'type BrMenuOptions',
			'type BrMenuOpenOptions',
			'type BrMenuSize',
			'type BrSubMenuOptions',
			'type BrMenuItemOptions',
			'type BrMenuItemCheckBoxOptions',
			'type BrMenuItemRadioOptions',
		],
		signatures: [
			'new BrMenu(options?: BrMenuOptions, children?: OptionalComponentChildren)',
			'new BrSubMenu(options: BrSubMenuOptions, children?: OptionalComponentChildren)',
			'new BrMenuItem(options?: BrMenuItemOptions, children?: OptionalComponentChildren)',
			'new BrMenuItemCheckBox(options?: BrMenuItemCheckBoxOptions, children?: OptionalComponentChildren)',
			'new BrMenuItemRadio(options: BrMenuItemRadioOptions, children?: OptionalComponentChildren)',
		],
		extends: 'BrPopover',
		extendsPageId: 'popover',
		domElement: '<div popover role="menu">',
		rootClass: 'br:menu',
		stylesheet: 'src/components/menu/menu.scss',
	},
	example: [
		"import { Edit, Delete } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrButton } from './components/button/button'",
		"import { BrIcon } from './components/icon/icon'",
		"import { BrMenu, BrMenuItem, BrMenuItemCheckBox, BrMenuItemDivider, BrMenuItemHeader, BrMenuItemRadio, BrSubMenu } from './components/menu/menu'",
		'',
		'const showGrid = new State(true)',
		'const sortBy = new State("name")',
		'',
		'const menu = new BrMenu({',
		'\tposition: BrMenu.Position.CenterBottomToRight,',
		'}, [',
		'\tnew BrMenuItemHeader({}, ["Actions"]),',
		'\tnew BrMenuItem({ leading: new BrIcon(Edit), trailing: "E" }, ["Edit"]),',
		'\tnew BrSubMenu({ label: "Sort by" }, [',
		'\t\tnew BrMenuItemRadio({ name: "sort", value: "name", checked: State.computed(() => sortBy.value === "name"), onChange: c => c && sortBy.set("name") }, ["Name"]),',
		'\t\tnew BrMenuItemRadio({ name: "sort", value: "date", checked: State.computed(() => sortBy.value === "date"), onChange: c => c && sortBy.set("date") }, ["Date"]),',
		'\t]),',
		'\tnew BrMenuItemDivider(),',
		'\tnew BrMenuItemCheckBox({ checked: showGrid }, ["Show grid"]),',
		'\tnew BrMenuItem({ leading: new BrIcon(Delete), destructive: true }, ["Delete"]),',
		'])',
		'',
		'const trigger = new BrButton({',
		'\tevents: {',
		'\t\tclick: (ev) => {',
		'\t\t\tif (menu.isOpen) {',
		'\t\t\t\tmenu.close()',
		'\t\t\t}',
		'\t\t\telse {',
		'\t\t\t\tvoid menu.open({ anchor: ev.currentTarget as HTMLElement })',
		'\t\t\t}',
		'\t\t},',
		'\t},',
		'}, ["Options"])',
		'document.body.append(trigger.element())',
	].join('\n'),
	guides: [
		{
			title: 'Lazy Mount on Open & Custom Radio Dots',
			paragraphs: [
				'`menu.open(options?)` lazily mounts the menu in-place, '
					+ '(default `document.body`), opens it, waits for closing animations, and '
					+ 'removes it from the DOM after close. Nested `BrSubMenu` panels follow the '
					+ 'same lazy mount-on-open / unmount-on-close lifecycle automatically.',
				'`BrMenuItemRadio` is a dedicated `role="menuitemradio"` button grouped by its '
					+ 'required `name` attribute within the enclosing `BrMenu`, displaying a minimal '
					+ 'accent dot indicator instead of `BrRadioButton` chrome.',
				'All selectable items (`BrMenuItem`, `BrMenuItemCheckBox`, and `BrMenuItemRadio`) '
					+ 'close the entire menu tree on selection by default (`closeOnSelect: true`). '
					+ 'Override `closeOnSelect: false` on `BrMenu` or individual items to keep menus open.',
				'When any item or submenu trigger in a `BrMenu` renders a `leading` slot or '
					+ '`indicator`, sibling `BrMenuItem` and `BrSubMenu` triggers automatically indent '
					+ 'to align with the text column while `BrMenuItemHeader` stays left-aligned. Pass '
					+ '`indent: true` or `indent: false` on `BrMenuItem` or `BrSubMenu` to override.',
			],
		},
	],
	inheritsArgs: "Omit<BrPopoverOptions, 'role'>",
	options: [
		{
			name: 'size',
			type: 'OptionalStateData<BrMenuSize>',
			defaultValue: "'medium'",
			description: "Density preset ('small' or 'medium'), inherited by nested BrSubMenu panels.",
		},
		{
			name: 'closeOnSelect',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Whether selecting an item closes the menu tree unless overridden per item.',
		},
		{
			name: 'onClose',
			type: '() => unknown',
			description: 'Callback invoked when the menu closes.',
		},
		{
			name: 'matchAnchorWidth',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Matches the anchor width as min-width on above, center, and bottom (Center*) placements.',
		},
	],
	methods: [
		{ name: 'open', signature: 'menu.open(options?)', returns: 'Promise<void>', description: 'Lazily mounts the menu in-place, opens it, waits for animations, and tears down on close.' },
		{ name: 'closeTree', signature: 'menu.closeTree()', returns: 'void', description: 'Closes this menu and any enclosing parent BrMenu.' },
		{ name: 'closeChildSubMenus', signature: 'menu.closeChildSubMenus(except?)', returns: 'void', description: 'Closes open child BrSubMenu popovers.' },
		{ name: 'focusFirstItem', signature: 'menu.focusFirstItem()', returns: 'void', description: 'Moves focus to the first enabled direct menu item.' },
	],
	constants: [
		{
			name: 'BrMenu.Classes & Size',
			entries: [
				{ key: 'Classes.Menu', value: "'br:menu'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
				{ key: 'Size.Small / Medium', value: "'small' | 'medium'" },
			],
		},
	],
	accessibility: {
		keyboard: [
			{ keys: ['ArrowDown', 'ArrowUp'], description: 'Moves focus across enabled items in the active menu.' },
			{ keys: ['ArrowRight', 'Enter', 'Space'], description: 'Opens focused BrSubMenu and focuses its first item.' },
			{ keys: ['ArrowLeft', 'Escape'], description: 'Closes nested BrSubMenu or root BrMenu and restores focus.' },
			{ keys: ['Home', 'End'], description: 'Jumps to the first or last enabled item.' },
		],
	},
	related: ['popover', 'video', 'combobox', 'default'],
	render: () => {
		const size = new State<BrMenuSize>(BrMenu.Size.Medium)
		const closeOnSelect = new State(true)
		const showGrid = new State(true)
		const quality = new State<'auto' | '1080p' | '720p'>('1080p')
		const lastAction = new State('None')
		const open = new State(false)

		const menu = new BrMenu({
			size,
			closeOnSelect,
			open,
			position: BrMenu.Position.CenterBottomToRight,
			ariaLabel: 'Workspace options',
		}, [
			new BrMenuItemHeader({}, ['File']),
			new BrMenuItem({
				leading: new BrIcon(Edit),
				trailing: 'Ctrl+E',
				onSelect: () => lastAction.set('Rename'),
			}, ['Rename']),
			new BrMenuItem({
				leading: new BrIcon(ContentPaste),
				trailing: 'Ctrl+V',
				onSelect: () => lastAction.set('Paste'),
			}, ['Paste']),
			new BrSubMenu({
				label: 'Quality',
				leading: new BrIcon(Hd),
				trailing: quality,
			}, [
				new BrMenuItemHeader({}, ['Resolution']),
				new BrMenuItemRadio({
					name: 'demo-menu-quality',
					value: 'auto',
					checked: State.computed(() => quality.value === 'auto'),
					onChange: c => c && quality.set('auto'),
				}, ['Auto']),
				new BrMenuItemRadio({
					name: 'demo-menu-quality',
					value: '1080p',
					checked: State.computed(() => quality.value === '1080p'),
					onChange: c => c && quality.set('1080p'),
				}, ['1080p HD']),
				new BrMenuItemRadio({
					name: 'demo-menu-quality',
					value: '720p',
					checked: State.computed(() => quality.value === '720p'),
					onChange: c => c && quality.set('720p'),
				}, ['720p']),
			]),
			new BrSubMenu({
				label: 'Export',
				trailing: '5 levels',
			}, [
				new BrMenuItem({
					onSelect: () => lastAction.set('Export > PNG'),
				}, ['PNG']),
				new BrMenuItem({
					onSelect: () => lastAction.set('Export > SVG'),
				}, ['SVG']),
				new BrSubMenu({
					label: 'Image Settings',
				}, [
					new BrMenuItem({
						onSelect: () => lastAction.set('Export > 2x Scale'),
					}, ['2x Scale']),
					new BrSubMenu({
						label: 'Color Profile',
					}, [
						new BrMenuItem({
							onSelect: () => lastAction.set('Color > sRGB'),
						}, ['sRGB']),
						new BrMenuItem({
							onSelect: () => lastAction.set('Color > Display P3'),
						}, ['Display P3']),
						new BrSubMenu({
							label: 'CMYK Options',
						}, [
							new BrMenuItem({
								onSelect: () => lastAction.set('CMYK > Standard'),
							}, ['Standard']),
							new BrSubMenu({
								label: 'Print Preset',
							}, [
								new BrMenuItemHeader({}, ['Level 5']),
								new BrMenuItem({
									onSelect: () => lastAction.set('Preset > ISO Coated v2'),
								}, ['ISO Coated v2']),
								new BrMenuItem({
									onSelect: () => lastAction.set('Preset > SWOP v2'),
								}, ['SWOP v2']),
								new BrMenuItem({
									onSelect: () => lastAction.set('Preset > GRACoL'),
								}, ['GRACoL']),
							]),
						]),
					]),
				]),
			]),
			new BrMenuItemDivider(),
			new BrMenuItemCheckBox({
				checked: showGrid,
				onChange: c => lastAction.set(`Grid=${c}`),
			}, ['Show grid']),
			new BrMenuItem({
				leading: new BrIcon(Delete),
				destructive: true,
				onSelect: () => lastAction.set('Delete'),
			}, ['Delete']),
		])

		const trigger = new BrButton({
			variant: [BrButton.Variant.Filled],
			attributes: {
				'aria-expanded': State.computed(() => String(open.value)),
				'aria-haspopup': 'menu',
			},
			events: {
				click: (ev) => {
					if (menu.isOpen) {
						menu.close()
					}
					else {
						void menu.open({
							anchor: ev.currentTarget as HTMLElement,
						})
					}
				},
			},
		}, [new BrIcon(Menu), 'Open Menu'])

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrMenu.Size.Medium)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-menu-size',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			menu,
			playground({
				preview: [trigger],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`open=${open.value}`
							+ ` • lastAction=${lastAction.value}`
							+ ` • quality=${quality.value}`
							+ ` • showGrid=${showGrid.value}`
						)),
					]),
				],
				controls: [
					controlField('Size', sizeRadios),
					controlField('Behavior', [
						new BrSwitch({
							name: 'demo-menu-close-on-select',
							checked: closeOnSelect,
						}, ['Close on select']),
					]),
				],
			}),
		])
	},
}
