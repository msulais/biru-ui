import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrConfigColor } from "../config/config.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrTooltipContent } from "../tooltip/tooltip.ts"
import type {
	ComponentChild,
	OptionalComponentChildren,
} from "../_utils.ts"
import type { Locale } from "../../locales/types.ts"
import {
	ArrowDownward,
	ArrowUpward,
	Close,
	MoreHoriz,
	Refresh,
	Save,
	SwapVert,
} from "../../enums/icons.enum.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import {
	colorContrastRatio,
	parseColor,
	type RgbColor,
} from "../_color.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrButton } from "../button/button.ts"
import { BrCheckBox } from "../checkbox/checkbox.ts"
import { BrDialog } from "../dialog/dialog.ts"
import { BrElement } from "../element/element.ts"
import { isEditableTarget, isRtlElement, resolveConfigContainer } from "../_utils.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrInput } from "../input/input.ts"
import { BrList, BrListItem } from "../list/list.ts"
import {
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrSubMenu,
} from "../menu/menu.ts"
import { BrPopover } from "../popover/popover.ts"
import { BrRadioButton } from "../radio-button/radio-button.ts"
import { BrTooltip } from "../tooltip/tooltip.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import './table.css.ts'

const _MINIMUM_COLUMN_WIDTH = 40
const _DEFAULT_COLUMN_WIDTH = 160
const _KEYBOARD_RESIZE_STEP = 10
const _KEYBOARD_RESIZE_STEP_LARGE = 40
const _MAX_COLOR_CACHE = 256

let _nextTableId = 0

type _ResolvedColor = {
	rgb  : string
	onRgb: string
}

const _WHITE: RgbColor = { r: 255, g: 255, b: 255, a: 1 }
const _BLACK: RgbColor = { r: 0, g: 0, b: 0, a: 1 }
const _colorCache = new Map<string, _ResolvedColor>()

/** Horizontal cell alignment preset for `BrTableColumn`. */
export type BrTableAlign = (typeof BrTable.Align)[keyof typeof BrTable.Align]

/** Sort direction for `BrTableSort`. */
export type BrTableSortDirection =
	(typeof BrTable.SortDirection)[keyof typeof BrTable.SortDirection]

/** Row selection mode for `BrTable`. */
export type BrTableSelectionMode =
	(typeof BrTable.SelectionMode)[keyof typeof BrTable.SelectionMode]

/** Visual style variant for colored cells and rows in `BrTable`. */
export type BrTableColorVariant =
	(typeof BrTable.ColorVariant)[keyof typeof BrTable.ColorVariant]

/** Color value returned by `BrTableColumn.cellColor` or `BrTableOptions.rowColor`. */
export type BrTableColorRef =
	| BrConfigColor
	| {
		color   : BrConfigColor
		variant?: BrTableColorVariant
	}

/** Stable row identifier returned by `rowKey`. */
export type BrTableRowKey = string | number

/** Active sort state for `BrTable`. */
export type BrTableSort = {
	columnId : string
	direction: BrTableSortDirection
}

/** Column definition for `BrTable<T>`. */
export type BrTableColumn<T extends Record<string, unknown> = Record<string, unknown>> = {
	id        : string
	label     : string
	header   ?: OptionalComponentChildren
	field    ?: keyof T & string
	cell     ?: (row: T, rowIndex: number) => ComponentChild | OptionalComponentChildren
	cellColor?: (row: T, rowIndex: number) => BrTableColorRef | null | undefined
	width    ?: number
	minWidth ?: number
	maxWidth ?: number
	align    ?: BrTableAlign
	sortable ?: boolean | ((a: T, b: T) => number)
	hidden   ?: boolean
	hideable ?: boolean
	tooltip  ?: (row: T, rowIndex: number) => BrTooltipContent | undefined
}

/** Localizable UI labels used by `BrTable` menus, dialogs, and ARIA controls. */
export type BrTableLabels = {
	tableOptions          ?: string
	fitColumn             ?: string
	fitAllColumns         ?: string
	wrapText              ?: string
	columns               ?: string
	columnWidth           ?: string
	columnsAndOrder       ?: string
	columnWidthDialogTitle?: string
	columnOrderDialogTitle?: string
	columnLabel           ?: string
	widthPxLabel          ?: string
	useFitWidth           ?: string
	reorderHint           ?: string
	reset                 ?: string
	cancel                ?: string
	save                  ?: string
	selectAll             ?: string
	selectRow             ?: string
	resizeColumn          ?: string
	sortBy                ?: string
	empty                 ?: string
}

/** Internal descendant element options accepted by `BrTableOptions.parts`. */
export type BrTableParts = {
	table?: BrElementOptions<'table'>
	thead?: BrElementOptions<'thead'>
	tbody?: BrElementOptions<'tbody'>
}

/**
 * Configuration options for `BrTable<T>`, supporting typed row objects,
 * opt-in `resizable` / `reorderable` / `hideable` column management,
 * column sorting, row selection, cell/row background colors,
 * visual modifiers, and `parts`.
 */
export type BrTableOptions<T extends Record<string, unknown> = Record<string, unknown>> =
	BrElementOptions<'div'> & {
		columns                  : OptionalStateData<readonly BrTableColumn<T>[]>
		data                     : OptionalStateData<readonly T[]>
		rowKey                  ?: (row: T, index: number) => BrTableRowKey
		rowOptions              ?: (row: T, index: number) => BrElementOptions<'tr'>
		rowColor                ?: (row: T, index: number) => BrTableColorRef | null | undefined
		colorVariant            ?: OptionalStateData<BrTableColorVariant>
		isRowSelectable         ?: (row: T, index: number) => boolean
		resizable               ?: OptionalStateData<boolean>
		enableResizableToggle   ?: OptionalStateData<boolean>
		reorderable             ?: OptionalStateData<boolean>
		hideable                ?: OptionalStateData<boolean>
		columnOrder             ?: OptionalStateData<readonly string[]>
		hiddenColumnIds         ?: OptionalStateData<readonly string[]>
		selectable              ?: OptionalStateData<BrTableSelectionMode | false>
		selectedKeys            ?: OptionalStateData<readonly BrTableRowKey[]>
		sort                    ?: OptionalStateData<BrTableSort | null>
		manualSort              ?: OptionalStateData<boolean>
		stickyHeader            ?: OptionalStateData<boolean>
		striped                 ?: OptionalStateData<boolean>
		bordered                ?: OptionalStateData<boolean>
		hoverable               ?: OptionalStateData<boolean>
		caption                 ?: OptionalStateData<string>
		ariaLabel               ?: OptionalStateData<string>
		ariaLabelledBy          ?: OptionalStateData<string>
		ariaDescribedBy         ?: OptionalStateData<string>
		empty                   ?: OptionalComponentChildren
		labels                  ?: OptionalStateData<BrTableLabels>
		onRowClick              ?: (row: T, index: number, ev: Event) => unknown
		onSortChange            ?: (sort: BrTableSort | null) => unknown
		onResizableChange       ?: (resizable: boolean) => unknown
		onSelectionChange       ?: (keys: BrTableRowKey[], rows: T[]) => unknown
		onColumnResize          ?: (
			columnId: string,
			width: number,
			widths: Record<string, number>
		) => unknown
		onColumnOrderChange     ?: (columnIds: string[]) => unknown
		onColumnVisibilityChange?: (
			columnId: string,
			hidden: boolean,
			hiddenIds: string[]
		) => unknown
		parts                   ?: BrTableParts
	}

/** Scoped default options inherited by descendant `BrTable` instances via `BrTable.Default`. */
export type BrTableDefaultOptions = Pick<
	BrTableOptions<any>,
	| 'style'
	| 'colorVariant'
	| 'resizable'
	| 'enableResizableToggle'
	| 'reorderable'
	| 'hideable'
	| 'stickyHeader'
	| 'striped'
	| 'bordered'
	| 'hoverable'
	| 'labels'
>

type _ColumnState<T extends Record<string, unknown>> = {
	id           : string
	column       : BrTableColumn<T>
	order        : number
	originalOrder: number
	width        : number
	hidden       : boolean
}

const _DEFAULT_LABELS: Required<BrTableLabels> = {
	tableOptions          : 'Table options',
	fitColumn             : 'Fit column',
	fitAllColumns         : 'Fit all columns',
	wrapText              : 'Wrap text',
	columns               : 'Columns',
	columnWidth           : 'Column width',
	columnsAndOrder       : 'Columns & order',
	columnWidthDialogTitle: 'Column width',
	columnOrderDialogTitle: 'Columns & order',
	columnLabel           : 'Column',
	widthPxLabel          : 'Width (px)',
	useFitWidth           : 'Use fit width',
	reorderHint           : 'Drag items to reorder columns.',
	reset                 : 'Reset',
	cancel                : 'Cancel',
	save                  : 'Save',
	selectAll             : 'Select all rows',
	selectRow             : 'Select row',
	resizeColumn          : 'Resize column',
	sortBy                : 'Sort by',
	empty                 : 'No data',
}

