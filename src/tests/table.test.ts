import { beforeEach, describe, expect, it, vi } from "vitest"
import type { BrTableColumn, BrTableRowKey, BrTableSort } from "../components/table/table"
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

	it("renders typed rows, columns, alignment, tooltips, print flags, and caption", () => {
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
				id       : 'status',
				label    : 'Status',
				printable: false,
				cell     : (row) => new BrElement('span', {}, [row.active ? 'Active' : 'Inactive']),
			},
		]

		const table = new BrTable<Person>({
			columns,
			data     : SAMPLE_DATA,
			caption  : 'Team Directory',
			ariaLabel: 'Team members',
			striped  : true,
			bordered : true,
			size     : BrTable.Size.Small,
		})

		const root = table.element() as unknown as MockElement
		expect(root.classList.contains(BrTable.Classes.Table)).toBe(true)
		expect(root.getAttribute(BrTable.Attributes.Resizable)).toBe('false')
		expect(root.getAttribute(BrTable.Attributes.Size)).toBe('small')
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
		expect(ths[2]!.getAttribute('br:printable')).toBe('false')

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
			{ striped: true, size: BrTable.Size.Small },
			{},
			[table]
		)

		provider.element()
		const root = table.element() as unknown as MockElement
		expect(root.getAttribute(BrTable.Attributes.Striped)).toBe('true')
		expect(root.getAttribute(BrTable.Attributes.Size)).toBe('small')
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

		// Opening column width dialog from the reorder dialog keeps the new dialog open
		const widthBtn = findFirst(
			reorderDialog,
			(e) => e.tagName === 'BUTTON' && e.textContent === '150 px'
		)!
		widthBtn.focus()
		widthBtn.dispatchEvent({ type: 'click' })

		const dialogs = findAll(configEl, (e) => e.tagName === 'DIALOG')
		const widthDialog = dialogs.find((d) => d.open)
		expect(widthDialog).toBeDefined()
		expect(widthDialog!.parentNode).toBe(configEl)
		expect(widthDialog!.isConnected).toBe(true)

		widthDialog!.close()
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

	it("uses border color token for table borders and full-height header separators", () => {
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
})
