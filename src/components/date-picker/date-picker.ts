import type { OptionalStateData } from "../../utils/state.ts"
import type { DateRange } from "../_datetime.ts"
import type {
	BrDatePickerCalendarView,
	BrDatePickerSelectionMode,
	BrDatePickerViewOptions,
	BrDatePickerViewParts,
} from "../date-picker-view/date-picker-view.ts"
import type { BrPopoverOpenOptions, BrPopoverOptions } from "../popover/popover.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { compareDate, normalizeDate } from "../_datetime.ts"
import { withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrDatePickerView } from "../date-picker-view/date-picker-view.ts"
import { BrPopover } from "../popover/popover.ts"
import './date-picker.css.ts'

/** Options for `BrDatePicker.open()`, specifying lazy mount container and placement overrides. */
export type BrDatePickerOpenOptions = BrPopoverOpenOptions

/**
 * Configuration options for `BrDatePicker`, extending `BrPopoverOptions` with
 * `BrDatePickerView` options (`value`, `range`, `selectionMode`, `selectable`,
 * `min`, `max`, `isDateDisabled`, `firstDayOfWeek`, `locale`, `showTodayButton`,
 * `showClearButton`, `onSelect`, `onNavigate`, `viewParts`), `closeOnSelect`,
 * and `onClose`.
 */
export type BrDatePickerOptions = Omit<BrPopoverOptions, 'children'>
	& Omit<
		BrDatePickerViewOptions,
		'parts' | 'style' | 'className' | 'id' | 'attributes' | 'events' | 'ref' | 'effect' | 'onCreate' | 'onRemove'
	>
	& {
		viewParts    ?: BrDatePickerViewParts
		closeOnSelect?: OptionalStateData<boolean>
		onClose      ?: () => unknown
	}

/** Scoped default options inherited by descendant `BrDatePicker` instances via `BrDatePicker.Default`. */
export type BrDatePickerDefaultOptions = Pick<
	BrDatePickerOptions,
	| 'style'
	| 'mode'
	| 'position'
	| 'gap'
	| 'padding'
	| 'margin'
	| 'selectionMode'
	| 'selectable'
	| 'firstDayOfWeek'
	| 'locale'
	| 'showTodayButton'
	| 'showClearButton'
	| 'closeOnSelect'
	| 'disabled'
>

const DEFAULT_GAP = 4
const _datePickerDefault: BrDefaultScope<BrDatePickerDefaultOptions> = createDefaultScope(
	'br:date-picker:default'
)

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

function _pickPopoverOptions(options: BrDatePickerOptions): BrPopoverOptions {
	return {
		id: options.id,
		className: options.className,
		attributes: options.attributes,
		style: options.style,
		events: options.events,
		ref: options.ref,
		effect: options.effect,
		mode: options.mode,
		open: options.open,
		role: options.role ?? BrPopover.Role.Dialog,
		ariaLabel: options.ariaLabel ?? 'Date picker',
		ariaLabelledBy: options.ariaLabelledBy,
		ariaDescribedBy: options.ariaDescribedBy,
		anchor: options.anchor,
		pointer: options.pointer,
		position: options.position ?? BrPopover.Position.CenterBottomToRight,
		gap: options.gap ?? DEFAULT_GAP,
		padding: options.padding,
		margin: options.margin,
	}
}

/**
 * Popover-backed calendar date picker (`<div popover role="dialog">`) wrapping
 * `BrDatePickerView` with anchor/pointer placement and `BrDatePicker.open()` support.
 */
export class BrDatePicker extends BrPopover {
	#view          ?: BrDatePickerView
	#pickerOptions  : BrDatePickerOptions
	#subscribers    : (() => void)[] = []

