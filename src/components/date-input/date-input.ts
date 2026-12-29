import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { DateParts, DateSegmentKind } from "../_datetime.ts"
import { BrPopover, type BrPopoverPosition } from "../popover/popover.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { Locale } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { CalendarMonth } from "../../enums/icons.enum.ts"
import { BrButton } from "../button/button.ts"
import { withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrDatePicker } from "../date-picker/date-picker.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { InputSize, InputVariant, manageSlot } from "../_input.ts"
import { isRtlElement, renderChildren } from "../_utils.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import {
	compareDate,
	createDate,
	dateToParts,
	daysInMonth,
	formatIsoDate,
	getMonthLabels,
	normalizeDate,
	parseIsoDate,
	todayDate,
} from "../_datetime.ts"
import './date-input.css.ts'

export type { InputSize, InputSlot, InputVariant }

/** Internal descendant element options accepted by `BrDateInputOptions.parts`. */
export type BrDateInputParts = {
	leading    ?: BrElementOptions<'div'>
	segments   ?: BrElementOptions<'div'>
	trailing   ?: BrElementOptions<'div'>
	hiddenInput?: BrElementOptions<'input'>
}

/**
 * Configuration options for `BrDateInput`, pairing a `BrInput`-styled segmented
 * keyboard spinbutton field (`DD MMM YYYY`: `day`, `month`, `year`) with an
 * optional trailing `BrDatePicker` popover trigger and hidden form `<input>`.
 */
export type BrDateInputOptions = Omit<BrElementOptions<'div'>, 'id'> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<Date | undefined>
	min            ?: OptionalStateData<Date>
	max            ?: OptionalStateData<Date>
	isDateDisabled ?: (date: Date) => boolean
	locale         ?: OptionalStateData<string>
	firstDayOfWeek ?: OptionalStateData<number>
	size           ?: OptionalStateData<InputSize>
	variant        ?: OptionalStateData<InputVariant>
	leading        ?: InputSlot
	trailing       ?: InputSlot
	picker         ?: OptionalStateData<boolean>
	showTodayButton?: OptionalStateData<boolean>
	showClearButton?: OptionalStateData<boolean>
	pickerPosition ?: OptionalStateData<BrPopoverPosition>
	disabled       ?: OptionalStateData<boolean>
	readOnly       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	onChange       ?: (value: Date | undefined) => unknown
	parts          ?: BrDateInputParts
}

/** Scoped default options inherited by descendant `BrDateInput` instances via `BrDateInput.Default`. */
export type BrDateInputDefaultOptions = Pick<
	BrDateInputOptions,
	| 'style'
	| 'size'
	| 'variant'
	| 'locale'
	| 'firstDayOfWeek'
	| 'picker'
	| 'showTodayButton'
	| 'showClearButton'
	| 'pickerPosition'
	| 'disabled'
	| 'readOnly'
	| 'required'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
>

type _SegmentState = {
	year ?: number
	month?: number
	day  ?: number
}

const _dateInputDefault: BrDefaultScope<BrDateInputDefaultOptions> = createDefaultScope(
	'br:date-input:default'
)

type _Readable<T> = { readonly value: T }

function _readOption<T>(raw: T | _Readable<T> | undefined): T | undefined {
	return raw instanceof State ? raw.value : raw as T | undefined
}

function _isInteractiveTarget(target: EventTarget | null, boundary: Element): boolean {
	let node: Element | null = target instanceof Element
		? target
		: (target && typeof target === 'object' && 'parentNode' in target
			&& (target as { parentNode: unknown }).parentNode instanceof Element
			? (target as { parentNode: Element }).parentNode
			: null)

	while (node && node !== boundary) {
		const tag = node.tagName
		if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || node.getAttribute('role') === 'spinbutton') {
			return true
		}

		node = node.parentNode instanceof Element ? node.parentNode : null
	}

	return false
}

type _MonthLabel = {
	short: string
	long : string
}

const SEGMENT_ORDER: readonly DateSegmentKind[] = ['day', 'month', 'year']

const _EN_MONTH_SHORT = [
	'jan', 'feb', 'mar', 'apr', 'may', 'jun',
	'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
] as const

const _EN_MONTH_LONG = [
	'january', 'february', 'march', 'april', 'may', 'june',
	'july', 'august', 'september', 'october', 'november', 'december',
] as const

function _normalizeMonthToken(raw: string): string {
	return raw.trim().toLowerCase().replace(/\.$/, '')
}

