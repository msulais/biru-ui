import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { TimeParts, TimePeriod } from "../_datetime.ts"
import { BrPopover, type BrPopoverPosition } from "../popover/popover.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { Schedule } from "../../enums/icons.enum.ts"
import { BrButton } from "../button/button.ts"
import { withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrTimePicker } from "../time-picker/time-picker.ts"
import { InputSize, InputVariant, manageSlot } from "../_input.ts"
import { isRtlElement, renderChildren } from "../_utils.ts"
import {
	TimeHourCycle,
	formatIsoTime,
	isTimeInRange,
	parseIsoTime,
	to12Hour,
	to24Hour,
} from "../_datetime.ts"
import './time-input.css.ts'

export type { InputSize, InputSlot, InputVariant, TimeHourCycle }

/** Internal descendant element options accepted by `BrTimeInputOptions.parts`. */
export type BrTimeInputParts = {
	leading    ?: BrElementOptions<'div'>
	segments   ?: BrElementOptions<'div'>
	trailing   ?: BrElementOptions<'div'>
	hiddenInput?: BrElementOptions<'input'>
}

/**
 * Configuration options for `BrTimeInput`, pairing a `BrInput`-styled segmented
 * keyboard spinbutton field (`hh:mm[:ss] [AM/PM]`) with an optional trailing
 * `BrTimePicker` popover trigger and hidden form `<input>`.
 */
export type BrTimeInputOptions = Omit<BrElementOptions<'div'>, 'id'> & {
	id              ?: OptionalStateData<string>
	name            ?: OptionalStateData<string>
	value           ?: OptionalStateData<string | undefined>
	hourCycle       ?: OptionalStateData<TimeHourCycle>
	showSeconds     ?: OptionalStateData<boolean>
	minuteStep      ?: OptionalStateData<number>
	secondStep      ?: OptionalStateData<number>
	min             ?: OptionalStateData<string>
	max             ?: OptionalStateData<string>
	size            ?: OptionalStateData<InputSize>
	variant         ?: OptionalStateData<InputVariant>
	leading         ?: InputSlot
	trailing        ?: InputSlot
	picker          ?: OptionalStateData<boolean>
	pickerLiveUpdate?: OptionalStateData<boolean>
	pickerPosition  ?: OptionalStateData<BrPopoverPosition>
	disabled        ?: OptionalStateData<boolean>
	readOnly        ?: OptionalStateData<boolean>
	required        ?: OptionalStateData<boolean>
	ariaLabel       ?: OptionalStateData<string>
	ariaLabelledBy  ?: OptionalStateData<string>
	ariaDescribedBy ?: OptionalStateData<string>
	ariaInvalid     ?: OptionalStateData<boolean>
	onChange        ?: (value: string | undefined) => unknown
	parts           ?: BrTimeInputParts
}

/** Scoped default options inherited by descendant `BrTimeInput` instances via `BrTimeInput.Default`. */
export type BrTimeInputDefaultOptions = Pick<
	BrTimeInputOptions,
	| 'style'
	| 'size'
	| 'variant'
	| 'hourCycle'
	| 'showSeconds'
	| 'minuteStep'
	| 'secondStep'
	| 'picker'
	| 'pickerLiveUpdate'
	| 'pickerPosition'
	| 'disabled'
	| 'readOnly'
	| 'required'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
>

type _SegmentKind = 'hour' | 'minute' | 'second' | 'period'

type _SegmentState = {
	hour  ?: number // 0..23 in 24h, 1..12 in 12h
	minute?: number
	second?: number
	period?: TimePeriod
}

