import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputEventMap } from "../_input.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { bindInputEvents } from "../_input.ts"
import './slider.css.ts'

export type { InputEventMap }

/** Numeric step increment or `'any'` for continuous slider values. */
export type BrSliderStep = number | 'any'

/** Orientation preset for `BrSlider`. */
export type BrSliderOrientation =
	(typeof BrSlider.Orientation)[keyof typeof BrSlider.Orientation]

/** Tick placement preset for `BrSlider`. */
export type BrSliderTickPlacement =
	(typeof BrSlider.TickPlacement)[keyof typeof BrSlider.TickPlacement]

/** Internal descendant element options accepted by `BrSliderOptions.parts`. */
export type BrSliderParts = {
	input  ?: BrElementOptions<'input'>
	track  ?: BrElementOptions<'div'>
	fill   ?: BrElementOptions<'span'>
	thumb  ?: BrElementOptions<'span'>
	ticks  ?: BrElementOptions<'div'>
	tooltip?: BrElementOptions<'span'>
}

/**
 * Configuration options for `BrSlider`, supporting reactive numeric bounds (`min`,
 * `max`, `step`, `value`), `orientation`, `ticks`, `tickPlacement`, `tooltip`,
 * `formatTooltip`, `disabled`, ARIA attributes, `inputEvents`, and `parts` alongside
 * `BrElementOptions<'div'>` (with `id` routed to `<input>`).
 */
export type BrSliderOptions = Omit<BrElementOptions<'div'>, 'id'> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	min            ?: OptionalStateData<number>
	max            ?: OptionalStateData<number>
	step           ?: OptionalStateData<BrSliderStep>
	value          ?: OptionalStateData<number>
	orientation    ?: OptionalStateData<BrSliderOrientation>
	ticks          ?: OptionalStateData<boolean | number>
	tickPlacement  ?: OptionalStateData<BrSliderTickPlacement>
	tooltip        ?: OptionalStateData<boolean>
	formatTooltip  ?: (value: number) => string
	disabled       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaValueText  ?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	inputEvents    ?: InputEventMap
	parts          ?: BrSliderParts
}

/** Scoped default options inherited by descendant `BrSlider` instances via `BrSlider.Default`. */
export type BrSliderDefaultOptions = Pick<
	BrSliderOptions,
	| 'style'
	| 'orientation'
	| 'min'
	| 'max'
	| 'step'
	| 'ticks'
	| 'tickPlacement'
	| 'tooltip'
	| 'disabled'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
>

const _MAX_TICKS = 100

const _sliderDefault: BrDefaultScope<BrSliderDefaultOptions> = createDefaultScope(
	'br:slider:default'
)

type _Readable<T> = { readonly value: T }

function _readOption<T>(raw: T | _Readable<T> | undefined): T | undefined {
	return raw instanceof State ? raw.value : raw as T | undefined
}

function _normalizeMin(raw: unknown): number {
	return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0
}

function _normalizeMax(raw: unknown): number {
	return typeof raw === 'number' && Number.isFinite(raw) ? raw : 100
}

function _normalizeStep(raw: unknown): BrSliderStep {
	if (raw === 'any') {
		return 'any'
	}

	return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : 1
}

function _decimalPlaces(n: number): number {
	const str = n.toString()
	const expIdx = str.indexOf('e-')
	if (expIdx !== -1) {
		const mantissa = str.slice(0, expIdx)
		const dotIdx = mantissa.indexOf('.')
		const mantissaDecimals = dotIdx === -1 ? 0 : mantissa.length - dotIdx - 1
		return mantissaDecimals + Number(str.slice(expIdx + 2))
	}

	const dotIdx = str.indexOf('.')
	return dotIdx === -1 ? 0 : str.length - dotIdx - 1
}

function _clampAndStep(value: number, min: number, max: number, step: BrSliderStep): number {
	if (max <= min) {
		return min
	}

	const clamped = Math.min(max, Math.max(min, value))
	if (step === 'any') {
		return clamped
	}

	const precision = Math.min(20, Math.max(_decimalPlaces(min), _decimalPlaces(step)))
	const steps = Math.round((clamped - min) / step)
	let snapped = Number((min + steps * step).toFixed(precision))
	if (snapped > max) {
		const floorSteps = Math.floor((max - min) / step)
		snapped = Number((min + floorSteps * step).toFixed(precision))
	}

	return Math.min(max, Math.max(min, snapped))
}

