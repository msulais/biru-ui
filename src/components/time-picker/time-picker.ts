import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { TimeParts, TimePeriod } from "../_datetime.ts"
import type { BrPopoverOpenOptions, BrPopoverOptions } from "../popover/popover.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { Locale } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import { ArrowKeyboardDown, ArrowKeyboardUp, Check, Close } from "../../enums/icons.enum.ts"
import { BrButton } from "../button/button.ts"
import { withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrPopover } from "../popover/popover.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import { isEditableTarget } from "../_utils.ts"
import {
	TimeHourCycle,
	clampTime,
	formatIsoTime,
	getTimeSequence,
	isTimeInRange,
	parseIsoTime,
	to12Hour,
	to24Hour,
} from "../_datetime.ts"
import './time-picker.css.ts'

export type { TimeHourCycle, TimeParts, TimePeriod }

/** Options for `BrTimePicker.open()`, specifying lazy mount container and placement overrides. */
export type BrTimePickerOpenOptions = BrPopoverOpenOptions

/** Internal descendant element options accepted by `BrTimePickerOptions.parts`. */
export type BrTimePickerParts = {
	columns?: BrElementOptions<'div'>
	footer ?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrTimePicker`, extending `BrPopoverOptions` with
 * reactive 24h `value`, `hourCycle` (`12 | 24`), `showSeconds`, `minuteStep`,
 * `secondStep`, `min`/`max` bounds, `liveUpdate` vs Confirm/Cancel footer,
 * `disabled`, callbacks, and `parts`.
 */
export type BrTimePickerOptions = Omit<BrPopoverOptions, 'children'> & {
	value      ?: OptionalStateData<string | undefined>
	hourCycle  ?: OptionalStateData<TimeHourCycle>
	showSeconds?: OptionalStateData<boolean>
	minuteStep ?: OptionalStateData<number>
	secondStep ?: OptionalStateData<number>
	min        ?: OptionalStateData<string>
	max        ?: OptionalStateData<string>
	liveUpdate ?: OptionalStateData<boolean>
	disabled   ?: OptionalStateData<boolean>
	onChange   ?: (value: string | undefined) => unknown
	onConfirm  ?: (value: string) => unknown
	onCancel   ?: () => unknown
	onClose    ?: () => unknown
	parts      ?: BrTimePickerParts
}

/** Scoped default options inherited by descendant `BrTimePicker` instances via `BrTimePicker.Default`. */
export type BrTimePickerDefaultOptions = Pick<
	BrTimePickerOptions,
	| 'style'
	| 'mode'
	| 'position'
	| 'gap'
	| 'padding'
	| 'margin'
	| 'hourCycle'
	| 'showSeconds'
	| 'minuteStep'
	| 'secondStep'
	| 'liveUpdate'
	| 'disabled'
>

type _ColumnKind = 'hour' | 'minute' | 'second' | 'period'

type _ScrollTargetOptions = {
	slotIdx  ?: number
	direction?: number
	instant  ?: boolean
}

type _ColumnSlot = {
	value     : string | number
	valueIndex: number
	btn       : HTMLButtonElement
}

type _ColumnHandle = {
	kind                : _ColumnKind
	root                : HTMLDivElement
	listbox             : HTMLDivElement
	upBtn               : BrButton
	downBtn             : BrButton
	loop                : boolean
	options             : { value: string | number, btn: HTMLButtonElement }[]
	slots               : _ColumnSlot[]
	isProgrammaticScroll: boolean
	targetSlotIdx      ?: number
	programmaticTimer  ?: ReturnType<typeof setTimeout>
	scrollSettleTimer  ?: ReturnType<typeof setTimeout>
	suppressScroll      : boolean
	suppressScrollTimer?: ReturnType<typeof setTimeout>
}

const DEFAULT_GAP = 4
const DEFAULT_ITEM_HEIGHT = 32
const WHEEL_COPIES = 3
const _timePickerDefault: BrDefaultScope<BrTimePickerDefaultOptions> = createDefaultScope(
	'br:time-picker:default'
)

type _Readable<T> = { readonly value: T }

function _readOption<T>(raw: T | _Readable<T> | undefined): T | undefined {
	return raw instanceof State ? raw.value : raw as T | undefined
}

function _pickPopoverOptions(options: BrTimePickerOptions): BrPopoverOptions {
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
		ariaLabel: options.ariaLabel ?? 'Time picker',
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
 * Popover-backed multi-column scroll-wheel time picker (`<div popover role="dialog">`)
 * supporting `12h` (AM/PM) and `24h` cycles, optional seconds, step intervals,
 * `min`/`max` bounds, Confirm/Cancel buttons or `liveUpdate`, and keyboard navigation.
 */
export class BrTimePicker extends BrPopover {
	#ref            ?: HTMLDivElement
	#ref_columns_el ?: BrElement<'div'>
	#ref_columns    ?: HTMLDivElement
	#ref_footer_el  ?: BrElement<'div'>
	#ref_cancel_btn ?: BrButton
	#ref_confirm_btn?: BrButton
	#columns         : _ColumnHandle[] = []
	#pickerOptions   : BrTimePickerOptions
	#resolvedOpt    ?: BrTimePickerOptions
	#localeState    ?: State<Locale>
	#subscribers     : (() => void)[] = []
	#committedValue ?: string
	#draft           : TimeParts = { hours: 0, minutes: 0, seconds: 0 }
	#openRafId      ?: number

	/** Creates a time picker popover with optional `BrTimePickerOptions`. */
	constructor(options: BrTimePickerOptions = {}) {
		super(_pickPopoverOptions(options), undefined, _timePickerDefault.key)
		this.#pickerOptions = options
		const initial = parseIsoTime(_readOption(options.value))
		if (initial) {
			this.#committedValue = formatIsoTime(initial, Boolean(_readOption(options.showSeconds)))
			this.#draft = { ...initial }
		}

		super.onCreate((ref) => this.#onPickerCreate(ref))
		super.onRemove(() => this.#onPickerRemove())
	}

	protected override resolvePopoverOptions(
		options: BrPopoverOptions
	): BrPopoverOptions | undefined {
		const resolved = _timePickerDefault.resolve(this.#pickerOptions)
		return {
			..._pickPopoverOptions(resolved ?? this.#pickerOptions),
			...options,
			role: options.role ?? BrPopover.Role.Dialog,
		}
	}

	/** Committed 24-hour ISO time string (`HH:mm` or `HH:mm:ss`), or `undefined`. */
	public get value(): string | undefined {
		const optVal = this.#pickerOptions.value
		if (!this.#ref && optVal instanceof State) {
			return optVal.value
		}

		return this.#committedValue
	}

	/** Sets the committed ISO time value and updates draft columns & State. */
	public set value(next: string | undefined) {
		const parsed = parseIsoTime(next)
		const normalized = parsed ? formatIsoTime(parsed, this.showSeconds) : undefined
		this.#committedValue = normalized
		if (parsed) {
			this.#draft = this.#clampDraft(parsed)
		}

		if (this.#pickerOptions.value instanceof State) {
			this.#pickerOptions.value.set(normalized)
		}

		if (this.#ref) {
			this.#syncSelection()
			if (this.isOpen) {
				this.#scrollSelectedIntoView('instant')
			}
		}
	}

	/** Effective clock hour cycle (`12` or `24`). */
	public get hourCycle(): TimeHourCycle {
		const opt = this.#resolvedOpt ?? this.#pickerOptions
		const raw = _readOption(opt.hourCycle)
		return raw === TimeHourCycle.H12 ? TimeHourCycle.H12 : TimeHourCycle.H24
	}

	/** Whether a seconds column is rendered and formatted into `value`. */
	public get showSeconds(): boolean {
		const opt = this.#resolvedOpt ?? this.#pickerOptions
		return Boolean(_readOption(opt.showSeconds))
	}

	/** Effective minute step increment (`>= 1`). */
	public get minuteStep(): number {
		const opt = this.#resolvedOpt ?? this.#pickerOptions
		const raw = _readOption(opt.minuteStep)
		return typeof raw === 'number' && Number.isFinite(raw) && raw >= 1
			? Math.floor(raw)
			: 1
	}

	/** Effective second step increment (`>= 1`). */
	public get secondStep(): number {
		const opt = this.#resolvedOpt ?? this.#pickerOptions
		const raw = _readOption(opt.secondStep)
		return typeof raw === 'number' && Number.isFinite(raw) && raw >= 1
			? Math.floor(raw)
			: 1
	}

	/** Whether changes commit immediately without waiting for Confirm. */
	public get liveUpdate(): boolean {
		const opt = this.#resolvedOpt ?? this.#pickerOptions
		return Boolean(_readOption(opt.liveUpdate))
	}

	/** Whether the time picker is disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOpt ?? this.#pickerOptions
		return Boolean(_readOption(opt.disabled))
	}

	/** Commits the current draft time, emits `onChange`/`onConfirm`, and closes the popover. */
	public confirm(): void {
		if (this.disabled) {
			return
		}

		const opt = this.#resolvedOpt ?? this.#pickerOptions
		const clamped = this.#clampDraft(this.#draft)
		const formatted = formatIsoTime(clamped, this.showSeconds)
		this.#committedValue = formatted

		if (opt.value instanceof State) {
			opt.value.set(formatted)
		}

		opt.onChange?.(formatted)
		opt.onConfirm?.(formatted)
		this.hide()
	}

	/** Discards unconfirmed draft edits, invokes `onCancel`, and closes the popover. */
	public cancel(): void {
		const opt = this.#resolvedOpt ?? this.#pickerOptions
		const committed = parseIsoTime(this.#committedValue)
		this.#draft = this.#clampDraft(committed ?? { hours: 0, minutes: 0, seconds: 0 })
		this.#syncSelection()
		if (this.isOpen) {
			this.#scrollSelectedIntoView('instant')
		}

		opt.onCancel?.()
		this.hide()
	}

	#getMinMax(): { min?: string, max?: string } {
		const opt = this.#resolvedOpt ?? this.#pickerOptions
		return {
			min: _readOption(opt.min),
			max: _readOption(opt.max),
		}
	}

	#clampDraft(parts: TimeParts): TimeParts {
		const { min, max } = this.#getMinMax()
		const clamped = clampTime({
			hours: parts.hours,
			minutes: parts.minutes,
			seconds: this.showSeconds ? parts.seconds : 0,
		}, min, max)
		return clamped
	}

	#commitDraft(emitOnChange: boolean): void {
		this.#draft = this.#clampDraft(this.#draft)
		this.#syncSelection()

		if (this.liveUpdate) {
			const opt = this.#resolvedOpt ?? this.#pickerOptions
			const formatted = formatIsoTime(this.#draft, this.showSeconds)
			this.#committedValue = formatted
			if (opt.value instanceof State) {
				opt.value.set(formatted)
			}

			if (emitOnChange) {
				opt.onChange?.(formatted)
			}
		}
	}

	#onPickerCreate(ref: HTMLDivElement): void {
		const opt = _timePickerDefault.resolve(this.#pickerOptions) ?? this.#pickerOptions
		this.#resolvedOpt = opt
		this.#ref = ref
		ref.classList.add(BrTimePicker.Classes.TimePicker)

		const initial = parseIsoTime(_readOption(opt.value))
		if (initial) {
			this.#committedValue = formatIsoTime(initial, this.showSeconds)
			this.#draft = this.#clampDraft(initial)
		}
		else {
			this.#draft = this.#clampDraft({ hours: 0, minutes: 0, seconds: 0 })
		}

		const columnsEl = new BrElement('div', opt.parts?.columns)
		const columns = columnsEl.element()
		columns.setAttribute(BrTimePicker.Attributes.Columns, '')
		this.#ref_columns_el = columnsEl
		this.#ref_columns = columns
		ref.replaceChildren(columns)

		this.#localeState = resolveLocaleState(ref)
		this.#subscribers.push(this.#localeState.subscribe(() => {
			if (this.hourCycle === TimeHourCycle.H12) {
				this.#rebuildColumns()
				this.#syncSelection()
				if (this.isOpen) {
					this.#scrollSelectedIntoView('instant')
				}
			}

			if (this.#ref_cancel_btn) {
				this.#ref_cancel_btn.element().setAttribute(
					'aria-label',
					this.#localeState?.value.timePicker.cancel ?? 'Cancel'
				)
			}

			if (this.#ref_confirm_btn) {
				this.#ref_confirm_btn.element().setAttribute(
					'aria-label',
					this.#localeState?.value.timePicker.confirm ?? 'Confirm'
				)
			}
		}))

		this.#rebuildColumns()
		this.#syncFooter()
		this.#syncAttributes()
		this.#syncSelection()
		this.#subscribeOptions(opt)

		const onToggle = (ev: Event) => {
			const toggleEv = ev as ToggleEvent
			if (toggleEv.newState === 'open') {
				const parsed = parseIsoTime(this.value)
				this.#draft = this.#clampDraft(parsed ?? { hours: 0, minutes: 0, seconds: 0 })
				this.#syncSelection()
				this.#scrollSelectedIntoView('instant')

				if (typeof cancelAnimationFrame === 'function' && this.#openRafId !== undefined) {
					cancelAnimationFrame(this.#openRafId)
					this.#openRafId = undefined
				}

				if (typeof requestAnimationFrame === 'function') {
					this.#openRafId = requestAnimationFrame(() => {
						this.#openRafId = undefined
						if (this.isOpen) {
							this.#scrollSelectedIntoView('instant')
						}
					})
				}
			}
			else if (toggleEv.newState === 'closed') {
				opt.onClose?.()
			}
		}
		ref.addEventListener('toggle', onToggle)
		this.#subscribers.push(() => ref.removeEventListener('toggle', onToggle))
	}

	#subscribeOptions(opt: BrTimePickerOptions): void {
		if (opt.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe((raw) => {
				const parsed = parseIsoTime(raw)
				const normalized = parsed ? formatIsoTime(parsed, this.showSeconds) : undefined
				if (normalized === this.#committedValue) {
					return
				}

				this.#committedValue = normalized
				this.#draft = this.#clampDraft(parsed ?? { hours: 0, minutes: 0, seconds: 0 })
				this.#syncSelection()
				if (this.isOpen) {
					this.#scrollSelectedIntoView('instant')
				}
			}))
		}

		for (const prop of [opt.hourCycle, opt.showSeconds, opt.minuteStep, opt.secondStep]) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#rebuildColumns()
					this.#syncAttributes()
					this.#syncSelection()
					if (this.isOpen) {
						this.#scrollSelectedIntoView('instant')
					}
				}))
			}
		}

		for (const prop of [opt.min, opt.max]) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#draft = this.#clampDraft(this.#draft)
					this.#syncSelection()
					if (this.isOpen) {
						this.#scrollSelectedIntoView('instant')
					}
				}))
			}
		}

		if (opt.liveUpdate instanceof State) {
			this.#subscribers.push(opt.liveUpdate.subscribe(() => this.#syncFooter()))
		}

		if (opt.disabled instanceof State) {
			this.#subscribers.push(opt.disabled.subscribe(() => {
				this.#syncAttributes()
				this.#syncSelection()
			}))
		}
	}

	#clearColumns(): void {
		for (const col of this.#columns) {
			if (col.programmaticTimer !== undefined) {
				clearTimeout(col.programmaticTimer)
				col.programmaticTimer = undefined
			}

			if (col.scrollSettleTimer !== undefined) {
				clearTimeout(col.scrollSettleTimer)
				col.scrollSettleTimer = undefined
			}

			if (col.suppressScrollTimer !== undefined) {
				clearTimeout(col.suppressScrollTimer)
				col.suppressScrollTimer = undefined
			}

			col.upBtn.remove()
			col.downBtn.remove()
		}

		this.#columns = []
		this.#ref_columns?.replaceChildren()
	}

	#rebuildColumns(): void {
		const container = this.#ref_columns
		if (!container) {
			return
		}

		this.#clearColumns()

		const hourValues = this.hourCycle === TimeHourCycle.H12
			? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
			: getTimeSequence(24, 1)
		this.#columns.push(this.#createColumn(
			'hour',
			'Hours',
			hourValues.map(h => ({ value: h, label: String(h).padStart(2, '0') }))
		))

		const minuteValues = getTimeSequence(60, this.minuteStep)
		this.#columns.push(this.#createColumn(
			'minute',
			'Minutes',
			minuteValues.map(m => ({ value: m, label: String(m).padStart(2, '0') }))
		))

		if (this.showSeconds) {
			const secondValues = getTimeSequence(60, this.secondStep)
			this.#columns.push(this.#createColumn(
				'second',
				'Seconds',
				secondValues.map(s => ({ value: s, label: String(s).padStart(2, '0') }))
			))
		}

		if (this.hourCycle === TimeHourCycle.H12) {
			const amLabel = this.#localeState?.value.timePicker.am ?? 'AM'
			const pmLabel = this.#localeState?.value.timePicker.pm ?? 'PM'
			this.#columns.push(this.#createColumn(
				'period',
				'Period',
				[
					{ value: 'AM', label: amLabel },
					{ value: 'PM', label: pmLabel },
				]
			))
		}

		container.replaceChildren(...this.#columns.map(c => c.root))
	}

	#createColumn(
		kind: _ColumnKind,
		label: string,
		items: { value: string | number, label: string }[]
	): _ColumnHandle {
		const root = document.createElement('div')
		root.setAttribute(BrTimePicker.Attributes.Column, kind)

		const upBtn = withoutDefaults(() => new BrButton({
			onCreate: (b) => b.setAttribute('aria-label', `Previous ${label.toLowerCase()}`),
			events: {
				click: () => this.#stepColumn(kind, -1),
			},
		}, [new BrIcon(ArrowKeyboardUp)]))

		const downBtn = withoutDefaults(() => new BrButton({
			onCreate: (b) => b.setAttribute('aria-label', `Next ${label.toLowerCase()}`),
			events: {
				click: () => this.#stepColumn(kind, 1),
			},
		}, [new BrIcon(ArrowKeyboardDown)]))

		const listbox = document.createElement('div')
		listbox.setAttribute('role', 'listbox')
		listbox.setAttribute('aria-label', label)
		listbox.setAttribute('tabindex', '0')

		const loop = kind !== 'period' && items.length >= 3
		const copies = loop ? WHEEL_COPIES : 1
		const canonicalCopy = loop ? 1 : 0
		const optionHandles: { value: string | number, btn: HTMLButtonElement }[] = []
		const slotHandles: _ColumnSlot[] = []

		for (let copyIdx = 0; copyIdx < copies; copyIdx++) {
			const isCanonical = copyIdx === canonicalCopy
			for (let itemIdx = 0; itemIdx < items.length; itemIdx++) {
				const item = items[itemIdx]!
				const slotIdx = copyIdx * items.length + itemIdx
				const btn = document.createElement('button')
				btn.type = 'button'
				btn.setAttribute('type', 'button')
				btn.setAttribute('tabindex', '-1')
				btn.textContent = item.label

				if (isCanonical) {
					btn.setAttribute('role', 'option')
					btn.setAttribute('aria-selected', 'false')
					optionHandles.push({ value: item.value, btn })
				}
				else {
					btn.setAttribute('aria-hidden', 'true')
				}

				btn.addEventListener('click', () => {
					if (this.disabled || btn.disabled) {
						return
					}

					this.#selectColumnValue(kind, item.value, { slotIdx })
					;(listbox as unknown as { focus?: (opt?: FocusOptions) => void })
						.focus?.({ preventScroll: true })
				})

				listbox.append(btn)
				slotHandles.push({ value: item.value, valueIndex: itemIdx, btn })
			}
		}

		const col: _ColumnHandle = {
			kind,
			root,
			listbox,
			upBtn,
			downBtn,
			loop,
			options: optionHandles,
			slots: slotHandles,
			isProgrammaticScroll: false,
			suppressScroll: false,
		}

		const cancelProgrammatic = () => {
			if (!col.isProgrammaticScroll) {
				return
			}

			if (col.programmaticTimer !== undefined) {
				clearTimeout(col.programmaticTimer)
				col.programmaticTimer = undefined
			}

			col.isProgrammaticScroll = false
			col.targetSlotIdx = undefined
		}

		listbox.addEventListener('wheel', cancelProgrammatic, { passive: true })
		listbox.addEventListener('pointerdown', cancelProgrammatic, { passive: true })
		listbox.addEventListener('touchstart', cancelProgrammatic, { passive: true })
		listbox.addEventListener('scroll', () => this.#onColumnScroll(col))
		listbox.addEventListener('scrollend', () => this.#onColumnScrollEnd(col))
		listbox.addEventListener('keydown', (ev) => this.#onColumnKeyDown(kind, ev as KeyboardEvent))

		root.append(upBtn.element(), listbox, downBtn.element())
		return col
	}

	#onColumnKeyDown(kind: _ColumnKind, ev: KeyboardEvent): void {
		if (this.disabled || isEditableTarget(ev.target)) {
			return
		}

		const colIdx = this.#columns.findIndex(c => c.kind === kind)
		const col = this.#columns[colIdx]
		if (!col) {
			return
		}

		switch (ev.key) {
		case 'ArrowUp':
			ev.preventDefault()
			ev.stopPropagation()
			this.#stepColumn(kind, -1)
			break
		case 'ArrowDown':
			ev.preventDefault()
			ev.stopPropagation()
			this.#stepColumn(kind, 1)
			break
		case 'Home': {
			ev.preventDefault()
			ev.stopPropagation()
			const first = col.options.find(o => !o.btn.disabled)
			if (first) {
				this.#selectColumnValue(kind, first.value)
			}
			break
		}
		case 'End': {
			ev.preventDefault()
			ev.stopPropagation()
			const last = [...col.options].reverse().find(o => !o.btn.disabled)
			if (last) {
				this.#selectColumnValue(kind, last.value)
			}
			break
		}
		case 'ArrowLeft':
			ev.preventDefault()
			ev.stopPropagation()
			if (colIdx > 0) {
				this.#columns[colIdx - 1]?.listbox.focus?.()
			}
			break
		case 'ArrowRight':
			ev.preventDefault()
			ev.stopPropagation()
			if (colIdx < this.#columns.length - 1) {
				this.#columns[colIdx + 1]?.listbox.focus?.()
			}
			break
		case 'Enter':
			ev.preventDefault()
			ev.stopPropagation()
			if (!this.liveUpdate) {
				this.confirm()
			}
			else {
				this.hide()
			}
			break
		case 'Escape':
			ev.preventDefault()
			ev.stopPropagation()
			this.cancel()
			break
		}
	}

	#stepColumn(kind: _ColumnKind, delta: number): void {
		if (this.disabled) {
			return
		}

		const col = this.#columns.find(c => c.kind === kind)
		if (!col) {
			return
		}

		const enabled = col.options.filter(o => !o.btn.disabled)
		if (enabled.length === 0) {
			return
		}

		const currentVal = this.#getSelectedColumnValue(kind)
		const currIdx = enabled.findIndex(o => o.value === currentVal)
		let nextIdx: number
		if (col.loop) {
			nextIdx = currIdx === -1
				? 0
				: (currIdx + delta + enabled.length) % enabled.length
		}
		else {
			nextIdx = currIdx === -1
				? 0
				: Math.min(enabled.length - 1, Math.max(0, currIdx + delta))
			if (nextIdx === currIdx) {
				return
			}
		}

		this.#selectColumnValue(kind, enabled[nextIdx]!.value, { direction: delta })
	}

	#getSelectedColumnValue(kind: _ColumnKind): string | number {
		if (kind === 'hour') {
			return this.hourCycle === TimeHourCycle.H12
				? to12Hour(this.#draft.hours).hour12
				: this.#draft.hours
		}

		if (kind === 'minute') {
			return this.#draft.minutes
		}

		if (kind === 'second') {
			return this.#draft.seconds
		}

		return to12Hour(this.#draft.hours).period
	}

	#applyColumnValue(kind: _ColumnKind, val: string | number): void {
		if (kind === 'hour') {
			const num = Number(val)
			if (this.hourCycle === TimeHourCycle.H12) {
				const { period } = to12Hour(this.#draft.hours)
				this.#draft = { ...this.#draft, hours: to24Hour(num, period) }
			}
			else {
				this.#draft = { ...this.#draft, hours: num }
			}
		}
		else if (kind === 'minute') {
			this.#draft = { ...this.#draft, minutes: Number(val) }
		}
		else if (kind === 'second') {
			this.#draft = { ...this.#draft, seconds: Number(val) }
		}
		else {
			const period = val as TimePeriod
			const { hour12 } = to12Hour(this.#draft.hours)
			this.#draft = { ...this.#draft, hours: to24Hour(hour12, period) }
		}
	}

	#selectColumnValue(
		kind: _ColumnKind,
		val: string | number,
		scrollOpt?: _ScrollTargetOptions
	): void {
		const prevValues = new Map<_ColumnKind, string | number>()
		for (const col of this.#columns) {
			prevValues.set(col.kind, this.#getSelectedColumnValue(col.kind))
		}

		this.#applyColumnValue(kind, val)
		this.#commitDraft(true)

		for (const col of this.#columns) {
			const selected = this.#getSelectedColumnValue(col.kind)
			if (col.kind === kind) {
				const targetSlot = this.#resolveTargetSlot(col, selected, scrollOpt)
				this.#scrollColumnToSlot(col, targetSlot, 'smooth')
			}
			else if (selected !== prevValues.get(col.kind)) {
				const targetSlot = this.#resolveTargetSlot(col, selected)
				this.#scrollColumnToSlot(col, targetSlot, 'smooth')
			}
		}
	}

	#isOptionDisabled(kind: _ColumnKind, val: string | number): boolean {
		if (this.disabled) {
			return true
		}

		const { min, max } = this.#getMinMax()
		if (!min && !max) {
			return false
		}

		if (kind === 'second') {
			return !isTimeInRange({ ...this.#draft, seconds: Number(val) }, min, max)
		}

		if (kind === 'minute') {
			const m = Number(val)
			if (!this.showSeconds) {
				return !isTimeInRange({ hours: this.#draft.hours, minutes: m, seconds: 0 }, min, max)
			}

			return !getTimeSequence(60, this.secondStep).some(
				s => isTimeInRange({ hours: this.#draft.hours, minutes: m, seconds: s }, min, max)
			)
		}

		if (kind === 'hour') {
			const h24 = this.hourCycle === TimeHourCycle.H12
				? to24Hour(Number(val), to12Hour(this.#draft.hours).period)
				: Number(val)
			return !getTimeSequence(60, this.minuteStep).some(
				m => isTimeInRange({ hours: h24, minutes: m, seconds: 0 }, min, max)
					|| (this.showSeconds && isTimeInRange({ hours: h24, minutes: m, seconds: 59 }, min, max))
			)
		}

		const period = val as TimePeriod
		const startH = period === 'AM' ? 0 : 12
		for (let h = startH; h < startH + 12; h++) {
			if (isTimeInRange({ hours: h, minutes: 0, seconds: 0 }, min, max)
				|| isTimeInRange({ hours: h, minutes: 59, seconds: 59 }, min, max)) {
				return false
			}
		}

		return true
	}

	#getItemHeight(col: _ColumnHandle): number {
		const raw = col.slots[0]?.btn.offsetHeight
		return typeof raw === 'number' && raw > 0 ? raw : DEFAULT_ITEM_HEIGHT
	}

	#getScrollTop(col: _ColumnHandle): number {
		const raw = col.listbox.scrollTop
		return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0
	}

	#jumpScrollTop(col: _ColumnHandle, top: number): void {
		col.suppressScroll = true
		if (col.suppressScrollTimer !== undefined) {
			clearTimeout(col.suppressScrollTimer)
		}

		col.listbox.scrollTop = top
		col.suppressScrollTimer = setTimeout(() => {
			col.suppressScroll = false
			col.suppressScrollTimer = undefined
		}, 50)
	}

	#resolveTargetSlot(
		col: _ColumnHandle,
		val: string | number,
		options?: _ScrollTargetOptions
	): number {
		const n = col.options.length
		const valIdx = col.options.findIndex(o => o.value === val)
		if (valIdx === -1) {
			return -1
		}

		if (!col.loop) {
			return valIdx
		}

		if (options?.instant) {
			return n + valIdx
		}

		if (options?.slotIdx !== undefined && col.slots[options.slotIdx]?.value === val) {
			return options.slotIdx
		}

		const height = this.#getItemHeight(col)
		const rawCur = Math.round(this.#getScrollTop(col) / height)
		const curSlot = col.targetSlotIdx ?? Math.min(3 * n - 1, Math.max(0, rawCur))
		const candidates = [valIdx, n + valIdx, 2 * n + valIdx]

		if (options?.direction !== undefined && options.direction > 0) {
			return candidates.find(c => c > curSlot) ?? (2 * n + valIdx)
		}

		if (options?.direction !== undefined && options.direction < 0) {
			return [...candidates].reverse().find(c => c < curSlot) ?? valIdx
		}

		let best = n + valIdx
		let bestDist = Math.abs(best - curSlot)
		for (const candidate of candidates) {
			const dist = Math.abs(candidate - curSlot)
			if (dist < bestDist) {
				best = candidate
				bestDist = dist
			}
		}

		return best
	}

	#scrollColumnToSlot(
		col: _ColumnHandle,
		slotIdx: number,
		behavior: 'instant' | 'smooth'
	): void {
		if (slotIdx < 0 || slotIdx >= col.slots.length) {
			return
		}

		const height = this.#getItemHeight(col)
		const n = col.options.length

		if (behavior === 'instant') {
			if (col.programmaticTimer !== undefined) {
				clearTimeout(col.programmaticTimer)
				col.programmaticTimer = undefined
			}

			if (col.scrollSettleTimer !== undefined) {
				clearTimeout(col.scrollSettleTimer)
				col.scrollSettleTimer = undefined
			}

			col.isProgrammaticScroll = false
			col.targetSlotIdx = undefined
			this.#jumpScrollTop(col, slotIdx * height)
			return
		}

		let target = slotIdx
		if (col.loop) {
			if (target < 2) {
				this.#jumpScrollTop(col, this.#getScrollTop(col) + n * height)
				target += n
			}
			else if (target > 3 * n - 3) {
				this.#jumpScrollTop(col, this.#getScrollTop(col) - n * height)
				target -= n
			}
		}

		if (col.scrollSettleTimer !== undefined) {
			clearTimeout(col.scrollSettleTimer)
			col.scrollSettleTimer = undefined
		}

		if (col.programmaticTimer !== undefined) {
			clearTimeout(col.programmaticTimer)
			col.programmaticTimer = undefined
		}

		col.isProgrammaticScroll = true
		col.targetSlotIdx = target

		const targetTop = target * height
		const scrollToFn = (col.listbox as unknown as {
			scrollTo?: (opt: { top: number, behavior: 'smooth' }) => void
		}).scrollTo
		if (typeof scrollToFn === 'function') {
			scrollToFn.call(col.listbox, { top: targetTop, behavior: 'smooth' })
		}
		else {
			col.listbox.scrollTop = targetTop
		}

		col.programmaticTimer = setTimeout(() => this.#finishProgrammaticScroll(col), 450)
	}

	#finishProgrammaticScroll(col: _ColumnHandle): void {
		if (col.programmaticTimer !== undefined) {
			clearTimeout(col.programmaticTimer)
			col.programmaticTimer = undefined
		}

		col.isProgrammaticScroll = false
		const finalSlot = col.targetSlotIdx
		col.targetSlotIdx = undefined

		if (col.loop && finalSlot !== undefined) {
			const n = col.options.length
			if (finalSlot < n || finalSlot >= 2 * n) {
				const normalizedSlot = n + (finalSlot % n)
				this.#jumpScrollTop(col, normalizedSlot * this.#getItemHeight(col))
			}
		}
	}

	#onColumnScroll(col: _ColumnHandle): void {
		if (col.suppressScroll) {
			return
		}

		if (col.isProgrammaticScroll) {
			if (col.programmaticTimer !== undefined) {
				clearTimeout(col.programmaticTimer)
			}

			col.programmaticTimer = setTimeout(() => this.#finishProgrammaticScroll(col), 120)
			return
		}

		const height = this.#getItemHeight(col)
		const n = col.options.length
		let scrollTop = this.#getScrollTop(col)

		if (col.loop) {
			if (scrollTop < 2 * height) {
				scrollTop += n * height
				this.#jumpScrollTop(col, scrollTop)
			}
			else if (scrollTop > (3 * n - 3) * height) {
				scrollTop -= n * height
				this.#jumpScrollTop(col, scrollTop)
			}
		}

		const rawIdx = Math.min(col.slots.length - 1, Math.max(0, Math.round(scrollTop / height)))
		const centered = col.slots[rawIdx]
		if (centered && !centered.btn.disabled) {
			const current = this.#getSelectedColumnValue(col.kind)
			if (centered.value !== current) {
				this.#applyColumnValue(col.kind, centered.value)
				this.#draft = this.#clampDraft(this.#draft)
				this.#syncSelection()
			}
		}

		if (col.scrollSettleTimer !== undefined) {
			clearTimeout(col.scrollSettleTimer)
		}

		col.scrollSettleTimer = setTimeout(() => this.#onManualScrollSettle(col), 100)
	}

	#onColumnScrollEnd(col: _ColumnHandle): void {
		if (col.suppressScroll) {
			return
		}

		if (col.isProgrammaticScroll) {
			this.#finishProgrammaticScroll(col)
			return
		}

		this.#onManualScrollSettle(col)
	}

	#onManualScrollSettle(col: _ColumnHandle): void {
		if (col.scrollSettleTimer !== undefined) {
			clearTimeout(col.scrollSettleTimer)
			col.scrollSettleTimer = undefined
		}

		const height = this.#getItemHeight(col)
		const n = col.options.length
		const scrollTop = this.#getScrollTop(col)
		const rawIdx = Math.min(col.slots.length - 1, Math.max(0, Math.round(scrollTop / height)))
		const centered = col.slots[rawIdx]

		if (col.loop && (rawIdx < n || rawIdx >= 2 * n)) {
			this.#jumpScrollTop(col, (n + (rawIdx % n)) * height)
		}

		if (centered && !centered.btn.disabled) {
			const prevCommitted = this.#committedValue
			this.#applyColumnValue(col.kind, centered.value)
			const clamped = this.#clampDraft(this.#draft)
			const nextFormatted = formatIsoTime(clamped, this.showSeconds)
			this.#commitDraft(nextFormatted !== prevCommitted)
			return
		}

		const validSlot = this.#resolveTargetSlot(
			col,
			this.#getSelectedColumnValue(col.kind),
			{ instant: true }
		)
		this.#scrollColumnToSlot(col, validSlot, 'smooth')
	}

	#syncSelection(): void {
		for (const col of this.#columns) {
			const selectedVal = this.#getSelectedColumnValue(col.kind)
			const disabledByIdx: boolean[] = []

			for (let i = 0; i < col.options.length; i++) {
				const opt = col.options[i]!
				const isSelected = opt.value === selectedVal
				const isDisabled = this.#isOptionDisabled(col.kind, opt.value)
				disabledByIdx.push(isDisabled)
				opt.btn.setAttribute('aria-selected', isSelected ? 'true' : 'false')
				opt.btn.disabled = isDisabled
			}

			for (const slot of col.slots) {
				if (slot.value === selectedVal) {
					slot.btn.setAttribute(BrTimePicker.Attributes.Selected, '')
				}
				else {
					slot.btn.removeAttribute(BrTimePicker.Attributes.Selected)
				}

				slot.btn.disabled = disabledByIdx[slot.valueIndex] ?? false
			}

			const enabled = col.options.filter(o => !o.btn.disabled)
			if (col.loop) {
				const edgeDisabled = this.disabled || enabled.length <= 1
				col.upBtn.element().disabled = edgeDisabled
				col.downBtn.element().disabled = edgeDisabled
			}
			else {
				const currIdx = enabled.findIndex(o => o.value === selectedVal)
				col.upBtn.element().disabled = this.disabled || currIdx <= 0
				col.downBtn.element().disabled = this.disabled
					|| currIdx === -1
					|| currIdx >= enabled.length - 1
			}
		}
	}

	#scrollSelectedIntoView(behavior: 'instant' | 'smooth' = 'instant'): void {
		for (const col of this.#columns) {
			const selectedVal = this.#getSelectedColumnValue(col.kind)
			const slotIdx = this.#resolveTargetSlot(col, selectedVal, {
				instant: behavior === 'instant',
			})
			this.#scrollColumnToSlot(col, slotIdx, behavior)
		}
	}

	#syncFooter(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		if (this.liveUpdate) {
			this.#ref_cancel_btn?.remove()
			this.#ref_confirm_btn?.remove()
			this.#ref_footer_el?.remove()
			this.#ref_cancel_btn = undefined
			this.#ref_confirm_btn = undefined
			this.#ref_footer_el = undefined
			return
		}

		if (!this.#ref_footer_el) {
			const opt = this.#resolvedOpt ?? this.#pickerOptions
			const footerEl = new BrElement('div', opt.parts?.footer)
			const footer = footerEl.element()
			footer.setAttribute(BrTimePicker.Attributes.Footer, '')

			const cancelBtn = withoutDefaults(() => new BrButton({
				onCreate: (b) => b.setAttribute(
					'aria-label',
					this.#localeState?.value.timePicker.cancel ?? 'Cancel'
				),
				events: {
					click: () => this.cancel(),
				},
			}, [new BrIcon(Close)]))

			const confirmBtn = withoutDefaults(() => new BrButton({
				variant: [BrButton.Variant.Filled],
				onCreate: (b) => b.setAttribute(
					'aria-label',
					this.#localeState?.value.timePicker.confirm ?? 'Confirm'
				),
				events: {
					click: () => this.confirm(),
				},
			}, [new BrIcon(Check)]))

			this.#ref_footer_el = footerEl
			this.#ref_cancel_btn = cancelBtn
			this.#ref_confirm_btn = confirmBtn
			footer.append(cancelBtn.element(), confirmBtn.element())
			ref.append(footer)
		}

		if (this.#ref_confirm_btn) {
			this.#ref_confirm_btn.element().disabled = this.disabled
		}
	}

	#syncAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const isDisabled = this.disabled
		if (isDisabled) {
			ref.setAttribute(BrTimePicker.Attributes.Disabled, '')
		}
		else {
			ref.removeAttribute(BrTimePicker.Attributes.Disabled)
		}

		for (const col of this.#columns) {
			col.listbox.setAttribute('tabindex', isDisabled ? '-1' : '0')
			col.upBtn.element().disabled = isDisabled
			col.downBtn.element().disabled = isDisabled
		}

		if (this.#ref_confirm_btn) {
			this.#ref_confirm_btn.element().disabled = isDisabled
		}
	}

	#onPickerRemove(): void {
		if (typeof cancelAnimationFrame === 'function' && this.#openRafId !== undefined) {
			cancelAnimationFrame(this.#openRafId)
			this.#openRafId = undefined
		}

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		this.#clearColumns()
		this.#ref_cancel_btn?.remove()
		this.#ref_confirm_btn?.remove()
		this.#ref_columns_el?.remove()
		this.#ref_footer_el?.remove()

		this.#ref = undefined
		this.#resolvedOpt = undefined
		this.#ref_columns_el = undefined
		this.#ref_columns = undefined
		this.#ref_footer_el = undefined
		this.#ref_cancel_btn = undefined
		this.#ref_confirm_btn = undefined
	}

	/**
	 * Mounts an unconnected `picker` to `options.container` (or `document.body`),
	 * opens it, waits for closing transitions, and unmounts it via `.remove()`.
	 */
	static override open(
		picker: BrTimePicker,
		options?: BrTimePickerOpenOptions
	): Promise<void> {
		return BrPopover.open(picker, options)
	}

	/** Scoped default provider propagating `BrTimePickerDefaultOptions`. */
	static Default: BrDefaultProvider<BrTimePickerDefaultOptions> = _timePickerDefault.Default

	/** CSS class names applied by `BrTimePicker`. */
	static Classes: {
		readonly Popover   : typeof BrPopover.Classes.Popover
		readonly TimePicker: 'br:time-picker'
	} = {
		Popover   : BrPopover.Classes.Popover,
		TimePicker: 'br:time-picker',
	} as const

	/** Custom `br:*` attributes managed by `BrTimePicker`. */
	static Attributes = {
		Columns : 'br:columns',
		Column  : 'br:column',
		Selected: 'br:selected',
		Footer  : 'br:footer',
		Disabled: 'br:disabled',
	} as const

	/** Supported clock hour cycles (`12` or `24`). */
	static HourCycle: typeof TimeHourCycle = TimeHourCycle

	/** Re-exported `BrPopover.Mode` constants. */
	static override Mode: typeof BrPopover.Mode = BrPopover.Mode

	/** Re-exported `BrPopover.Position` constants. */
	static override Position: typeof BrPopover.Position = BrPopover.Position
}
