import type { OptionalStateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { State } from "../utils/state"
import { BrComponent } from "./component"
import { createDefaultScope } from "./default"
import './slider.scss'

/** Numeric step increment or `'any'` for continuous slider values. */
export type BrSliderStep = number | 'any'

/**
 * Configuration options for `BrSlider`, supporting reactive numeric bounds (`min`,
 * `max`, `step`, `value`), `name`, `disabled`, and ARIA attributes alongside
 * `ComponentArgs`.
 */
export type BrSliderOptions = ComponentArgs<HTMLInputElement> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	min            ?: OptionalStateData<number>
	max            ?: OptionalStateData<number>
	step           ?: OptionalStateData<BrSliderStep>
	value          ?: OptionalStateData<number>
	disabled       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaValueText  ?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
}

/** Scoped default options inherited by descendant `BrSlider` instances via `BrSlider.Default`. */
export type BrSliderDefaultOptions = Pick<
	BrSliderOptions,
	'style' | 'min' | 'max' | 'step' | 'disabled' | 'ariaDescribedBy' | 'ariaInvalid'
>

const _sliderDefault = createDefaultScope<BrSliderDefaultOptions>('br:slider:default')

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
 * Reactive range slider `<input type="range">` component with hollow-ring thumb
 * styling, two-way `value` `State` binding, and reactive `min`/`max`/`step` bounds.
 */
export class BrSlider extends BrComponent<HTMLInputElement> {
	#ref            ?: HTMLInputElement
	#options        ?: BrSliderOptions
	#resolvedOptions?: BrSliderOptions
	#subscribers     : (() => void)[] = []
	#currentValue   ?: number
	#pendingValue   ?: number

	/** Creates a slider component with optional `BrSliderOptions`. */
	constructor(options?: BrSliderOptions) {
		super(() => document.createElement('input'), options, _sliderDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Effective lower bound (`min`, defaulting to `0`). */
	public get min(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.min
		return _normalizeMin(raw instanceof State ? raw.value : raw)
	}

	/** Effective upper bound (`max`, defaulting to `100`). */
	public get max(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.max
		return _normalizeMax(raw instanceof State ? raw.value : raw)
	}

	/** Effective step increment (`step`, defaulting to `1`). */
	public get step(): BrSliderStep {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.step
		return _normalizeStep(raw instanceof State ? raw.value : raw)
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
		if (optVal instanceof State) {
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

	#applyValue(value: number): void {
		this.#currentValue = value
		if (this.#ref) {
			this.#ref.value = String(value)
		}
	}

	#applyRangeAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		ref.setAttribute('min', String(this.min))
		ref.setAttribute('max', String(this.max))
		ref.setAttribute('step', String(this.step))
	}

	#updateRangeBounds(): void {
		const ref = this.#ref
		if (!ref) {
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
	}

	#onCreate(ref: HTMLInputElement): void {
		const opt = _sliderDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrSlider.Classes.Slider)
		this.#ref.setAttribute('type', 'range')
		this.#ref.type = 'range'

		const attrStates = [
			opt?.id,
			opt?.name,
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
			const parsed = Number(ref.value)
			const base = Number.isFinite(parsed)
				? parsed
				: (this.#currentValue ?? _defaultValue(min, max, step))
			const normalized = _clampAndStep(base, min, max, step)
			this.#applyValue(normalized)
			if (opt?.value instanceof State) {
				opt.value.set(normalized)
			}
		}
		ref.addEventListener('input', onInput)
		ref.addEventListener('change', onInput)
		this.#subscribers.push(() => ref.removeEventListener('input', onInput))
		this.#subscribers.push(() => ref.removeEventListener('change', onInput))

		// Set bounds before value so native <input type="range"> never clamps against default 0..100
		this.#updateAttributes()
		this.#applyRangeAttributes()
		this.#applyValue(this.#resolveInitialValue())
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#currentValue = undefined
		this.#pendingValue = undefined

		// Detach listeners before clearing so teardown leaves external States untouched
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	#updateAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		{ // disabled
			const disabled = opt?.disabled
			ref.disabled = (disabled instanceof State ? disabled.value : disabled) ?? false
		}

		{ // aria-invalid
			const ariaInvalid = opt?.ariaInvalid
			const invalid = (ariaInvalid instanceof State ? ariaInvalid.value : ariaInvalid) ?? false
			if (invalid) {
				ref.setAttribute('aria-invalid', 'true')
			}
			else {
				ref.removeAttribute('aria-invalid')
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
			const value = (attr instanceof State ? attr.value : attr) ?? ''
			if (value === '') {
				ref.removeAttribute(attrName)
			}
			else {
				ref.setAttribute(attrName, value)
			}
		}
	}

	/** Scoped default provider propagating `BrSliderDefaultOptions` to descendant `BrSlider` components. */
	static Default = _sliderDefault.Default

	/** CSS class names applied by `BrSlider`. */
	static Classes = {
		Slider: 'br:slider'
	} as const
}
