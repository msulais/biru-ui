import type { DemoPage } from '../types'
import type { BrTreeSelectionMode, BrTreeSize, BrTreeVariant } from '../../components/tree/tree'
import { AccountTree, Description, Folder, FolderOpen, MoreHoriz } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrIcon } from '../../components/icon/icon'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { BrTree, BrTreeItem } from '../../components/tree/tree'
import { controlField, el, playground } from '../helpers'

const VARIANTS: { label: string, value: BrTreeVariant }[] = [
	{ label: 'Transparent', value: BrTree.Variant.Transparent },
	{ label: 'Outlined', value: BrTree.Variant.Outlined },
	{ label: 'Tonal', value: BrTree.Variant.Tonal },
]

const SIZES: { label: string, value: BrTreeSize }[] = [
	{ label: 'Medium', value: BrTree.Size.Medium },
	{ label: 'Small', value: BrTree.Size.Small },
]

const SELECTION_MODES: { label: string, value: BrTreeSelectionMode }[] = [
	{ label: 'None', value: BrTree.SelectionMode.None },
	{ label: 'Single', value: BrTree.SelectionMode.Single },
	{ label: 'Multiple', value: BrTree.SelectionMode.Multiple },
]

/** Demo page definition for `BrTree` and `BrTreeItem`. */
export const treePage: DemoPage = {
	id: 'tree',
	category: 'Layout',
	title: 'Tree',
	subtitle: 'BrTree, BrTreeItem',
	icon: AccountTree ?? Folder,
	keywords: [
		'tree',
		'treeview',
		'hierarchy',
		'nested',
		'folder',
		'checkbox',
		'lazy',
		'reorder',
		'drag',
		'layout',
	],
	description: 'Hierarchical tree view with declarative BrTreeItem nesting, optional indent '
		+ 'guide lines, single or cascading checkbox multiple selection, lazy child loading, '
		+ 'drag-and-drop & keyboard reordering, and WAI-ARIA keyboard navigation.',
	api: {
		importFrom: './components/tree/tree',
		exports: [
			'BrTree',
			'BrTreeItem',
			'type BrTreeVariant',
			'type BrTreeSize',
			'type BrTreeSelectionMode',
			'type BrTreeReorderTrigger',
			'type BrTreeDropPosition',
			'type BrTreeSlot',
			'type BrTreeLabels',
			'type BrTreeReorderDetail',
			'type BrTreeOptions',
			'type BrTreeDefaultOptions',
			'type BrTreeItemParts',
			'type BrTreeItemOptions',
			'type BrTreeItemDefaultOptions',
		],
		signatures: [
			'new BrTree(options?: BrTreeOptions, children?: OptionalComponentChildren)',
			'new BrTreeItem(options?: BrTreeItemOptions, children?: OptionalComponentChildren)',
			'new BrTree.Default(defaults: BrTreeDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
			'new BrTreeItem.Default(defaults: BrTreeItemDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'ul'>",
		extendsPageId: 'element',
		domElement: '<ul class="br:tree" role="tree">',
		rootClass: 'br:tree',
		stylesheet: 'src/components/tree/tree.scss',
	},
	example: [
		{
			title: 'Declarative Tree with Checkboxes & Lines',
			code: [
				"import { BrTree, BrTreeItem, BrIcon, Icons, State } from 'biru-ui'",
				'',
				'const selected = new State<string[]>([])',
				'const tree = new BrTree({',
				"\tariaLabel: 'Project files',",
				'\tvariant: BrTree.Variant.Outlined,',
				'\tlines: true,',
				'\tselectionMode: BrTree.SelectionMode.Multiple,',
				'\tselected,',
				'}, [',
				"\tnew BrTreeItem({ id: 'src', label: 'src', leading: new BrIcon(Icons.Folder), expanded: true }, [",
				"\t\tnew BrTreeItem({ id: 'index', label: 'index.ts', leading: new BrIcon(Icons.Description) }),",
				"\t\tnew BrTreeItem({ id: 'app', label: 'app.ts', leading: new BrIcon(Icons.Description) }),",
				'\t]),',
				"\tnew BrTreeItem({ id: 'readme', label: 'README.md', leading: new BrIcon(Icons.Description) }),",
				'])',
			].join('\n'),
		},
	],
	options: [
		{ name: 'variant', type: 'OptionalStateData<BrTreeVariant>', description: 'Item row style: transparent, outlined, or tonal.' },
		{ name: 'size', type: 'OptionalStateData<BrTreeSize>', description: 'Spacing density: medium or small.' },
		{ name: 'lines', type: 'OptionalStateData<boolean>', description: 'Show vertical indent guide lines.' },
		{ name: 'wrapText', type: 'OptionalStateData<boolean>', description: 'Wrap overflowing label and subtitle text instead of truncating with ellipsis (default: true).' },
		{ name: 'selectionMode', type: 'OptionalStateData<BrTreeSelectionMode>', description: 'Selection behavior: none, single, or multiple (checkbox).' },
		{ name: 'selected', type: 'OptionalStateData<readonly string[]>', description: 'Two-way reactive list of selected item IDs.' },
		{ name: 'expanded', type: 'OptionalStateData<readonly string[]>', description: 'Two-way reactive list of expanded item IDs.' },
		{ name: 'cascadeSelection', type: 'OptionalStateData<boolean>', description: 'Cascade parent-child checkboxes and show indeterminate state.' },
		{ name: 'hideCheckboxes', type: 'OptionalStateData<boolean>', description: 'Hide checkboxes in multiple selection mode.' },
		{ name: 'reorderable', type: 'OptionalStateData<boolean>', description: 'Enable pointer and keyboard drag-and-drop reordering.' },
		{ name: 'reorderHandle', type: 'OptionalStateData<boolean>', description: 'Show drag handle button on each reorderable item.' },
		{ name: 'reorderTrigger', type: 'OptionalStateData<BrTreeReorderTrigger>', description: 'Drag initiation target: handle or item.' },
		{ name: 'onReorder', type: '(detail: BrTreeReorderDetail) => void', description: 'Callback fired after an item is moved.' },
		{ name: 'onItemSelect', type: '(item: BrTreeItem, selected: boolean) => void', description: 'Callback fired when an item is selected or deselected.' },
		{ name: 'onItemToggle', type: '(item: BrTreeItem, expanded: boolean) => void', description: 'Callback fired when a branch is expanded or collapsed.' },
	],
	render: () => {
		const variant = new State<BrTreeVariant>(BrTree.Variant.Outlined)
		const size = new State<BrTreeSize>(BrTree.Size.Medium)
		const lines = new State(true)
		const wrapText = new State(true)
		const selectionMode = new State<BrTreeSelectionMode>(BrTree.SelectionMode.Multiple)
		const cascadeSelection = new State(true)
		const hideCheckboxes = new State(false)
		const reorderable = new State(false)
		const selected = new State<string[]>([])
		const expanded = new State<string[]>(['src'])

		const tree = new BrTree(
			{
				ariaLabel: 'Project explorer',
				variant,
				size,
				lines,
				wrapText,
				selectionMode,
				cascadeSelection,
				hideCheckboxes,
				reorderable,
				selected,
				expanded,
			},
			[
				new BrTreeItem(
					{
						id: 'src',
						label: 'src',
						subtitle: 'Source files',
						leading: new BrIcon(FolderOpen),
						trailing: [
							el('span', {}, ['3']),
							new BrButton({
								size: BrButton.Size.Small,
								variant: [BrButton.Variant.Icon],
								attributes: { 'aria-label': 'Folder actions' },
								events: { click: () => {} },
							}, [new BrIcon(MoreHoriz)]),
						],
						expanded: true,
					},
					[
						new BrTreeItem(
							{
								id: 'components',
								label: 'components',
								leading: new BrIcon(Folder),
							},
							[
								new BrTreeItem({
									id: 'button-ts',
									label: 'button.ts',
									leading: new BrIcon(Description),
								}),
								new BrTreeItem({
									id: 'tree-ts',
									label: 'tree.ts',
									leading: new BrIcon(Description),
								}),
							]
						),
								new BrTreeItem({
									id: 'index-ts',
									label: 'index.ts',
									leading: new BrIcon(Description),
									trailing: '12 KB',
								}),
					]
				),
				new BrTreeItem({
					id: 'lazy-api',
					label: 'remote-assets (lazy)',
					leading: new BrIcon(Folder),
					hasChildren: true,
					onLoad: async (item) => {
						await new Promise((r) => setTimeout(r, 600))
						const group = item.ensureGroupElement()
						group.appendChild(
							new BrTreeItem({
								id: 'lazy-logo',
								label: 'logo.svg',
								leading: new BrIcon(Description),
							}).element()
						)
						group.appendChild(
							new BrTreeItem({
								id: 'lazy-banner',
								label: 'banner.png',
								leading: new BrIcon(Description),
							}).element()
						)
					},
				}),
				new BrTreeItem({
					id: 'readme-md',
					label: 'README.md',
					leading: new BrIcon(Description),
				}),
			]
		)

		const controls = [
			controlField('Variant', VARIANTS.map((v) =>
				new BrRadioButton({
					name: 'tree-variant',
					value: v.value,
					checked: State.computed(() => variant.value === v.value),
					events: { change: () => variant.set(v.value) },
				}, [v.label])
			)),
			controlField('Size', SIZES.map((s) =>
				new BrRadioButton({
					name: 'tree-size',
					value: s.value,
					checked: State.computed(() => size.value === s.value),
					events: { change: () => size.set(s.value) },
				}, [s.label])
			)),
			controlField('Selection mode', SELECTION_MODES.map((m) =>
				new BrRadioButton({
					name: 'tree-selection',
					value: m.value,
					checked: State.computed(() => selectionMode.value === m.value),
					events: { change: () => selectionMode.set(m.value) },
				}, [m.label])
			)),
			controlField('Options', [
				new BrSwitch({ checked: lines }, ['Indent guide lines']),
				new BrSwitch({ checked: wrapText }, ['Wrap text']),
				new BrSwitch({ checked: cascadeSelection }, ['Cascade checkboxes']),
				new BrSwitch({ checked: hideCheckboxes }, ['Hide checkboxes']),
				new BrSwitch({ checked: reorderable }, ['Reorderable']),
			]),
			controlField('Actions', [
				new BrButton({
					size: BrButton.Size.Small,
					variant: [BrButton.Variant.Outlined],
					events: { click: () => tree.expandAll() },
				}, ['Expand all']),
				new BrButton({
					size: BrButton.Size.Small,
					variant: [BrButton.Variant.Outlined],
					events: { click: () => tree.collapseAll() },
				}, ['Collapse all']),
				new BrButton({
					size: BrButton.Size.Small,
					variant: [BrButton.Variant.Outlined],
					events: { click: () => tree.clearSelection() },
				}, ['Clear selection']),
			]),
		]

		const preview = el('div', { style: { width: '100%', 'max-width': '28rem' } }, [
			tree,
			el('div', {
				style: {
					'margin-top': '0.75rem',
					'font-size': 'var(--br-config-font-size-xs)',
					color: 'rgba(var(--br-config-color-on-surface), 0.68)',
				},
			}, [
				State.computed(() => `Selected: ${selected.value.length > 0 ? selected.value.join(', ') : 'none'}`),
			]),
		])

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [preview],
				controls,
			}),
		])
	},
}
