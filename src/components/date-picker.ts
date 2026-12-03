import type { OptionalStateData } from "../utils/state.ts"
import type { DateRange } from "./_datetime.ts"
import type {
	BrDatePickerCalendarView,
	BrDatePickerSelectionMode,
	BrDatePickerViewOptions,
	BrDatePickerViewParts,
} from "./date-picker-view.ts"
import type { BrPopoverOpenOptions, BrPopoverOptions } from "./popover.ts"
import type { BrDefaultScope } from "./default.ts"
import { State } from "../utils/state.ts"
import { withoutDefaults } from "./component.ts"
import { createDefaultScope } from "./default.ts"
import { BrDatePickerView } from "./date-picker-view.ts"
import { BrPopover } from "./popover.ts"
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
	& Omit<BrDatePickerViewOptions, 'parts' | 'style' | 'className' | 'id' | 'attributes' | 'events' | 'effect' | 'onCreate' | 'onRemove'>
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

function _pickPopoverOptions(options: BrDatePickerOptions): BrPopoverOptions {
	return {
		id: options.id,
		className: options.className,
		attributes: options.attributes,
		style: options.style,
		events: options.events,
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
		this.#pickerOptions = options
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

	/** Selected ISO date string (`YYYY-MM-DD`) in single mode, or `undefined`. */
	public get value(): string | undefined {
		if (this.#view) {
			return this.#view.value
		}

		const val = this.#pickerOptions.value
		return val instanceof State ? val.value : val
	}

	/** Updates the selected ISO date and syncs any reactive `value` `State`. */
	public set value(next: string | undefined) {
		if (this.#view) {
			this.#view.value = next
			return
		}

		if (this.#pickerOptions.value instanceof State) {
			this.#pickerOptions.value.set(next)
		}
	}

	/** Selected ISO date range `[start, end]`. */
	public get range(): DateRange {
		if (this.#view) {
			return this.#view.range
		}

		const r = this.#pickerOptions.range
		return (r instanceof State ? r.value : r) ?? [undefined, undefined]
	}

	/** Updates the selected ISO date range and syncs any reactive `range` `State`. */
	public set range(next: DateRange) {
		if (this.#view) {
			this.#view.range = next
			return
		}

		if (this.#pickerOptions.range instanceof State) {
			this.#pickerOptions.range.set(next)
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
	static Default = _datePickerDefault.Default

	/** CSS class names applied by `BrDatePicker`. */
	static Classes = {
		Popover   : BrPopover.Classes.Popover,
		DatePicker: 'br:date-picker',
	} as const

	/** Date selection mode presets (`'single'` or `'range'`). */
	static SelectionMode = BrDatePickerView.SelectionMode

	/** Calendar zoom view levels (`'days'`, `'months'`, or `'years'`). */
	static View = BrDatePickerView.View

	/** Re-exported `BrPopover.Mode` constants. */
	static override Mode = BrPopover.Mode

	/** Re-exported `BrPopover.Position` constants. */
	static override Position = BrPopover.Position
}

export type { BrDatePickerSelectionMode, BrDatePickerCalendarView }