const _timeInputDefault: BrDefaultScope<BrTimeInputDefaultOptions> = createDefaultScope(
	'br:time-input:default'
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

function _parsePastedTime(text: string): TimeParts | undefined {
	const iso = parseIsoTime(text)
	if (iso) {
		return iso
	}

	const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i.exec(text.trim())
	if (!match) {
		return undefined
	}

	const hour12 = Number(match[1])
	const minutes = Number(match[2])
	const seconds = match[3] !== undefined ? Number(match[3]) : 0
	const period = match[4]!.toUpperCase() as TimePeriod
	if (hour12 < 1 || hour12 > 12 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
		return undefined
	}

	return {
		hours: to24Hour(hour12, period),
		minutes,
		seconds,
	}
}

/**
 * Segmented keyboard time input styled like `BrInput`, supporting `12h` (`AM`/`PM`)
 * and `24h` cycles, optional seconds, smart digit auto-advance, paste parsing,
 * hidden form submission `<input>`, and an integrated `BrTimePicker` popover.
 */
export class BrTimeInput extends BrElement<'div'> {
	#ref                ?: HTMLDivElement
	#ref_segments_el    ?: BrElement<'div'>
	#ref_segments       ?: HTMLDivElement
	#ref_leading_comp   ?: BrElement<'div'>
	#ref_trailing_comp  ?: BrElement<'div'>
	#ref_hidden_el      ?: BrElement<'input'>
	#ref_hidden         ?: HTMLInputElement
	#ref_picker_btn     ?: BrButton
	#picker             ?: BrTimePicker
	#pickerValueState    = new State<string | undefined>(undefined)
	#segmentEls          : HTMLSpanElement[] = []
	#segmentKinds        : _SegmentKind[] = []
	#options            ?: BrTimeInputOptions
	#resolvedOptions    ?: BrTimeInputOptions
	#ref_leading         : BrComponent<any>[] = []
	#ref_trailing        : BrComponent<any>[] = []
	#subscribers         : (() => void)[] = []
	#leadingSubscribers  = new Map<number, () => void>()
	#trailingSubscribers = new Map<number, () => void>()
	#parts               : _SegmentState = {}
	#digitBuffer         = ''
	#activeSegmentIndex  = -1
	#syncingFromSelf     = false
	#suppressNextClick   = false

	/** Creates a segmented time input with optional `BrTimeInputOptions`. */
	constructor(options?: BrTimeInputOptions) {
		const { id: _id, ...wrapperOptions } = options ?? {}
		super('div', options ? wrapperOptions : undefined, undefined, _timeInputDefault.key)
		this.#options = options

		const initial = parseIsoTime(_readOption(options?.value))
		if (initial) {
			this.#loadFrom24h(initial)
		}

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Current canonical 24-hour ISO time (`HH:mm` or `HH:mm:ss`), or `undefined` when incomplete. */
	public get value(): string | undefined {
		const optVal = this.#options?.value
		if (!this.#ref && optVal instanceof State) {
			return optVal.value
		}

		return this.#composeIso()
	}

	/** Sets the time value from a 24h ISO string (`HH:mm[:ss]` or `undefined`) and updates segments. */
	public set value(next: string | undefined) {
		const parsed = parseIsoTime(next)
		if (parsed) {
			this.#loadFrom24h(parsed)
		}
		else {
			this.#parts = {}
		}

		this.#digitBuffer = ''
		const normalized = parsed ? formatIsoTime(parsed, this.showSeconds) : undefined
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

	/** Effective clock hour cycle (`12` or `24`). */
	public get hourCycle(): TimeHourCycle {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.hourCycle)
		return raw === TimeHourCycle.H12 ? TimeHourCycle.H12 : TimeHourCycle.H24
	}

	/** Whether seconds segment is enabled. */
	public get showSeconds(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.showSeconds))
	}

	/** Effective minute step increment (`>= 1`). */
	public get minuteStep(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.minuteStep)
		return typeof raw === 'number' && Number.isFinite(raw) && raw >= 1
			? Math.floor(raw)
			: 1
	}

	/** Effective second step increment (`>= 1`). */
	public get secondStep(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.secondStep)
		return typeof raw === 'number' && Number.isFinite(raw) && raw >= 1
			? Math.floor(raw)
			: 1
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

	/** Internal `BrTimePicker` instance when enabled and created. */
	public get picker(): BrTimePicker | undefined {
		return this.#picker
	}

	/** Whether the integrated `BrTimePicker` popover is currently open. */
	public get isPickerOpen(): boolean {
		return this.#picker?.isOpen ?? false
	}

	/** Opens the integrated `BrTimePicker` anchored to this input. */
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
		})
	}

	/** Closes the integrated `BrTimePicker` if open. */
	public closePicker(): void {
		this.#picker?.close()
	}

	/** Focuses the first time segment. */
	public focus(options?: FocusOptions): void {
		this.#segmentEls[0]?.focus?.(options)
	}

	/** Blurs all time segments. */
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

	/** Validates `required`, `min`, and `max` constraints on the current value. */
	public checkValidity(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const required = Boolean(_readOption(opt?.required))
		const val = this.value
		if (required && !val) {
			return false
		}

		if (val) {
			const parts = parseIsoTime(val)
			const min = _readOption(opt?.min)
			const max = _readOption(opt?.max)
			if (parts && !isTimeInRange(parts, min, max)) {
				return false
			}
		}

		return true
	}

	#isPickerEnabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.picker) ?? true
	}

	#loadFrom24h(parts: TimeParts): void {
		if (this.hourCycle === TimeHourCycle.H12) {
			const { hour12, period } = to12Hour(parts.hours)
			this.#parts = {
				hour: hour12,
				minute: parts.minutes,
				second: parts.seconds,
				period,
			}
		}
		else {
			this.#parts = {
				hour: parts.hours,
				minute: parts.minutes,
				second: parts.seconds,
			}
		}
	}

	#composeIso(): string | undefined {
		const { hour, minute, second, period } = this.#parts
		if (hour === undefined || minute === undefined) {
			return undefined
		}

		const sec = this.showSeconds ? second : 0
		if (this.showSeconds && sec === undefined) {
			return undefined
		}

		let h24 = hour
		if (this.hourCycle === TimeHourCycle.H12) {
			if (!period) {
				return undefined
			}

			h24 = to24Hour(hour, period)
		}

		return formatIsoTime({
			hours: h24,
			minutes: minute,
			seconds: sec ?? 0,
		}, this.showSeconds)
	}

	#applyParts(next: _SegmentState, emitChange: boolean): void {
		this.#parts = { ...next }
		const iso = this.#composeIso()
		this.#pickerValueState.set(iso)

		const opt = this.#resolvedOptions ?? this.#options
		this.#syncingFromSelf = true
		try {
			if (opt?.value instanceof State) {
				opt.value.set(iso)
			}
		}
		finally {
			this.#syncingFromSelf = false
		}

		this.#syncDisplay()
		if (emitChange) {
			opt?.onChange?.(iso)
		}
	}

	#ensurePicker(): BrTimePicker {
		if (this.#picker) {
			return this.#picker
		}

		const opt = this.#resolvedOptions ?? this.#options
		const picker = withoutDefaults(() => new BrTimePicker({
			value: this.#pickerValueState,
			hourCycle: opt?.hourCycle,
			showSeconds: opt?.showSeconds,
			minuteStep: opt?.minuteStep,
			secondStep: opt?.secondStep,
			min: opt?.min,
			max: opt?.max,
			liveUpdate: opt?.pickerLiveUpdate,
			onChange: (nextVal) => {
				const parsed = parseIsoTime(nextVal)
				this.#digitBuffer = ''
				if (parsed) {
					this.#loadFrom24h(parsed)
					this.#applyParts(this.#parts, true)
				}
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
		const opt = _timeInputDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrTimeInput.Classes.TimeInput)

		const initial = parseIsoTime(_readOption(opt?.value))
		if (initial) {
			this.#loadFrom24h(initial)
			this.#pickerValueState.set(formatIsoTime(initial, this.showSeconds))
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

	#subscribeOptions(opt: BrTimeInputOptions | undefined): void {
		if (!opt) {
			return
		}

		if (opt.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe((raw) => {
				if (this.#syncingFromSelf) {
					return
				}

				const parsed = parseIsoTime(raw)
				if (parsed) {
					this.#loadFrom24h(parsed)
				}
				else {
					this.#parts = {}
				}

				this.#digitBuffer = ''
				this.#pickerValueState.set(parsed ? formatIsoTime(parsed, this.showSeconds) : undefined)
				this.#syncDisplay()
			}))
		}

		for (const prop of [opt.hourCycle, opt.showSeconds]) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					const existing = parseIsoTime(this.#composeIso())
					if (existing) {
						this.#loadFrom24h(existing)
					}
					else if (this.hourCycle === TimeHourCycle.H12 && this.#parts.hour !== undefined) {
						const { hour12, period } = to12Hour(this.#parts.hour)
						this.#parts.hour = hour12
						this.#parts.period = this.#parts.period ?? period
					}
					else if (this.hourCycle === TimeHourCycle.H24 && this.#parts.hour !== undefined && this.#parts.period) {
						this.#parts.hour = to24Hour(this.#parts.hour, this.#parts.period)
						delete this.#parts.period
					}

					this.#rebuildSegments()
					this.#syncAttributes()
					this.#syncDisplay()
				}))
			}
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

	#rebuildSegments(): void {
		const segments = this.#ref_segments
		if (!segments) {
			return
		}

		const kinds: _SegmentKind[] = ['hour', 'minute']
		if (this.showSeconds) {
			kinds.push('second')
		}

		if (this.hourCycle === TimeHourCycle.H12) {
			kinds.push('period')
		}

		this.#segmentKinds = kinds
		this.#segmentEls = []

		const nodes: Node[] = []
		kinds.forEach((kind, idx) => {
			if (kind === 'minute' || kind === 'second') {
				const sep = document.createElement('span')
				sep.setAttribute('aria-hidden', 'true')
				sep.textContent = ':'
				nodes.push(sep)
			}

			const seg = document.createElement('span')
			seg.setAttribute('role', 'spinbutton')
			seg.setAttribute(BrTimeInput.Attributes.Segment, kind)

			if (kind === 'hour') {
				seg.setAttribute('aria-label', 'Hours')
				seg.setAttribute('aria-valuemin', this.hourCycle === TimeHourCycle.H12 ? '1' : '0')
				seg.setAttribute('aria-valuemax', this.hourCycle === TimeHourCycle.H12 ? '12' : '23')
			}
			else if (kind === 'minute') {
				seg.setAttribute('aria-label', 'Minutes')
				seg.setAttribute('aria-valuemin', '0')
				seg.setAttribute('aria-valuemax', '59')
			}
			else if (kind === 'second') {
				seg.setAttribute('aria-label', 'Seconds')
				seg.setAttribute('aria-valuemin', '0')
				seg.setAttribute('aria-valuemax', '59')
			}
			else {
				seg.setAttribute('aria-label', 'Period')
				seg.setAttribute('aria-valuemin', '0')
				seg.setAttribute('aria-valuemax', '1')
			}

			seg.addEventListener('focus', () => {
				this.#activeSegmentIndex = idx
				this.#digitBuffer = ''
			})
			seg.addEventListener('blur', () => {
				if (this.#activeSegmentIndex === idx) {
					this.#digitBuffer = ''
				}
			})
			seg.addEventListener('keydown', (ev) => this.#onSegmentKeyDown(idx, kind, ev as KeyboardEvent))
			seg.addEventListener('paste', (ev) => this.#onPaste(ev as ClipboardEvent))

			this.#segmentEls.push(seg)
			nodes.push(seg)
		})

		segments.replaceChildren(...nodes)
	}

	#onSegmentKeyDown(idx: number, kind: _SegmentKind, ev: KeyboardEvent): void {
		if (this.disabled) {
			return
		}

		const key = ev.key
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

		if (key === nextKey || key === ':') {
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
			this.#stepSegment(kind, key === 'ArrowUp' ? 1 : -1)
			return
		}

		if (key === 'Backspace' || key === 'Delete') {
			ev.preventDefault()
			this.#digitBuffer = ''
			const next = { ...this.#parts }
			delete next[kind]
			this.#applyParts(next, true)
			return
		}

		if (kind === 'period') {
			const lower = key.toLowerCase()
			if (lower === 'a') {
				ev.preventDefault()
				this.#applyParts({ ...this.#parts, period: 'AM' }, true)
			}
			else if (lower === 'p') {
				ev.preventDefault()
				this.#applyParts({ ...this.#parts, period: 'PM' }, true)
			}
			else if (key === ' ') {
				ev.preventDefault()
				this.#stepSegment('period', 1)
			}
			return
		}

		if (/^\d$/.test(key)) {
			ev.preventDefault()
			this.#handleDigitInput(idx, kind, key)
		}
	}

	#stepSegment(kind: _SegmentKind, delta: number): void {
		const next = { ...this.#parts }

		if (kind === 'hour') {
			if (this.hourCycle === TimeHourCycle.H12) {
				const curr = next.hour ?? 12
				next.hour = (((curr - 1 + delta) % 12 + 12) % 12) + 1
				next.period = next.period ?? 'AM'
			}
			else {
				const curr = next.hour ?? (delta > 0 ? -1 : 0)
				next.hour = ((curr + delta) % 24 + 24) % 24
			}
		}
		else if (kind === 'minute') {
			const step = this.minuteStep
			const curr = next.minute
			if (curr === undefined) {
				next.minute = delta > 0 ? 0 : (60 - step) % 60
			}
			else {
				next.minute = ((curr + delta * step) % 60 + 60) % 60
			}
		}
		else if (kind === 'second') {
			const step = this.secondStep
			const curr = next.second
			if (curr === undefined) {
				next.second = delta > 0 ? 0 : (60 - step) % 60
			}
			else {
				next.second = ((curr + delta * step) % 60 + 60) % 60
			}
		}
		else {
			next.period = next.period === 'PM' ? 'AM' : 'PM'
		}

		this.#applyParts(next, true)
	}

	#handleDigitInput(idx: number, kind: 'hour' | 'minute' | 'second', digit: string): void {
		const buf = (this.#digitBuffer + digit).slice(-2)
		const num = Number(buf)
		const next = { ...this.#parts }

		if (kind === 'hour') {
			const is12 = this.hourCycle === TimeHourCycle.H12
			if (is12) {
				next.period = next.period ?? 'AM'
				if (buf.length === 1) {
					if (num === 0) {
						this.#digitBuffer = '0'
						return
					}

					next.hour = num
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

				const resolved = num >= 1 && num <= 12 ? num : Number(digit)
				if (resolved < 1) {
					this.#digitBuffer = '0'
					return
				}

				next.hour = resolved
				this.#digitBuffer = ''
				this.#applyParts(next, true)
				this.#segmentEls[idx + 1]?.focus?.()
				return
			}

			// 24h
			if (buf.length === 1) {
				next.hour = num
				if (num >= 3) {
					this.#digitBuffer = ''
					this.#applyParts(next, true)
					this.#segmentEls[idx + 1]?.focus?.()
					return
				}

				this.#digitBuffer = buf
				this.#applyParts(next, true)
				return
			}

			next.hour = num <= 23 ? num : Number(digit)
			this.#digitBuffer = ''
			this.#applyParts(next, true)
			this.#segmentEls[idx + 1]?.focus?.()
			return
		}

		// minute or second
		if (buf.length === 1) {
			next[kind] = num
			if (num >= 6) {
				this.#digitBuffer = ''
				this.#applyParts(next, true)
				if (idx < this.#segmentEls.length - 1) {
					this.#segmentEls[idx + 1]?.focus?.()
				}
				return
			}

			this.#digitBuffer = buf
			this.#applyParts(next, true)
			return
		}

		next[kind] = num <= 59 ? num : Number(digit)
		this.#digitBuffer = ''
		this.#applyParts(next, true)
		if (idx < this.#segmentEls.length - 1) {
			this.#segmentEls[idx + 1]?.focus?.()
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

		const parsed = _parsePastedTime(text)
		if (parsed) {
			ev.preventDefault()
			this.#digitBuffer = ''
			this.#loadFrom24h(parsed)
			this.#applyParts(this.#parts, true)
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
			el.setAttribute(BrTimeInput.Attributes.Leading, '')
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
					b.setAttribute('aria-label', 'Open time picker')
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
			}, [new BrIcon(Schedule)]))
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
			el.setAttribute(BrTimeInput.Attributes.Trailing, '')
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
		ref.setAttribute(BrTimeInput.Attributes.Variant, variant)

		const rawSize = _readOption(opt?.size)
		const size = isValidEnumValue(rawSize, InputSize)
			? rawSize
			: InputSize.Medium
		ref.setAttribute(BrTimeInput.Attributes.Size, size)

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
		const iso = this.#composeIso()
		if (this.#ref_hidden) {
			this.#ref_hidden.value = iso ?? ''
		}

		this.#segmentKinds.forEach((kind, idx) => {
			const seg = this.#segmentEls[idx]
			if (!seg) {
				return
			}

			const val = this.#parts[kind]
			if (val === undefined) {
				seg.textContent = kind === 'hour'
					? 'hh'
					: (kind === 'minute' ? 'mm' : (kind === 'second' ? 'ss' : 'AM'))
				seg.setAttribute(BrTimeInput.Attributes.Placeholder, '')
				seg.removeAttribute('aria-valuenow')
				seg.setAttribute('aria-valuetext', 'Empty')
			}
			else if (kind === 'period') {
				const str = String(val)
				seg.textContent = str
				seg.removeAttribute(BrTimeInput.Attributes.Placeholder)
				seg.setAttribute('aria-valuenow', str === 'PM' ? '1' : '0')
				seg.setAttribute('aria-valuetext', str)
			}
			else {
				const str = String(val).padStart(2, '0')
				seg.textContent = str
				seg.removeAttribute(BrTimeInput.Attributes.Placeholder)
				seg.setAttribute('aria-valuenow', String(val))
				seg.setAttribute('aria-valuetext', str)
			}
		})
	}

	#onRemove(): void {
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

	/** Scoped default provider propagating `BrTimeInputDefaultOptions`. */
	static Default: BrDefaultProvider<BrTimeInputDefaultOptions> = _timeInputDefault.Default

	/** CSS class names applied by `BrTimeInput`. */
	static Classes = {
		TimeInput: 'br:time-input',
	} as const

	/** Custom `br:*` attributes managed by `BrTimeInput`. */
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

	/** Supported clock hour cycles (`12` or `24`). */
	static HourCycle: typeof TimeHourCycle = TimeHourCycle
}