function _matchMonthPrefix(query: string, labels: readonly _MonthLabel[]): number | undefined {
	const q = _normalizeMonthToken(query)
	if (!q) {
		return undefined
	}

	for (let i = 0; i < labels.length; i++) {
		const short = _normalizeMonthToken(labels[i]!.short)
		const long = _normalizeMonthToken(labels[i]!.long)
		if (short.startsWith(q) || long.startsWith(q)) {
			return i + 1
		}
	}

	for (let i = 0; i < 12; i++) {
		if (_EN_MONTH_SHORT[i]!.startsWith(q) || _EN_MONTH_LONG[i]!.startsWith(q)) {
			return i + 1
		}
	}

	return undefined
}

function _parseMonthToken(token: string, labels: readonly _MonthLabel[]): number | undefined {
	const normalized = _normalizeMonthToken(token)
	if (!normalized) {
		return undefined
	}

	for (let i = 0; i < labels.length; i++) {
		const short = _normalizeMonthToken(labels[i]!.short)
		const long = _normalizeMonthToken(labels[i]!.long)
		if (short === normalized || long === normalized) {
			return i + 1
		}
	}

	for (let i = 0; i < 12; i++) {
		if (_EN_MONTH_SHORT[i] === normalized || _EN_MONTH_LONG[i] === normalized) {
			return i + 1
		}
	}

	if (normalized.length >= 3) {
		return _matchMonthPrefix(normalized, labels)
	}

	return undefined
}

function _isValidCivilDate(year: number, month: number, day: number): boolean {
	if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
		return false
	}

	if (year < 1 || month < 1 || month > 12) {
		return false
	}

	return day >= 1 && day <= daysInMonth(year, month)
}

function _parsePastedDate(text: string, labels: readonly _MonthLabel[]): DateParts | undefined {
	const iso = parseIsoDate(text)
	if (iso) {
		return iso
	}

	const trimmed = text.trim()
	const dmyNamed = /^(\d{1,2})[\s./-]+([^\d\s./,-]+)[.,]?[\s,./-]+(\d{1,4})$/.exec(trimmed)
	if (dmyNamed) {
		const day = Number(dmyNamed[1])
		const month = _parseMonthToken(dmyNamed[2]!, labels)
		const year = Number(dmyNamed[3])
		if (month !== undefined && _isValidCivilDate(year, month, day)) {
			return { year, month, day }
		}
	}

	const mdyNamed = /^([^\d\s./,-]+)[.,]?[\s./-]+(\d{1,2})[\s,./-]+(\d{1,4})$/.exec(trimmed)
	if (mdyNamed) {
		const month = _parseMonthToken(mdyNamed[1]!, labels)
		const day = Number(mdyNamed[2])
		const year = Number(mdyNamed[3])
		if (month !== undefined && _isValidCivilDate(year, month, day)) {
			return { year, month, day }
		}
	}

	const match = /^(\d{1,4})\D+(\d{1,2})\D+(\d{1,4})$/.exec(trimmed)
	if (!match) {
		return undefined
	}

	const day = Number(match[1])
	const month = Number(match[2])
	const year = Number(match[3])
	if (!_isValidCivilDate(year, month, day)) {
		return undefined
	}

	return { year, month, day }
}

/**
 * Segmented keyboard date input styled like `BrInput`, rendering unambiguous
 * `DD MMM YYYY` (`day`, `month`, `year`) spinbuttons with localized month
 * abbreviations, numeric and letter month entry, paste parsing, hidden form
 * submission `<input>`, and an integrated `BrDatePicker` popover.
 */
export class BrDateInput extends BrElement<'div'> {
	#ref                ?: HTMLDivElement
	#ref_segments_el    ?: BrElement<'div'>
	#ref_segments       ?: HTMLDivElement
	#ref_leading_comp   ?: BrElement<'div'>
	#ref_trailing_comp  ?: BrElement<'div'>
	#ref_hidden_el      ?: BrElement<'input'>
	#ref_hidden         ?: HTMLInputElement
	#ref_picker_btn     ?: BrButton
	#picker             ?: BrDatePicker
	#pickerValueState    = new State<Date | undefined>(undefined)
	#segmentEls          : HTMLSpanElement[] = []
	#segmentKinds        : DateSegmentKind[] = []
	#monthLabels         : _MonthLabel[] = []
	#options            ?: BrDateInputOptions
	#resolvedOptions    ?: BrDateInputOptions
	#localeState        ?: State<Locale>
	#ref_leading         : BrComponent<any>[] = []
	#ref_trailing        : BrComponent<any>[] = []
	#subscribers         : (() => void)[] = []
	#leadingSubscribers  = new Map<number, () => void>()
	#trailingSubscribers = new Map<number, () => void>()
	#parts               : _SegmentState = {}
	#digitBuffer         = ''
	#monthSearchBuffer   = ''
	#monthSearchTimer   ?: ReturnType<typeof setTimeout>
	#activeSegmentIndex  = -1
	#syncingFromSelf     = false
	#suppressNextClick   = false

