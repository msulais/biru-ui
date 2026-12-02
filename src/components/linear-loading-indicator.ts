import type { OptionalStateData } from "../utils/state"
import type { BrElementOptions } from "./element"
import { State } from "../utils/state"
import { isValidEnumValue } from "../utils/enums"
import { createDefaultScope } from "./default"
import { BrElement } from "./element"
import './linear-loading-indicator.scss'

/** Size preset for `BrLinearLoadingIndicator`. */
export type BrLinearLoadingIndicatorSize =
	(typeof BrLinearLoadingIndicator.Size)[keyof typeof BrLinearLoadingIndicator.Size]

/**
 * Configuration options for `BrLinearLoadingIndicator`, supporting
 * indeterminate (`value: undefined`) and determinate (`value`, `buffer`, `min`, `max`)
 * progress modes, `size` presets, and ARIA attributes on `BrElementOptions<'div'>`.
 */
export type BrLinearLoadingIndicatorOptions = BrElementOptions<'div'> & {
	value          ?: OptionalStateData<number>
	buffer         ?: OptionalStateData<number>
	min            ?: OptionalStateData<number>
	max            ?: OptionalStateData<number>
	size           ?: OptionalStateData<BrLinearLoadingIndicatorSize>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaValueText  ?: OptionalStateData<string>
}

/** Scoped default options inherited via `BrLinearLoadingIndicator.Default`. */
export type BrLinearLoadingIndicatorDefaultOptions = Pick<
	BrLinearLoadingIndicatorOptions,
	'style' | 'min' | 'max' | 'size' | 'ariaLabel'
>

const _linearLoadingDefault = createDefaultScope<BrLinearLoadingIndicatorDefaultOptions>(
	'br:linear-loading-indicator:default'
)

function _readOption<T>(v: OptionalStateData<T> | undefined): T | undefined {
	return v instanceof State ? v.value : v
}

function _normalizeMin(raw: unknown): number {
	return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0
}

function _normalizeMax(raw: unknown): number {
	return typeof raw === 'number' && Number.isFinite(raw) ? raw : 100
}

function _clampValue(raw: number, min: number, max: number): number {
	if (max <= min) {
		return min
	}

	return Math.min(max, Math.max(min, raw))
}

function _computeProgress(value: number | undefined, min: number, max: number): number {
	if (value === undefined || max <= min) {
		return 0
	}

	return Math.min(1, Math.max(0, (value - min) / (max - min)))
}

/**
 * Reactive linear `role="progressbar"` loading indicator supporting indeterminate
 * animation, determinate `value` progress, optional secondary `buffer` bar,
 * and `small`, `medium`, and `large` height presets.
 */
