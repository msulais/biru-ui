import type { DemoPage } from '../types'
import type {
	BrTableColorVariant,
	BrTableColumn,
	BrTableRowKey,
	BrTableSelectionMode,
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

const SELECTION_MODES: { label: string; value: BrTableSelectionMode | false }[] = [
	{ label: 'None', value: false },
	{ label: 'Single', value: BrTable.SelectionMode.Single },
	{ label: 'Multiple', value: BrTable.SelectionMode.Multiple },
]

const COLOR_VARIANTS: { label: string; value: BrTableColorVariant }[] = [
	{ label: 'Tonal', value: BrTable.ColorVariant.Tonal },
	{ label: 'Filled', value: BrTable.ColorVariant.Filled },
]

type AuditEntry = {
	id    : number
	check : string
	score : number
	status: 'correct' | 'doubtful' | 'error' | 'reviewed'
	note  : string
}

const AUDIT_ENTRIES: AuditEntry[] = [
	{ id: 1, check: 'Schema validation', score: 100, status: 'correct', note: 'All fields verified' },
	{ id: 2, check: 'Latency budget', score: 74, status: 'doubtful', note: 'Close to 200ms threshold' },
	{ id: 3, check: 'Auth signature', score: 12, status: 'error', note: 'Token expired in staging' },
	{ id: 4, check: 'Accessibility audit', score: 96, status: 'reviewed', note: 'Signed off by QA' },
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
		'cellColor',
		'rowColor',
		'BrTable',
	],
	description: 'Typed data table supporting opt-in column resizing, column reordering, '
		+ 'column visibility toggling, sorting, row selection, cell and row background '
		+ 'colors, and sticky headers.',
	api: {
		importFrom: './components/table/table',
		exports   : [
			'BrTable',
			'calculateTableColumnWidth',
			'type BrTableAlign',
			'type BrTableColorRef',
			'type BrTableColorVariant',
			'type BrTableColumn',
			'type BrTableDefaultOptions',
			'type BrTableLabels',
			'type BrTableOptions',
			'type BrTableParts',
			'type BrTableRowKey',
			'type BrTableSelectionMode',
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
		{
			title: 'Cell & Row Background Colors',
			code : [
				"import { BrTable } from './components/table/table'",
				'',
				'type Check = { id: number; name: string; status: string; score: number }',
				'',
				'const table = new BrTable<Check>({',
				"\trowColor: (row) => (row.score < 20 ? '#dc2626' : undefined),",
				'\tdata: rows,',
				'\tcolumns: [',
				"\t\t{ id: 'name', label: 'Check', field: 'name' },",
				'\t\t{',
				"\t\t\tid: 'status',",
				"\t\t\tlabel: 'Status',",
				"\t\t\tfield: 'status',",
				'\t\t\tcellColor: (row) => {',
				"\t\t\t\tif (row.status === 'correct') { return '#15803d' }",
				"\t\t\t\tif (row.status === 'doubtful') { return '#eab308' }",
				"\t\t\t\tif (row.status === 'error') { return { color: '#dc2626', variant: BrTable.ColorVariant.Filled } }",
				"\t\t\t\treturn '#7c3aed'",
				'\t\t\t},',
				'\t\t},',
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
			description : 'Adds column reorder dialog (drag-and-drop and keyboard reordering) to the header options menu.',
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
			name        : 'stickyHeader / striped / bordered / hoverable',
			type        : 'OptionalStateData<boolean>',
			description : 'Visual and layout modifiers synchronized to `br:*` attributes.',
		},
		{
			name        : 'colorVariant',
			type        : "OptionalStateData<'tonal' | 'filled'>",
			defaultValue: "'tonal'",
			description : 'Default visual style for colored cells and rows (`tonal` soft tint with readable text, or `filled` exact background with auto-contrasted black/white ink).',
		},
		{
			name       : 'rowColor',
			type       : '(row: T, index: number) => BrTableColorRef | null | undefined',
			description: 'Resolves a CSS color (`#hex`, `rgb(...)`, `hsl(...)`, or `RgbColor`) or `{ color, variant }` for an entire `<tr>`. Cells with `column.cellColor` cleanly override the row color.',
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
		const statusText = new State('Selected: [1] · Sort: none · Visible: 6 cols')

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
				id      : 'joined',
				label   : 'Joined',
				field   : 'joined',
				width   : 120,
				sortable: true,
			},
		]

		let table!: BrTable<Member>
		const updateStatus = () => {
			const keys = selectedKeys.value.join(', ')
			const s = sort.value
			const sortDesc = s ? `${s.columnId} (${s.direction})` : 'none'
			const visibleCount = table.visibleColumnIds.length
			statusText.set(
				`Selected: [${keys}] · Sort: ${sortDesc} · Visible: ${visibleCount} cols`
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
			sectionBlock('Cell & Row Colors', (() => {
				const colorVariant = new State<BrTableColorVariant>(BrTable.ColorVariant.Tonal)
				const highlightRow = new State(true)
				const auditRows = new State<readonly AuditEntry[]>(AUDIT_ENTRIES)

				const colorTable = new BrTable<AuditEntry>({
					colorVariant,
					bordered: true,
					rowKey  : (row) => row.id,
					rowColor: (row) => {
						if (highlightRow.value && row.status === 'error') {
							return '#dc2626'
						}

						return undefined
					},
					data   : auditRows,
					columns: [
						{ id: 'check', label: 'Check', field: 'check' },
						{
							id       : 'score',
							label    : 'Score',
							field    : 'score',
							align    : BrTable.Align.End,
							cellColor: (row) => {
								if (row.score >= 90) {
									return '#15803d'
								}
								if (row.score >= 60) {
									return '#eab308'
								}

								return {
									color  : '#dc2626',
									variant: BrTable.ColorVariant.Filled,
								}
							},
						},
						{
							id       : 'status',
							label    : 'Status',
							field    : 'status',
							cellColor: (row) => {
								if (row.status === 'correct') {
									return '#15803d'
								}
								if (row.status === 'doubtful') {
									return '#ffff00'
								}
								if (row.status === 'error') {
									return '#dc2626'
								}

								return '#7c3aed'
							},
						},
						{ id: 'note', label: 'Notes', field: 'note' },
					],
				})

				const unsub = highlightRow.subscribe(() => {
					auditRows.set([...AUDIT_ENTRIES])
				})
				State.onCleanup(unsub)

				return [
					playground({
						preview : [colorTable],
						controls: [
							controlField('Color variant', COLOR_VARIANTS.map((v) => (
								new BrRadioButton({
									name   : 'table-demo-color-variant',
									value  : v.value,
									checked: colorVariant.value === v.value,
									events : { change: () => colorVariant.set(v.value) },
								}, [v.label])
							))),
							controlField('Row highlight', [
								new BrSwitch({ checked: highlightRow }, ['Highlight error row']),
							]),
						],
					}),
				]
			})()),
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
