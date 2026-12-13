import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { DateParts, DateRange } from "../_datetime.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { Locale } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { ChevronLeft, ChevronRight, Close, Today } from "../../enums/icons.enum.ts"
import { BrButton } from "../button/button.ts"
import { withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { isEditableTarget, isRtlElement } from "../_utils.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import {
	addDays,
	addMonths,
	compareDate,
	createDate,
	dateToParts,
	daysInMonth,
	formatIsoDate,
	getDayOfWeek,
	getMonthGrid,
	getMonthLabels,
	getWeekdayLabels,
	isSameDate,
	normalizeDate,
	todayDate,
} from "../_datetime.ts"
import './date-picker-view.css.ts'

export type { DateParts, DateRange }

/** Selection behavior preset for `BrDatePickerView` and `BrDatePicker`. */
export type BrDatePickerSelectionMode =
	(typeof BrDatePickerView.SelectionMode)[keyof typeof BrDatePickerView.SelectionMode]

/** Active calendar zoom level for `BrDatePickerView`. */
export type BrDatePickerCalendarView =
	(typeof BrDatePickerView.View)[keyof typeof BrDatePickerView.View]

/** Internal descendant element options accepted by `BrDatePickerViewOptions.parts`. */
export type BrDatePickerViewParts = {
	header?: BrElementOptions<'div'>
	grid  ?: BrElementOptions<'div'>
	footer?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrDatePickerView`, supporting single or range selection,
 * `selectable: false` read-only viewing, `days`/`months`/`years` drill-down views,
 * `min`/`max` bounds, custom `isDateDisabled`, `firstDayOfWeek`, and `locale`.
 */
export type BrDatePickerViewOptions = BrElementOptions<'div'> & {
	value          ?: OptionalStateData<Date | undefined>
	range          ?: OptionalStateData<DateRange>
	selectionMode  ?: OptionalStateData<BrDatePickerSelectionMode>
	selectable     ?: OptionalStateData<boolean>
	view           ?: OptionalStateData<BrDatePickerCalendarView>
	focusedDate    ?: OptionalStateData<Date>
	min            ?: OptionalStateData<Date>
	max            ?: OptionalStateData<Date>
	isDateDisabled ?: (date: Date) => boolean
	firstDayOfWeek ?: OptionalStateData<number>
	locale         ?: OptionalStateData<string>
	showTodayButton?: OptionalStateData<boolean>
	showClearButton?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	onSelect       ?: (value: Date | undefined, range?: DateRange) => unknown
	onNavigate     ?: (year: number, month: number, view: BrDatePickerCalendarView) => unknown
	parts          ?: BrDatePickerViewParts
}

/** Scoped default options inherited by descendant `BrDatePickerView` instances. */
export type BrDatePickerViewDefaultOptions = Pick<
	BrDatePickerViewOptions,
	| 'style'
	| 'selectionMode'
	| 'selectable'
	| 'firstDayOfWeek'
	| 'locale'
	| 'showTodayButton'
	| 'showClearButton'
	| 'disabled'
>

const _datePickerViewDefault: BrDefaultScope<BrDatePickerViewDefaultOptions> = createDefaultScope(
	'br:date-picker-view:default'
)

type _Readable<T> = { readonly value: T }

function _readOption<T>(raw: T | _Readable<T> | undefined): T | undefined {
	return raw instanceof State ? raw.value : raw as T | undefined
}

function _normalizeRange(raw: DateRange | undefined): DateRange {
	if (!raw) {
		return [undefined, undefined]
	}

	const a = normalizeDate(raw[0])
	const b = normalizeDate(raw[1])
	if (a && b && compareDate(a, b) > 0) {
		return [b, a]
	}

	return [a, b]
}

function _sameRange(a: DateRange, b: DateRange): boolean {
	return isSameDate(a[0], b[0]) && isSameDate(a[1], b[1])
}

function _partsKey(parts: DateParts): number {
	return parts.year * 10000 + parts.month * 100 + parts.day
}

/**
 * Inline calendar view supporting single-date and date-range selection,
 * `selectable: false` read-only calendar viewing, month/year/decade drill-down,
 * roving keyboard navigation, and `min`/`max` constraints.
 */
export class BrDatePickerView extends BrElement<'div'> {
	#ref              ?: HTMLDivElement
	#ref_header_el    ?: BrElement<'div'>
	#ref_title_btn    ?: BrButton
	#ref_prev_btn     ?: BrButton
	#ref_next_btn     ?: BrButton
	#titleState        = new State<string>('')
	#ref_grid_el      ?: BrElement<'div'>
	#ref_grid         ?: HTMLDivElement
	#ref_footer_el    ?: BrElement<'div'>
	#ref_today_btn    ?: BrButton
	#ref_clear_btn    ?: BrButton
	#dayButtons        = new Map<number, { date: Date, button: HTMLButtonElement }>()
	#options          ?: BrDatePickerViewOptions
	#resolvedOptions  ?: BrDatePickerViewOptions
	#localeState      ?: State<Locale>
	#subscribers       : (() => void)[] = []
	#selectedValue    ?: Date
	#selectedRange     : DateRange = [undefined, undefined]
	#hoverDate        ?: Date
	#focusedDate       : Date
	#displayYear       : number
	#displayMonth      : number
	#currentView       : BrDatePickerCalendarView = 'days'

	/** Creates an inline calendar view with optional `BrDatePickerViewOptions`. */
	constructor(options?: BrDatePickerViewOptions) {
		super('div', options, undefined, _datePickerViewDefault.key)
		this.#options = options

		const initialVal = dateToParts(_readOption(options?.value))
		const initialRange = _normalizeRange(_readOption(options?.range))
		const initialRangeStart = dateToParts(initialRange[0])
		const initialFocused = dateToParts(_readOption(options?.focusedDate))
		const today = dateToParts(todayDate())!
		const anchor = initialFocused ?? initialVal ?? initialRangeStart ?? today

		this.#selectedValue = initialVal ? createDate(initialVal) : undefined
		this.#selectedRange = initialRange
		this.#focusedDate = createDate(anchor)
		this.#displayYear = anchor.year
		this.#displayMonth = anchor.month

		const initialView = _readOption(options?.view)
		if (isValidEnumValue(initialView, BrDatePickerView.View)) {
			this.#currentView = initialView
		}

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Currently selected local civil `Date` in single mode, or `undefined`. */
	public get value(): Date | undefined {
		const optVal = this.#options?.value
		if (!this.#ref && optVal instanceof State) {
			return normalizeDate(optVal.value)
		}

		return this.#selectedValue
	}

	/** Sets the selected `Date` (normalized to local midnight, or `undefined`) and updates display/State. */
	public set value(next: Date | undefined) {
		const parsed = dateToParts(next)
		const normalized = parsed ? createDate(parsed) : undefined
		this.#selectedValue = normalized
		if (parsed && normalized) {
			this.#focusedDate = normalized
			this.#displayYear = parsed.year
			this.#displayMonth = parsed.month
		}

		if (this.#options?.value instanceof State) {
			this.#options.value.set(normalized)
		}

		if (this.#ref) {
			this.#renderGrid()
			this.#syncFooter()
		}
	}

	/** Currently selected `Date` range `[start, end]`. */
	public get range(): DateRange {
		const optRange = this.#options?.range
		if (!this.#ref && optRange instanceof State) {
			return _normalizeRange(optRange.value)
		}

		return this.#selectedRange
	}

	/** Sets the selected `Date` range and syncs reactive `range` State. */
	public set range(next: DateRange) {
		const normalized = _normalizeRange(next)
		this.#selectedRange = normalized
		const anchor = dateToParts(normalized[0]) ?? dateToParts(normalized[1])
		if (anchor) {
			this.#focusedDate = createDate(anchor)
			this.#displayYear = anchor.year
			this.#displayMonth = anchor.month
		}

		if (this.#options?.range instanceof State) {
			this.#options.range.set(normalized)
		}

		if (this.#ref) {
			this.#renderGrid()
			this.#syncFooter()
		}
	}

	/** Active calendar view level (`'days'`, `'months'`, or `'years'`). */
	public get view(): BrDatePickerCalendarView {
		return this.#currentView
	}

	/** Switches the active calendar view (`'days'`, `'months'`, or `'years'`). */
	public set view(next: BrDatePickerCalendarView) {
		if (!isValidEnumValue(next, BrDatePickerView.View)) {
			return
		}

		this.#currentView = next
		if (this.#options?.view instanceof State) {
			this.#options.view.set(next)
		}

		if (this.#ref) {
			this.#renderGrid()
			this.#emitNavigate()
		}
	}

	/** Active selection mode (`'single'` or `'range'`). */
	public get selectionMode(): BrDatePickerSelectionMode {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.selectionMode)
		return isValidEnumValue(raw, BrDatePickerView.SelectionMode)
			? raw
			: BrDatePickerView.SelectionMode.Single
	}

	/** Whether date selection is enabled (`true`) or view-only (`false`). */
	public get selectable(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.selectable) ?? true
	}

	/** Whether the entire calendar widget is disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.disabled))
	}

	/** Currently displayed 4-digit year. */
	public get displayYear(): number {
		return this.#displayYear
	}

	/** Currently displayed 1-based month (`1..12`). */
	public get displayMonth(): number {
		return this.#displayMonth
	}

	/** Navigates the calendar display to the month containing `date` without selecting it. */
	public goToDate(date: Date): void {
		const parsed = dateToParts(date)
		if (!parsed) {
			return
		}

		this.#displayYear = parsed.year
		this.#displayMonth = parsed.month
		this.#focusedDate = createDate(parsed)
		if (this.#ref) {
			this.#renderGrid()
			this.#emitNavigate()
		}
	}

	/** Navigates to today's month, optionally selecting today when `select` is `true` and selectable. */
	public goToToday(select = false): void {
		const today = todayDate()
		this.goToDate(today)
		if (this.#currentView !== BrDatePickerView.View.Days) {
			this.view = BrDatePickerView.View.Days
		}

		if (select && this.selectable && !this.disabled && !this.#isDateUnavailable(today)) {
			this.#commitDateSelection(today)
		}
	}

	/** Navigates backward by 1 month, 1 year, or 12-year decade depending on active `view`. */
	public previous(): void {
		if (this.disabled) {
			return
		}

		if (this.#currentView === BrDatePickerView.View.Years) {
			this.#displayYear = Math.max(1, this.#displayYear - 12)
		}
		else if (this.#currentView === BrDatePickerView.View.Months) {
			this.#displayYear = Math.max(1, this.#displayYear - 1)
		}
		else {
			const shifted = addMonths({ year: this.#displayYear, month: this.#displayMonth, day: 1 }, -1)
			this.#displayYear = shifted.year
			this.#displayMonth = shifted.month
			this.#syncFocusedIntoDisplayMonth()
		}

		if (this.#ref) {
			this.#renderGrid()
			this.#emitNavigate()
		}
	}

	/** Navigates forward by 1 month, 1 year, or 12-year decade depending on active `view`. */
	public next(): void {
		if (this.disabled) {
			return
		}

		if (this.#currentView === BrDatePickerView.View.Years) {
			this.#displayYear = Math.min(9999, this.#displayYear + 12)
		}
		else if (this.#currentView === BrDatePickerView.View.Months) {
			this.#displayYear = Math.min(9999, this.#displayYear + 1)
		}
		else {
			const shifted = addMonths({ year: this.#displayYear, month: this.#displayMonth, day: 1 }, 1)
			this.#displayYear = shifted.year
			this.#displayMonth = shifted.month
			this.#syncFocusedIntoDisplayMonth()
		}

		if (this.#ref) {
			this.#renderGrid()
			this.#emitNavigate()
		}
	}

	/** Clears the active date or range selection and triggers `onSelect`. */
	public clear(): void {
		if (this.disabled || !this.selectable) {
			return
		}

		this.#hoverDate = undefined
		this.#selectedValue = undefined
		this.#selectedRange = [undefined, undefined]

		const opt = this.#resolvedOptions ?? this.#options
		if (opt?.value instanceof State) {
			opt.value.set(undefined)
		}

		if (opt?.range instanceof State) {
			opt.range.set([undefined, undefined])
		}

		if (this.#ref) {
			this.#renderGrid()
			this.#syncFooter()
		}

		opt?.onSelect?.(undefined, [undefined, undefined])
	}

	#syncFocusedIntoDisplayMonth(): void {
		const curr = dateToParts(this.#focusedDate)
		const day = curr?.day ?? 1
		const clampedDay = Math.min(day, daysInMonth(this.#displayYear, this.#displayMonth))
		this.#focusedDate = createDate({
			year: this.#displayYear,
			month: this.#displayMonth,
			day: clampedDay,
		})
	}

	#getLocale(): string | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.locale) ?? this.#localeState?.value.code
	}

	#getFirstDayOfWeek(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.firstDayOfWeek)
		if (typeof raw === 'number' && Number.isFinite(raw)) {
			return ((Math.trunc(raw) % 7) + 7) % 7
		}

		return 0
	}

	#isDateUnavailable(date: Date): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const minDate = normalizeDate(_readOption(opt?.min))
		if (minDate && compareDate(date, minDate) < 0) {
			return true
		}

		const maxDate = normalizeDate(_readOption(opt?.max))
		if (maxDate && compareDate(date, maxDate) > 0) {
			return true
		}

		if (opt?.isDateDisabled?.(new Date(date.getTime()))) {
			return true
		}

		return false
	}

	#emitNavigate(): void {
		const opt = this.#resolvedOptions ?? this.#options
		opt?.onNavigate?.(this.#displayYear, this.#displayMonth, this.#currentView)
	}

	#commitDateSelection(date: Date): void {
		const parsed = dateToParts(date)
		if (!parsed) {
			return
		}

		const normalized = createDate(parsed)
		if (this.disabled || !this.selectable || this.#isDateUnavailable(normalized)) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		this.#focusedDate = normalized
		this.#displayYear = parsed.year
		this.#displayMonth = parsed.month

		if (this.selectionMode === BrDatePickerView.SelectionMode.Range) {
			const [start, end] = this.#selectedRange
			let nextRange: DateRange
			if (!start || (start && end)) {
				nextRange = [normalized, undefined]
			}
			else if (compareDate(normalized, start) < 0) {
				nextRange = [normalized, start]
			}
			else {
				nextRange = [start, normalized]
			}

			this.#hoverDate = undefined
			this.#selectedRange = nextRange
			if (opt?.range instanceof State) {
				opt.range.set(nextRange)
			}

			if (opt?.value instanceof State) {
				opt.value.set(nextRange[0])
			}

			this.#renderGrid()
			this.#syncFooter()
			opt?.onSelect?.(normalized, nextRange)
		}
		else {
			this.#selectedValue = normalized
			if (opt?.value instanceof State) {
				opt.value.set(normalized)
			}

			this.#renderGrid()
			this.#syncFooter()
			opt?.onSelect?.(normalized, undefined)
		}
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _datePickerViewDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrDatePickerView.Classes.DatePickerView)

		// Sync initial defaults from resolved options
		const resVal = dateToParts(_readOption(opt?.value))
		if (resVal) {
			this.#selectedValue = createDate(resVal)
		}

		const resRange = _normalizeRange(_readOption(opt?.range))
		if (resRange[0] || resRange[1]) {
			this.#selectedRange = resRange
		}

		const resFocused = dateToParts(_readOption(opt?.focusedDate))
		const anchor = resFocused ?? resVal ?? dateToParts(resRange[0])
		if (anchor) {
			this.#focusedDate = createDate(anchor)
			this.#displayYear = anchor.year
			this.#displayMonth = anchor.month
		}

		const resView = _readOption(opt?.view)
		if (isValidEnumValue(resView, BrDatePickerView.View)) {
			this.#currentView = resView
		}

		// 1. Header
		this.#localeState = resolveLocaleState(ref)
		this.#subscribers.push(this.#localeState.subscribe(() => {
			this.#renderGrid()
			this.#syncFooter()
		}))

		const headerEl = new BrElement('div', opt?.parts?.header)
		const header = headerEl.element()
		header.setAttribute(BrDatePickerView.Attributes.Header, '')

		const titleBtn = withoutDefaults(() => new BrButton({
			events: {
				click: () => this.#cycleViewUp(),
			},
		}, [this.#titleState]))

		const prevBtn = withoutDefaults(() => new BrButton({
			variant: [BrButton.Variant.Icon],
			onCreate: (b) => b.setAttribute('aria-label', 'Previous'),
			events: {
				click: () => this.previous(),
			},
		}, [new BrIcon(ChevronLeft)]))

		const nextBtn = withoutDefaults(() => new BrButton({
			variant: [BrButton.Variant.Icon],
			onCreate: (b) => b.setAttribute('aria-label', 'Next'),
			events: {
				click: () => this.next(),
			},
		}, [new BrIcon(ChevronRight)]))

		this.#ref_header_el = headerEl
		this.#ref_title_btn = titleBtn
		this.#ref_prev_btn = prevBtn
		this.#ref_next_btn = nextBtn
		header.append(titleBtn.element(), prevBtn.element(), nextBtn.element())

		// 2. Grid container
		const gridEl = new BrElement('div', opt?.parts?.grid)
		const grid = gridEl.element()
		grid.setAttribute(BrDatePickerView.Attributes.Grid, '')
		grid.setAttribute('role', 'grid')
		this.#ref_grid_el = gridEl
		this.#ref_grid = grid

		const onGridKeyDown = (ev: Event) => this.#onGridKeyDown(ev as KeyboardEvent)
		grid.addEventListener('keydown', onGridKeyDown)
		this.#subscribers.push(() => grid.removeEventListener('keydown', onGridKeyDown))

		ref.replaceChildren(header, grid)

		this.#subscribeOptions(opt)
		this.#syncAttributes()
		this.#renderGrid()
		this.#syncFooter()
	}

	#cycleViewUp(): void {
		if (this.disabled) {
			return
		}

		if (this.#currentView === BrDatePickerView.View.Days) {
			this.view = BrDatePickerView.View.Months
		}
		else if (this.#currentView === BrDatePickerView.View.Months) {
			this.view = BrDatePickerView.View.Years
		}
		else {
			this.view = BrDatePickerView.View.Days
		}
	}

	#subscribeOptions(opt: BrDatePickerViewOptions | undefined): void {
		if (!opt) {
			return
		}

		if (opt.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe((raw) => {
				const parsed = dateToParts(raw)
				const normalized = parsed ? createDate(parsed) : undefined
				if (isSameDate(normalized, this.#selectedValue)) {
					return
				}

				this.#selectedValue = normalized
				if (parsed && normalized) {
					this.#focusedDate = normalized
					this.#displayYear = parsed.year
					this.#displayMonth = parsed.month
				}

				this.#renderGrid()
				this.#syncFooter()
			}))
		}

		if (opt.range instanceof State) {
			this.#subscribers.push(opt.range.subscribe((raw) => {
				const normalized = _normalizeRange(raw)
				if (_sameRange(normalized, this.#selectedRange)) {
					return
				}

				this.#selectedRange = normalized
				const anchor = dateToParts(normalized[0]) ?? dateToParts(normalized[1])
				if (anchor) {
					this.#focusedDate = createDate(anchor)
					this.#displayYear = anchor.year
					this.#displayMonth = anchor.month
				}

				this.#renderGrid()
				this.#syncFooter()
			}))
		}

		if (opt.view instanceof State) {
			this.#subscribers.push(opt.view.subscribe((raw) => {
				if (isValidEnumValue(raw, BrDatePickerView.View) && raw !== this.#currentView) {
					this.#currentView = raw
					this.#renderGrid()
				}
			}))
		}

		if (opt.focusedDate instanceof State) {
			this.#subscribers.push(opt.focusedDate.subscribe((raw) => {
				if (raw) {
					this.goToDate(raw)
				}
			}))
		}

		const gridRefreshStates = [
			opt.selectionMode,
			opt.selectable,
			opt.min,
			opt.max,
			opt.firstDayOfWeek,
			opt.locale,
		]
		for (const prop of gridRefreshStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#syncAttributes()
					this.#renderGrid()
					this.#syncFooter()
				}))
			}
		}

		for (const prop of [opt.showTodayButton, opt.showClearButton]) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#syncFooter()))
			}
		}

		const attrStates = [
			opt.disabled,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#syncAttributes()
					this.#renderGrid()
					this.#syncFooter()
				}))
			}
		}
	}

	#updateHeaderTitle(): void {
		const months = getMonthLabels(this.#getLocale())
		if (this.#currentView === BrDatePickerView.View.Days) {
			const label = months[this.#displayMonth - 1]?.long ?? String(this.#displayMonth)
			this.#titleState.set(`${label} ${this.#displayYear}`)
			this.#ref_title_btn?.element().setAttribute('aria-label', 'Switch to month view')
		}
		else if (this.#currentView === BrDatePickerView.View.Months) {
			this.#titleState.set(String(this.#displayYear))
			this.#ref_title_btn?.element().setAttribute('aria-label', 'Switch to year view')
		}
		else {
			const startYear = Math.floor(this.#displayYear / 12) * 12
			this.#titleState.set(`${startYear} - ${startYear + 11}`)
			this.#ref_title_btn?.element().setAttribute('aria-label', 'Switch to day view')
		}
	}

	#renderGrid(): void {
		const grid = this.#ref_grid
		if (!grid) {
			return
		}

		this.#updateHeaderTitle()
		this.#dayButtons.clear()

		const locale = this.#getLocale()
		const today = todayDate()
		const isDisabled = this.disabled
		const isSelectable = this.selectable

		if (this.#currentView === BrDatePickerView.View.Days) {
			const firstDow = this.#getFirstDayOfWeek()
			const weekdays = document.createElement('div')
			weekdays.setAttribute(BrDatePickerView.Attributes.Weekdays, '')
			weekdays.setAttribute('role', 'row')

			for (const wd of getWeekdayLabels(locale, firstDow)) {
				const span = document.createElement('span')
				span.setAttribute('role', 'columnheader')
				span.setAttribute('aria-label', wd.long)
				span.textContent = wd.short
				weekdays.append(span)
			}

			const days = document.createElement('div')
			days.setAttribute(BrDatePickerView.Attributes.Days, '')
			days.addEventListener('pointerleave', () => {
				if (this.#hoverDate !== undefined) {
					this.#hoverDate = undefined
					this.#applyRangeVisuals()
				}
			})

			const cells = getMonthGrid(this.#displayYear, this.#displayMonth, firstDow)
			const focusedInCells = cells.some(c => isSameDate(c.date, this.#focusedDate))
			const fallbackFocus = cells.find(c => !c.outside)?.date ?? cells[0]?.date

			for (const cell of cells) {
				const btn = document.createElement('button')
				btn.type = 'button'
				btn.setAttribute('type', 'button')
				btn.setAttribute('role', 'gridcell')
				btn.setAttribute('data-date', formatIsoDate(cell.parts))
				btn.textContent = String(cell.parts.day)

				const isRovingFocus = focusedInCells
					? isSameDate(cell.date, this.#focusedDate)
					: isSameDate(cell.date, fallbackFocus)
				btn.setAttribute('tabindex', !isDisabled && isRovingFocus ? '0' : '-1')

				if (cell.outside) {
					btn.setAttribute(BrDatePickerView.Attributes.Outside, '')
				}

				if (isSameDate(cell.date, today)) {
					btn.setAttribute('aria-current', 'date')
				}

				const unavailable = isDisabled || this.#isDateUnavailable(cell.date)
				btn.disabled = unavailable
				if (unavailable) {
					btn.setAttribute('aria-disabled', 'true')
				}

				if (!isSelectable) {
					btn.setAttribute(BrDatePickerView.Attributes.ReadOnly, '')
				}

				btn.addEventListener('click', () => {
					if (!isSelectable || unavailable) {
						return
					}

					this.#commitDateSelection(cell.date)
				})

				btn.addEventListener('pointerenter', () => {
					if (
						isSelectable
						&& !unavailable
						&& this.selectionMode === BrDatePickerView.SelectionMode.Range
						&& this.#selectedRange[0]
						&& !this.#selectedRange[1]
					) {
						this.#hoverDate = cell.date
						this.#applyRangeVisuals()
					}
				})

				days.append(btn)
				this.#dayButtons.set(_partsKey(cell.parts), { date: cell.date, button: btn })
			}

			grid.replaceChildren(weekdays, days)
			this.#applyRangeVisuals()
			return
		}

		if (this.#currentView === BrDatePickerView.View.Months) {
			const monthsWrap = document.createElement('div')
			monthsWrap.setAttribute(BrDatePickerView.Attributes.Months, '')
			const monthLabels = getMonthLabels(locale)
			const todayParts = dateToParts(today)!
			const selParts = dateToParts(this.#selectedValue ?? this.#selectedRange[0])

			monthLabels.forEach((lbl, idx) => {
				const m = idx + 1
				const btn = document.createElement('button')
				btn.type = 'button'
				btn.setAttribute('type', 'button')
				btn.setAttribute('role', 'gridcell')
				btn.setAttribute('aria-label', `${lbl.long} ${this.#displayYear}`)
				btn.textContent = lbl.short
				btn.disabled = isDisabled

				if (todayParts.year === this.#displayYear && todayParts.month === m) {
					btn.setAttribute('aria-current', 'true')
				}

				const isSelected = selParts?.year === this.#displayYear && selParts?.month === m
				btn.setAttribute('aria-selected', isSelected ? 'true' : 'false')

				btn.addEventListener('click', () => {
					if (isDisabled) {
						return
					}

					this.#displayMonth = m
					this.#syncFocusedIntoDisplayMonth()
					this.view = BrDatePickerView.View.Days
				})

				monthsWrap.append(btn)
			})

			grid.replaceChildren(monthsWrap)
			return
		}

		const yearsWrap = document.createElement('div')
		yearsWrap.setAttribute(BrDatePickerView.Attributes.Years, '')
		const startYear = Math.floor(this.#displayYear / 12) * 12
		const todayYear = dateToParts(today)!.year
		const selYear = dateToParts(this.#selectedValue ?? this.#selectedRange[0])?.year

		for (let y = startYear; y < startYear + 12; y++) {
			const btn = document.createElement('button')
			btn.type = 'button'
			btn.setAttribute('type', 'button')
			btn.setAttribute('role', 'gridcell')
			btn.textContent = String(y)
			btn.disabled = isDisabled

			if (y === todayYear) {
				btn.setAttribute('aria-current', 'true')
			}

			btn.setAttribute('aria-selected', selYear === y ? 'true' : 'false')
			btn.addEventListener('click', () => {
				if (isDisabled) {
					return
				}

				this.#displayYear = y
				this.#syncFocusedIntoDisplayMonth()
				this.view = BrDatePickerView.View.Months
			})

			yearsWrap.append(btn)
		}

		grid.replaceChildren(yearsWrap)
	}

	#applyRangeVisuals(): void {
		if (this.#currentView !== BrDatePickerView.View.Days) {
			return
		}

		const isRange = this.selectionMode === BrDatePickerView.SelectionMode.Range
		let rangeStart: Date | undefined
		let rangeEnd: Date | undefined

		if (isRange) {
			const [s, e] = this.#selectedRange
			if (s && e) {
				rangeStart = s
				rangeEnd = e
			}
			else if (s && this.#hoverDate) {
				if (compareDate(this.#hoverDate, s) < 0) {
					rangeStart = this.#hoverDate
					rangeEnd = s
				}
				else {
					rangeStart = s
					rangeEnd = this.#hoverDate
				}
			}
			else if (s) {
				rangeStart = s
			}
		}

		for (const { date, button: btn } of this.#dayButtons.values()) {
			btn.removeAttribute(BrDatePickerView.Attributes.InRange)
			btn.removeAttribute(BrDatePickerView.Attributes.RangeStart)
			btn.removeAttribute(BrDatePickerView.Attributes.RangeEnd)

			if (!isRange) {
				btn.setAttribute('aria-selected', isSameDate(date, this.#selectedValue) ? 'true' : 'false')
				continue
			}

			const isEndpoint = isSameDate(date, this.#selectedRange[0])
				|| isSameDate(date, this.#selectedRange[1])
			btn.setAttribute('aria-selected', isEndpoint ? 'true' : 'false')

			if (rangeStart && rangeEnd) {
				const cmpStart = compareDate(date, rangeStart)
				const cmpEnd = compareDate(date, rangeEnd)
				if (cmpStart >= 0 && cmpEnd <= 0) {
					btn.setAttribute(BrDatePickerView.Attributes.InRange, '')
				}

				if (cmpStart === 0) {
					btn.setAttribute(BrDatePickerView.Attributes.RangeStart, '')
				}

				if (cmpEnd === 0) {
					btn.setAttribute(BrDatePickerView.Attributes.RangeEnd, '')
				}
			}
		}
	}

	#onGridKeyDown(ev: KeyboardEvent): void {
		if (this.disabled || isEditableTarget(ev.target)) {
			return
		}

		if (this.#currentView !== BrDatePickerView.View.Days) {
			if (ev.key === 'Escape') {
				ev.preventDefault()
				ev.stopPropagation()
				this.view = BrDatePickerView.View.Days
			}

			return
		}

		const base = dateToParts(this.#focusedDate)
			?? { year: this.#displayYear, month: this.#displayMonth, day: 1 }
		const rtl = isRtlElement(this.#ref)
		const dayStep = rtl ? -1 : 1
		let nextParts: DateParts | undefined

		switch (ev.key) {
		case 'ArrowLeft':
			nextParts = addDays(base, -dayStep)
			break
		case 'ArrowRight':
			nextParts = addDays(base, dayStep)
			break
		case 'ArrowUp':
			nextParts = addDays(base, -7)
			break
		case 'ArrowDown':
			nextParts = addDays(base, 7)
			break
		case 'Home': {
			const firstDow = this.#getFirstDayOfWeek()
			const diff = (getDayOfWeek(base) - firstDow + 7) % 7
			nextParts = addDays(base, -diff)
			break
		}
		case 'End': {
			const firstDow = this.#getFirstDayOfWeek()
			const diff = (getDayOfWeek(base) - firstDow + 7) % 7
			nextParts = addDays(base, 6 - diff)
			break
		}
		case 'PageUp':
			nextParts = addMonths(base, ev.shiftKey ? -12 : -1)
			break
		case 'PageDown':
			nextParts = addMonths(base, ev.shiftKey ? 12 : 1)
			break
		case 'Enter':
		case ' ': {
			ev.preventDefault()
			ev.stopPropagation()
			const targetDate = createDate(base)
			if (this.selectable && !this.#isDateUnavailable(targetDate)) {
				this.#commitDateSelection(targetDate)
				this.#dayButtons.get(_partsKey(base))?.button.focus?.()
			}
			return
		}
		default:
			return
		}

		ev.preventDefault()
		ev.stopPropagation()
		const nextDate = createDate(nextParts)
		const monthChanged = nextParts.year !== this.#displayYear
			|| nextParts.month !== this.#displayMonth
		this.#focusedDate = nextDate
		this.#displayYear = nextParts.year
		this.#displayMonth = nextParts.month
		this.#renderGrid()
		if (monthChanged) {
			this.#emitNavigate()
		}

		this.#dayButtons.get(_partsKey(nextParts))?.button.focus?.()
	}

	#syncFooter(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const showToday = _readOption(opt?.showTodayButton) ?? false
		const showClear = (_readOption(opt?.showClearButton) ?? false) && this.selectable
		const isDisabled = this.disabled

		if (!showToday && !showClear) {
			this.#ref_today_btn?.remove()
			this.#ref_clear_btn?.remove()
			this.#ref_footer_el?.remove()
			this.#ref_today_btn = undefined
			this.#ref_clear_btn = undefined
			this.#ref_footer_el = undefined
			return
		}

		if (!this.#ref_footer_el) {
			const footerEl = new BrElement('div', opt?.parts?.footer)
			const footer = footerEl.element()
			footer.setAttribute(BrDatePickerView.Attributes.Footer, '')
			this.#ref_footer_el = footerEl
			ref.append(footer)
		}

		if (showToday && !this.#ref_today_btn) {
			const todayLabel = State.computed(() => (
				this.#localeState?.value.datePicker.today ?? 'Today'
			))
			this.#ref_today_btn = withoutDefaults(() => new BrButton({
				events: {
					click: () => this.goToToday(
						this.selectable && this.selectionMode === BrDatePickerView.SelectionMode.Single
					),
				},
			}, [new BrIcon(Today), todayLabel]))
		}
		else if (!showToday && this.#ref_today_btn) {
			this.#ref_today_btn.remove()
			this.#ref_today_btn = undefined
		}

		if (showClear && !this.#ref_clear_btn) {
			const clearLabel = State.computed(() => (
				this.#localeState?.value.datePicker.clear ?? 'Clear'
			))
			this.#ref_clear_btn = withoutDefaults(() => new BrButton({
				events: {
					click: () => this.clear(),
				},
			}, [new BrIcon(Close), clearLabel]))
		}
		else if (!showClear && this.#ref_clear_btn) {
			this.#ref_clear_btn.remove()
			this.#ref_clear_btn = undefined
		}

		const footerNodes: Node[] = []
		if (this.#ref_today_btn) {
			const el = this.#ref_today_btn.element()
			el.disabled = isDisabled
			footerNodes.push(el)
		}

		if (this.#ref_clear_btn) {
			const el = this.#ref_clear_btn.element()
			const hasSelection = this.selectionMode === BrDatePickerView.SelectionMode.Range
				? Boolean(this.#selectedRange[0] || this.#selectedRange[1])
				: Boolean(this.#selectedValue)
			el.disabled = isDisabled || !hasSelection
			footerNodes.push(el)
		}

		this.#ref_footer_el.element().replaceChildren(...footerNodes)
	}

	#syncAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const isDisabled = this.disabled
		const isSelectable = this.selectable

		if (isDisabled) {
			ref.setAttribute(BrDatePickerView.Attributes.Disabled, '')
		}
		else {
			ref.removeAttribute(BrDatePickerView.Attributes.Disabled)
		}

		if (!isSelectable) {
			ref.setAttribute(BrDatePickerView.Attributes.ReadOnly, '')
		}
		else {
			ref.removeAttribute(BrDatePickerView.Attributes.ReadOnly)
		}

		if (this.#ref_grid) {
			if (!isSelectable) {
				this.#ref_grid.setAttribute('aria-readonly', 'true')
			}
			else {
				this.#ref_grid.removeAttribute('aria-readonly')
			}
		}

		for (const btn of [this.#ref_title_btn, this.#ref_prev_btn, this.#ref_next_btn]) {
			const el = btn?.element()
			if (el) {
				el.disabled = isDisabled
			}
		}

		const ariaAttrs: [string, OptionalStateData<string> | undefined][] = [
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [name, attr] of ariaAttrs) {
			const val = _readOption(attr) ?? ''
			if (val === '') {
				ref.removeAttribute(name)
			}
			else {
				ref.setAttribute(name, val)
			}
		}
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		this.#dayButtons.clear()

		this.#ref_title_btn?.remove()
		this.#ref_prev_btn?.remove()
		this.#ref_next_btn?.remove()
		this.#ref_today_btn?.remove()
		this.#ref_clear_btn?.remove()
		this.#ref_header_el?.remove()
		this.#ref_grid_el?.remove()
		this.#ref_footer_el?.remove()

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_header_el = undefined
		this.#ref_title_btn = undefined
		this.#ref_prev_btn = undefined
		this.#ref_next_btn = undefined
		this.#ref_grid_el = undefined
		this.#ref_grid = undefined
		this.#ref_footer_el = undefined
		this.#ref_today_btn = undefined
		this.#ref_clear_btn = undefined
	}

	/** Scoped default provider propagating `BrDatePickerViewDefaultOptions`. */
	static Default: BrDefaultProvider<BrDatePickerViewDefaultOptions> = _datePickerViewDefault.Default

	/** CSS class names applied by `BrDatePickerView`. */
	static Classes = {
		DatePickerView: 'br:date-picker-view',
	} as const

	/** Custom `br:*` attributes managed by `BrDatePickerView`. */
	static Attributes = {
		Header    : 'br:header',
		Grid      : 'br:grid',
		Weekdays  : 'br:weekdays',
		Days      : 'br:days',
		Months    : 'br:months',
		Years     : 'br:years',
		Footer    : 'br:footer',
		Outside   : 'br:outside',
		RangeStart: 'br:range-start',
		RangeEnd  : 'br:range-end',
		InRange   : 'br:in-range',
		ReadOnly  : 'br:readonly',
		Disabled  : 'br:disabled',
	} as const

	/** Date selection mode presets (`'single'` or `'range'`). */
	static SelectionMode = {
		Single: 'single',
		Range : 'range',
	} as const

	/** Calendar zoom view levels (`'days'`, `'months'`, or `'years'`). */
	static View = {
		Days  : 'days',
		Months: 'months',
		Years : 'years',
	} as const
}
