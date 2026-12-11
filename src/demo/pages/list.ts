import type { DemoPage } from '../types'
import type { BrListReorderTrigger, BrListSize, BrListVariant } from '../../components/list/list'
import { Folder, Info, Settings, ViewList } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrIcon } from '../../components/icon/icon'
import { BrList, BrListDivider, BrListItem } from '../../components/list/list'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANTS: { label: string, value: BrListVariant }[] = [
	{ label: 'Transparent', value: BrList.Variant.Transparent },
	{ label: 'Outlined', value: BrList.Variant.Outlined },
	{ label: 'Elevated', value: BrList.Variant.Elevated },
]

const SIZES: { label: string, value: BrListSize }[] = [
	{ label: 'Small', value: BrList.Size.Small },
	{ label: 'Medium', value: BrList.Size.Medium },
]

/** Demo page definition for `BrList`. */
export const listPage: DemoPage = {
	id: 'list',
	category: 'Layout',
	title: 'List',
	subtitle: 'BrList',
	icon: ViewList,
	keywords: [
		'list',
		'ul',
		'li',
		'item',
		'leading',
		'trailing',
		'subtitle',
		'divider',
		'reorder',
		'reorderable',
		'drag',
		'sort',
		'layout',
	],
	description: 'Simple unordered list container (<ul>) and list items (<li>) supporting '
		+ 'leading, primary children, subtitle, and trailing slots with optional dividers '
		+ 'and pointer/keyboard drag-and-drop reordering.',
	api: {
		importFrom: './components/list/list',
		exports: [
			'BrList',
			'BrListItem',
			'BrListDivider',
			'type BrListVariant',
			'type BrListSize',
			'type BrListSlot',
			'type BrListOptions',
			'type BrListDefaultOptions',
			'type BrListItemParts',
			'type BrListItemOptions',
			'type BrListItemDefaultOptions',
			'type BrListLabels',
			'type BrListReorderDetail',
			'type BrListReorderTrigger',
			'type BrListDividerOptions',
		],
		signatures: [
			'new BrList(options?: BrListOptions, children?: OptionalComponentChildren)',
			'new BrListItem(options?: BrListItemOptions, children?: OptionalComponentChildren)',
			'new BrListDivider(options?: BrListDividerOptions)',
		],
		extends: "BrElement<'ul'>",
		extendsPageId: 'element',
		domElement: '<ul class="br:list">',
		rootClass: 'br:list',
		stylesheet: 'src/components/list/list.scss',
	},
	example: [
		{
			title: 'List with Leading, Subtitle, and Trailing Slots',
			code: [
				"import { BrList, BrListItem } from './components/list/list'",
				"import { BrIcon } from './components/icon/icon'",
				"import { Folder, Settings } from './enums/icons.enum'",
				'',
				'const list = new BrList({',
				'\tvariant: BrList.Variant.Outlined,',
				'\tdividers: true,',
				'}, [',
				'\tnew BrListItem({',
				'\t\tleading: new BrIcon(Folder),',
				'\t\tsubtitle: \'12 files · 48.2 KB\',',
				'\t\ttrailing: \'Updated today\',',
				'\t}, [\'Documents\']),',
				'\tnew BrListItem({',
				'\t\tleading: new BrIcon(Settings),',
				'\t\tsubtitle: \'Workspace configuration\',',
				'\t\ttrailing: \'v1.3.2\',',
				'\t}, [\'Preferences\']),',
				'])',
				'',
				'document.body.append(list.element())',
			].join('\n'),
		},
		{
			title: 'Reorderable List',
			code: [
				"import { BrList, BrListItem } from './components/list/list'",
				'',
				'const list = new BrList({',
				'\tvariant: BrList.Variant.Outlined,',
				'\tdividers: true,',
				'\treorderable: true,',
				'\tonReorder: ({ from, to }) => console.log(`Moved ${from} -> ${to}`),',
				'}, [',
				'\tnew BrListItem({ reorderable: false, trailing: \'Pinned\' }, [\'Inbox\']),',
				'\tnew BrListItem({}, [\'Design review\']),',
				'\tnew BrListItem({}, [\'Ship v1.4\']),',
				'])',
				'',
				'document.body.append(list.element())',
			].join('\n'),
		},
	],
	options: [
		{ name: 'variant', type: 'OptionalStateData<BrListVariant>', description: 'Container surface preset: transparent (default), outlined, or elevated.' },
		{ name: 'size', type: 'OptionalStateData<BrListSize>', description: 'Row padding preset: small or medium (default).' },
		{ name: 'dividers', type: 'OptionalStateData<boolean>', description: 'Renders subtle hairline dividers between adjacent BrListItem rows (default false).' },
		{ name: 'interactive', type: 'OptionalStateData<boolean>', description: 'Enables hover/active feedback and keyboard activation on items (configurable on BrList or individual BrListItem).' },
		{ name: 'reorderable', type: 'OptionalStateData<boolean>', description: 'Enables pointer drag-and-drop and keyboard reordering with an auto-rendered drag handle (opt out per BrListItem with reorderable: false).' },
		{ name: 'reorderHandle', type: 'OptionalStateData<boolean>', description: 'Shows or hides the built-in drag handle icon button when reorderable is true (default true; when false, dragging starts from the item row).' },
		{ name: 'reorderTrigger', type: 'OptionalStateData<BrListReorderTrigger>', description: 'Where pointer dragging can start: handle (default) or item (anywhere on the row except interactive controls).' },
		{ name: 'onReorder', type: '(detail: BrListReorderDetail) => void', description: 'Callback fired after an item is dropped at a new reorderable index ({ from, to, item }).' },
		{ name: 'labels', type: 'OptionalStateData<BrListLabels>', description: 'Optional overrides for localized drag handle label and screen-reader announcements.' },
		{ name: 'leading', type: 'BrListSlot (BrListItem)', description: 'Optional leading slot rendered before item content.' },
		{ name: 'subtitle', type: 'BrListSlot (BrListItem)', description: 'Optional secondary text rendered below primary children.' },
		{ name: 'trailing', type: 'BrListSlot (BrListItem)', description: 'Optional trailing slot aligned to the end of the row.' },
		{ name: 'parts', type: 'BrListItemParts (BrListItem)', description: 'Optional BrElementOptions overrides for dragHandle, leading, content, title, subtitle, and trailing.' },
	],
	related: ['card', 'expander', 'file-picker-area'],
	render() {
		const variant = new State<BrListVariant>(BrList.Variant.Outlined)
		const size = new State<BrListSize>(BrList.Size.Medium)
		const dividers = new State(true)
		const interactive = new State(false)
		const reorderable = new State(false)
		const reorderHandle = new State(true)
		const dragFromItem = new State(false)
		const reorderTrigger = new State<BrListReorderTrigger>(BrList.ReorderTrigger.Handle)
		dragFromItem.subscribe(on => {
			reorderTrigger.set(on ? BrList.ReorderTrigger.Item : BrList.ReorderTrigger.Handle)
		})
		const lastReorder = new State('Drag a handle or press Space/Enter + Arrow keys to reorder.')

		const variantRadios = VARIANTS.map(v => {
			const checked = new State(v.value === BrList.Variant.Outlined)
			checked.subscribe(on => on && variant.set(v.value))
			return new BrRadioButton({
				name: 'demo-list-variant',
				value: v.value,
				checked,
			}, [v.label])
		})

		const sizeRadios = SIZES.map(s => {
			const checked = new State(s.value === BrList.Size.Medium)
			checked.subscribe(on => on && size.set(s.value))
			return new BrRadioButton({
				name: 'demo-list-size',
				value: s.value,
				checked,
			}, [s.label])
		})

		const preview = el('div', { style: { width: '100%' } }, [
			new BrList({
				variant,
				size,
				dividers,
				interactive,
				reorderable,
				reorderHandle,
				reorderTrigger,
			}, [
				new BrListItem({
					leading: new BrIcon(Folder),
					subtitle: '14 files · 2.4 MB',
					trailing: 'Today',
				}, ['Design Assets']),
				new BrListItem({
					leading: new BrIcon(Settings),
					subtitle: 'Build and deployment preferences',
					trailing: 'Active',
				}, ['Project Settings']),
				new BrListItem({
					leading: new BrIcon(Info),
					subtitle: 'Release notes and changelog',
					trailing: 'v1.3.2',
				}, ['About Biru UI']),
			]),
		])

		const explicitDividerDemo = new BrList({ variant: BrList.Variant.Elevated }, [
			new BrListItem({ subtitle: 'First group item' }, ['Alpha']),
			new BrListDivider(),
			new BrListItem({ subtitle: 'Second group item' }, ['Beta']),
		])

		const reorderableDemo = el('div', { attrs: { 'data-demo': 'stack' } }, [
			new BrList({
				variant    : BrList.Variant.Outlined,
				dividers   : true,
				reorderable: true,
				onReorder  : ({ from, to }) => {
					lastReorder.set(`Moved item from index ${from} to index ${to}.`)
				},
			}, [
				new BrListItem({
					reorderable: false,
					subtitle   : 'Pinned row (reorderable: false)',
					trailing   : 'Pinned',
				}, ['Inbox']),
				new BrListItem({
					subtitle: 'Drag handle or Space/Enter + Arrow keys',
					trailing: 'Priority 1',
				}, ['Design Assets']),
				new BrListItem({
					subtitle: 'Smooth live-swap layout feedback',
					trailing: 'Priority 2',
				}, ['Project Settings']),
				new BrListItem({
					subtitle: 'Press Escape while grabbed to cancel',
					trailing: 'Priority 3',
				}, ['Release Notes']),
			]),
			el('p', { attrs: { 'data-demo': 'note' } }, [lastReorder]),
		])

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [preview],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Options', [
						new BrSwitch({ checked: dividers }, ['Dividers']),
						new BrSwitch({ checked: interactive }, ['Interactive']),
						new BrSwitch({ checked: reorderable }, ['Reorderable']),
						new BrSwitch({ checked: reorderHandle }, ['Drag Handle']),
						new BrSwitch({ checked: dragFromItem }, ['Drag From Item']),
					]),
				],
			}),
			sectionBlock(
				'Reorderable List',
				[reorderableDemo],
				'Set reorderable: true on BrList for pointer and keyboard reordering, '
				+ 'and opt out individual rows with reorderable: false.'
			),
			sectionBlock(
				'Explicit Dividers',
				[explicitDividerDemo],
				'Insert BrListDivider anywhere inside BrList for manual section separators.'
			),
		])
	},
}