	/** Creates a segmented date input with optional `BrDateInputOptions`. */
	constructor(options?: BrDateInputOptions) {
		const { id: _id, ...wrapperOptions } = options ?? {}
		super('div', options ? wrapperOptions : undefined, undefined, _dateInputDefault.key)
		this.#options = options

		const initial = dateToParts(_readOption(options?.value))
		if (initial) {
			this.#parts = { ...initial }
		}

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Current complete local civil `Date`, or `undefined` when incomplete/empty. */
	public get value(): Date | undefined {
		const optVal = this.#options?.value
		if (!this.#ref && optVal instanceof State) {
			return normalizeDate(optVal.value)
		}

		return this.#composeDate()
	}

	/** Sets the current `Date` (normalized to local midnight, or `undefined`) and updates segments & State. */
	public set value(next: Date | undefined) {
		const parsed = dateToParts(next)
		this.#parts = parsed ? { ...parsed } : {}
		this.#digitBuffer = ''
		this.#clearMonthSearch()
		const normalized = parsed ? createDate(parsed) : undefined

		this.#syncingFromSelf = true
		try {
			if (this.#options?.value instanceof State) {
				this.#options.value.set(normalized)
			}
		}
		finally {
			this.#syncingFromSelf = false
		}

		this.#pickerValueState.set(normalized)
		if (this.#ref) {
			this.#syncDisplay()
		}
	}

	/** Internal `BrDatePicker` instance when enabled and created. */
	public get picker(): BrDatePicker | undefined {
		return this.#picker
	}

	/** Whether the integrated `BrDatePicker` popover is currently open. */
	public get isPickerOpen(): boolean {
		return this.#picker?.isOpen ?? false
	}

	/** Opens the integrated `BrDatePicker` anchored to this input. */
	public openPicker(): void {
		if (!this.#ref || this.disabled || this.readOnly || !this.#isPickerEnabled()) {
			return
		}

		const picker = this.#ensurePicker()
		const opt = this.#resolvedOptions ?? this.#options
		const pos = _readOption(opt?.pickerPosition)
		void picker.open({
			anchor: this.#ref,
			position: pos ?? BrPopover.Position.CenterBottomToLeft,
			matchAnchorWidth: false,
		})
	}

	/** Closes the integrated `BrDatePicker` if open. */
	public closePicker(): void {
		this.#picker?.close()
	}

	/** Focuses the first date segment. */
	public focus(options?: FocusOptions): void {
		this.#segmentEls[0]?.focus?.(options)
	}

	/** Blurs all date segments. */
	public blur(): void {
		this.#segmentEls.forEach(s => s.blur?.())
	}

	/** Clears all segments to placeholder state (`value = undefined`). */
	public clear(): void {
		if (this.disabled || this.readOnly) {
			return
		}

		this.#applyParts({}, true)
	}

	/** Validates `required`, `min`, `max`, and `isDateDisabled` constraints on the current value. */
	public checkValidity(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const required = Boolean(_readOption(opt?.required))
		const val = this.value
		if (required && !val) {
			return false
		}

		if (val) {
			const min = normalizeDate(_readOption(opt?.min))
			if (min && compareDate(val, min) < 0) {
				return false
			}

			const max = normalizeDate(_readOption(opt?.max))
			if (max && compareDate(val, max) > 0) {
				return false
			}

			if (opt?.isDateDisabled?.(new Date(val.getTime()))) {
				return false
			}
		}

		return true
	}

	/** Effective `disabled` flag. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.disabled))
	}

	/** Effective `readOnly` flag. */
	public get readOnly(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.readOnly))
	}

	#isPickerEnabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.picker) ?? true
	}

	#composeParts(): DateParts | undefined {
		const { year, month, day } = this.#parts
		if (year === undefined || month === undefined || day === undefined) {
			return undefined
		}

		const maxDay = daysInMonth(year, month)
		const clampedDay = Math.min(day, maxDay)
		return { year, month, day: clampedDay }
	}

	#composeDate(): Date | undefined {
		const parts = this.#composeParts()
		return parts ? createDate(parts) : undefined
	}

	#applyParts(next: _SegmentState, emitChange: boolean): void {
		const nextParts = { ...next }
		if (nextParts.year !== undefined && nextParts.month !== undefined && nextParts.day !== undefined) {
			nextParts.day = Math.min(nextParts.day, daysInMonth(nextParts.year, nextParts.month))
		}

		this.#parts = nextParts
		const date = this.#composeDate()
		this.#pickerValueState.set(date)

		const opt = this.#resolvedOptions ?? this.#options
		this.#syncingFromSelf = true
		try {
			if (opt?.value instanceof State) {
				opt.value.set(date)
			}
		}
		finally {
			this.#syncingFromSelf = false
		}

		this.#syncDisplay()
		if (emitChange) {
			opt?.onChange?.(date)
		}
	}

	#ensurePicker(): BrDatePicker {
		if (this.#picker) {
			return this.#picker
		}

		const opt = this.#resolvedOptions ?? this.#options
		const picker = withoutDefaults(() => new BrDatePicker({
			value: this.#pickerValueState,
			min: opt?.min,
			max: opt?.max,
			isDateDisabled: opt?.isDateDisabled,
			locale: opt?.locale,
			firstDayOfWeek: opt?.firstDayOfWeek,
			showTodayButton: opt?.showTodayButton,
			showClearButton: opt?.showClearButton,
			onSelect: (selected) => {
				const parsed = dateToParts(selected)
				this.#digitBuffer = ''
				this.#clearMonthSearch()
				this.#applyParts(parsed ? { ...parsed } : {}, true)
			},
			onClose: () => {
				this.#ref_picker_btn?.element().setAttribute('aria-expanded', 'false')
			},
			events: {
				toggle: (ev) => {
					const isOpen = (ev as ToggleEvent).newState === 'open'
					this.#ref_picker_btn?.element().setAttribute(
						'aria-expanded',
						isOpen ? 'true' : 'false'
					)
				},
			},
		}))

		if (this.#ref) {
			this.#ref.append(...withoutDefaults(() => picker.nodes()))
		}

		this.#picker = picker
		return picker
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _dateInputDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrDateInput.Classes.DateInput)

		const initial = dateToParts(_readOption(opt?.value))
		if (initial) {
			this.#parts = { ...initial }
			this.#pickerValueState.set(createDate(initial))
		}

		const segmentsEl = new BrElement('div', opt?.parts?.segments)
		const segments = segmentsEl.element()
		segments.setAttribute('role', 'group')
		this.#ref_segments_el = segmentsEl
		this.#ref_segments = segments

		const hiddenEl = new BrElement('input', opt?.parts?.hiddenInput)
		const hidden = hiddenEl.element()
		hidden.setAttribute('type', 'hidden')
		hidden.type = 'hidden'
		this.#ref_hidden_el = hiddenEl
		this.#ref_hidden = hidden

		ref.replaceChildren(segments, hidden)

		this.#localeState = resolveLocaleState(ref)
		this.#subscribers.push(this.#localeState.subscribe(() => {
			this.#refreshMonthLabels()
			this.#syncDisplay()
		}))

		this.#refreshMonthLabels()
		this.#rebuildSegments()

		const onSlotUpdate = () => this.#updateSlotStructure()
		manageSlot(
			opt?.leading,
			this.#ref_leading,
			this.#subscribers,
			this.#leadingSubscribers,
			onSlotUpdate
		)
		manageSlot(
			opt?.trailing,
			this.#ref_trailing,
			this.#subscribers,
			this.#trailingSubscribers,
			onSlotUpdate
		)

		const onMouseDown = (ev: Event) => {
			const mouseEv = ev as MouseEvent
			if (
				ev.defaultPrevented
				|| (typeof mouseEv.button === 'number' && mouseEv.button !== 0)
				|| this.disabled
				|| _isInteractiveTarget(ev.target, ref)
			) {
				return
			}

			ev.preventDefault()
			this.focus()
		}
		ref.addEventListener('mousedown', onMouseDown)
		this.#subscribers.push(() => ref.removeEventListener('mousedown', onMouseDown))

		this.#subscribeOptions(opt)
		this.#syncAttributes()
		this.#updateSlotStructure()
		this.#syncDisplay()
	}

	#subscribeOptions(opt: BrDateInputOptions | undefined): void {
		if (!opt) {
			return
		}

		if (opt.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe((raw) => {
				if (this.#syncingFromSelf) {
					return
				}

				const parsed = dateToParts(raw)
				this.#parts = parsed ? { ...parsed } : {}
				this.#digitBuffer = ''
				this.#clearMonthSearch()
				this.#pickerValueState.set(parsed ? createDate(parsed) : undefined)
				this.#syncDisplay()
			}))
		}

		if (opt.locale instanceof State) {
			this.#subscribers.push(opt.locale.subscribe(() => {
				this.#refreshMonthLabels()
				this.#syncDisplay()
			}))
		}

		if (opt.picker instanceof State) {
			this.#subscribers.push(opt.picker.subscribe(() => {
				this.#updateSlotStructure()
				this.#syncAttributes()
			}))
		}

		const attrStates = [
			opt.id,
			opt.name,
			opt.size,
			opt.variant,
			opt.disabled,
			opt.readOnly,
			opt.required,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
			opt.ariaInvalid,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#syncAttributes()))
			}
		}
	}

	#refreshMonthLabels(): void {
		const opt = this.#resolvedOptions ?? this.#options
		const locale = _readOption(opt?.locale) ?? this.#localeState?.value.code
		this.#monthLabels = getMonthLabels(locale)
	}

	#clearMonthSearch(): void {
		this.#monthSearchBuffer = ''
		if (this.#monthSearchTimer !== undefined) {
			clearTimeout(this.#monthSearchTimer)
			this.#monthSearchTimer = undefined
		}
	}

	#rebuildSegments(): void {
		const segments = this.#ref_segments
		if (!segments) {
			return
		}

		this.#segmentKinds = [...SEGMENT_ORDER]
		this.#segmentEls = []

		const nodes: Node[] = []
		SEGMENT_ORDER.forEach((kind, idx) => {
			if (idx > 0) {
				const sep = document.createElement('span')
				sep.setAttribute('aria-hidden', 'true')
				sep.textContent = ' '
				nodes.push(sep)
			}

			const seg = document.createElement('span')
			seg.setAttribute('role', 'spinbutton')
			seg.setAttribute(BrDateInput.Attributes.Segment, kind)
			seg.setAttribute(
				'aria-label',
				kind === 'month' ? 'Month' : (kind === 'day' ? 'Day' : 'Year')
			)
			seg.setAttribute('aria-valuemin', '1')
			seg.setAttribute(
				'aria-valuemax',
				kind === 'year' ? '9999' : (kind === 'month' ? '12' : '31')
			)

			seg.addEventListener('focus', () => {
				this.#activeSegmentIndex = idx
				this.#digitBuffer = ''
				this.#clearMonthSearch()
			})
			seg.addEventListener('blur', () => {
				if (this.#activeSegmentIndex === idx) {
					this.#digitBuffer = ''
					this.#clearMonthSearch()
				}
			})
			seg.addEventListener(
				'keydown',
				(ev) => this.#onSegmentKeyDown(idx, kind, ev as KeyboardEvent)
			)
			seg.addEventListener('paste', (ev) => this.#onPaste(ev as ClipboardEvent))

			this.#segmentEls.push(seg)
			nodes.push(seg)
		})

		segments.replaceChildren(...nodes)
	}

	#onSegmentKeyDown(idx: number, kind: DateSegmentKind, ev: KeyboardEvent): void {
		if (this.disabled) {
			return
		}

		const key = ev.key
		const hasModifier = Boolean(ev.ctrlKey || ev.metaKey || ev.altKey)
		const rtl = isRtlElement(this.#ref)
		const prevKey = rtl ? 'ArrowRight' : 'ArrowLeft'
		const nextKey = rtl ? 'ArrowLeft' : 'ArrowRight'

		if (key === prevKey) {
			ev.preventDefault()
			if (idx > 0) {
				this.#segmentEls[idx - 1]?.focus?.()
			}
			return
		}

		if (
			key === nextKey
			|| (!hasModifier && (key === ' ' || key === '/' || key === '-' || key === '.'))
		) {
			ev.preventDefault()
			if (idx < this.#segmentEls.length - 1) {
				this.#segmentEls[idx + 1]?.focus?.()
			}
			return
		}

		if (this.readOnly) {
			return
		}

		if (key === 'ArrowUp' || key === 'ArrowDown') {
			ev.preventDefault()
			this.#digitBuffer = ''
			this.#clearMonthSearch()
			const delta = key === 'ArrowUp' ? 1 : -1
			this.#stepSegment(kind, delta)
			return
		}

		if (key === 'Backspace' || key === 'Delete') {
			ev.preventDefault()
			this.#digitBuffer = ''
			this.#clearMonthSearch()
			const next = { ...this.#parts }
			delete next[kind]
			this.#applyParts(next, true)
			return
		}

		if (!hasModifier && /^\d$/.test(key)) {
			ev.preventDefault()
			this.#clearMonthSearch()
			this.#handleDigitInput(idx, kind, key)
			return
		}

		if (kind === 'month' && !hasModifier && key.length === 1 && /\p{L}/u.test(key)) {
			ev.preventDefault()
			this.#digitBuffer = ''
			this.#handleMonthTypeAhead(key)
		}
	}

	#handleMonthTypeAhead(letter: string): void {
		const lower = letter.toLowerCase()
		let query = this.#monthSearchBuffer + lower
		let matched = _matchMonthPrefix(query, this.#monthLabels)
		if (matched === undefined && query.length > 1) {
			query = lower
			matched = _matchMonthPrefix(query, this.#monthLabels)
		}

		if (this.#monthSearchTimer !== undefined) {
			clearTimeout(this.#monthSearchTimer)
		}

		this.#monthSearchBuffer = matched !== undefined ? query : ''
		this.#monthSearchTimer = setTimeout(() => {
			this.#monthSearchBuffer = ''
			this.#monthSearchTimer = undefined
		}, 600)

		if (matched !== undefined) {
			this.#applyParts({ ...this.#parts, month: matched }, true)
		}
	}

	#stepSegment(kind: DateSegmentKind, delta: number): void {
		const today = dateToParts(todayDate())!
		const next = { ...this.#parts }

		if (kind === 'month') {
			const curr = next.month ?? today.month
			next.month = curr === undefined ? today.month : (((curr - 1 + delta) % 12 + 12) % 12) + 1
		}
		else if (kind === 'day') {
			const maxD = next.year !== undefined && next.month !== undefined
				? daysInMonth(next.year, next.month)
				: (next.month !== undefined ? daysInMonth(2024, next.month) : 31)
			const curr = next.day ?? today.day
			next.day = (((curr - 1 + delta) % maxD + maxD) % maxD) + 1
		}
		else {
			const curr = next.year ?? today.year
			next.year = Math.min(9999, Math.max(1, curr + delta))
		}

		this.#applyParts(next, true)
	}

	#handleDigitInput(idx: number, kind: DateSegmentKind, digit: string): void {
		const maxLen = kind === 'year' ? 4 : 2
		let buf = (this.#digitBuffer + digit).slice(-maxLen)
		let num = Number(buf)
		const next = { ...this.#parts }

		if (kind === 'month') {
			if (buf.length === 1) {
				if (num === 0) {
					this.#digitBuffer = '0'
					return
				}

				next.month = num
				if (num >= 2) {
					this.#digitBuffer = ''
					this.#applyParts(next, true)
					this.#segmentEls[idx + 1]?.focus?.()
					return
				}

				this.#digitBuffer = buf
				this.#applyParts(next, true)
				return
			}

			if (num < 1 || num > 12) {
				num = Number(digit)
				if (num < 1) {
					this.#digitBuffer = '0'
					return
				}
			}

			next.month = num
			this.#digitBuffer = ''
			this.#applyParts(next, true)
			this.#segmentEls[idx + 1]?.focus?.()
			return
		}

		if (kind === 'day') {
			const maxD = next.year !== undefined && next.month !== undefined
				? daysInMonth(next.year, next.month)
				: (next.month !== undefined ? daysInMonth(2024, next.month) : 31)
			if (buf.length === 1) {
				if (num === 0) {
					this.#digitBuffer = '0'
					return
				}

				next.day = Math.min(num, maxD)
				if (num * 10 > maxD) {
					this.#digitBuffer = ''
					this.#applyParts(next, true)
					this.#segmentEls[idx + 1]?.focus?.()
					return
				}

				this.#digitBuffer = buf
				this.#applyParts(next, true)
				return
			}

			if (num < 1 || num > maxD) {
				num = Math.min(Number(digit), maxD)
				if (num < 1) {
					this.#digitBuffer = '0'
					return
				}
			}

			next.day = num
			this.#digitBuffer = ''
			this.#applyParts(next, true)
			this.#segmentEls[idx + 1]?.focus?.()
			return
		}

		// year
		this.#digitBuffer = buf
		next.year = Math.max(1, num)
		this.#applyParts(next, true)
		if (buf.length >= 4) {
			this.#digitBuffer = ''
			if (idx < this.#segmentEls.length - 1) {
				this.#segmentEls[idx + 1]?.focus?.()
			}
		}
	}

	#onPaste(ev: ClipboardEvent): void {
		if (this.disabled || this.readOnly) {
			return
		}

		const text = ev.clipboardData?.getData('text')
		if (!text) {
			return
		}

		const parsed = _parsePastedDate(text, this.#monthLabels)
		if (parsed) {
			ev.preventDefault()
			this.#digitBuffer = ''
			this.#clearMonthSearch()
			this.#applyParts(parsed, true)
		}
	}

	#updateSlotStructure(): void {
		const ref = this.#ref
		const segments = this.#ref_segments
		if (!ref || !segments) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		if (this.#ref_leading.length === 0) {
			this.#ref_leading_comp?.remove()
			this.#ref_leading_comp = undefined
		}
		else {
			const comp = this.#ref_leading_comp ?? new BrElement('div', opt?.parts?.leading)
			const el = comp.element()
			el.setAttribute(BrDateInput.Attributes.Leading, '')
			renderChildren(el, this.#ref_leading)
			if (el.parentNode !== ref || el.nextSibling !== segments) {
				ref.insertBefore(el, segments)
			}
			this.#ref_leading_comp = comp
		}

		const hasPicker = this.#isPickerEnabled()
		if (hasPicker && !this.#ref_picker_btn) {
			this.#ref_picker_btn = withoutDefaults(() => new BrButton({
				variant: [BrButton.Variant.Icon],
				size: BrButton.Size.Small,
				onCreate: (b) => {
					b.setAttribute('aria-label', 'Open calendar')
					b.setAttribute('aria-haspopup', 'dialog')
					b.setAttribute('aria-expanded', 'false')
				},
				events: {
					pointerdown: (ev) => {
						const mouseEv = ev as MouseEvent
						if (typeof mouseEv.button === 'number' && mouseEv.button !== 0) {
							return
						}

						this.#suppressNextClick = this.isPickerOpen
					},
					click: (ev) => {
						const mouseEv = ev as MouseEvent
						if (this.#suppressNextClick && mouseEv.detail !== 0) {
							this.#suppressNextClick = false
							this.closePicker()
							return
						}

						this.#suppressNextClick = false
						if (this.isPickerOpen) {
							this.closePicker()
						}
						else {
							this.openPicker()
						}
					},
				},
			}, [new BrIcon(CalendarMonth)]))
		}
		else if (!hasPicker && this.#ref_picker_btn) {
			this.#ref_picker_btn.remove()
			this.#ref_picker_btn = undefined
		}

		if (this.#ref_trailing.length === 0 && !this.#ref_picker_btn) {
			this.#ref_trailing_comp?.remove()
			this.#ref_trailing_comp = undefined
		}
		else {
			const comp = this.#ref_trailing_comp ?? new BrElement('div', opt?.parts?.trailing)
			const el = comp.element()
			el.setAttribute(BrDateInput.Attributes.Trailing, '')
			const nodes: Node[] = []
			for (const child of this.#ref_trailing) {
				nodes.push(...child.nodes())
			}

			if (this.#ref_picker_btn) {
				nodes.push(this.#ref_picker_btn.element())
			}

			el.replaceChildren(...nodes)
			if (el.parentNode !== ref || segments.nextSibling !== el) {
				ref.insertBefore(el, this.#ref_hidden ?? null)
			}

			this.#ref_trailing_comp = comp
		}
	}

	#syncAttributes(): void {
		const ref = this.#ref
		const segments = this.#ref_segments
		const hidden = this.#ref_hidden
		if (!ref || !segments || !hidden) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const rawVariant = _readOption(opt?.variant)
		const variant = isValidEnumValue(rawVariant, InputVariant)
			? rawVariant
			: InputVariant.Outlined
		ref.setAttribute(BrDateInput.Attributes.Variant, variant)

		const rawSize = _readOption(opt?.size)
		const size = isValidEnumValue(rawSize, InputSize)
			? rawSize
			: InputSize.Medium
		ref.setAttribute(BrDateInput.Attributes.Size, size)

		const isDisabled = this.disabled
		const isReadOnly = this.readOnly

		if (isDisabled) {
			ref.setAttribute('aria-disabled', 'true')
		}
		else {
			ref.removeAttribute('aria-disabled')
		}

		if (isReadOnly) {
			ref.setAttribute('aria-readonly', 'true')
		}
		else {
			ref.removeAttribute('aria-readonly')
		}

		if (opt?.ariaInvalid !== undefined) {
			const invalid = Boolean(_readOption(opt.ariaInvalid))
			if (invalid) {
				ref.setAttribute('aria-invalid', 'true')
			}
			else {
				ref.removeAttribute('aria-invalid')
			}
		}

		const idVal = _readOption(opt?.id) ?? ''
		if (idVal === '') {
			segments.removeAttribute('id')
		}
		else {
			segments.setAttribute('id', idVal)
		}

		const nameVal = _readOption(opt?.name) ?? ''
		if (nameVal === '') {
			hidden.removeAttribute('name')
		}
		else {
			hidden.setAttribute('name', nameVal)
			hidden.name = nameVal
		}

		hidden.disabled = isDisabled
		hidden.required = Boolean(_readOption(opt?.required))

		const ariaAttrs: [string, OptionalStateData<string> | undefined][] = [
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [attrName, attr] of ariaAttrs) {
			const val = _readOption(attr) ?? ''
			if (val === '') {
				segments.removeAttribute(attrName)
			}
			else {
				segments.setAttribute(attrName, val)
			}
		}

		if (this.#ref_picker_btn) {
			this.#ref_picker_btn.element().disabled = isDisabled || isReadOnly
		}

		for (const seg of this.#segmentEls) {
			seg.setAttribute('tabindex', isDisabled ? '-1' : '0')
			if (isDisabled) {
				seg.setAttribute('aria-disabled', 'true')
			}
			else {
				seg.removeAttribute('aria-disabled')
			}

			if (isReadOnly) {
				seg.setAttribute('aria-readonly', 'true')
			}
			else {
				seg.removeAttribute('aria-readonly')
			}
		}
	}

	#syncDisplay(): void {
		const parts = this.#composeParts()
		if (this.#ref_hidden) {
			this.#ref_hidden.value = parts ? formatIsoDate(parts) : ''
		}

		this.#segmentKinds.forEach((kind, idx) => {
			const seg = this.#segmentEls[idx]
			if (!seg) {
				return
			}

			const val = this.#parts[kind]
			if (val === undefined) {
				seg.textContent = kind === 'month' ? 'MMM' : (kind === 'day' ? 'DD' : 'YYYY')
				seg.setAttribute(BrDateInput.Attributes.Placeholder, '')
				seg.removeAttribute('aria-valuenow')
				seg.setAttribute('aria-valuetext', 'Empty')
			}
			else if (kind === 'month') {
				const label = this.#monthLabels[val - 1]
				const shortText = label ? label.short : String(val).padStart(2, '0')
				const longText = label ? label.long : shortText
				seg.textContent = shortText
				seg.removeAttribute(BrDateInput.Attributes.Placeholder)
				seg.setAttribute('aria-valuenow', String(val))
				seg.setAttribute('aria-valuetext', longText)
			}
			else {
				const padLen = kind === 'year' ? 4 : 2
				const str = String(val).padStart(padLen, '0')
				seg.textContent = str
				seg.removeAttribute(BrDateInput.Attributes.Placeholder)
				seg.setAttribute('aria-valuenow', String(val))
				seg.setAttribute('aria-valuetext', str)
			}
		})
	}

	#onRemove(): void {
		this.#clearMonthSearch()
		this.#monthLabels = []
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		this.#picker?.remove()
		this.#picker = undefined
		this.#ref_picker_btn?.remove()
		this.#ref_picker_btn = undefined
		this.#ref_segments_el?.remove()
		this.#ref_hidden_el?.remove()
		this.#ref_leading_comp?.remove()
		this.#ref_trailing_comp?.remove()

		for (const refs of [this.#ref_leading, this.#ref_trailing]) {
			refs.forEach(v => v.remove())
			refs.length = 0
		}

		for (const subs of [this.#leadingSubscribers, this.#trailingSubscribers]) {
			for (const fn of subs.values()) {
				fn()
			}
			subs.clear()
		}

		this.#segmentEls = []
		this.#segmentKinds = []
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_segments_el = undefined
		this.#ref_segments = undefined
		this.#ref_leading_comp = undefined
		this.#ref_trailing_comp = undefined
		this.#ref_hidden_el = undefined
		this.#ref_hidden = undefined
	}

	/** Scoped default provider propagating `BrDateInputDefaultOptions`. */
	static Default: BrDefaultProvider<BrDateInputDefaultOptions> = _dateInputDefault.Default

	/** CSS class names applied by `BrDateInput`. */
	static Classes = {
		DateInput: 'br:date-input',
	} as const

	/** Custom `br:*` attributes managed by `BrDateInput`. */
	static Attributes = {
		Variant    : 'br:variant',
		Size       : 'br:size',
		Leading    : 'br:leading',
		Trailing   : 'br:trailing',
		Segment    : 'br:segment',
		Placeholder: 'br:placeholder',
	} as const

	/** Available visual container variants. */
	static Variant: typeof InputVariant = InputVariant

	/** Available input size presets. */
	static Size: typeof InputSize = InputSize
}