function _defaultValue(min: number, max: number, step: BrSliderStep): number {
	const midpoint = max >= min ? min + (max - min) / 2 : min
	return _clampAndStep(midpoint, min, max, step)
}

function _computeProgress(value: number, min: number, max: number): number {
	if (max <= min) {
		return 0
	}

	return Math.min(1, Math.max(0, (value - min) / (max - min)))
}

/**
 * Reactive range slider `<div class="br:slider">` wrapping an overlaid
 * native `<input type="range">`, pill track/fill, double-ring thumb, optional tick marks,
 * and floating value tooltip.
 */
export class BrSlider extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#ref_input      ?: HTMLInputElement
	#ref_input_el   ?: BrElement<'input'>
	#ref_track_el   ?: BrElement<'div'>
	#ref_fill_el    ?: BrElement<'span'>
	#ref_thumb_el   ?: BrElement<'span'>
	#ref_ticks      ?: HTMLDivElement
	#ref_ticks_el   ?: BrElement<'div'>
	#ref_tooltip    ?: HTMLSpanElement
	#ref_tooltip_el ?: BrElement<'span'>
	#options        ?: BrSliderOptions
	#resolvedOptions?: BrSliderOptions
	#subscribers     : (() => void)[] = []
	#currentValue   ?: number
	#pendingValue   ?: number

	/** Creates a slider component with optional `BrSliderOptions`. */
	constructor(options?: BrSliderOptions) {
		// Strip `id` so the wrapper `<div>` does not duplicate the inner `<input>` id attribute
		const { id: _id, ...wrapperOptions } = options ?? {}
		super('div', options ? wrapperOptions : undefined, undefined, _sliderDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<input type="range">` element when instantiated. */
	public get input(): HTMLInputElement | undefined {
		return this.#ref_input
	}

	/** Effective lower bound (`min`, defaulting to `0`). */
	public get min(): number {
		const opt = this.#resolvedOptions ?? this.#options
		return _normalizeMin(_readOption(opt?.min))
	}

	/** Effective upper bound (`max`, defaulting to `100`). */
	public get max(): number {
		const opt = this.#resolvedOptions ?? this.#options
		return _normalizeMax(_readOption(opt?.max))
	}

	/** Effective step increment (`step`, defaulting to `1`). */
	public get step(): BrSliderStep {
		const opt = this.#resolvedOptions ?? this.#options
		return _normalizeStep(_readOption(opt?.step))
	}

	/** Resolved slider orientation (`'horizontal'` or `'vertical'`). */
	public get orientation(): BrSliderOrientation {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.orientation)
		return isValidEnumValue(raw, BrSlider.Orientation)
			? raw
			: BrSlider.Orientation.Horizontal
	}

	/** Current numeric slider value, clamped and snapped to `[min, max]` and `step`. */
	public get value(): number {
		if (this.#ref) {
			return this.#currentValue ?? this.#resolveInitialValue()
		}

		const min = this.min
		const max = this.max
		const step = this.step
		const optVal = this.#options?.value
		const fallback = _defaultValue(min, max, step)
		if (isState(optVal)) {
			const raw = optVal.value
			const base = raw !== undefined && Number.isFinite(raw) ? raw : fallback
			return _clampAndStep(base, min, max, step)
		}

		if (this.#pendingValue !== undefined) {
			return _clampAndStep(this.#pendingValue, min, max, step)
		}

		const base = optVal !== undefined && Number.isFinite(optVal) ? optVal : fallback
		return _clampAndStep(base, min, max, step)
	}

	/** Sets the slider value (clamped/stepped) and syncs any reactive `value` `State`. */
	public set value(next: number) {
		const min = this.min
		const max = this.max
		const step = this.step
		const fallback = _defaultValue(min, max, step)
		const normalized = _clampAndStep(
			Number.isFinite(next) ? next : fallback,
			min,
			max,
			step
		)

		if (this.#ref) {
			this.#applyValue(normalized)
		}
		else if (!(this.#options?.value instanceof State)) {
			this.#pendingValue = normalized
		}

		if (this.#options?.value instanceof State) {
			this.#options.value.set(normalized)
		}
	}

	/** Normalized slider progress in `[0, 1]`. */
	public get progress(): number {
		return _computeProgress(this.value, this.min, this.max)
	}

	/** Increments `value` by `count` steps (clamped to `[min, max]`) and returns it. */
	public stepUp(count = 1): number {
		const step = this.step
		const delta = (step === 'any' ? 1 : step) * count
		this.value = this.value + delta
		return this.value
	}

	/** Decrements `value` by `count` steps (clamped to `[min, max]`) and returns it. */
	public stepDown(count = 1): number {
		const step = this.step
		const delta = (step === 'any' ? 1 : step) * count
		this.value = this.value - delta
		return this.value
	}

	/** Focuses the underlying `<input type="range">` element when instantiated. */
	public focus(options?: FocusOptions): void {
		this.#ref_input?.focus(options)
	}

	/** Blurs the underlying `<input type="range">` element when instantiated. */
	public blur(): void {
		this.#ref_input?.blur()
	}

	#resolveInitialValue(): number {
		const min = this.min
		const max = this.max
		const step = this.step
		const fallback = _defaultValue(min, max, step)
		const optVal = this.#options?.value
		const raw = optVal instanceof State
			? optVal.value
			: (this.#pendingValue ?? optVal)
		const base = raw !== undefined && Number.isFinite(raw) ? raw : fallback
		return _clampAndStep(base, min, max, step)
	}

	#formatTooltipText(value: number): string {
		const opt = this.#resolvedOptions ?? this.#options
		return opt?.formatTooltip ? opt.formatTooltip(value) : String(value)
	}

	#applyValue(value: number): void {
		this.#currentValue = value
		if (this.#ref_input) {
			this.#ref_input.value = String(value)
		}

		if (this.#ref) {
			const progress = _computeProgress(value, this.min, this.max)
			this.#ref.style.setProperty(BrSlider.CSSVars.Progress, String(progress))
		}

		if (this.#ref_tooltip) {
			this.#ref_tooltip.textContent = this.#formatTooltipText(value)
		}
	}

	#applyRangeAttributes(): void {
		const input = this.#ref_input
		if (!input) {
			return
		}

		input.setAttribute('min', String(this.min))
		input.setAttribute('max', String(this.max))
		input.setAttribute('step', String(this.step))
	}

	#updateRangeBounds(): void {
		if (!this.#ref || !this.#ref_input) {
			return
		}

		this.#applyRangeAttributes()

		const min = this.min
		const max = this.max
		const step = this.step
		const base = this.#currentValue ?? this.#resolveInitialValue()
		const normalized = _clampAndStep(base, min, max, step)
		this.#applyValue(normalized)

		const optVal = this.#options?.value
		if (optVal instanceof State && !Object.is(optVal.value, normalized)) {
			optVal.set(normalized)
		}

		this.#updateTicks()
	}

	#updateTicks(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const rawTicks = _readOption(opt?.ticks)
		let interval: number | undefined
		if (rawTicks === true) {
			const step = this.step
			if (typeof step === 'number' && step > 0) {
				interval = step
			}
		}
		else if (typeof rawTicks === 'number' && Number.isFinite(rawTicks) && rawTicks > 0) {
			interval = rawTicks
		}

		const span = this.max - this.min
		if (interval === undefined || span <= 0) {
			this.#ref_ticks_el?.remove()
			this.#ref_ticks_el = undefined
			this.#ref_ticks = undefined
			return
		}

		const count = Math.floor(span / interval + 1e-9)
		if (count < 1 || count > _MAX_TICKS) {
			this.#ref_ticks_el?.remove()
			this.#ref_ticks_el = undefined
			this.#ref_ticks = undefined
			return
		}

		if (!this.#ref_ticks_el) {
			const ticksEl = new BrElement('div', opt?.parts?.ticks)
			const ticksNode = ticksEl.element()
			ticksNode.setAttribute('aria-hidden', 'true')
			this.#ref_ticks_el = ticksEl
			this.#ref_ticks = ticksNode
			if (this.#ref_tooltip) {
				ref.insertBefore(ticksNode, this.#ref_tooltip)
			}
			else {
				ref.append(ticksNode)
			}
		}

		const rawPlacement = _readOption(opt?.tickPlacement)
		const placement = isValidEnumValue(rawPlacement, BrSlider.TickPlacement)
			? rawPlacement
			: BrSlider.TickPlacement.Both
		this.#ref_ticks!.setAttribute(BrSlider.Attributes.Ticks, placement)

		const marks: HTMLSpanElement[] = []
		for (let i = 0; i <= count; i++) {
			const tick = document.createElement('span')
			const ratio = Math.min(1, Math.max(0, (i * interval) / span))
			tick.style.setProperty('--br-slider-tick', String(ratio))
			marks.push(tick)
		}

		this.#ref_ticks!.replaceChildren(...marks)
	}

	#updateTooltip(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const showTooltip = _readOption(opt?.tooltip) ?? false
		if (!showTooltip) {
			this.#ref_tooltip_el?.remove()
			this.#ref_tooltip_el = undefined
			this.#ref_tooltip = undefined
			return
		}

		if (!this.#ref_tooltip_el) {
			const tooltipEl = new BrElement('span', opt?.parts?.tooltip)
			const tooltipNode = tooltipEl.element()
			tooltipNode.setAttribute(BrSlider.Attributes.Tooltip, '')
			tooltipNode.setAttribute('aria-hidden', 'true')
			this.#ref_tooltip_el = tooltipEl
			this.#ref_tooltip = tooltipNode
			ref.append(tooltipNode)
		}

		this.#ref_tooltip!.textContent = this.#formatTooltipText(this.value)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _sliderDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrSlider.Classes.Slider)

		const inputEl = new BrElement('input', opt?.parts?.input)
		const input = inputEl.element()
		input.setAttribute('type', 'range')
		input.type = 'range'
		this.#ref_input_el = inputEl
		this.#ref_input = input

		const fillEl = new BrElement('span', opt?.parts?.fill)
		const fill = fillEl.element()
		this.#ref_fill_el = fillEl

		const trackEl = new BrElement('div', opt?.parts?.track)
		const track = trackEl.element()
		track.setAttribute('aria-hidden', 'true')
		track.append(fill)
		this.#ref_track_el = trackEl

		const thumbEl = new BrElement('span', opt?.parts?.thumb)
		const thumb = thumbEl.element()
		thumb.setAttribute('aria-hidden', 'true')
		this.#ref_thumb_el = thumbEl

		// Keep core slider layers permanently mounted so reactive ticks/tooltip never detach input
		this.#ref.replaceChildren(input, track, thumb)

		const attrStates = [
			opt?.id,
			opt?.name,
			opt?.orientation,
			opt?.disabled,
			opt?.ariaLabel,
			opt?.ariaLabelledBy,
			opt?.ariaDescribedBy,
			opt?.ariaValueText,
			opt?.ariaInvalid,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		const boundStates = [opt?.min, opt?.max, opt?.step]
		for (const prop of boundStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateRangeBounds())
				this.#subscribers.push(sb)
			}
		}

		const tickStates = [opt?.ticks, opt?.tickPlacement]
		for (const prop of tickStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateTicks())
				this.#subscribers.push(sb)
			}
		}

		if (opt?.tooltip instanceof State) {
			const sb = opt.tooltip.subscribe(() => this.#updateTooltip())
			this.#subscribers.push(sb)
		}

		if (opt?.value instanceof State) {
			const sb = opt.value.subscribe((v) => {
				const min = this.min
				const max = this.max
				const step = this.step
				const raw = v !== undefined && Number.isFinite(v)
					? v
					: _defaultValue(min, max, step)
				this.#applyValue(_clampAndStep(raw, min, max, step))
			})
			this.#subscribers.push(sb)
		}

		const onInput = () => {
			const min = this.min
			const max = this.max
			const step = this.step
			const parsed = Number(input.value)
			const base = Number.isFinite(parsed)
				? parsed
				: (this.#currentValue ?? _defaultValue(min, max, step))
			const normalized = _clampAndStep(base, min, max, step)
			this.#applyValue(normalized)
			if (opt?.value instanceof State) {
				opt.value.set(normalized)
			}
		}
		input.addEventListener('input', onInput)
		input.addEventListener('change', onInput)
		this.#subscribers.push(() => input.removeEventListener('input', onInput))
		this.#subscribers.push(() => input.removeEventListener('change', onInput))

		bindInputEvents(input, opt?.inputEvents, this.#subscribers)

		// Set bounds before value so native <input type="range"> never clamps against default 0..100
		this.#updateAttributes()
		this.#applyRangeAttributes()
		this.#applyValue(this.#resolveInitialValue())
		this.#updateTicks()
		this.#updateTooltip()
	}

	#onRemove(): void {
		const inputEl = this.#ref_input_el
		const fillEl = this.#ref_fill_el
		const trackEl = this.#ref_track_el
		const thumbEl = this.#ref_thumb_el
		const ticksEl = this.#ref_ticks_el
		const tooltipEl = this.#ref_tooltip_el

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_input = undefined
		this.#ref_input_el = undefined
		this.#ref_track_el = undefined
		this.#ref_fill_el = undefined
		this.#ref_thumb_el = undefined
		this.#ref_ticks = undefined
		this.#ref_ticks_el = undefined
		this.#ref_tooltip = undefined
		this.#ref_tooltip_el = undefined
		this.#currentValue = undefined
		this.#pendingValue = undefined

		// Detach listeners before removing parts so teardown leaves external States untouched
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		inputEl?.remove()
		fillEl?.remove()
		trackEl?.remove()
		thumbEl?.remove()
		ticksEl?.remove()
		tooltipEl?.remove()
	}

	#updateAttributes(): void {
		const input = this.#ref_input
		if (!this.#ref || !input) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		input.setAttribute('aria-orientation', this.orientation)

		if (opt?.disabled !== undefined) {
			const disabled = _readOption(opt.disabled) ?? false
			input.disabled = disabled
		}

		if (opt?.ariaInvalid !== undefined) {
			const invalid = _readOption(opt.ariaInvalid) ?? false
			if (invalid) {
				input.setAttribute('aria-invalid', 'true')
			}
			else {
				input.removeAttribute('aria-invalid')
			}
		}

		const attrs: [string, OptionalStateData<string> | undefined][] = [
			['id', opt?.id],
			['name', opt?.name],
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
			['aria-valuetext', opt?.ariaValueText],
		]
		for (const [attrName, attr] of attrs) {
			if (attr === undefined) {
				continue
			}

			const value = _readOption(attr) ?? ''
			if (value === '') {
				input.removeAttribute(attrName)
			}
			else {
				input.setAttribute(attrName, value)
			}
		}
	}

	/** Scoped default provider propagating `BrSliderDefaultOptions` to descendant `BrSlider` components. */
	static Default: BrDefaultProvider<BrSliderDefaultOptions>	= _sliderDefault.Default

	/** CSS class names applied by `BrSlider`. */
	static Classes = {
		Slider: 'br:slider',
	} as const

	/** Custom `br:*` attributes managed by `BrSlider`. */
	static Attributes = {
		Ticks  : 'br:ticks',
		Tooltip: 'br:tooltip',
	} as const

	/** CSS custom property names controlled by `BrSlider`. */
	static CSSVars = {
		Progress : '--br-slider-progress',
		TrackSize: '--br-slider-track-size',
		ThumbSize: '--br-slider-thumb-size',
		DotSize  : '--br-slider-dot-size',
	} as const

	/** Available slider orientations. */
	static Orientation = {
		Horizontal: 'horizontal',
		Vertical  : 'vertical',
	} as const

	/** Available tick mark placements relative to the track. */
	static TickPlacement = {
		Top   : 'top',
		Bottom: 'bottom',
		Both  : 'both',
	} as const
}
