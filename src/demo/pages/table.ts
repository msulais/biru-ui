import type { DemoPage } from '../types'
import type {
	BrTableColumn,
	BrTableRowKey,
	BrTableSelectionMode,
	BrTableSize,
	BrTableSort,
} from '../../components/table/table'
import { CheckCircle, Cancel, Table } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { BrTable } from '../../components/table/table'
import { controlField, el, playground, sectionBlock } from '../helpers'

type Member = {
	id      : number
	name    : string
	role    : string
	team    : string
	score   : number
	active  : boolean
	joined  : string
}

const SAMPLE_MEMBERS: Member[] = [
	{ id: 1, name: 'Ayu Lestari', role: 'Design Lead', team: 'Core UI', score: 94, active: true, joined: '2024-03-12' },
	{ id: 2, name: 'Budi Santoso', role: 'Staff Engineer', team: 'Platform', score: 88, active: true, joined: '2023-11-04' },
	{ id: 3, name: 'Citra Dewi', role: 'Frontend Engineer', team: 'Core UI', score: 97, active: true, joined: '2025-01-19' },
	{ id: 4, name: 'Dimas Pratama', role: 'QA Engineer', team: 'Quality', score: 82, active: false, joined: '2024-07-28' },
	{ id: 5, name: 'Eka Wijaya', role: 'Product Manager', team: 'Growth', score: 91, active: true, joined: '2024-02-05' },
]

const SIZES: { label: string; value: BrTableSize }[] = [
	{ label: 'Small', value: BrTable.Size.Small },
	{ label: 'Medium', value: BrTable.Size.Medium },
]

const SELECTION_MODES: { label: string; value: BrTableSelectionMode | false }[] = [
	{ label: 'None', value: false },
	{ label: 'Single', value: BrTable.SelectionMode.Single },
	{ label: 'Multiple', value: BrTable.SelectionMode.Multiple },
]

