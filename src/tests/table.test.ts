import { beforeEach, describe, expect, it, vi } from "vitest"
import type {
	BrTableColorVariant,
	BrTableColumn,
	BrTableRowKey,
	BrTableSort,
} from "../components/table/table"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { BrConfig } from "../components/config/config"
import { BrElement } from "../components/element/element"
import { BrTable, calculateTableColumnWidth } from "../components/table/table"
import { css as tableCss } from "../components/table/table.css"

type Person = {
	id    : number
	name  : string
	age   : number
	active: boolean
}

const SAMPLE_DATA: Person[] = [
	{ id: 1, name: 'Charlie', age: 32, active: true },
	{ id: 2, name: 'Alice', age: 25, active: false },
	{ id: 3, name: 'Bob', age: 40, active: true },
]

function findAll(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement[] {
	const results: MockElement[] = []
	const visit = (node: MockElement) => {
		if (predicate(node)) {
			results.push(node)
		}

		for (const child of node.children) {
			if (child instanceof MockElement) {
				visit(child)
			}
		}
	}

	visit(root)
	return results
}

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	return findAll(root, predicate)[0]
}

describe("BrTable", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders typed rows, columns, alignment, tooltips, and caption", () => {
		const columns: BrTableColumn<Person>[] = [
			{
				id     : 'name',
				label  : 'Name',
				field  : 'name',
				tooltip: (row) => `User: ${row.name}`,
			},
			{
				id   : 'age',
				label: 'Age',
				field: 'age',
				align: BrTable.Align.End,
			},
			{
				id   : 'status',
				label: 'Status',
				cell : (row) => new BrElement('span', {}, [row.active ? 'Active' : 'Inactive']),
			},
		]

		const table = new BrTable<Person>({
			columns,
			data     : SAMPLE_DATA,
			caption  : 'Team Directory',
			ariaLabel: 'Team members',
			striped  : true,
			bordered : true,
		})

		const root = table.element() as unknown as MockElement
		expect(root.classList.contains(BrTable.Classes.Table)).toBe(true)
		expect(root.getAttribute(BrTable.Attributes.Resizable)).toBe('false')
		expect(root.getAttribute('br:size')).toBeNull()
		expect(root.getAttribute(BrTable.Attributes.Striped)).toBe('true')
		expect(root.getAttribute(BrTable.Attributes.Bordered)).toBe('true')

		const tableEl = findFirst(root, (e) => e.tagName === 'TABLE')!
		expect(tableEl.getAttribute('aria-label')).toBe('Team members')

		const captionEl = findFirst(root, (e) => e.tagName === 'CAPTION')!
		expect(captionEl.textContent).toBe('Team Directory')

		// Not resizable: no colgroup, no resize handles, no filler column, no options column
		expect(findFirst(root, (e) => e.tagName === 'COLGROUP')).toBeUndefined()
		expect(findAll(root, (e) => e.getAttribute('role') === 'separator')).toHaveLength(0)
		expect(findAll(root, (e) => e.getAttribute('br:options') !== null)).toHaveLength(0)

		const ths = findAll(root, (e) => e.tagName === 'TH')
		expect(ths.map((th) => th.textContent)).toEqual(['Name', 'Age', 'Status'])
		expect(ths[1]!.getAttribute('br:align')).toBe('end')

		const tbody = findFirst(root, (e) => e.tagName === 'TBODY')!
		const rows = tbody.children.filter((c) => c instanceof MockElement) as MockElement[]
		expect(rows).toHaveLength(3)
		const firstRowCells = rows[0]!.children.filter(
			(c) => c instanceof MockElement
		) as MockElement[]
		expect(firstRowCells[0]!.textContent).toBe('Charlie')
		expect(firstRowCells[0]!.getAttribute('title')).toBeNull()
		expect(firstRowCells[1]!.textContent).toBe('32')
		expect(firstRowCells[2]!.textContent).toBe('Active')

		table.remove()
	})

	it("renders cell tooltips using BrTooltip instead of native title attributes", () => {
		vi.useFakeTimers()
		try {
			const table = new BrTable<Person>({
				columns: [
					{
						id     : 'name',
						label  : 'Name',
						field  : 'name',
						tooltip: (row) => `User: ${row.name}`,
					},
					{ id: 'age', label: 'Age', field: 'age' },
				],
				data: SAMPLE_DATA,
			})
			const config = new BrConfig({}, [table])
			const configEl = config.element() as unknown as MockElement
			document.body.append(configEl as unknown as Node)

			const root = table.element() as unknown as MockElement
			const tbody = findFirst(root, (e) => e.tagName === 'TBODY')!
			const firstRow = tbody.children[0] as MockElement
			const firstCell = findFirst(firstRow, (e) => e.tagName === 'TD')!
			expect(firstCell.getAttribute('title')).toBeNull()

			document.dispatchEvent({
				type         : 'pointerover',
				pointerType  : 'mouse',
				clientX      : 40,
				clientY      : 40,
				target       : firstCell,
				relatedTarget: null,
			} as unknown as Event)
			vi.advanceTimersByTime(500)

			const tooltipEl = findFirst(configEl, (e) => e.getAttribute('role') === 'tooltip')
			expect(tooltipEl).toBeDefined()
			expect(tooltipEl!.textContent).toBe('User: Charlie')

			config.remove()
		}
		finally {
			vi.useRealTimers()
		}
	})

	it("renders empty fallback when data is empty", () => {
		const table = new BrTable<Person>({
			columns: [{ id: 'name', label: 'Name', field: 'name' }],
			data   : [],
			empty  : ['Nothing here'],
		})

		const root = table.element() as unknown as MockElement
		const emptyCell = findFirst(
			root,
			(e) => e.getAttribute('br:empty') !== null && e.tagName === 'TD'
		)!
		expect(emptyCell.textContent).toBe('Nothing here')
		table.remove()
	})

	it("supports primitive and custom column sorting and manualSort", () => {
		const sortState = new State<BrTableSort | null>(null)
		const onSortChange = vi.fn()
		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', sortable: true },
				{ id: 'age', label: 'Age', field: 'age', sortable: true },
				{
					id      : 'active',
					label   : 'Active',
					sortable: (a, b) => Number(a.active) - Number(b.active),
					cell    : (row) => (row.active ? 'Y' : 'N'),
				},
			],
			data        : SAMPLE_DATA,
			sort        : sortState,
			onSortChange,
		})

		const root = table.element() as unknown as MockElement
		const getNames = () => {
			const tbody = findFirst(root, (e) => e.tagName === 'TBODY')!
			return (tbody.children as MockElement[]).map((tr) => (tr.children[0] as MockElement).textContent)
		}

		expect(getNames()).toEqual(['Charlie', 'Alice', 'Bob'])

		// Click Name sort trigger -> asc
		const nameBtn = findAll(root, (e) => e.getAttribute('br:sort-trigger') !== null)[0]!
		nameBtn.dispatchEvent({ type: 'click' })
		expect(sortState.value).toEqual({ columnId: 'name', direction: 'asc' })
		expect(getNames()).toEqual(['Alice', 'Bob', 'Charlie'])
		expect(onSortChange).toHaveBeenLastCalledWith({ columnId: 'name', direction: 'asc' })

		// Click again -> desc
		findAll(root, (e) => e.getAttribute('br:sort-trigger') !== null)[0]!.dispatchEvent({ type: 'click' })
		expect(sortState.value).toEqual({ columnId: 'name', direction: 'desc' })
		expect(getNames()).toEqual(['Charlie', 'Bob', 'Alice'])

		// Click third time -> unsorted
		findAll(root, (e) => e.getAttribute('br:sort-trigger') !== null)[0]!.dispatchEvent({ type: 'click' })
		expect(sortState.value).toBeNull()
		expect(getNames()).toEqual(['Charlie', 'Alice', 'Bob'])

		// Custom comparator on active column -> asc (false before true)
		findAll(root, (e) => e.getAttribute('br:sort-trigger') !== null)[2]!.dispatchEvent({ type: 'click' })
		expect(getNames()).toEqual(['Alice', 'Charlie', 'Bob'])

		table.remove()
	})

	it("supports single and multiple row selection with select-all indeterminate state", () => {
		const selectedKeys = new State<readonly BrTableRowKey[]>([])
		const onSelectionChange = vi.fn()
		const table = new BrTable<Person>({
			columns          : [{ id: 'name', label: 'Name', field: 'name' }],
			data             : SAMPLE_DATA,
			rowKey           : (r) => r.id,
			selectable       : BrTable.SelectionMode.Multiple,
			selectedKeys,
			onSelectionChange,
		})

		const root = table.element() as unknown as MockElement
		table.setSelectedKeys([2])
		expect(selectedKeys.value).toEqual([2])
		expect(onSelectionChange).toHaveBeenCalledWith([2], [SAMPLE_DATA[1]])

		// Header select-all checkbox should be indeterminate
		const thead = findFirst(root, (e) => e.tagName === 'THEAD')!
		const headerInput = findFirst(thead, (e) => e.tagName === 'INPUT')!
		expect(headerInput.indeterminate).toBe(true)
		expect(headerInput.checked).toBe(false)

		// Toggle select-all selects every row
		headerInput.dispatchEvent({ type: 'change' })
		expect(selectedKeys.value).toEqual([1, 2, 3])

		// Clear selection
		table.clearSelection()
		expect(selectedKeys.value).toEqual([])
		table.remove()
	})

	it("supports resizable columns via colgroup, pointer drag, keyboard resize, and fitColumnWidth", () => {
		const onColumnResize = vi.fn()
		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', width: 150, minWidth: 80, maxWidth: 260 },
				{ id: 'age', label: 'Age', field: 'age', width: 100 },
			],
			data          : SAMPLE_DATA,
			resizable     : true,
			onColumnResize,
		})

		const root = table.element() as unknown as MockElement
		expect(root.getAttribute(BrTable.Attributes.Resizable)).toBe('true')

		const colgroup = findFirst(root, (e) => e.tagName === 'COLGROUP')!
		expect(colgroup.children.length).toBe(4) // 2 data cols + options col + filler col
		expect((colgroup.children[0] as MockElement).style.getPropertyValue('width')).toBe('150px')

		const handles = findAll(root, (e) => e.getAttribute('role') === 'separator')
		expect(handles).toHaveLength(2)

		// Pointer drag updates width live and commits on pointerup
		handles[0]!.dispatchEvent({ type: 'pointerdown', clientX: 100, pointerId: 1 })
		handles[0]!.dispatchEvent({ type: 'pointermove', clientX: 150, pointerId: 1 })
		expect((colgroup.children[0] as MockElement).style.getPropertyValue('width')).toBe('200px')
		handles[0]!.dispatchEvent({ type: 'pointerup', clientX: 150, pointerId: 1 })
		expect(table.columnWidths.name).toBe(200)
		expect(onColumnResize).toHaveBeenCalledWith('name', 200, { name: 200, age: 100 })

		// Keyboard resize with Shift clamps to maxWidth (260)
		handles[0]!.dispatchEvent({ type: 'keydown', key: 'ArrowRight', shiftKey: true })
		expect(table.columnWidths.name).toBe(240)
		handles[0]!.dispatchEvent({ type: 'keydown', key: 'ArrowRight', shiftKey: true })
		expect(table.columnWidths.name).toBe(260)

		// Programmatic fitColumnWidth measures scrollWidth and clamps
		const tbody = findFirst(root, (e) => e.tagName === 'TBODY')!
		const firstCell = (tbody.children[0] as MockElement).children[0] as MockElement
		firstCell.scrollWidth = 180
		const fitted = table.fitColumnWidth('name')
		expect(fitted).toBe(184)
		expect(table.columnWidths.name).toBe(184)

		table.remove()
	})

	it("supports column hiding, reordering, resetColumns, and scoped defaults", () => {
		const onOrder = vi.fn()
		const onVis = vi.fn()

		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', hideable: false },
				{ id: 'age', label: 'Age', field: 'age' },
				{ id: 'active', label: 'Active', field: 'active' },
			],
			data                    : SAMPLE_DATA,
			reorderable             : true,
			hideable                : true,
			onColumnOrderChange     : onOrder,
			onColumnVisibilityChange: onVis,
		})

		const root = table.element() as unknown as MockElement

		// Non-hideable column cannot be hidden
		table.setColumnHidden('name', true)
		expect(table.hiddenColumnIds).toEqual([])

		// Hideable column can be hidden
		table.setColumnHidden('age', true)
		expect(table.hiddenColumnIds).toEqual(['age'])
		expect(onVis).toHaveBeenCalledWith('age', true, ['age'])
		expect(
			findAll(root, (e) => e.tagName === 'TH' && e.getAttribute('br:column') !== null)
				.map((th) => th.getAttribute('br:column'))
		).toEqual(['name', 'active'])

		// Reorder columns
		table.setColumnOrder(['active', 'name', 'age'])
		expect(table.columnOrder).toEqual(['active', 'name', 'age'])
		expect(onOrder).toHaveBeenCalledWith(['active', 'name', 'age'])

		// Reset restores original order and visibility
		table.resetColumns()
		expect(table.columnOrder).toEqual(['name', 'age', 'active'])
		expect(table.hiddenColumnIds).toEqual([])

		table.remove()
	})

	it("inherits BrTable.Default options and estimates width with calculateTableColumnWidth", () => {
		const table = new BrTable<Person>({
			columns: [{ id: 'name', label: 'Name', field: 'name' }],
			data   : SAMPLE_DATA,
		})
		const provider = new BrTable.Default(
			{ striped: true, bordered: true },
			{},
			[table]
		)

		provider.element()
		const root = table.element() as unknown as MockElement
		expect(root.getAttribute(BrTable.Attributes.Striped)).toBe('true')
		expect(root.getAttribute(BrTable.Attributes.Bordered)).toBe('true')
		expect(calculateTableColumnWidth('Customer Name')).toBeGreaterThanOrEqual(40)
		provider.remove()
	})

	it("does not trigger onRowClick when pressing Enter or Space inside an editable input", () => {
		const onRowClick = vi.fn()
		const table = new BrTable<Person>({
			columns: [{ id: 'name', label: 'Name', field: 'name' }],
			data   : SAMPLE_DATA,
			onRowClick,
		})
		const root = table.element() as unknown as MockElement
		const tbody = findFirst(root, (e) => e.tagName === 'TBODY')!
		const firstRow = tbody.children[0] as MockElement
		const inputEl = document.createElement('input') as unknown as MockElement
		firstRow.append(inputEl)

		for (const key of ['Enter', ' ']) {
			const ev = {
				type: 'keydown',
				key,
				target: inputEl,
				preventDefault: vi.fn(),
			}
			firstRow.dispatchEvent(ev)
			expect(ev.preventDefault).not.toHaveBeenCalled()
		}

		expect(onRowClick).not.toHaveBeenCalled()
		table.remove()
	})

	it("keeps column reorder and width dialogs open when opened from the header menu", async () => {
		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', width: 150 },
				{ id: 'age', label: 'Age', field: 'age', width: 100 },
			],
			data       : SAMPLE_DATA,
			resizable  : true,
			reorderable: true,
		})
		const config = new BrConfig({}, [table])
		const configEl = config.element() as unknown as MockElement
		document.body.append(configEl as unknown as Node)

		const root = table.element() as unknown as MockElement
		const optionsBtn = findFirst(
			root,
			(e) => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Table options'
		)!
		optionsBtn.dispatchEvent({ type: 'click' })

		const menuEl = findFirst(configEl, (e) => e.classList.contains('br:menu'))!
		expect(menuEl).toBeDefined()

		const reorderItem = findFirst(
			menuEl,
			(e) => e.getAttribute('role') === 'menuitem' && e.textContent === 'Columns & order'
		)!
		reorderItem.focus()
		reorderItem.dispatchEvent({ type: 'click' })

		// Menu closes and unmounts, while dialog stays mounted on BrConfig and open
		const reorderDialog = findFirst(configEl, (e) => e.tagName === 'DIALOG')!
		expect(reorderDialog).toBeDefined()
		expect(reorderDialog.parentNode).toBe(configEl)
		expect(reorderDialog.open).toBe(true)
		expect(reorderDialog.isConnected).toBe(true)
		expect(
			findAll(
				reorderDialog,
				(e) => e.tagName === 'BUTTON'
					&& Boolean(e.getAttribute('aria-label')?.startsWith('Move '))
			)
		).toHaveLength(0)

		// Opening column width dialog keeps the reorder dialog open underneath
		const widthBtn = findFirst(
			reorderDialog,
			(e) => e.tagName === 'BUTTON' && e.textContent === '150 px'
		)!
		widthBtn.focus()
		widthBtn.dispatchEvent({ type: 'click' })

		const dialogs = findAll(configEl, (e) => e.tagName === 'DIALOG')
		expect(dialogs).toHaveLength(2)
		const widthDialog = dialogs.find((d) => d !== reorderDialog)!
		expect(widthDialog).toBeDefined()
		expect(widthDialog.open).toBe(true)
		expect(widthDialog.parentNode).toBe(configEl)
		expect(widthDialog.isConnected).toBe(true)
		expect(reorderDialog.open).toBe(true)
		expect(reorderDialog.isConnected).toBe(true)

		// Saving a new width closes only the width dialog and refreshes the width label in reorderDialog
		const widthInput = findFirst(widthDialog, (e) => e.tagName === 'INPUT')!
		widthInput.value = '220'
		widthInput.dispatchEvent({ type: 'input' })
		const saveWidthBtn = findFirst(
			widthDialog,
			(e) => e.tagName === 'BUTTON' && e.textContent?.includes('Save') === true
		)!
		saveWidthBtn.dispatchEvent({ type: 'click' })

		expect(table.columnWidths.name).toBe(220)
		expect(widthDialog.open).toBe(false)
		expect(reorderDialog.open).toBe(true)
		expect(
			findFirst(reorderDialog, (e) => e.tagName === 'BUTTON' && e.textContent === '220 px')
		).toBeDefined()

		// Can immediately resize another column without reopening Columns & order
		const ageWidthBtn = findFirst(
			reorderDialog,
			(e) => e.tagName === 'BUTTON' && e.textContent === '100 px'
		)!
		ageWidthBtn.dispatchEvent({ type: 'click' })
		const secondWidthDialog = findAll(configEl, (e) => e.tagName === 'DIALOG')
			.find((d) => d !== reorderDialog && d.open)
		expect(secondWidthDialog).toBeDefined()

		secondWidthDialog!.close()
		reorderDialog.close()
		config.remove()
	})

	it("toggles resizable via the Wrap text menu item and respects enableResizableToggle", () => {
		const onResizableChange = vi.fn()
		const resizableState = new State(true)
		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', width: 150 },
				{ id: 'age', label: 'Age', field: 'age', width: 100 },
			],
			data             : SAMPLE_DATA,
			resizable        : resizableState,
			onResizableChange,
		})
		const config = new BrConfig({}, [table])
		const configEl = config.element() as unknown as MockElement
		document.body.append(configEl as unknown as Node)

		const root = table.element() as unknown as MockElement
		expect(root.getAttribute(BrTable.Attributes.Resizable)).toBe('true')
		expect(findFirst(root, (e) => e.tagName === 'COLGROUP')).toBeDefined()

		const openMenu = () => {
			const optionsBtn = findFirst(
				root,
				(e) => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Table options'
			)!
			optionsBtn.dispatchEvent({ type: 'click' })
			return findFirst(configEl, (e) => e.classList.contains('br:menu'))!
		}

		// Wrap text is unchecked while resizable is true
		const menu1 = openMenu()
		const wrapItem1 = findFirst(
			menu1,
			(e) => e.getAttribute('role') === 'menuitemcheckbox' && e.textContent === 'Wrap text'
		)!
		expect(wrapItem1).toBeDefined()
		expect(wrapItem1.getAttribute('aria-checked')).toBe('false')

		// Checking Wrap text disables resizable and keeps the options button visible
		wrapItem1.dispatchEvent({ type: 'click' })
		expect(resizableState.value).toBe(false)
		expect(table.resizable).toBe(false)
		expect(onResizableChange).toHaveBeenLastCalledWith(false)
		expect(root.getAttribute(BrTable.Attributes.Resizable)).toBe('false')
		expect(findFirst(root, (e) => e.tagName === 'COLGROUP')).toBeUndefined()
		expect(findAll(root, (e) => e.getAttribute('role') === 'separator')).toHaveLength(0)

		const optionsBtnAfter = findFirst(
			root,
			(e) => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Table options'
		)
		expect(optionsBtnAfter).toBeDefined()

		// Reopening menu shows Wrap text checked; unchecking restores resizable
		const menu2 = openMenu()
		const wrapItem2 = findFirst(
			menu2,
			(e) => e.getAttribute('role') === 'menuitemcheckbox' && e.textContent === 'Wrap text'
		)!
		expect(wrapItem2.getAttribute('aria-checked')).toBe('true')
		wrapItem2.dispatchEvent({ type: 'click' })
		expect(resizableState.value).toBe(true)
		expect(onResizableChange).toHaveBeenLastCalledWith(true)
		expect(root.getAttribute(BrTable.Attributes.Resizable)).toBe('true')
		expect(findFirst(root, (e) => e.tagName === 'COLGROUP')).toBeDefined()

		config.remove()

		// enableResizableToggle: false hides the Wrap text item
		const noToggleTable = new BrTable<Person>({
			columns              : [{ id: 'name', label: 'Name', field: 'name' }],
			data                 : SAMPLE_DATA,
			resizable            : true,
			enableResizableToggle: false,
		})
		const config2 = new BrConfig({}, [noToggleTable])
		const configEl2 = config2.element() as unknown as MockElement
		document.body.append(configEl2 as unknown as Node)
		const root2 = noToggleTable.element() as unknown as MockElement
		const optionsBtn2 = findFirst(
			root2,
			(e) => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Table options'
		)!
		optionsBtn2.dispatchEvent({ type: 'click' })
		const menu3 = findFirst(configEl2, (e) => e.classList.contains('br:menu'))!
		const wrapItem3 = findFirst(
			menu3,
			(e) => e.getAttribute('role') === 'menuitemcheckbox' && e.textContent === 'Wrap text'
		)
		expect(wrapItem3).toBeUndefined()
		config2.remove()
	})

	it("renders hideable column checkboxes inside a Columns submenu after a divider", () => {
		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', hideable: false },
				{ id: 'age', label: 'Age', field: 'age' },
			],
			data     : SAMPLE_DATA,
			resizable: true,
			hideable : true,
		})
		const config = new BrConfig({}, [table])
		const configEl = config.element() as unknown as MockElement
		document.body.append(configEl as unknown as Node)

		const root = table.element() as unknown as MockElement
		const optionsBtn = findFirst(
			root,
			(e) => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Table options'
		)!
		optionsBtn.dispatchEvent({ type: 'click' })

		const menuEl = findFirst(configEl, (e) => e.classList.contains('br:menu'))!
		expect(findFirst(menuEl, (e) => e.tagName === 'HR')).toBeDefined()

		const subTrigger = findFirst(
			menuEl,
			(e) => e.getAttribute('aria-haspopup') === 'menu' && e.textContent?.includes('Columns')
		)
		expect(subTrigger).toBeDefined()

		// Direct menu checkboxes should not contain column names
		const directAgeItem = menuEl.children.find(
			(c) => c instanceof MockElement
				&& c.getAttribute('role') === 'menuitemcheckbox'
				&& c.textContent === 'Age'
		)
		expect(directAgeItem).toBeUndefined()

		config.remove()
	})

	it("supports per-row selectability in multiple and single modes and disables select-all when none selectable", () => {
		const selectedKeys = new State<readonly BrTableRowKey[]>([2])
		const onSelectionChange = vi.fn()
		const seenIndices: [number, number][] = []

		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', sortable: true },
				{ id: 'age', label: 'Age', field: 'age', sortable: true },
			],
			data            : SAMPLE_DATA,
			rowKey          : (row) => row.id,
			selectable      : BrTable.SelectionMode.Multiple,
			selectedKeys,
			isRowSelectable : (row, idx) => {
				seenIndices.push([row.id, idx])
				return row.active
			},
			onSelectionChange,
		})

		const root = table.element() as unknown as MockElement
		const getBodyRows = () => {
			const tbody = findFirst(root, (e) => e.tagName === 'TBODY')!
			return tbody.children.filter((c) => c instanceof MockElement) as MockElement[]
		}
		const getSelectAllInput = () => {
			const thead = findFirst(root, (e) => e.tagName === 'THEAD')!
			return findFirst(thead, (e) => e.tagName === 'INPUT')!
		}

		// External non-selectable key (2 = Alice, active: false) is never treated as selected
		expect(table.selectedKeys).toEqual([])
		const rows = getBodyRows()
		expect(rows).toHaveLength(3)

		// Row 0 (Charlie, active: true): selectable with checkbox and aria-selected
		expect(rows[0]!.getAttribute('aria-selected')).toBe('false')
		const cell0 = findFirst(rows[0]!, (e) => e.getAttribute('br:selection') !== null)!
		expect(findFirst(cell0, (e) => e.tagName === 'INPUT')).toBeDefined()

		// Row 1 (Alice, active: false): empty selection cell, no checkbox, no aria-selected
		expect(rows[1]!.getAttribute('aria-selected')).toBeNull()
		const cell1 = findFirst(rows[1]!, (e) => e.getAttribute('br:selection') !== null)!
		expect(cell1.children).toHaveLength(0)
		expect(findFirst(cell1, (e) => e.tagName === 'INPUT')).toBeUndefined()

		// Row 2 (Bob, active: true): selectable
		expect(rows[2]!.getAttribute('aria-selected')).toBe('false')

		// Programmatic selection ignores non-selectable key 2
		table.setSelectedKeys([2])
		expect(selectedKeys.value).toEqual([])
		expect(onSelectionChange).toHaveBeenLastCalledWith([], [])

		table.setSelectedKeys([1, 2])
		expect(selectedKeys.value).toEqual([1])
		expect(onSelectionChange).toHaveBeenLastCalledWith([1], [SAMPLE_DATA[0]])

		// Header Select All is indeterminate (1 of 2 selectable rows selected) and enabled
		const selectAll1 = getSelectAllInput()
		expect(selectAll1.disabled).toBe(false)
		expect(selectAll1.checked).toBe(false)
		expect(selectAll1.indeterminate).toBe(true)

		// Click Select All -> selects only selectable rows [1, 3]
		selectAll1.dispatchEvent({ type: 'change' })
		expect(selectedKeys.value).toEqual([1, 3])
		expect(onSelectionChange).toHaveBeenLastCalledWith(
			[1, 3],
			[SAMPLE_DATA[0], SAMPLE_DATA[2]]
		)

		const selectAll2 = getSelectAllInput()
		expect(selectAll2.checked).toBe(true)
		expect(selectAll2.indeterminate).toBe(false)

		// Click Select All again -> clears selection cleanly
		selectAll2.dispatchEvent({ type: 'change' })
		expect(selectedKeys.value).toEqual([])
		expect(onSelectionChange).toHaveBeenLastCalledWith([], [])

		// Sorting still passes originalIndex to isRowSelectable
		seenIndices.length = 0
		table.setSort({ columnId: 'name', direction: BrTable.SortDirection.Asc })
		expect(seenIndices).toContainEqual([2, 1]) // Alice is originalIndex 1 even when sorted first
		expect(seenIndices).toContainEqual([3, 2]) // Bob is originalIndex 2
		expect(seenIndices).toContainEqual([1, 0]) // Charlie is originalIndex 0

		table.remove()

		// Single mode: skips non-selectable keys when selecting
		const singleSelected = new State<readonly BrTableRowKey[]>([])
		const singleTable = new BrTable<Person>({
			columns        : [{ id: 'name', label: 'Name', field: 'name' }],
			data           : SAMPLE_DATA,
			rowKey         : (r) => r.id,
			selectable     : BrTable.SelectionMode.Single,
			selectedKeys   : singleSelected,
			isRowSelectable: (r) => r.active,
		})
		const singleRoot = singleTable.element() as unknown as MockElement
		const singleRows = (findFirst(singleRoot, (e) => e.tagName === 'TBODY')!
			.children as MockElement[])
		expect(singleRows[1]!.getAttribute('aria-selected')).toBeNull()
		const singleCell1 = findFirst(singleRows[1]!, (e) => e.getAttribute('br:selection') !== null)!
		expect(singleCell1.children).toHaveLength(0)

		singleTable.setSelectedKeys([2])
		expect(singleSelected.value).toEqual([])
		singleTable.setSelectedKeys([2, 3])
		expect(singleSelected.value).toEqual([3])
		singleTable.remove()

		// When 0 rows are selectable, Select All checkbox is disabled and change is ignored
		const noneOnChange = vi.fn()
		const noneTable = new BrTable<Person>({
			columns          : [{ id: 'name', label: 'Name', field: 'name' }],
			data             : SAMPLE_DATA,
			rowKey           : (r) => r.id,
			selectable       : BrTable.SelectionMode.Multiple,
			isRowSelectable  : () => false,
			onSelectionChange: noneOnChange,
		})
		const noneRoot = noneTable.element() as unknown as MockElement
		const noneSelectAll = findFirst(
			findFirst(noneRoot, (e) => e.tagName === 'THEAD')!,
			(e) => e.tagName === 'INPUT'
		)!
		expect(noneSelectAll.disabled).toBe(true)
		expect(noneSelectAll.checked).toBe(false)
		expect(noneSelectAll.indeterminate).toBe(false)
		noneSelectAll.dispatchEvent({ type: 'change' })
		expect(noneOnChange).not.toHaveBeenCalled()
		noneTable.remove()
	})

	it("supports controlled columnOrder/hiddenColumnIds States, resetColumns notifications, and Reset dialog action", () => {
		const columnOrder = new State<readonly string[]>(['active', 'name', 'age'])
		const hiddenColumnIds = new State<readonly string[]>(['age', 'name'])
		const onOrder = vi.fn()
		const onVis = vi.fn()
		const onResize = vi.fn()

		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', width: 150, hideable: false },
				{ id: 'age', label: 'Age', field: 'age', width: 100 },
				{ id: 'active', label: 'Active', field: 'active', width: 120 },
			],
			data                    : SAMPLE_DATA,
			resizable               : true,
			reorderable             : true,
			hideable                : true,
			columnOrder,
			hiddenColumnIds,
			onColumnOrderChange     : onOrder,
			onColumnVisibilityChange: onVis,
			onColumnResize          : onResize,
		})

		const config = new BrConfig({}, [table])
		const configEl = config.element() as unknown as MockElement
		document.body.append(configEl as unknown as Node)

		const root = table.element() as unknown as MockElement
		const getRenderedColIds = () =>
			findAll(root, (e) => e.tagName === 'TH' && e.getAttribute('br:column') !== null)
				.map((th) => th.getAttribute('br:column'))

		// Initial state applies columnOrder and hiddenColumnIds while protecting hideable: false
		expect(table.columnOrder).toEqual(['active', 'name', 'age'])
		expect(table.hiddenColumnIds).toEqual(['age'])
		expect(table.visibleColumnIds).toEqual(['active', 'name'])
		expect(table.visibleColumns.map((c) => c.id)).toEqual(['active', 'name'])
		expect(getRenderedColIds()).toEqual(['active', 'name'])

		// External State updates re-render table
		columnOrder.set(['age', 'name', 'active'])
		expect(table.columnOrder).toEqual(['age', 'name', 'active'])
		expect(getRenderedColIds()).toEqual(['name', 'active'])

		hiddenColumnIds.set([])
		expect(table.hiddenColumnIds).toEqual([])
		expect(table.visibleColumnIds).toEqual(['age', 'name', 'active'])
		expect(getRenderedColIds()).toEqual(['age', 'name', 'active'])

		// Imperative methods update controlled States and fire callbacks
		table.setColumnHidden('active', true)
		expect(hiddenColumnIds.value).toEqual(['active'])
		expect(table.visibleColumnIds).toEqual(['age', 'name'])
		expect(onVis).toHaveBeenLastCalledWith('active', true, ['active'])

		table.setColumnOrder(['name', 'active', 'age'])
		expect(columnOrder.value).toEqual(['name', 'active', 'age'])
		expect(onOrder).toHaveBeenLastCalledWith(['name', 'active', 'age'])

		table.setColumnWidth('name', 220)
		expect(table.columnWidths.name).toBe(220)

		onOrder.mockClear()
		onVis.mockClear()
		onResize.mockClear()

		// Open Columns & Order dialog and click Reset
		const optionsBtn = findFirst(
			root,
			(e) => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Table options'
		)!
		optionsBtn.dispatchEvent({ type: 'click' })
		const menuEl = findFirst(configEl, (e) => e.classList.contains('br:menu'))!
		const reorderItem = findFirst(
			menuEl,
			(e) => e.getAttribute('role') === 'menuitem' && e.textContent === 'Columns & order'
		)!
		reorderItem.dispatchEvent({ type: 'click' })
		const reorderDialog = findFirst(configEl, (e) => e.tagName === 'DIALOG')!
		const resetBtn = findFirst(
			reorderDialog,
			(e) => e.tagName === 'BUTTON' && e.textContent?.includes('Reset') === true
		)!
		resetBtn.dispatchEvent({ type: 'click' })

		// Reset restores order, visibility, widths, controlled States, and invokes all callbacks
		expect(table.columnOrder).toEqual(['name', 'age', 'active'])
		expect(columnOrder.value).toEqual(['name', 'age', 'active'])
		expect(table.hiddenColumnIds).toEqual([])
		expect(hiddenColumnIds.value).toEqual([])
		expect(table.columnWidths).toEqual({ name: 150, age: 100, active: 120 })
		expect(table.visibleColumnIds).toEqual(['name', 'age', 'active'])
		expect(getRenderedColIds()).toEqual(['name', 'age', 'active'])

		expect(onOrder).toHaveBeenCalledTimes(1)
		expect(onOrder).toHaveBeenCalledWith(['name', 'age', 'active'])
		expect(onVis).toHaveBeenCalledTimes(1)
		expect(onVis).toHaveBeenCalledWith('active', false, [])
		expect(onResize).toHaveBeenCalledTimes(1)
		expect(onResize).toHaveBeenCalledWith('name', 150, { name: 150, age: 100, active: 120 })

		// Calling resetColumns when already at defaults only notifies onColumnOrderChange
		onOrder.mockClear()
		onVis.mockClear()
		onResize.mockClear()
		table.resetColumns()
		expect(onOrder).toHaveBeenCalledTimes(1)
		expect(onVis).not.toHaveBeenCalled()
		expect(onResize).not.toHaveBeenCalled()

		config.remove()
	})

	it("keeps column getters and controlled States consistent when columns State updates dynamically", () => {
		const columns = new State<readonly BrTableColumn<Person>[]>([
			{ id: 'name', label: 'Name', field: 'name', hideable: false },
			{ id: 'age', label: 'Age', field: 'age' },
			{ id: 'aksi', label: 'Aksi', cell: () => 'Edit' },
		])
		const columnOrder = new State<readonly string[]>(['age', 'name', 'aksi'])
		const hiddenColumnIds = new State<readonly string[]>(['age'])

		const table = new BrTable<Person>({
			columns,
			data           : SAMPLE_DATA,
			columnOrder,
			hiddenColumnIds,
		})

		const root = table.element() as unknown as MockElement
		expect(table.columnOrder).toEqual(['age', 'name', 'aksi'])
		expect(table.hiddenColumnIds).toEqual(['age'])
		expect(table.visibleColumnIds).toEqual(['name', 'aksi'])

		// Add a new column dynamically: appended after known ordered columns
		columns.set([
			{ id: 'name', label: 'Name', field: 'name', hideable: false },
			{ id: 'age', label: 'Age', field: 'age' },
			{ id: 'active', label: 'Active', field: 'active' },
			{ id: 'aksi', label: 'Aksi', cell: () => 'Edit' },
		])
		expect(table.columnOrder).toEqual(['age', 'name', 'aksi', 'active'])
		expect(table.hiddenColumnIds).toEqual(['age'])
		expect(table.visibleColumnIds).toEqual(['name', 'aksi', 'active'])
		expect(table.visibleColumns.map((c) => c.id)).toEqual(['name', 'aksi', 'active'])

		// Remove the hidden column 'age'
		columns.set([
			{ id: 'name', label: 'Name', field: 'name', hideable: false },
			{ id: 'active', label: 'Active', field: 'active' },
			{ id: 'aksi', label: 'Aksi', cell: () => 'Edit' },
		])
		expect(table.columnOrder).toEqual(['name', 'aksi', 'active'])
		expect(table.hiddenColumnIds).toEqual([])
		expect(table.visibleColumnIds).toEqual(['name', 'aksi', 'active'])

		const renderedIds = findAll(
			root,
			(e) => e.tagName === 'TH' && e.getAttribute('br:column') !== null
		).map((th) => th.getAttribute('br:column'))
		expect(renderedIds).toEqual(['name', 'aksi', 'active'])

		table.remove()
	})

	it("exposes sortedData matching ascending, descending, unsorted, and manualSort states", () => {
		const sort = new State<BrTableSort | null>(null)
		const manualSort = new State(false)
		const table = new BrTable<Person>({
			columns: [
				{ id: 'name', label: 'Name', field: 'name', sortable: true },
				{ id: 'age', label: 'Age', field: 'age', sortable: true },
			],
			data      : SAMPLE_DATA,
			sort,
			manualSort,
		})

		// Works even before element() is called
		expect(table.sortedData.map((r) => r.name)).toEqual(['Charlie', 'Alice', 'Bob'])

		table.element()

		// Ascending
		table.setSort({ columnId: 'name', direction: BrTable.SortDirection.Asc })
		expect(table.sortedData.map((r) => r.name)).toEqual(['Alice', 'Bob', 'Charlie'])

		// Descending
		table.setSort({ columnId: 'age', direction: BrTable.SortDirection.Desc })
		expect(table.sortedData.map((r) => r.age)).toEqual([40, 32, 25])

		// manualSort: true preserves raw data order despite active sort
		manualSort.set(true)
		expect(table.sortedData.map((r) => r.name)).toEqual(['Charlie', 'Alice', 'Bob'])

		// Back to client-side sorting, then unsorted
		manualSort.set(false)
		expect(table.sortedData.map((r) => r.age)).toEqual([40, 32, 25])
		table.setSort(null)
		expect(table.sortedData.map((r) => r.name)).toEqual(['Charlie', 'Alice', 'Bob'])

		table.remove()
	})

	it("uses small cell padding, comfortable 2.5rem row min-height, and border color tokens", () => {
		expect(tableCss).not.toContain("[br\\:size")
		expect(tableCss).toContain(
			".br\\:config[br\\:density=compact]{--br-table-row-min-height: auto}"
		)
		expect(tableCss).toContain(
			".br\\:config[br\\:density=comfortable]{--br-table-row-min-height: 2.5rem}"
		)
		expect(tableCss).toContain("height:var(--br-table-row-min-height, auto)")
		expect(tableCss).toContain(
			"padding:var(--br-table-cell-padding-block, var(--br-config-space-xs-compact)) var(--br-table-cell-padding-inline, var(--br-config-space-s))"
		)
		expect(tableCss).toContain("padding:0 .25rem")
		expect(tableCss).toContain(
			"padding-inline-end:calc(var(--br-table-cell-padding-inline, var(--br-config-space-s)) + var(--br-table-drag-handle-width, var(--br-config-space-xs)))"
		)
		expect(tableCss).not.toContain("--br-config-color-border-surface")
		expect(tableCss).not.toContain("--br-config-color-border-elevated")
		expect(tableCss).toContain("border:1px solid rgba(var(--br-config-color-border))")
		expect(tableCss).toContain("border-bottom:1px solid rgba(var(--br-config-color-border))")
		expect(tableCss).toContain("border-inline-end:1px solid rgba(var(--br-config-color-border))")
		expect(tableCss).not.toContain("rgba(var(--br-config-color-on-surface), 0.12)")
		expect(tableCss).not.toContain("rgba(var(--br-config-color-on-surface), 0.2)")
		expect(tableCss).toContain("th[br\\:column]>[role=separator]")
		expect(tableCss).toMatch(
			/\[role=separator\]::after\{[^}]*background-color:rgba\(var\(--br-config-color-border\)\)[^}]*bottom:0[^}]*top:0/
		)
	})

	it("applies direct colors to cells and rows and ignores invalid values", () => {
		const table = new BrTable<Person>({
			columns: [
				{
					id       : 'name',
					label    : 'Name',
					field    : 'name',
					cellColor: (row) => (row.id === 1 ? '#15803d' : undefined),
				},
				{
					id       : 'age',
					label    : 'Age',
					field    : 'age',
					cellColor: (row) => {
						if (row.age >= 40) {
							return '#eab308'
						}
						if (row.age <= 25) {
							return 'not-a-color'
						}

						return 'hsl(221, 83%, 53%)'
					},
				},
			],
			rowColor: (row) => (row.active ? undefined : '#dc2626'),
			data    : SAMPLE_DATA,
		})

		const root = table.element() as unknown as MockElement
		const tbody = findFirst(root, (e) => e.tagName === 'TBODY')!
		const rows = tbody.children.filter((c) => c instanceof MockElement) as MockElement[]

		// Row 0: Charlie (active: true, id: 1, age: 32)
		expect(rows[0]!.getAttribute(BrTable.Attributes.Color)).toBeNull()
		const row0Cells = findAll(rows[0]!, (e) => e.tagName === 'TD')
		expect(row0Cells[0]!.getAttribute(BrTable.Attributes.Color)).toBe('#15803d')
		expect(row0Cells[0]!.getAttribute(BrTable.Attributes.ColorVariant)).toBe('tonal')
		expect(row0Cells[0]!.style.getPropertyValue('--br-table-cell-color')).toBe('21, 128, 61')
		expect(row0Cells[0]!.style.getPropertyValue('--br-table-cell-on-color')).toBe(
			'255, 255, 255'
		)
		expect(row0Cells[1]!.getAttribute(BrTable.Attributes.Color)).toBe('hsl(221, 83%, 53%)')
		expect(row0Cells[1]!.style.getPropertyValue('--br-table-cell-color')).toBe('36, 99, 235')
		expect(row0Cells[1]!.style.getPropertyValue('--br-table-cell-on-color')).toBe(
			'255, 255, 255'
		)

		// Row 1: Alice (active: false, age: 25) -> red row, invalid cellColor ignored
		expect(rows[1]!.getAttribute(BrTable.Attributes.Color)).toBe('#dc2626')
		expect(rows[1]!.getAttribute(BrTable.Attributes.ColorVariant)).toBe('tonal')
		expect(rows[1]!.style.getPropertyValue('--br-table-row-color')).toBe('220, 38, 38')
		expect(rows[1]!.style.getPropertyValue('--br-table-row-on-color')).toBe('255, 255, 255')
		const row1Cells = findAll(rows[1]!, (e) => e.tagName === 'TD')
		expect(row1Cells[1]!.getAttribute(BrTable.Attributes.Color)).toBeNull()

		// Row 2: Bob (age: 40) -> yellow cell with black ink
		const row2Cells = findAll(rows[2]!, (e) => e.tagName === 'TD')
		expect(row2Cells[1]!.getAttribute(BrTable.Attributes.Color)).toBe('#eab308')
		expect(row2Cells[1]!.style.getPropertyValue('--br-table-cell-color')).toBe('234, 179, 8')
		expect(row2Cells[1]!.style.getPropertyValue('--br-table-cell-on-color')).toBe('0, 0, 0')

		table.remove()
	})

	it("preserves exact direct colors (#hex, rgb, RgbColor) with auto-contrasted ink and variant precedence", () => {
		const colorVariant = new State<BrTableColorVariant>(BrTable.ColorVariant.Tonal)

		const table = new BrTable<Person>({
			colorVariant,
			columns: [
				{
					id       : 'name',
					label    : 'Name',
					field    : 'name',
					cellColor: (row) => {
						if (row.id === 1) {
							return '#ffff00'
						}
						if (row.id === 2) {
							return { color: { r: 37, g: 99, b: 235, a: 1 }, variant: BrTable.ColorVariant.Filled }
						}

						return { color: 'rgb(255, 255, 0)', variant: BrTable.ColorVariant.Filled }
					},
				},
			],
			data: SAMPLE_DATA,
		})

		const root = table.element() as unknown as MockElement
		const getCells = () => findAll(
			findFirst(root, (e) => e.tagName === 'TBODY')!,
			(e) => e.tagName === 'TD'
		)

		const cells = getCells()
		// #ffff00 stays exact yellow (255, 255, 0) with black ink (0, 0, 0)
		expect(cells[0]!.getAttribute(BrTable.Attributes.Color)).toBe('#ffff00')
		expect(cells[0]!.getAttribute(BrTable.Attributes.ColorVariant)).toBe('tonal')
		expect(cells[0]!.style.getPropertyValue('--br-table-cell-color')).toBe('255, 255, 0')
		expect(cells[0]!.style.getPropertyValue('--br-table-cell-on-color')).toBe('0, 0, 0')

		// Blue RgbColor stays exact blue (37, 99, 235) with white ink (255, 255, 255)
		expect(cells[1]!.getAttribute(BrTable.Attributes.ColorVariant)).toBe('filled')
		expect(cells[1]!.style.getPropertyValue('--br-table-cell-color')).toBe('37, 99, 235')
		expect(cells[1]!.style.getPropertyValue('--br-table-cell-on-color')).toBe('255, 255, 255')

		// Per-cell variant override stays filled
		expect(cells[2]!.getAttribute(BrTable.Attributes.ColorVariant)).toBe('filled')
		expect(cells[2]!.style.getPropertyValue('--br-table-cell-color')).toBe('255, 255, 0')
		expect(cells[2]!.style.getPropertyValue('--br-table-cell-on-color')).toBe('0, 0, 0')

		// Updating reactive colorVariant updates cells without per-cell override
		colorVariant.set(BrTable.ColorVariant.Filled)
		expect(getCells()[0]!.getAttribute(BrTable.Attributes.ColorVariant)).toBe('filled')

		table.remove()
	})

	it("inherits colorVariant via BrTable.Default and scales to 1000 rows", () => {
		const largeData: Person[] = Array.from({ length: 1000 }, (_, i) => ({
			id    : i + 1,
			name  : `User ${i + 1}`,
			age   : 20 + (i % 50),
			active: i % 3 !== 0,
		}))

		let table!: BrTable<Person>
		const provider = new BrTable.Default(
			{ colorVariant: BrTable.ColorVariant.Filled },
			{},
			[
				() => {
					table = new BrTable<Person>({
						columns: [
							{ id: 'name', label: 'Name', field: 'name' },
							{
								id       : 'age',
								label    : 'Age',
								field    : 'age',
								cellColor: (row) => (row.active ? '#ffff00' : '#dc2626'),
							},
						],
						data: largeData,
					})
					return table
				},
			]
		)

		provider.element()

		const root = table.element() as unknown as MockElement
		const tbody = findFirst(root, (e) => e.tagName === 'TBODY')!
		const rows = tbody.children.filter((c) => c instanceof MockElement) as MockElement[]
		expect(rows).toHaveLength(1000)

		const row0Age = findAll(rows[0]!, (e) => e.tagName === 'TD')[1]!
		const row1Age = findAll(rows[1]!, (e) => e.tagName === 'TD')[1]!
		expect(row0Age.getAttribute(BrTable.Attributes.Color)).toBe('#dc2626')
		expect(row0Age.getAttribute(BrTable.Attributes.ColorVariant)).toBe('filled')
		expect(row0Age.style.getPropertyValue('--br-table-cell-color')).toBe('220, 38, 38')
		expect(row1Age.getAttribute(BrTable.Attributes.Color)).toBe('#ffff00')
		expect(row1Age.getAttribute(BrTable.Attributes.ColorVariant)).toBe('filled')
		expect(row1Age.style.getPropertyValue('--br-table-cell-color')).toBe('255, 255, 0')
		expect(row1Age.style.getPropertyValue('--br-table-cell-on-color')).toBe('0, 0, 0')

		expect(tableCss).toContain('[br\\:color][br\\:color-variant=tonal]')
		expect(tableCss).toContain('[br\\:color][br\\:color-variant=filled]')
		expect(tableCss).toContain('--br-table-cell-color')
		expect(tableCss).toContain('--br-table-row-color')

		provider.remove()
	})
})