	/** Creates a date picker popover with optional `BrDatePickerOptions`. */
	constructor(options: BrDatePickerOptions = {}) {
		super(_pickPopoverOptions(options), undefined, _datePickerDefault.key)
		this.#pickerOptions = { ...options }
		super.onCreate((ref) => this.#onPickerCreate(ref))
		super.onRemove(() => this.#onPickerRemove())
	}

	protected override resolvePopoverOptions(
		options: BrPopoverOptions
	): BrPopoverOptions | undefined {
		const resolved = _datePickerDefault.resolve(this.#pickerOptions)
		return {
			..._pickPopoverOptions(resolved ?? this.#pickerOptions),
			...options,
			role: options.role ?? BrPopover.Role.Dialog,
		}
	}

	/** Underlying `BrDatePickerView` instance when mounted. */
	public get view(): BrDatePickerView | undefined {
		return this.#view
	}

	/** Selected local civil `Date` in single mode, or `undefined`. */
	public get value(): Date | undefined {
		if (this.#view) {
			return this.#view.value
		}

		const val = this.#pickerOptions.value
		return normalizeDate(val instanceof State ? val.value : val)
	}

	/** Updates the selected `Date` (normalized to local midnight) and syncs any reactive `value` `State`. */
	public set value(next: Date | undefined) {
		if (this.#view) {
			this.#view.value = next
			return
		}

		const normalized = normalizeDate(next)
		if (this.#pickerOptions.value instanceof State) {
			this.#pickerOptions.value.set(normalized)
		}
		else {
			this.#pickerOptions.value = normalized
		}
	}

	/** Selected `Date` range `[start, end]`. */
	public get range(): DateRange {
		if (this.#view) {
			return this.#view.range
		}

		const r = this.#pickerOptions.range
		return _normalizeRange(r instanceof State ? r.value : r)
	}

	/** Updates the selected `Date` range and syncs any reactive `range` `State`. */
	public set range(next: DateRange) {
		if (this.#view) {
			this.#view.range = next
			return
		}

		const normalized = _normalizeRange(next)
		if (this.#pickerOptions.range instanceof State) {
			this.#pickerOptions.range.set(normalized)
		}
		else {
			this.#pickerOptions.range = normalized
		}
	}

	#onPickerCreate(ref: HTMLDivElement): void {
		const opt = _datePickerDefault.resolve(this.#pickerOptions) ?? this.#pickerOptions
		ref.classList.add(BrDatePicker.Classes.DatePicker)

		const shouldCloseOnSelect = () => {
			const raw = opt.closeOnSelect
			return (raw instanceof State ? raw.value : raw) ?? true
		}

		const view = withoutDefaults(() => new BrDatePickerView({
			value: opt.value,
			range: opt.range,
			selectionMode: opt.selectionMode,
			selectable: opt.selectable,
			view: opt.view,
			focusedDate: opt.focusedDate,
			min: opt.min,
			max: opt.max,
			isDateDisabled: opt.isDateDisabled,
			firstDayOfWeek: opt.firstDayOfWeek,
			locale: opt.locale,
			showTodayButton: opt.showTodayButton,
			showClearButton: opt.showClearButton,
			disabled: opt.disabled,
			onNavigate: opt.onNavigate,
			parts: opt.viewParts,
			onSelect: (val, range) => {
				opt.onSelect?.(val, range)
				if (!shouldCloseOnSelect()) {
					return
				}

				const mode = view.selectionMode
				if (mode === BrDatePickerView.SelectionMode.Range) {
					if (range && range[0] !== undefined && range[1] !== undefined) {
						this.hide()
					}
				}
				else if (val !== undefined) {
					this.hide()
				}
			},
		}))
		this.#view = view
		ref.replaceChildren(view.element())

		const onToggle = (ev: Event) => {
			const toggleEv = ev as ToggleEvent
			if (toggleEv.newState === 'open') {
				view.view = BrDatePickerView.View.Days
				const anchorDate = view.value ?? view.range[0]
				if (anchorDate) {
					view.goToDate(anchorDate)
				}
			}
			else if (toggleEv.newState === 'closed') {
				opt.onClose?.()
			}
		}
		ref.addEventListener('toggle', onToggle)
		this.#subscribers.push(() => ref.removeEventListener('toggle', onToggle))
	}

	#onPickerRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		this.#view?.remove()
		this.#view = undefined
	}

	/**
	 * Mounts an unconnected `picker` to `options.container` (or `document.body`),
	 * opens it, waits for closing transitions, and unmounts it via `.remove()`.
	 */
	static override open(
		picker: BrDatePicker,
		options?: BrDatePickerOpenOptions
	): Promise<void> {
		return BrPopover.open(picker, options)
	}

	/** Scoped default provider propagating `BrDatePickerDefaultOptions`. */
	static Default: BrDefaultProvider<BrDatePickerDefaultOptions> = _datePickerDefault.Default

	/** CSS class names applied by `BrDatePicker`. */
	static Classes: {
		readonly Popover   : typeof BrPopover.Classes.Popover
		readonly DatePicker: 'br:date-picker'
	} = {
		Popover   : BrPopover.Classes.Popover,
		DatePicker: 'br:date-picker',
	} as const

	/** Date selection mode presets (`'single'` or `'range'`). */
	static SelectionMode: typeof BrDatePickerView.SelectionMode = BrDatePickerView.SelectionMode

	/** Calendar zoom view levels (`'days'`, `'months'`, or `'years'`). */
	static View: typeof BrDatePickerView.View = BrDatePickerView.View

	/** Re-exported `BrPopover.Mode` constants. */
	static override Mode: typeof BrPopover.Mode = BrPopover.Mode

	/** Re-exported `BrPopover.Position` constants. */
	static override Position: typeof BrPopover.Position = BrPopover.Position
}

export type { BrDatePickerSelectionMode, BrDatePickerCalendarView }