export class BrLinearLoadingIndicator extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#options         : BrLinearLoadingIndicatorOptions
	#resolvedOptions?: BrLinearLoadingIndicatorOptions
	#subscribers     : (() => void)[] = []

	/** Creates a linear loading indicator with optional `BrLinearLoadingIndicatorOptions`. */
	constructor(options: BrLinearLoadingIndicatorOptions = {}) {
		super('div', options, undefined, _linearLoadingDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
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

	/** Clamped numeric value in `[min, max]`, or `undefined` when indeterminate. */
	public get value(): number | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.value)
		if (typeof raw !== 'number' || !Number.isFinite(raw)) {
			return undefined
		}

		return _clampValue(raw, this.min, this.max)
	}

	/** Clamped secondary buffer value in `[min, max]`, or `undefined` when unset. */
	public get buffer(): number | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.buffer)
		if (typeof raw !== 'number' || !Number.isFinite(raw)) {
			return undefined
		}

		return _clampValue(raw, this.min, this.max)
	}

	/** Normalized primary progress in `[0, 1]` (`0` while indeterminate). */
	public get progress(): number {
		return _computeProgress(this.value, this.min, this.max)
	}

	/** Normalized secondary buffer progress in `[0, 1]` (`0` when unset). */
	public get bufferProgress(): number {
		return _computeProgress(this.buffer, this.min, this.max)
	}

	/** Whether the indicator is currently in indeterminate mode (`value === undefined`). */
	public get isIndeterminate(): boolean {
		return this.value === undefined
	}

	/** Resolved visual size preset (`'small'`, `'medium'`, or `'large'`). */
	public get size(): BrLinearLoadingIndicatorSize {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.size)
		return isValidEnumValue(raw, BrLinearLoadingIndicator.Size)
			? raw
			: BrLinearLoadingIndicator.Size.Medium
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _linearLoadingDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrLinearLoadingIndicator.Classes.LinearLoadingIndicator)
		if (this.#ref.getAttribute('role') === null) {
			this.#ref.setAttribute('role', 'progressbar')
		}

		const bufferBar = document.createElement('span')
		bufferBar.setAttribute('aria-hidden', 'true')

		const primaryBar = document.createElement('span')
		primaryBar.setAttribute('aria-hidden', 'true')

		this.#ref.replaceChildren(bufferBar, primaryBar)

		const states = [
			opt?.value,
			opt?.buffer,
			opt?.min,
			opt?.max,
			opt?.size,
			opt?.ariaLabel,
			opt?.ariaLabelledBy,
			opt?.ariaDescribedBy,
			opt?.ariaValueText,
		]
		for (const prop of states) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#sync()))
			}
		}

		this.#sync()
	}

	#sync(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		ref.setAttribute(BrLinearLoadingIndicator.Attributes.Size, this.size)

		const min = this.min
		const max = this.max
		const val = this.value
		const bufProgress = _computeProgress(this.buffer, min, max)

		if (this.buffer === undefined) {
			ref.style.removeProperty(BrLinearLoadingIndicator.CSSVars.Buffer)
		}
		else {
			ref.style.setProperty(
				BrLinearLoadingIndicator.CSSVars.Buffer,
				String(bufProgress)
			)
		}

		if (val === undefined) {
			ref.setAttribute(BrLinearLoadingIndicator.Attributes.Indeterminate, '')
			ref.removeAttribute('aria-valuemin')
			ref.removeAttribute('aria-valuemax')
			ref.removeAttribute('aria-valuenow')
			ref.style.removeProperty(BrLinearLoadingIndicator.CSSVars.Progress)
		}
		else {
			const progress = _computeProgress(val, min, max)
			ref.removeAttribute(BrLinearLoadingIndicator.Attributes.Indeterminate)
			ref.setAttribute('aria-valuemin', String(min))
			ref.setAttribute('aria-valuemax', String(max))
			ref.setAttribute('aria-valuenow', String(val))
			ref.style.setProperty(
				BrLinearLoadingIndicator.CSSVars.Progress,
				String(progress)
			)
		}

		const ariaLabel = _readOption(opt?.ariaLabel)
		if (ariaLabel === '') {
			ref.removeAttribute('aria-label')
		}
		else {
			ref.setAttribute('aria-label', ariaLabel ?? 'Loading')
		}

		const optionalAttrs: [string, OptionalStateData<string> | undefined][] = [
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
			['aria-valuetext', opt?.ariaValueText],
		]
		for (const [name, prop] of optionalAttrs) {
			if (prop === undefined) {
				continue
			}

			const str = _readOption<string>(prop) ?? ''
			if (str === '') {
				ref.removeAttribute(name)
			}
			else {
				ref.setAttribute(name, str)
			}
		}
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	/** Scoped default provider propagating `BrLinearLoadingIndicatorDefaultOptions`. */
	static Default = _linearLoadingDefault.Default

	/** CSS class names applied by `BrLinearLoadingIndicator`. */
	static Classes = {
		LinearLoadingIndicator: 'br:linear-loading-indicator',
	} as const

	/** Custom `br:*` attributes written by `BrLinearLoadingIndicator`. */
	static Attributes = {
		Size         : 'br:size',
		Indeterminate: 'br:indeterminate',
	} as const

	/** CSS custom property names controlled by `BrLinearLoadingIndicator`. */
	static CSSVars = {
		Progress: '--br-linear-loading-progress',
		Buffer  : '--br-linear-loading-buffer',
		Height  : '--br-linear-loading-height',
	} as const

	/** Size presets for `size` and `br:size`. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
		Large : 'large',
	} as const
}