const _tableDefault: BrDefaultScope<BrTableDefaultOptions> = createDefaultScope(
	'br:table:default'
)

function _readOption<T>(
	v: T | undefined | { readonly value: T | undefined }
): T | undefined {
	return v instanceof State ? (v.value as T | undefined) : (v as T | undefined)
}

function _setAttrOrRemove(el: Element, name: string, value: string | undefined): void {
	if (value === undefined || value === '') {
		el.removeAttribute(name)
	}
	else {
		el.setAttribute(name, value)
	}
}

function _clampWidth<T extends Record<string, unknown>>(
	width: number,
	column: BrTableColumn<T>
): number {
	const min = Math.max(_MINIMUM_COLUMN_WIDTH, column.minWidth ?? _MINIMUM_COLUMN_WIDTH)
	const max = column.maxWidth
	let clamped = Math.max(width, min)
	if (max !== undefined && max >= min) {
		clamped = Math.min(clamped, max)
	}

	return Math.round(clamped)
}

function _defaultCompare(a: unknown, b: unknown): number {
	const aNull = a === null || a === undefined
	const bNull = b === null || b === undefined
	if (aNull && bNull) {
		return 0
	}
	if (aNull) {
		return 1
	}
	if (bNull) {
		return -1
	}

	if (typeof a === 'number' && typeof b === 'number') {
		if (Number.isNaN(a) && Number.isNaN(b)) {
			return 0
		}
		if (Number.isNaN(a)) {
			return 1
		}
		if (Number.isNaN(b)) {
			return -1
		}

		return a - b
	}

	if (a instanceof Date && b instanceof Date) {
		return a.getTime() - b.getTime()
	}

	if (typeof a === 'boolean' && typeof b === 'boolean') {
		return Number(a) - Number(b)
	}

	return String(a).localeCompare(String(b), undefined, {
		numeric    : true,
		sensitivity: 'base',
	})
}

function _normalizeCellChildren(
	value: ComponentChild | OptionalComponentChildren
): BrComponent<any>[] {
	if (value === null || value === undefined) {
		return []
	}

	const rawList = Array.isArray(value) ? value : [value]
	const comps: BrComponent<any>[] = []
	for (const item of rawList) {
		if (item === null || item === undefined) {
			continue
		}

		if (typeof item === 'string' || typeof item === 'number') {
			comps.push(new BrElement('span', {}, [String(item)]))
		}
		else if (item instanceof State) {
			const v = item.value
			if (v !== null && v !== undefined) {
				if (typeof v === 'string' || typeof v === 'number') {
					comps.push(new BrElement('span', {}, [String(v)]))
				}
				else if (!Array.isArray(v)) {
					comps.push(v as BrComponent<any>)
				}
			}
		}
		else {
			comps.push(item as BrComponent<any>)
		}
	}

	return comps
}

function _clampByte(n: number): number {
	return Math.round(Math.min(255, Math.max(0, n)))
}

function _cacheResolvedColor(key: string, rgb: RgbColor): _ResolvedColor {
	const r = _clampByte(rgb.r)
	const g = _clampByte(rgb.g)
	const b = _clampByte(rgb.b)
	const opaque: RgbColor = { r, g, b, a: 1 }
	const onRgb = colorContrastRatio(opaque, _WHITE) >= colorContrastRatio(opaque, _BLACK)
		? '255, 255, 255'
		: '0, 0, 0'
	const resolved: _ResolvedColor = {
		rgb  : `${r}, ${g}, ${b}`,
		onRgb,
	}

	if (_colorCache.size >= _MAX_COLOR_CACHE) {
		const oldest = _colorCache.keys().next().value
		if (oldest !== undefined) {
			_colorCache.delete(oldest)
		}
	}

	_colorCache.set(key, resolved)
	return resolved
}

function _resolveTableColor(
	value: BrConfigColor
): { attr: string; rgb: string; onRgb: string } | undefined {
	if (typeof value === 'string') {
		const trimmed = value.trim()
		if (trimmed === '') {
			return undefined
		}

		const cached = _colorCache.get(trimmed)
		if (cached) {
			return { attr: trimmed, ...cached }
		}

		const parsed = parseColor(trimmed)
		if (!parsed) {
			return undefined
		}

		return { attr: trimmed, ..._cacheResolvedColor(trimmed, parsed) }
	}

	if (
		typeof value === 'object'
		&& value !== null
		&& Number.isFinite(value.r)
		&& Number.isFinite(value.g)
		&& Number.isFinite(value.b)
	) {
		const key = `rgb(${_clampByte(value.r)}, ${_clampByte(value.g)}, ${_clampByte(value.b)})`
		const cached = _colorCache.get(key)
		if (cached) {
			return { attr: key, ...cached }
		}

		return { attr: key, ..._cacheResolvedColor(key, value) }
	}

	return undefined
}

function _normalizeColorRef(
	ref: BrTableColorRef | null | undefined
): { value: BrConfigColor; variant?: BrTableColorVariant } | undefined {
	if (ref === null || ref === undefined || ref === '') {
		return undefined
	}

	if (typeof ref === 'object' && 'color' in ref) {
		const variant = isValidEnumValue(ref.variant, BrTable.ColorVariant)
			? ref.variant
			: undefined
		return { value: ref.color, variant }
	}

	return { value: ref }
}

/**
 * Estimates a column width in pixels for a given label or text sample.
 * Falls back to a character-width heuristic outside a real browser layout.
 */
export function calculateTableColumnWidth(text: string, padding = 32): number {
	if (typeof document === 'undefined' || !document.body) {
		return Math.max(_MINIMUM_COLUMN_WIDTH, Math.round(text.length * 8 + padding))
	}

	const span = document.createElement('span')
	span.textContent = text
	span.style.setProperty('display', 'block')
	span.style.setProperty('position', 'absolute')
	span.style.setProperty('visibility', 'hidden')
	span.style.setProperty('white-space', 'pre')
	document.body.append(span)
	const rect = typeof span.getBoundingClientRect === 'function'
		? span.getBoundingClientRect()
		: { width: 0 }
	span.remove()

	const measured = rect.width > 0 ? rect.width : text.length * 8
	return Math.max(_MINIMUM_COLUMN_WIDTH, Math.round(measured + padding))
}

/**
 * Reactive, accessible data table component supporting typed row objects,
 * opt-in column resizing (`resizable`), column reordering (`reorderable`),
 * column visibility toggling (`hideable`), column sorting, row selection,
 * cell/row background colors, and sticky headers.
 */