/** Demo page definition for `BrTable`. */
export const tablePage: DemoPage = {
	id         : 'table',
	category   : 'Layout',
	title      : 'Table',
	subtitle   : 'BrTable',
	icon       : Table,
	keywords   : [
		'table',
		'data table',
		'grid',
		'resizable',
		'sortable',
		'reorderable',
		'hideable',
		'selectable',
		'columns',
		'BrTable',
	],
	description: 'Typed data table supporting opt-in column resizing, column reordering, '
		+ 'column visibility toggling, sorting, row selection, sticky headers, and print styling.',
	api: {
		importFrom: './components/table/table',
		exports   : [
			'BrTable',
			'calculateTableColumnWidth',
			'type BrTableAlign',
			'type BrTableColumn',
			'type BrTableDefaultOptions',
			'type BrTableLabels',
			'type BrTableOptions',
			'type BrTableParts',
			'type BrTableRowKey',
			'type BrTableSelectionMode',
			'type BrTableSize',
			'type BrTableSort',
			'type BrTableSortDirection',
		],
		signatures: [
			'new BrTable<T>(options: BrTableOptions<T>)',
			'new BrTable.Default(defaults: BrTableDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends      : "BrElement<'div'>",
		extendsPageId: 'element',
		domElement   : '<div class="br:table"> > <table>',
		rootClass    : 'br:table',
		stylesheet   : 'src/components/table/table.scss',
	},
	example: [
		{
			title: 'Typed Data Table with Sorting & Resizable Columns',
			code : [
				"import { BrTable } from './components/table/table'",
				"import { State } from './utils/state'",
				'',
				'type User = { id: number; name: string; role: string; score: number }',
				'',
				'const users = new State<User[]>([',
				"\t{ id: 1, name: 'Ayu', role: 'Designer', score: 94 },",
				"\t{ id: 2, name: 'Budi', role: 'Engineer', score: 88 },",
				'])',
				'',
				'const table = new BrTable<User>({',
				'\tresizable: true,',
				'\treorderable: true,',
				'\thideable: true,',
				'\trowKey: (row) => row.id,',
				'\tdata: users,',
				'\tcolumns: [',
				"\t\t{ id: 'name', label: 'Name', field: 'name', width: 180, sortable: true },",
				"\t\t{ id: 'role', label: 'Role', field: 'role', width: 160, sortable: true },",
				"\t\t{ id: 'score', label: 'Score', field: 'score', width: 100, align: 'end', sortable: true },",
				'\t],',
				'})',
			].join('\n'),
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options     : [
		{
			name       : 'columns',
			type       : 'OptionalStateData<readonly BrTableColumn<T>[]>',
			description: 'Column definitions describing id, label, field/cell renderer, width constraints, alignment, and sorting.',
		},
		{
			name       : 'data',
			type       : 'OptionalStateData<readonly T[]>',
			description: 'Typed array of row objects rendered by the table.',
		},
		{
			name        : 'resizable',
			type        : 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description : 'Enables fixed table layout, pointer/keyboard drag handles, double-click auto-fit, and width dialogs.',
		},
		{
			name        : 'enableResizableToggle',
			type        : 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description : 'Shows a "Wrap text" toggle in the header options menu to switch between resizable (fixed) and wrapping (auto) layouts when the menu is enabled.',
		},
		{
			name        : 'reorderable',
			type        : 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description : 'Adds column reorder dialog (drag-and-drop plus Up/Down controls) to the header options menu.',
		},
		{
			name        : 'hideable',
			type        : 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description : 'Adds per-column visibility checkboxes to the header options menu.',
		},
		{
			name       : 'columnOrder / hiddenColumnIds',
			type       : 'OptionalStateData<readonly string[]>',
			description: 'Controlled or two-way `State` arrays for persisting and syncing column display order and hidden columns.',
		},
		{
			name        : 'selectable / isRowSelectable',
			type        : "OptionalStateData<'single' | 'multiple' | false> / (row: T, index: number) => boolean",
			defaultValue: 'false',
			description : 'Enables single (radio) or multiple (checkbox + select-all) row selection, with optional per-row selectability filtering.',
		},
		{
			name       : 'sort / manualSort',
			type       : 'OptionalStateData<BrTableSort | null> / OptionalStateData<boolean>',
			description: 'Controlled or reactive sort state; set `manualSort: true` for server-side sorting.',
		},
		{
			name        : 'size',
			type        : "OptionalStateData<'small' | 'medium'>",
			defaultValue: "'medium'",
			description : 'Controls cell padding density while preserving 14px minimum text size.',
		},
		{
			name        : 'stickyHeader / striped / bordered / hoverable',
			type        : 'OptionalStateData<boolean>',
			description : 'Visual and layout modifiers synchronized to `br:*` attributes.',
		},
		{
			name       : 'labels',
			type       : 'OptionalStateData<BrTableLabels>',
			description: 'Localizable strings for built-in column menus, dialogs, and ARIA controls.',
		},
	],
	related: ['card', 'menu', 'dialog', 'checkbox'],
	render : () => {
		const resizable = new State(true)
		const enableResizableToggle = new State(true)
		const reorderable = new State(true)
		const hideable = new State(true)
		const striped = new State(false)
		const bordered = new State(false)
		const stickyHeader = new State(true)
		const size = new State<BrTableSize>(BrTable.Size.Medium)
		const selectable = new State<BrTableSelectionMode | false>(BrTable.SelectionMode.Multiple)
		const selectedKeys = new State<readonly BrTableRowKey[]>([1])
		const columnOrder = new State<readonly string[]>([
			'name',
			'role',
			'team',
			'score',
			'active',
			'joined',
		])
		const hiddenColumnIds = new State<readonly string[]>([])
		const sort = new State<BrTableSort | null>(null)
		const data = new State<readonly Member[]>(SAMPLE_MEMBERS)
		const statusText = new State('Selected: [1] · Sort: none · Printable: 5/6 cols')

		const columns: BrTableColumn<Member>[] = [
			{
				id      : 'name',
				label   : 'Name',
				field   : 'name',
				width   : 180,
				minWidth: 100,
				sortable: true,
				hideable: false,
				tooltip : (row) => `${row.name} — ${row.role}`,
			},
			{
				id      : 'role',
				label   : 'Role',
				field   : 'role',
				width   : 160,
				sortable: true,
			},
			{
				id      : 'team',
				label   : 'Team',
				field   : 'team',
				width   : 120,
				sortable: true,
			},
			{
				id      : 'score',
				label   : 'Score',
				field   : 'score',
				width   : 96,
				align   : BrTable.Align.End,
				sortable: true,
			},
			{
				id      : 'active',
				label   : 'Active',
				width   : 96,
				align   : BrTable.Align.Center,
				sortable: (a, b) => Number(a.active) - Number(b.active),
				cell    : (row) => new BrIcon(row.active ? CheckCircle : Cancel),
			},
			{
				id       : 'joined',
				label    : 'Joined',
				field    : 'joined',
				width    : 120,
				sortable : true,
				printable: false,
			},
		]

		let table!: BrTable<Member>
		const updateStatus = () => {
			const keys = selectedKeys.value.join(', ')
			const s = sort.value
			const sortDesc = s ? `${s.columnId} (${s.direction})` : 'none'
			const printableCount = table.printableColumnIds.length
			const visibleCount = table.visibleColumnIds.length
			statusText.set(
				`Selected: [${keys}] · Sort: ${sortDesc} · Printable: ${printableCount}/${visibleCount} cols`
			)
		}

		table = new BrTable<Member>({
			columns,
			data,
			rowKey                  : (row) => row.id,
			isRowSelectable         : (row) => row.active,
			resizable,
			enableResizableToggle,
			reorderable,
			hideable,
			columnOrder,
			hiddenColumnIds,
			selectable,
			selectedKeys,
			sort,
			size,
			stickyHeader,
			striped,
			bordered,
			style                   : { maxHeight: '22rem' },
			onSelectionChange       : () => updateStatus(),
			onSortChange            : () => updateStatus(),
			onColumnOrderChange     : () => updateStatus(),
			onColumnVisibilityChange: () => updateStatus(),
		})

		return el('div', { className: 'demo-stack' }, [
			playground({
				preview: [table],
				status : [
					new BrElement('span', {}, [statusText]),
					new BrButton(
						{
							size   : BrButton.Size.Small,
							variant: [BrButton.Variant.Tonal],
							events : { click: () => table.resetColumns() },
						},
						['Reset columns']
					),
				],
				controls: [
					controlField('Size', SIZES.map((s) => (
						new BrRadioButton({
							name   : 'table-demo-size',
							value  : s.value,
							checked: size.value === s.value,
							events : { change: () => size.set(s.value) },
						}, [s.label])
					))),
					controlField('Selection', SELECTION_MODES.map((m) => (
						new BrRadioButton({
							name   : 'table-demo-selection',
							value  : String(m.value),
							checked: selectable.value === m.value,
							events : { change: () => selectable.set(m.value) },
						}, [m.label])
					))),
					controlField('Features', [
						new BrSwitch({ checked: resizable }, ['Resizable']),
						new BrSwitch({ checked: enableResizableToggle }, ['Resizable toggle']),
						new BrSwitch({ checked: reorderable }, ['Reorderable']),
						new BrSwitch({ checked: hideable }, ['Hideable']),
					]),
					controlField('Appearance', [
						new BrSwitch({ checked: stickyHeader }, ['Sticky header']),
						new BrSwitch({ checked: striped }, ['Striped']),
						new BrSwitch({ checked: bordered }, ['Bordered']),
					]),
				],
			}),
			sectionBlock('Empty State', [
				new BrTable<Member>({
					columns: columns.slice(0, 3),
					data   : [],
					empty  : ['No team members match the current filter.'],
				}),
			]),
		])
	},
}
