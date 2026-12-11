import type { DemoPage } from '../types'
import type { BrListSize, BrListVariant } from '../../components/list/list'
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
		'layout',
	],
	description: 'Simple unordered list container (<ul>) and list items (<li>) supporting '
		+ 'leading, primary children, subtitle, and trailing slots with optional dividers.',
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
	],
	options: [
		{ name: 'variant', type: 'OptionalStateData<BrListVariant>', description: 'Container surface preset: transparent (default), outlined, or elevated.' },
		{ name: 'size', type: 'OptionalStateData<BrListSize>', description: 'Row padding preset: small or medium (default).' },
		{ name: 'dividers', type: 'OptionalStateData<boolean>', description: 'Renders subtle hairline dividers between adjacent BrListItem rows (default false).' },
		{ name: 'interactive', type: 'OptionalStateData<boolean>', description: 'Enables hover/active feedback and keyboard activation on items (configurable on BrList or individual BrListItem).' },
		{ name: 'leading', type: 'BrListSlot (BrListItem)', description: 'Optional leading slot rendered before item content.' },
		{ name: 'subtitle', type: 'BrListSlot (BrListItem)', description: 'Optional secondary text rendered below primary children.' },
		{ name: 'trailing', type: 'BrListSlot (BrListItem)', description: 'Optional trailing slot aligned to the end of the row.' },
		{ name: 'parts', type: 'BrListItemParts (BrListItem)', description: 'Optional BrElementOptions overrides for leading, content, title, subtitle, and trailing.' },
	],
	related: ['card', 'expander', 'file-picker-area'],
	render() {
		const variant = new State<BrListVariant>(BrList.Variant.Outlined)
		const size = new State<BrListSize>(BrList.Size.Medium)
		const dividers = new State(true)
		const interactive = new State(false)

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
			new BrList({ variant, size, dividers, interactive }, [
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

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [preview],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Options', [
						new BrSwitch({ checked: dividers }, ['Dividers']),
						new BrSwitch({ checked: interactive }, ['Interactive']),
					]),
				],
			}),
			sectionBlock(
				'Explicit Dividers',
				[explicitDividerDemo],
				'Insert BrListDivider anywhere inside BrList for manual section separators.'
			),
		])
	},
}