export class BrTable<T extends Record<string, unknown> = Record<string, unknown>>
	extends BrElement<'div'> {
	#ref               ?: HTMLDivElement
	#tableComp         ?: BrElement<'table'>
	#tableEl           ?: HTMLTableElement
	#captionEl         ?: HTMLTableCaptionElement
	#colgroupEl        ?: HTMLTableColElement
	#theadComp         ?: BrElement<'thead'>
	#theadEl           ?: HTMLTableSectionElement
	#tbodyComp         ?: BrElement<'tbody'>
	#tbodyEl           ?: HTMLTableSectionElement
	#options            : BrTableOptions<T>
	#resolvedOptions   ?: BrTableOptions<T>
	#localeState       ?: State<Locale>
	#instanceId         : string
	#columnState                 = new Map<string, _ColumnState<T>>()
	#columnsSynced               = false
	#hasLocalColumnOrderOverride = false
	#hasLocalHiddenOverride      = false
	#colElements                 = new Map<string, HTMLTableColElement>()
	#sortState         ?: BrTableSort | null
	#resizableOverride ?: boolean
	#hadResizable       = false
	#selectedKeys       = new Set<BrTableRowKey>()
	#subscribers        : (() => void)[] = []
	#renderComps        : BrComponent<any>[] = []
	#renderCleanups     : (() => void)[] = []

	/** Creates a data table with typed `BrTableOptions<T>`. */
	constructor(options: BrTableOptions<T>) {
		super('div', options, undefined, _tableDefault.key)
		this.#options = options
		this.#instanceId = `br-table-${++_nextTableId}`
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Current ordered list of all column IDs. */
	public get columnOrder(): string[] {
		return this.#getOrderedColumnStates().map((c) => c.id)
	}

	/** Currently hidden column IDs. */
	public get hiddenColumnIds(): string[] {
		const ids: string[] = []
		for (const state of this.#getOrderedColumnStates()) {
			if (this.#isColumnEffectivelyHidden(state)) {
				ids.push(state.id)
			}
		}

		return ids
	}

	/** Currently visible column IDs in active display order. */
	public get visibleColumnIds(): string[] {
		return this.#getVisibleColumnStates().map((entry) => entry.id)
	}

	/** Currently visible column definitions in active display order. */
	public get visibleColumns(): readonly BrTableColumn<T>[] {
		return this.#getVisibleColumnStates().map((entry) => entry.column)
	}

	/** Rows in their exact rendered order (applying client-side sorting unless `manualSort` is true). */
	public get sortedData(): readonly T[] {
		return this.#getSortedRows().map((entry) => entry.row)
	}

	/** Map of current column widths in pixels keyed by column ID. */
	public get columnWidths(): Record<string, number> {
		const widths: Record<string, number> = {}
		for (const state of this.#getOrderedColumnStates()) {
			widths[state.id] = state.width
		}

		return widths
	}

	/** Whether column resizing is currently enabled. */
	public get resizable(): boolean {
		return this.#isResizable()
	}

	/** Enables or disables column resizing and notifies `onResizableChange`. */
	public setResizable(resizable: boolean): void {
		const opt = this.#resolvedOptions ?? this.#options
		const next = Boolean(resizable)
		if (next) {
			this.#hadResizable = true
		}

		this.#resizableOverride = next
		if (opt.resizable instanceof State) {
			opt.resizable.set(next)
		}
		else {
			this.#updateAttributes()
			this.#renderTable()
		}

		opt.onResizableChange?.(next)
	}

	/** Active sort state, or `null` when unsorted. */
	public get sort(): BrTableSort | null {
		const opt = this.#resolvedOptions ?? this.#options
		if (opt.sort !== undefined) {
			return _readOption(opt.sort) ?? null
		}

		return this.#sortState ?? null
	}

	/** Currently selected row keys. */
	public get selectedKeys(): BrTableRowKey[] {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt.selectedKeys !== undefined
			? (_readOption(opt.selectedKeys) ?? [])
			: [...this.#selectedKeys]

		return this.#filterSelectableKeys(raw)
	}

	/** Updates a single column's width (clamped to `minWidth`/`maxWidth`) and notifies listeners. */
	public setColumnWidth(columnId: string, width: number): void {
		this.#ensureColumnState()
		const entry = this.#columnState.get(columnId)
		if (!entry) {
			return
		}

		const nextWidth = _clampWidth(width, entry.column)
		if (nextWidth === entry.width) {
			return
		}

		this.#columnState.set(columnId, { ...entry, width: nextWidth })
		const colEl = this.#colElements.get(columnId)
		if (colEl) {
			colEl.style.setProperty('width', `${nextWidth}px`)
		}

		this.#updateSeparatorAriaValue(columnId, nextWidth)
		const opt = this.#resolvedOptions ?? this.#options
		opt.onColumnResize?.(columnId, nextWidth, this.columnWidths)
	}

	/**
	 * Measures a visible column's natural content width without hiding the table,
	 * applies the clamped width, and returns the resulting pixel width.
	 */
	public fitColumnWidth(columnId: string): number {
		this.#ensureColumnState()
		const entry = this.#columnState.get(columnId)
		if (!entry) {
			return 0
		}

		const measured = this.#measureColumnFitWidth(columnId)
		const nextWidth = _clampWidth(measured, entry.column)
		this.setColumnWidth(columnId, nextWidth)
		return nextWidth
	}

	/** Auto-fits every currently visible column to its content width. */
	public fitAllColumns(): void {
		for (const entry of this.#getVisibleColumnStates()) {
			this.fitColumnWidth(entry.id)
		}
	}

	/** Shows or hides a column when hiding is permitted for that column. */
	public setColumnHidden(columnId: string, hidden: boolean): void {
		this.#ensureColumnState()
		const entry = this.#columnState.get(columnId)
		if (!entry || entry.column.hideable === false) {
			return
		}

		if (entry.hidden === hidden) {
			return
		}

		this.#columnState.set(columnId, { ...entry, hidden })
		this.#hasLocalHiddenOverride = true

		const opt = this.#resolvedOptions ?? this.#options
		const nextHidden = this.hiddenColumnIds
		if (opt.hiddenColumnIds instanceof State) {
			opt.hiddenColumnIds.set(nextHidden)
		}
		else {
			this.#renderTable()
		}

		opt.onColumnVisibilityChange?.(columnId, hidden, nextHidden)
	}

	/** Reorders columns to match `columnIds` (unknown IDs are ignored; omitted IDs stay at end). */
	public setColumnOrder(columnIds: readonly string[]): void {
		this.#ensureColumnState()
		const nextOrder = this.#applyColumnOrder(columnIds, false)
		this.#hasLocalColumnOrderOverride = true

		const opt = this.#resolvedOptions ?? this.#options
		if (opt.columnOrder instanceof State) {
			opt.columnOrder.set(nextOrder)
		}
		else {
			this.#renderTable()
		}

		opt.onColumnOrderChange?.(nextOrder)
	}

	/** Resets column order, widths, and visibility back to the initial column definitions. */
	public resetColumns(): void {
		this.#ensureColumnState()
		const ordered = [...this.#columnState.values()].sort(
			(a, b) => a.originalOrder - b.originalOrder
		)
		const hiddenChanges: { id: string; hidden: boolean }[] = []
		const widthChanges: { id: string; width: number }[] = []

		for (const entry of ordered) {
			const prevHidden = this.#isColumnEffectivelyHidden(entry)
			const nextWidth = _clampWidth(
				entry.column.width ?? _DEFAULT_COLUMN_WIDTH,
				entry.column
			)
			const nextHidden = entry.column.hideable === false
				? false
				: (entry.column.hidden ?? false)

			if (prevHidden !== nextHidden) {
				hiddenChanges.push({ id: entry.id, hidden: nextHidden })
			}

			if (entry.width !== nextWidth) {
				widthChanges.push({ id: entry.id, width: nextWidth })
			}

			this.#columnState.set(entry.id, {
				...entry,
				order : entry.originalOrder,
				width : nextWidth,
				hidden: nextHidden,
			})
		}

		this.#hasLocalColumnOrderOverride = true
		this.#hasLocalHiddenOverride = true

		const opt = this.#resolvedOptions ?? this.#options
		const nextOrder = this.columnOrder
		const nextHidden = this.hiddenColumnIds
		const nextWidths = this.columnWidths

		const orderState = opt.columnOrder instanceof State ? opt.columnOrder : undefined
		const hiddenState = opt.hiddenColumnIds instanceof State ? opt.hiddenColumnIds : undefined

		if (orderState || hiddenState) {
			State.batch(() => {
				if (orderState) {
					orderState.set(nextOrder)
				}
				if (hiddenState) {
					hiddenState.set(nextHidden)
				}
			})
		}
		else {
			this.#renderTable()
		}

		opt.onColumnOrderChange?.(nextOrder)
		for (const change of hiddenChanges) {
			opt.onColumnVisibilityChange?.(change.id, change.hidden, nextHidden)
		}
		for (const change of widthChanges) {
			opt.onColumnResize?.(change.id, change.width, nextWidths)
		}
	}

	/** Sets or clears the active sort state and notifies `onSortChange`. */
	public setSort(sort: BrTableSort | null): void {
		const opt = this.#resolvedOptions ?? this.#options
		this.#sortState = sort
		if (opt.sort instanceof State) {
			opt.sort.set(sort)
		}
		else {
			this.#renderTable()
		}

		opt.onSortChange?.(sort)
	}

	/** Replaces the current row selection with `keys` and notifies `onSelectionChange`. */
	public setSelectedKeys(keys: readonly BrTableRowKey[]): void {
		const mode = this.#getSelectionMode()
		const filtered = this.#filterSelectableKeys(keys)
		const nextKeys = mode === BrTable.SelectionMode.Single
			? (filtered.length > 0 ? [filtered[0]!] : [])
			: [...new Set(filtered)]

		this.#applySelection(nextKeys)
	}

	/** Clears all selected rows. */
	public clearSelection(): void {
		this.#applySelection([])
	}

	#getLabels(): Required<BrTableLabels> {
		const opt = this.#resolvedOptions ?? this.#options
		const localeLabels = this.#localeState?.value.table
		const custom = _readOption(opt.labels)
		if (!localeLabels && !custom) {
			return _DEFAULT_LABELS
		}

		return { ..._DEFAULT_LABELS, ...localeLabels, ...custom }
	}

	#isResizable(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		if (opt.resizable instanceof State) {
			return Boolean(opt.resizable.value)
		}

		if (this.#resizableOverride !== undefined) {
			return this.#resizableOverride
		}

		return Boolean(_readOption(opt.resizable))
	}

	#isResizableToggleEnabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt.enableResizableToggle) ?? true
	}

	#isReorderable(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt.reorderable))
	}

	#isHideable(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt.hideable))
	}

	#hasColumnMenu(): boolean {
		const hasBase = this.#isResizable() || this.#isReorderable() || this.#isHideable()
		return hasBase || (this.#hadResizable && this.#isResizableToggleEnabled())
	}

	#getSelectionMode(): BrTableSelectionMode | false {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt.selectable)
		if (raw && isValidEnumValue(raw, BrTable.SelectionMode)) {
			return raw
		}

		return false
	}

	#isRowSelectable(row: T, originalIndex: number): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return opt.isRowSelectable ? Boolean(opt.isRowSelectable(row, originalIndex)) : true
	}

	#getNonSelectableKeySet(): Set<BrTableRowKey> {
		const opt = this.#resolvedOptions ?? this.#options
		const nonSelectable = new Set<BrTableRowKey>()
		if (!opt.isRowSelectable) {
			return nonSelectable
		}

		const data = _readOption(opt.data) ?? []
		const selectable = new Set<BrTableRowKey>()
		for (let i = 0; i < data.length; i++) {
			const row = data[i]!
			const key = this.#getRowKey(row, i)
			if (this.#isRowSelectable(row, i)) {
				selectable.add(key)
				nonSelectable.delete(key)
			}
			else if (!selectable.has(key)) {
				nonSelectable.add(key)
			}
		}

		return nonSelectable
	}

	#filterSelectableKeys(keys: readonly BrTableRowKey[]): BrTableRowKey[] {
		const nonSelectable = this.#getNonSelectableKeySet()
		if (nonSelectable.size === 0) {
			return [...keys]
		}

		return keys.filter((key) => !nonSelectable.has(key))
	}

	#getSelectedKeySet(): Set<BrTableRowKey> {
		return new Set(this.selectedKeys)
	}

	#ensureColumnState(): void {
		if (!this.#columnsSynced) {
			this.#syncColumnsFromOption()
		}
	}

	#isColumnEffectivelyHidden(entry: _ColumnState<T>): boolean {
		return entry.hidden && entry.column.hideable !== false
	}

	#getOrderedColumnStates(): _ColumnState<T>[] {
		this.#ensureColumnState()
		return [...this.#columnState.values()].sort((a, b) => a.order - b.order)
	}

	#getVisibleColumnStates(): _ColumnState<T>[] {
		return this.#getOrderedColumnStates().filter(
			(entry) => !this.#isColumnEffectivelyHidden(entry)
		)
	}

	#applyColumnOrder(columnIds: readonly string[], sortRemainingByOriginal: boolean): string[] {
		const base = sortRemainingByOriginal
			? [...this.#columnState.values()].sort((a, b) => a.originalOrder - b.originalOrder)
			: this.#getOrderedColumnStates()
		const seen = new Set<string>()
		const nextOrder: string[] = []

		for (const id of columnIds) {
			if (this.#columnState.has(id) && !seen.has(id)) {
				seen.add(id)
				nextOrder.push(id)
			}
		}

		for (const state of base) {
			if (!seen.has(state.id)) {
				seen.add(state.id)
				nextOrder.push(state.id)
			}
		}

		for (let i = 0; i < nextOrder.length; i++) {
			const id = nextOrder[i]!
			const entry = this.#columnState.get(id)!
			this.#columnState.set(id, { ...entry, order: i })
		}

		return nextOrder
	}

	#applyHiddenColumnIds(hiddenIds: readonly string[]): void {
		const hiddenSet = new Set(hiddenIds)
		for (const entry of this.#columnState.values()) {
			const nextHidden = entry.column.hideable === false
				? false
				: hiddenSet.has(entry.id)
			if (entry.hidden !== nextHidden) {
				this.#columnState.set(entry.id, { ...entry, hidden: nextHidden })
			}
		}
	}

	#syncColumnOrderFromOption(resetOnUndefined = false): void {
		const opt = this.#resolvedOptions ?? this.#options
		const order = _readOption(opt.columnOrder)
		if (order !== undefined) {
			this.#applyColumnOrder(order, true)
		}
		else if (resetOnUndefined) {
			this.#applyColumnOrder([], true)
		}
	}

	#syncHiddenColumnsFromOption(resetOnUndefined = false): void {
		const opt = this.#resolvedOptions ?? this.#options
		const hiddenIds = _readOption(opt.hiddenColumnIds)
		if (hiddenIds !== undefined) {
			this.#applyHiddenColumnIds(hiddenIds)
		}
		else if (resetOnUndefined) {
			for (const entry of this.#columnState.values()) {
				const nextHidden = entry.column.hideable === false
					? false
					: (entry.column.hidden ?? false)
				if (entry.hidden !== nextHidden) {
					this.#columnState.set(entry.id, { ...entry, hidden: nextHidden })
				}
			}
		}
	}

	#syncColumnsFromOption(): void {
		const opt = this.#resolvedOptions ?? this.#options
		const columns = _readOption(opt.columns) ?? []
		const prevMap = this.#columnState
		const nextMap = new Map<string, _ColumnState<T>>()
		const surviving: _ColumnState<T>[] = []
		const added: _ColumnState<T>[] = []

		for (let i = 0; i < columns.length; i++) {
			const col = columns[i]!
			const prev = prevMap.get(col.id)
			const defaultHidden = col.hideable === false ? false : (col.hidden ?? false)
			const entry: _ColumnState<T> = {
				id           : col.id,
				column       : col,
				originalOrder: i,
				order        : prev ? prev.order : i,
				width        : prev
					? _clampWidth(prev.width, col)
					: _clampWidth(col.width ?? _DEFAULT_COLUMN_WIDTH, col),
				hidden       : prev
					? (col.hideable === false ? false : prev.hidden)
					: defaultHidden,
			}
			nextMap.set(col.id, entry)
			if (prev) {
				surviving.push(entry)
			}
			else {
				added.push(entry)
			}
		}

		surviving.sort((a, b) => a.order - b.order)
		const normalized = [...surviving, ...added]
		for (let i = 0; i < normalized.length; i++) {
			const entry = normalized[i]!
			nextMap.set(entry.id, { ...entry, order: i })
		}

		this.#columnState = nextMap
		this.#columnsSynced = true

		if (opt.columnOrder instanceof State || !this.#hasLocalColumnOrderOverride) {
			this.#syncColumnOrderFromOption()
		}

		if (opt.hiddenColumnIds instanceof State || !this.#hasLocalHiddenOverride) {
			this.#syncHiddenColumnsFromOption()
		}
	}

	#getRowKey(row: T, index: number): BrTableRowKey {
		const opt = this.#resolvedOptions ?? this.#options
		return opt.rowKey ? opt.rowKey(row, index) : index
	}

	#getSortedRows(): { row: T; originalIndex: number; key: BrTableRowKey }[] {
		this.#ensureColumnState()
		const opt = this.#resolvedOptions ?? this.#options
		const data = _readOption(opt.data) ?? []
		const entries = data.map((row, originalIndex) => ({
			row,
			originalIndex,
			key: this.#getRowKey(row, originalIndex),
		}))

		const activeSort = this.sort
		const manualSort = Boolean(_readOption(opt.manualSort))
		if (!activeSort || manualSort) {
			return entries
		}

		const colEntry = this.#columnState.get(activeSort.columnId)
		if (!colEntry || !colEntry.column.sortable) {
			return entries
		}

		const { sortable, field } = colEntry.column
		const factor = activeSort.direction === BrTable.SortDirection.Asc ? 1 : -1

		return [...entries].sort((a, b) => {
			let diff = 0
			if (typeof sortable === 'function') {
				diff = sortable(a.row, b.row)
			}
			else if (field !== undefined) {
				diff = _defaultCompare(a.row[field], b.row[field])
			}

			if (diff !== 0) {
				return diff * factor
			}

			return a.originalIndex - b.originalIndex
		})
	}

	#applySelection(nextKeys: BrTableRowKey[]): void {
		const opt = this.#resolvedOptions ?? this.#options
		const filteredKeys = this.#filterSelectableKeys(nextKeys)
		this.#selectedKeys = new Set(filteredKeys)
		if (opt.selectedKeys instanceof State) {
			opt.selectedKeys.set(filteredKeys)
		}
		else {
			this.#renderTable()
		}

		const data = _readOption(opt.data) ?? []
		const keySet = new Set(filteredKeys)
		const selectedRows: T[] = []
		for (let i = 0; i < data.length; i++) {
			const row = data[i]!
			if (this.#isRowSelectable(row, i) && keySet.has(this.#getRowKey(row, i))) {
				selectedRows.push(row)
			}
		}

		opt.onSelectionChange?.(filteredKeys, selectedRows)
	}

	#toggleRowSelection(key: BrTableRowKey): void {
		const mode = this.#getSelectionMode()
		if (!mode) {
			return
		}

		if (this.#getNonSelectableKeySet().has(key)) {
			return
		}

		if (mode === BrTable.SelectionMode.Single) {
			this.#applySelection([key])
			return
		}

		const current = this.#getSelectedKeySet()
		const next = new Set(current)
		if (next.has(key)) {
			next.delete(key)
		}
		else {
			next.add(key)
		}

		this.#applySelection([...next])
	}

	#toggleSelectAll(): void {
		if (this.#getSelectionMode() !== BrTable.SelectionMode.Multiple) {
			return
		}

		const selectableRows = this.#getSortedRows().filter(
			(r) => this.#isRowSelectable(r.row, r.originalIndex)
		)
		if (selectableRows.length === 0) {
			return
		}

		const current = this.#getSelectedKeySet()
		const allSelected = selectableRows.every((r) => current.has(r.key))
		if (allSelected) {
			this.#applySelection([])
		}
		else {
			this.#applySelection(selectableRows.map((r) => r.key))
		}
	}

	#toggleColumnSort(columnId: string): void {
		const entry = this.#columnState.get(columnId)
		if (!entry || !entry.column.sortable) {
			return
		}

		const current = this.sort
		let next: BrTableSort | null
		if (!current || current.columnId !== columnId) {
			next = { columnId, direction: BrTable.SortDirection.Asc }
		}
		else if (current.direction === BrTable.SortDirection.Asc) {
			next = { columnId, direction: BrTable.SortDirection.Desc }
		}
		else {
			next = null
		}

		this.setSort(next)
	}

	#measureColumnFitWidth(columnId: string): number {
		const tableEl = this.#tableEl
		if (!tableEl) {
			return this.#columnState.get(columnId)?.width ?? _DEFAULT_COLUMN_WIDTH
		}

		const visible = this.#getVisibleColumnStates()
		const visibleIndex = visible.findIndex((c) => c.id === columnId)
		if (visibleIndex < 0) {
			return this.#columnState.get(columnId)?.width ?? _DEFAULT_COLUMN_WIDTH
		}

		const offset = this.#getSelectionMode() ? 1 : 0
		const cellIndex = visibleIndex + offset
		const colEl = this.#colElements.get(columnId)

		const prevLayout = tableEl.style.getPropertyValue('table-layout')
		const prevColWidth = colEl?.style.getPropertyValue('width') ?? ''

		tableEl.style.setProperty('table-layout', 'auto')
		if (colEl) {
			colEl.style.setProperty('width', 'auto')
		}

		let maxWidth = 0
		const rows: HTMLTableRowElement[] = []
		if (this.#theadEl) {
			for (let i = 0; i < this.#theadEl.children.length; i++) {
				rows.push(this.#theadEl.children[i] as HTMLTableRowElement)
			}
		}
		if (this.#tbodyEl) {
			for (let i = 0; i < this.#tbodyEl.children.length; i++) {
				rows.push(this.#tbodyEl.children[i] as HTMLTableRowElement)
			}
		}

		for (const row of rows) {
			const cell = row.children[cellIndex] as HTMLElement | undefined
			if (
				!cell
				|| (typeof cell.getAttribute === 'function' && cell.getAttribute('br:empty') !== null)
			) {
				continue
			}

			const sw = cell.scrollWidth ?? 0
			const ow = cell.offsetWidth ?? 0
			maxWidth = Math.max(maxWidth, sw, ow)
		}

		if (prevLayout) {
			tableEl.style.setProperty('table-layout', prevLayout)
		}
		else {
			tableEl.style.removeProperty('table-layout')
		}

		if (colEl) {
			if (prevColWidth) {
				colEl.style.setProperty('width', prevColWidth)
			}
			else {
				colEl.style.removeProperty('width')
			}
		}

		if (maxWidth <= 0) {
			const entry = this.#columnState.get(columnId)
			return entry ? calculateTableColumnWidth(entry.column.label) : _DEFAULT_COLUMN_WIDTH
		}

		return Math.ceil(maxWidth + 4)
	}

	#updateSeparatorAriaValue(columnId: string, width: number): void {
		if (!this.#theadEl) {
			return
		}

		const headerRow = this.#theadEl.children[0] as HTMLElement | undefined
		if (!headerRow) {
			return
		}

		for (let i = 0; i < headerRow.children.length; i++) {
			const th = headerRow.children[i] as HTMLElement | undefined
			if (typeof th?.getAttribute === 'function' && th.getAttribute('br:column') === columnId) {
				for (let j = 0; j < th.children.length; j++) {
					const child = th.children[j] as HTMLElement | undefined
					if (
						typeof child?.getAttribute === 'function'
						&& child.getAttribute('role') === 'separator'
					) {
						child.setAttribute('aria-valuenow', String(width))
						return
					}
				}
			}
		}
	}

	#openColumnMenu(
		targetColumnId: string | null,
		anchorOrPoint: { anchor?: HTMLElement; pointer?: { x: number; y: number } }
	): void {
		if (!this.#hasColumnMenu()) {
			return
		}

		const labels = this.#getLabels()
		const resizable = this.#isResizable()
		const reorderable = this.#isReorderable()
		const hideable = this.#isHideable()
		const items: BrComponent<any>[] = []

		if (resizable && targetColumnId !== null) {
			const entry = this.#columnState.get(targetColumnId)
			if (entry) {
				items.push(
					new BrMenuItem(
						{
							onSelect: () => {
								this.fitColumnWidth(targetColumnId)
							},
						},
						[labels.fitColumn]
					),
					new BrMenuItem(
						{
							onSelect: () => {
								this.#openColumnWidthDialog(targetColumnId)
							},
						},
						[`${labels.columnWidth} (${entry.width} px)`]
					),
					new BrMenuItemDivider({})
				)
			}
		}

		if (resizable) {
			items.push(
				new BrMenuItem(
					{
						onSelect: () => {
							this.fitAllColumns()
						},
					},
					[labels.fitAllColumns]
				)
			)
		}

		if (reorderable) {
			items.push(
				new BrMenuItem(
					{
						onSelect: () => {
							this.#openReorderDialog()
						},
					},
					[labels.columnsAndOrder]
				)
			)
		}

		if (this.#isResizableToggleEnabled()) {
			const wrapState = new State(!resizable)
			items.push(
				new BrMenuItemCheckBox(
					{
						checked      : wrapState,
						closeOnSelect: true,
						onChange     : (checked) => {
							this.setResizable(!checked)
						},
					},
					[labels.wrapText]
				)
			)
		}

		if (hideable) {
			if (items.length > 0) {
				items.push(new BrMenuItemDivider({}))
			}

			const columnItems: BrMenuItemCheckBox[] = []
			for (const entry of this.#getOrderedColumnStates()) {
				const checkedState = new State(!this.#isColumnEffectivelyHidden(entry))
				columnItems.push(
					new BrMenuItemCheckBox(
						{
							checked      : checkedState,
							disabled     : entry.column.hideable === false,
							closeOnSelect: false,
							onChange     : (checked) => {
								this.setColumnHidden(entry.id, !checked)
							},
						},
						[entry.column.label]
					)
				)
			}

			items.push(
				new BrSubMenu(
					{
						label        : labels.columns,
						closeOnSelect: false,
					},
					columnItems
				)
			)
		}

		if (items.length === 0) {
			return
		}

		const menu = new BrMenu({ ariaLabel: labels.tableOptions }, items)
		const host = this.#ref ?? resolveConfigContainer(undefined, anchorOrPoint.anchor)
		if (host) {
			host.append(...menu.nodes())
		}

		void menu.open({
			anchor  : anchorOrPoint.anchor,
			pointer : anchorOrPoint.pointer,
			position: anchorOrPoint.anchor ? BrPopover.Position.CenterBottomToLeft : undefined,
		}).finally(() => menu.remove())
	}

	#openColumnWidthDialog(
		columnId: string,
		options?: { host?: ParentNode; onSave?: () => void }
	): void {
		const entry = this.#columnState.get(columnId)
		if (!entry) {
			return
		}

		const labels = this.#getLabels()
		const widthState = new State(String(entry.width))
		const min = Math.max(_MINIMUM_COLUMN_WIDTH, entry.column.minWidth ?? _MINIMUM_COLUMN_WIDTH)
		let dialog!: BrDialog

		const saveWidth = () => {
			const parsed = Number(widthState.value)
			if (Number.isFinite(parsed) && parsed > 0) {
				this.setColumnWidth(columnId, parsed)
				options?.onSave?.()
			}

			dialog.close('save')
		}

		const form = new BrElement(
			'form',
			{
				className: BrTable.Classes.WidthForm,
				events   : {
					submit: (ev) => {
						ev.preventDefault()
						saveWidth()
					},
				},
			},
			[
				new BrElement('p', {}, [`${labels.columnLabel}: ${entry.column.label}`]),
				new BrInput({
					type     : BrInput.Type.Number,
					value    : widthState,
					min,
					max      : entry.column.maxWidth,
					ariaLabel: labels.widthPxLabel,
				}),
				new BrButton(
					{
						type   : BrButton.Type.Button,
						variant: [BrButton.Variant.Tonal],
						events : {
							click: () => {
								const fit = _clampWidth(
									this.#measureColumnFitWidth(columnId),
									entry.column
								)
								widthState.set(String(fit))
							},
						},
					},
					[labels.useFitWidth]
				),
			]
		)

		dialog = new BrDialog(
			{
				style : { width: '22rem' },
				header: [labels.columnWidthDialogTitle],
				footer: [
					new BrButton(
						{
							type   : BrButton.Type.Button,
							variant: [BrButton.Variant.Tonal],
							events : { click: () => dialog.close('cancel') },
						},
						[new BrIcon(Close), labels.cancel]
					),
					new BrButton(
						{
							type   : BrButton.Type.Button,
							variant: [BrButton.Variant.Filled],
							events : { click: saveWidth },
						},
						[new BrIcon(Save), labels.save]
					),
				],
			},
			[form]
		)

		const host = options?.host ?? resolveConfigContainer(undefined, this.#ref) ?? this.#ref
		if (host) {
			host.append(...dialog.nodes())
		}

		void dialog.open().finally(() => dialog.remove())
	}

	#openReorderDialog(): void {
		const labels = this.#getLabels()
		const resizable = this.#isResizable()
		const host = resolveConfigContainer(undefined, this.#ref) ?? this.#ref
		let tempOrder = this.columnOrder
		let dialog!: BrDialog

		const buildItems = (): BrListItem[] => {
			const items: BrListItem[] = []
			for (let i = 0; i < tempOrder.length; i++) {
				const colId = tempOrder[i]!
				const entry = this.#columnState.get(colId)
				if (!entry) {
					continue
				}

				const actions: BrComponent<any>[] = []
				if (resizable) {
					actions.push(
						new BrButton(
							{
								type   : BrButton.Type.Button,
								size   : BrButton.Size.Small,
								variant: [BrButton.Variant.Tonal],
								events : {
									click: () => {
										this.#openColumnWidthDialog(colId, {
											host,
											onSave: () => itemsState.set(buildItems()),
										})
									},
								},
							},
							[`${entry.width} px`]
						)
					)
				}

				items.push(
					new BrListItem(
						{
							attributes: { 'data-id': colId },
							trailing  : actions.length > 0 ? actions : undefined,
						},
						[entry.column.label]
					)
				)
			}

			return items
		}

		const itemsState = new State<BrListItem[]>(buildItems())

		const listComp = new BrList(
			{
				className     : BrTable.Classes.ReorderList,
				variant       : BrList.Variant.Outlined,
				size          : BrList.Size.Small,
				dividers      : true,
				reorderable   : true,
				reorderTrigger: BrList.ReorderTrigger.Item,
				onReorder     : ({ from, to }) => {
					const next = [...tempOrder]
					const [moved] = next.splice(from, 1)
					if (moved === undefined) {
						return
					}

					next.splice(to, 0, moved)
					tempOrder = next
					itemsState.set(buildItems())
				},
			},
			itemsState
		)

		dialog = new BrDialog(
			{
				style : { width: '32rem' },
				header: [labels.columnOrderDialogTitle],
				footer: [
					new BrButton(
						{
							type   : BrButton.Type.Button,
							variant: [BrButton.Variant.Tonal],
							events : { click: () => dialog.close('cancel') },
						},
						[new BrIcon(Close), labels.cancel]
					),
					new BrButton(
						{
							type   : BrButton.Type.Button,
							variant: [BrButton.Variant.Tonal],
							events : {
								click: () => {
									this.resetColumns()
									dialog.close('reset')
								},
							},
						},
						[new BrIcon(Refresh), labels.reset]
					),
					new BrButton(
						{
							type   : BrButton.Type.Button,
							variant: [BrButton.Variant.Filled],
							events : {
								click: () => {
									this.setColumnOrder(tempOrder)
									dialog.close('save')
								},
							},
						},
						[new BrIcon(Save), labels.save]
					),
				],
			},
			[
				new BrElement('p', {}, [labels.reorderHint]),
				listComp,
			]
		)

		if (host) {
			host.append(...dialog.nodes())
		}

		void dialog.open().finally(() => dialog.remove())
	}

	#getDefaultColorVariant(): BrTableColorVariant {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt.colorVariant)
		return isValidEnumValue(raw, BrTable.ColorVariant)
			? raw
			: BrTable.ColorVariant.Tonal
	}

	#applyElementColor(
		el: HTMLElement,
		rawRef: BrTableColorRef | null | undefined,
		target: 'row' | 'cell',
		defaultVariant: BrTableColorVariant
	): void {
		const ref = _normalizeColorRef(rawRef)
		if (!ref) {
			return
		}

		const resolved = _resolveTableColor(ref.value)
		if (!resolved) {
			return
		}

		const variant = ref.variant ?? defaultVariant
		el.setAttribute(BrTable.Attributes.Color, resolved.attr)
		el.setAttribute(BrTable.Attributes.ColorVariant, variant)
		el.style.setProperty(`--br-table-${target}-color`, resolved.rgb)
		el.style.setProperty(`--br-table-${target}-on-color`, resolved.onRgb)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _tableDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#localeState = resolveLocaleState(ref)
		this.#ref = ref
		ref.classList.add(BrTable.Classes.Table)

		const tableComp = new BrElement('table', opt.parts?.table)
		const theadComp = new BrElement('thead', opt.parts?.thead)
		const tbodyComp = new BrElement('tbody', opt.parts?.tbody)
		this.#tableComp = tableComp
		this.#theadComp = theadComp
		this.#tbodyComp = tbodyComp

		const tableEl = tableComp.element()
		const theadEl = theadComp.element()
		const tbodyEl = tbodyComp.element()
		this.#tableEl = tableEl
		this.#theadEl = theadEl
		this.#tbodyEl = tbodyEl

		tableEl.append(theadEl, tbodyEl)
		ref.append(tableEl)

		const onTheadContextMenu = (ev: MouseEvent) => {
			if (!this.#hasColumnMenu()) {
				return
			}

			ev.preventDefault()
			this.#openColumnMenu(null, { pointer: { x: ev.clientX, y: ev.clientY } })
		}
		theadEl.addEventListener('contextmenu', onTheadContextMenu)
		this.#subscribers.push(() => {
			theadEl.removeEventListener('contextmenu', onTheadContextMenu)
		})

		const structStates: unknown[] = [
			opt.columns,
			opt.columnOrder,
			opt.hiddenColumnIds,
			opt.data,
			opt.colorVariant,
			opt.resizable,
			opt.enableResizableToggle,
			opt.reorderable,
			opt.hideable,
			opt.selectable,
			opt.selectedKeys,
			opt.sort,
			opt.manualSort,
			opt.labels,
			this.#localeState,
		]
		for (const prop of structStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					if (prop === opt.columns) {
						this.#syncColumnsFromOption()
					}
					else if (prop === opt.columnOrder) {
						this.#syncColumnOrderFromOption(true)
					}
					else if (prop === opt.hiddenColumnIds) {
						this.#syncHiddenColumnsFromOption(true)
					}
					this.#updateAttributes()
					this.#renderTable()
				}))
			}
		}

		const attrStates: unknown[] = [
			opt.stickyHeader,
			opt.striped,
			opt.bordered,
			opt.hoverable,
			opt.caption,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#updateAttributes()))
			}
		}

		this.#syncColumnsFromOption()
		if (this.#isResizable()) {
			this.#hadResizable = true
		}
		this.#updateAttributes()
		this.#renderTable()
	}

	#updateAttributes(): void {
		const ref = this.#ref
		const tableEl = this.#tableEl
		if (!ref || !tableEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		if (this.#isResizable()) {
			this.#hadResizable = true
		}

		ref.setAttribute(BrTable.Attributes.Resizable, String(this.#isResizable()))
		ref.setAttribute(BrTable.Attributes.StickyHeader, String(Boolean(_readOption(opt.stickyHeader))))
		ref.setAttribute(BrTable.Attributes.Striped, String(Boolean(_readOption(opt.striped))))
		ref.setAttribute(BrTable.Attributes.Bordered, String(Boolean(_readOption(opt.bordered))))
		ref.setAttribute(
			BrTable.Attributes.Hoverable,
			String(_readOption(opt.hoverable) ?? true)
		)

		_setAttrOrRemove(tableEl, 'aria-label', _readOption(opt.ariaLabel))
		_setAttrOrRemove(tableEl, 'aria-labelledby', _readOption(opt.ariaLabelledBy))
		_setAttrOrRemove(tableEl, 'aria-describedby', _readOption(opt.ariaDescribedBy))

		const caption = _readOption(opt.caption)
		if (caption) {
			if (!this.#captionEl) {
				this.#captionEl = document.createElement('caption')
				tableEl.insertBefore(this.#captionEl, tableEl.firstChild)
			}

			this.#captionEl.textContent = caption
		}
		else if (this.#captionEl) {
			this.#captionEl.remove()
			this.#captionEl = undefined
		}
	}

	#clearRenderedContent(): void {
		this.#renderCleanups.forEach((fn) => fn())
		this.#renderCleanups.length = 0
		this.#renderComps.forEach((c) => c.remove())
		this.#renderComps.length = 0
		this.#colElements.clear()
	}

	#renderTable(): void {
		const tableEl = this.#tableEl
		const theadEl = this.#theadEl
		const tbodyEl = this.#tbodyEl
		if (!tableEl || !theadEl || !tbodyEl) {
			return
		}

		this.#clearRenderedContent()

		const opt = this.#resolvedOptions ?? this.#options
		const labels = this.#getLabels()
		const visibleCols = this.#getVisibleColumnStates()
		const resizable = this.#isResizable()
		const hasMenu = this.#hasColumnMenu()
		const selectionMode = this.#getSelectionMode()
		const selectedSet = this.#getSelectedKeySet()
		const activeSort = this.sort
		const rows = this.#getSortedRows()

		// 1. Sync <colgroup> when resizable
		if (resizable) {
			if (!this.#colgroupEl) {
				this.#colgroupEl = document.createElement('colgroup') as HTMLTableColElement
			}

			const cols: HTMLTableColElement[] = []
			if (selectionMode) {
				const selCol = document.createElement('col')
				selCol.setAttribute('br:selection', '')
				cols.push(selCol)
			}

			for (const entry of visibleCols) {
				const colEl = document.createElement('col')
				colEl.style.setProperty('width', `${entry.width}px`)
				this.#colElements.set(entry.id, colEl)
				cols.push(colEl)
			}

			if (hasMenu) {
				const optCol = document.createElement('col')
				optCol.setAttribute('br:options', '')
				cols.push(optCol)
			}

			const fillerCol = document.createElement('col')
			fillerCol.setAttribute('br:filler', '')
			cols.push(fillerCol)

			this.#colgroupEl.replaceChildren(...cols)
			if (this.#colgroupEl.parentNode !== tableEl) {
				tableEl.insertBefore(this.#colgroupEl, theadEl)
			}
		}
		else if (this.#colgroupEl) {
			this.#colgroupEl.remove()
			this.#colgroupEl = undefined
		}

		// 2. Render <thead>
		const headRow = document.createElement('tr')

		if (selectionMode) {
			const selTh = document.createElement('th')
			selTh.setAttribute('scope', 'col')
			selTh.setAttribute('br:selection', '')
			if (selectionMode === BrTable.SelectionMode.Multiple) {
				const selectableRows = rows.filter(
					(r) => this.#isRowSelectable(r.row, r.originalIndex)
				)
				const hasSelectableRows = selectableRows.length > 0
				const allSelected = hasSelectableRows
					&& selectableRows.every((r) => selectedSet.has(r.key))
				const someSelected = hasSelectableRows
					&& !allSelected
					&& selectableRows.some((r) => selectedSet.has(r.key))
				const selectAllCb = new BrCheckBox({
					checked      : allSelected,
					indeterminate: someSelected,
					disabled     : !hasSelectableRows,
					size         : BrCheckBox.Size.Small,
					ariaLabel    : labels.selectAll,
					parts        : {
						input: {
							events: {
								change: () => this.#toggleSelectAll(),
							},
						},
					},
				})
				this.#renderComps.push(selectAllCb)
				selTh.append(selectAllCb.element())
			}

			headRow.append(selTh)
		}

		for (const entry of visibleCols) {
			const { column } = entry
			const th = document.createElement('th')
			th.setAttribute('scope', 'col')
			th.setAttribute('br:column', entry.id)

			if (column.align && isValidEnumValue(column.align, BrTable.Align)) {
				th.setAttribute('br:align', column.align)
			}

			if (hasMenu) {
				const onThContextMenu = (ev: MouseEvent) => {
					ev.preventDefault()
					ev.stopPropagation()
					this.#openColumnMenu(entry.id, { pointer: { x: ev.clientX, y: ev.clientY } })
				}
				th.addEventListener('contextmenu', onThContextMenu)
				this.#renderCleanups.push(() => {
					th.removeEventListener('contextmenu', onThContextMenu)
				})
			}

			const headerNodes: Node[] = []
			if (column.header !== undefined) {
				const comps = _normalizeCellChildren(column.header)
				for (const c of comps) {
					this.#renderComps.push(c)
					headerNodes.push(...c.nodes())
				}
			}
			else {
				headerNodes.push(document.createTextNode(column.label))
			}

			if (column.sortable) {
				const isSorted = activeSort?.columnId === entry.id
				const sortDir = isSorted ? activeSort.direction : undefined
				th.setAttribute(
					'aria-sort',
					sortDir === BrTable.SortDirection.Asc
						? 'ascending'
						: sortDir === BrTable.SortDirection.Desc
							? 'descending'
							: 'none'
				)

				const sortBtn = document.createElement('button')
				sortBtn.type = 'button'
				sortBtn.setAttribute('br:sort-trigger', '')
				sortBtn.setAttribute('aria-label', `${labels.sortBy} ${column.label}`)

				const labelSpan = document.createElement('span')
				labelSpan.append(...headerNodes)

				const iconSpan = document.createElement('span')
				iconSpan.setAttribute('br:sort-icon', '')
				iconSpan.setAttribute('aria-hidden', 'true')
				const iconPath = sortDir === BrTable.SortDirection.Asc
					? ArrowUpward
					: sortDir === BrTable.SortDirection.Desc
						? ArrowDownward
						: SwapVert
				const sortIcon = new BrIcon(iconPath)
				this.#renderComps.push(sortIcon)
				iconSpan.append(sortIcon.element())

				sortBtn.append(labelSpan, iconSpan)
				const onSortClick = () => this.#toggleColumnSort(entry.id)
				sortBtn.addEventListener('click', onSortClick)
				this.#renderCleanups.push(() => {
					sortBtn.removeEventListener('click', onSortClick)
				})
				th.append(sortBtn)
			}
			else {
				th.append(...headerNodes)
			}

			if (resizable) {
				const handle = this.#createResizeHandle(entry, labels)
				th.append(handle)
			}

			headRow.append(th)
		}

		if (hasMenu) {
			const optTh = document.createElement('th')
			optTh.setAttribute('scope', 'col')
			optTh.setAttribute('br:options', '')
			const optBtn = new BrButton(
				{
					type      : BrButton.Type.Button,
					size      : BrButton.Size.Small,
					variant   : [BrButton.Variant.Icon],
					attributes: { 'aria-label': labels.tableOptions },
					events    : {
						click: () => {
							this.#openColumnMenu(null, { anchor: optBtn.element() })
						},
					},
				},
				[new BrIcon(MoreHoriz)]
			)
			this.#renderComps.push(optBtn)
			optTh.append(optBtn.element())
			headRow.append(optTh)
		}

		if (resizable) {
			// Trailing width:auto filler keeps table-layout:fixed column widths exact
			const fillerTh = document.createElement('th')
			fillerTh.setAttribute('br:filler', '')
			fillerTh.setAttribute('aria-hidden', 'true')
			headRow.append(fillerTh)
		}

		theadEl.replaceChildren(headRow)

		// 3. Render <tbody>
		const bodyRows: HTMLTableRowElement[] = []
		const totalColSpan =
			(selectionMode ? 1 : 0)
			+ visibleCols.length
			+ (hasMenu ? 1 : 0)
			+ (resizable ? 1 : 0)

		if (rows.length === 0) {
			const emptyTr = document.createElement('tr')
			emptyTr.setAttribute('br:empty', '')
			const emptyTd = document.createElement('td')
			emptyTd.setAttribute('br:empty', '')
			emptyTd.setAttribute('colspan', String(Math.max(1, totalColSpan)))

			if (opt.empty !== undefined) {
				const emptyComps = _normalizeCellChildren(opt.empty)
				for (const c of emptyComps) {
					this.#renderComps.push(c)
					emptyTd.append(...c.nodes())
				}
			}
			else {
				emptyTd.textContent = labels.empty
			}

			emptyTr.append(emptyTd)
			bodyRows.push(emptyTr)
		}
		else {
			const radioGroupName = `${this.#instanceId}-select`
			const defaultColorVariant = this.#getDefaultColorVariant()
			for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
				const { row, originalIndex, key } = rows[rowIdx]!
				const rowOpts = opt.rowOptions?.(row, originalIndex)
				const trComp = new BrElement('tr', rowOpts)
				this.#renderComps.push(trComp)
				const tr = trComp.element()

				if (opt.rowColor) {
					this.#applyElementColor(
						tr,
						opt.rowColor(row, originalIndex),
						'row',
						defaultColorVariant
					)
				}

				const rowSelectable = this.#isRowSelectable(row, originalIndex)
				const isSelected = rowSelectable && selectedSet.has(key)
				if (selectionMode && rowSelectable) {
					tr.setAttribute('aria-selected', String(isSelected))
				}

				if (opt.onRowClick) {
					tr.setAttribute('br:clickable', 'true')
					if (tr.getAttribute('tabindex') === null) {
						tr.setAttribute('tabindex', '0')
					}

					const onClick = (ev: Event) => {
						opt.onRowClick?.(row, originalIndex, ev)
					}
					const onKeyDown = (ev: KeyboardEvent) => {
						if (ev.defaultPrevented || isEditableTarget(ev.target)) {
							return
						}

						if (ev.key === 'Enter' || ev.key === ' ') {
							ev.preventDefault()
							opt.onRowClick?.(row, originalIndex, ev)
						}
					}
					tr.addEventListener('click', onClick)
					tr.addEventListener('keydown', onKeyDown)
					this.#renderCleanups.push(() => {
						tr.removeEventListener('click', onClick)
						tr.removeEventListener('keydown', onKeyDown)
					})
				}

				if (selectionMode) {
					const selTd = document.createElement('td')
					selTd.setAttribute('br:selection', '')
					if (rowSelectable) {
						const onCellClick = (ev: Event) => ev.stopPropagation()
						selTd.addEventListener('click', onCellClick)
						this.#renderCleanups.push(() => {
							selTd.removeEventListener('click', onCellClick)
						})

						if (selectionMode === BrTable.SelectionMode.Multiple) {
							const cb = new BrCheckBox({
								checked  : isSelected,
								size     : BrCheckBox.Size.Small,
								ariaLabel: `${labels.selectRow} ${rowIdx + 1}`,
								parts    : {
									input: {
										events: {
											change: () => this.#toggleRowSelection(key),
										},
									},
								},
							})
							this.#renderComps.push(cb)
							selTd.append(cb.element())
						}
						else {
							const radio = new BrRadioButton({
								name     : radioGroupName,
								value    : String(key),
								checked  : isSelected,
								size     : BrRadioButton.Size.Small,
								ariaLabel: `${labels.selectRow} ${rowIdx + 1}`,
								parts    : {
									input: {
										events: {
											change: () => this.#toggleRowSelection(key),
										},
									},
								},
							})
							this.#renderComps.push(radio)
							selTd.append(radio.element())
						}
					}

					tr.append(selTd)
				}

				for (const entry of visibleCols) {
					const { column } = entry
					const tip = column.tooltip?.(row, originalIndex)
					const hasTooltip = tip !== undefined && tip !== null && tip !== ''
					const tdComp = hasTooltip ? new BrElement('td') : undefined
					const td = tdComp ? tdComp.element() : document.createElement('td')

					if (column.align && isValidEnumValue(column.align, BrTable.Align)) {
						td.setAttribute('br:align', column.align)
					}

					if (column.cellColor) {
						this.#applyElementColor(
							td,
							column.cellColor(row, originalIndex),
							'cell',
							defaultColorVariant
						)
					}

					if (column.cell) {
						const cellContent = column.cell(row, originalIndex)
						if (typeof cellContent === 'string' || typeof cellContent === 'number') {
							td.textContent = String(cellContent)
						}
						else {
							const comps = _normalizeCellChildren(cellContent)
							for (const c of comps) {
								this.#renderComps.push(c)
								td.append(...c.nodes())
							}
						}
					}
					else if (column.field !== undefined) {
						const rawVal = row[column.field]
						td.textContent = rawVal === null || rawVal === undefined
							? ''
							: String(rawVal)
					}

					if (hasTooltip && tdComp) {
						const tooltipComp = new BrTooltip({ content: tip }, [tdComp])
						this.#renderComps.push(tooltipComp)
						tr.append(...tooltipComp.nodes())
					}
					else {
						tr.append(td)
					}
				}

				if (hasMenu) {
					const optTd = document.createElement('td')
					optTd.setAttribute('br:options', '')
					tr.append(optTd)
				}

				if (resizable) {
					const fillerTd = document.createElement('td')
					fillerTd.setAttribute('br:filler', '')
					fillerTd.setAttribute('aria-hidden', 'true')
					tr.append(fillerTd)
				}

				bodyRows.push(tr)
			}
		}

		tbodyEl.replaceChildren(...bodyRows)
	}

	#createResizeHandle(
		entry: _ColumnState<T>,
		labels: Required<BrTableLabels>
	): HTMLDivElement {
		const handle = document.createElement('div')
		const min = Math.max(_MINIMUM_COLUMN_WIDTH, entry.column.minWidth ?? _MINIMUM_COLUMN_WIDTH)
		handle.setAttribute('role', 'separator')
		handle.setAttribute('aria-orientation', 'vertical')
		handle.setAttribute('tabindex', '0')
		handle.setAttribute('aria-label', `${labels.resizeColumn} ${entry.column.label}`)
		handle.setAttribute('aria-valuemin', String(min))
		handle.setAttribute('aria-valuenow', String(entry.width))
		if (entry.column.maxWidth !== undefined) {
			handle.setAttribute('aria-valuemax', String(entry.column.maxWidth))
		}

		let dragging = false
		let startX = 0
		let startWidth = entry.width
		let liveWidth = entry.width

		const onPointerDown = (ev: PointerEvent) => {
			ev.preventDefault()
			ev.stopPropagation()
			dragging = true
			startX = ev.clientX
			startWidth = this.#columnState.get(entry.id)?.width ?? entry.width
			liveWidth = startWidth
			handle.setAttribute('br:dragging', 'true')
			if (typeof handle.setPointerCapture === 'function') {
				try {
					handle.setPointerCapture(ev.pointerId)
				}
				catch {
					// Ignore synthetic events without an active pointer ID
				}
			}
		}

		const onPointerMove = (ev: PointerEvent) => {
			if (!dragging) {
				return
			}

			const sign = isRtlElement(this.#ref) ? -1 : 1
			const delta = (ev.clientX - startX) * sign
			liveWidth = _clampWidth(startWidth + delta, entry.column)
			const colEl = this.#colElements.get(entry.id)
			if (colEl) {
				colEl.style.setProperty('width', `${liveWidth}px`)
			}

			handle.setAttribute('aria-valuenow', String(liveWidth))
		}

		const finishDrag = (ev: PointerEvent) => {
			if (!dragging) {
				return
			}

			dragging = false
			handle.removeAttribute('br:dragging')
			if (typeof handle.releasePointerCapture === 'function') {
				try {
					handle.releasePointerCapture(ev.pointerId)
				}
				catch {
					// Ignore synthetic events without an active pointer ID
				}
			}

			this.setColumnWidth(entry.id, liveWidth)
		}

		const onDblClick = (ev: MouseEvent) => {
			ev.stopPropagation()
			this.fitColumnWidth(entry.id)
		}

		const onKeyDown = (ev: KeyboardEvent) => {
			const step = ev.shiftKey ? _KEYBOARD_RESIZE_STEP_LARGE : _KEYBOARD_RESIZE_STEP
			const current = this.#columnState.get(entry.id)?.width ?? entry.width
			const rtl = isRtlElement(this.#ref)
			const shrinkKey = rtl ? 'ArrowRight' : 'ArrowLeft'
			const growKey = rtl ? 'ArrowLeft' : 'ArrowRight'
			if (ev.key === shrinkKey) {
				ev.preventDefault()
				this.setColumnWidth(entry.id, current - step)
			}
			else if (ev.key === growKey) {
				ev.preventDefault()
				this.setColumnWidth(entry.id, current + step)
			}
			else if (ev.key === 'Enter' || ev.key === ' ') {
				ev.preventDefault()
				this.fitColumnWidth(entry.id)
			}
		}

		handle.addEventListener('pointerdown', onPointerDown)
		handle.addEventListener('pointermove', onPointerMove)
		handle.addEventListener('pointerup', finishDrag)
		handle.addEventListener('pointercancel', finishDrag)
		handle.addEventListener('dblclick', onDblClick)
		handle.addEventListener('keydown', onKeyDown)

		this.#renderCleanups.push(() => {
			handle.removeEventListener('pointerdown', onPointerDown)
			handle.removeEventListener('pointermove', onPointerMove)
			handle.removeEventListener('pointerup', finishDrag)
			handle.removeEventListener('pointercancel', finishDrag)
			handle.removeEventListener('dblclick', onDblClick)
			handle.removeEventListener('keydown', onKeyDown)
		})

		return handle
	}

	#onRemove(): void {
		this.#subscribers.forEach((fn) => fn())
		this.#subscribers.length = 0
		this.#clearRenderedContent()
		this.#captionEl?.remove()
		this.#colgroupEl?.remove()
		this.#theadComp?.remove()
		this.#tbodyComp?.remove()
		this.#tableComp?.remove()
		this.#captionEl = undefined
		this.#colgroupEl = undefined
		this.#theadComp = undefined
		this.#theadEl = undefined
		this.#tbodyComp = undefined
		this.#tbodyEl = undefined
		this.#tableComp = undefined
		this.#tableEl = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
	}

	/** Scoped default provider propagating `BrTableDefaultOptions` to descendant `BrTable`s. */
	static Default: BrDefaultProvider<BrTableDefaultOptions> = _tableDefault.Default

	/** CSS class names applied by `BrTable`. */
	static Classes = {
		ReorderList: 'br:table-reorder-list',
		Table      : 'br:table',
		WidthForm  : 'br:table-width-form',
	} as const

	/** Custom `br:*` attributes written by `BrTable`. */
	static Attributes = {
		Bordered    : 'br:bordered',
		Color       : 'br:color',
		ColorVariant: 'br:color-variant',
		Hoverable   : 'br:hoverable',
		Resizable   : 'br:resizable',
		StickyHeader: 'br:sticky-header',
		Striped     : 'br:striped',
	} as const

	/** Visual style variants for colored cells and rows. */
	static ColorVariant = {
		Tonal : 'tonal',
		Filled: 'filled',
	} as const

	/** Horizontal alignment presets for `BrTableColumn.align`. */
	static Align = {
		Start : 'start',
		Center: 'center',
		End   : 'end',
	} as const

	/** Sort direction constants for `BrTableSort.direction`. */
	static SortDirection = {
		Asc : 'asc',
		Desc: 'desc',
	} as const

	/** Row selection mode presets for `selectable`. */
	static SelectionMode = {
		Single  : 'single',
		Multiple: 'multiple',
	} as const
}
