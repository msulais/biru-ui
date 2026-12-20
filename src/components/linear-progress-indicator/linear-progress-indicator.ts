import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import './linear-progress-indicator.css.ts'

/** Size preset for `BrLinearProgressIndicator`. */
export type BrLinearProgressIndicatorSize =
	(typeof BrLinearProgressIndicator.Size)[keyof typeof BrLinearProgressIndicator.Size]

/**
 * Configuration options for `BrLinearProgressIndicator`, supporting
 * indeterminate (`value: undefined`) and determinate (`value`, `buffer`, `min`, `max`)
 * progress modes, `size` presets, and ARIA attributes on `BrElementOptions<'div'>`.
 */
export type BrLinearProgressIndicatorOptions = BrElementOptions<'div'> & {
	value          ?: OptionalStateData<number>
	buffer         ?: OptionalStateData<number>
	min            ?: OptionalStateData<number>
	max            ?: OptionalStateData<number>
	size           ?: OptionalStateData<BrLinearProgressIndicatorSize>
	hideTrack      ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaValueText  ?: OptionalStateData<string>
}

/** Scoped default options inherited via `BrLinearProgressIndicator.Default`. */
export type BrLinearProgressIndicatorDefaultOptions = Pick<
	BrLinearProgressIndicatorOptions,
	'style' | 'min' | 'max' | 'size' | 'hideTrack' | 'ariaLabel'
>

const _linearProgressDefault: BrDefaultScope<BrLinearProgressIndicatorDefaultOptions> = createDefaultScope(
	'br:linear-progress-indicator:default'
)

function _readOption<T>(v: OptionalStateData<T> | undefined): T | undefined {
	return isState(v) ? v.value : v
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
 * Reactive linear `role="progressbar"` progress indicator supporting indeterminate
 * animation, determinate `value` progress, optional secondary `buffer` bar,
 * and `small`, `medium`, and `large` height presets.
 */
export class BrLinearProgressIndicator extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#options         : BrLinearProgressIndicatorOptions
	#resolvedOptions?: BrLinearProgressIndicatorOptions
	#subscribers     : (() => void)[] = []

	/** Creates a linear progress indicator with optional `BrLinearProgressIndicatorOptions`. */
	constructor(options: BrLinearProgressIndicatorOptions = {}) {
		super('div', options, undefined, _linearProgressDefault.key)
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
	public get size(): BrLinearProgressIndicatorSize {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.size)
		return isValidEnumValue(raw, BrLinearProgressIndicator.Size)
			? raw
			: BrLinearProgressIndicator.Size.Medium
	}

	/** Whether the background track is hidden (`hideTrack`, defaulting to `false`). */
	public get hideTrack(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.hideTrack))
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _linearProgressDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrLinearProgressIndicator.Classes.LinearProgressIndicator)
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
			opt?.hideTrack,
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
		ref.setAttribute(BrLinearProgressIndicator.Attributes.Size, this.size)

		if (this.hideTrack) {
			ref.setAttribute(BrLinearProgressIndicator.Attributes.HideTrack, '')
		}
		else {
			ref.removeAttribute(BrLinearProgressIndicator.Attributes.HideTrack)
		}

		const min = this.min
		const max = this.max
		const val = this.value
		const bufProgress = _computeProgress(this.buffer, min, max)

		if (this.buffer === undefined) {
			ref.style.removeProperty(BrLinearProgressIndicator.CSSVars.Buffer)
		}
		else {
			ref.style.setProperty(
				BrLinearProgressIndicator.CSSVars.Buffer,
				String(bufProgress)
			)
		}

		if (val === undefined) {
			ref.setAttribute(BrLinearProgressIndicator.Attributes.Indeterminate, '')
			ref.removeAttribute('aria-valuemin')
			ref.removeAttribute('aria-valuemax')
			ref.removeAttribute('aria-valuenow')
			ref.style.removeProperty(BrLinearProgressIndicator.CSSVars.Progress)
		}
		else {
			const progress = _computeProgress(val, min, max)
			ref.removeAttribute(BrLinearProgressIndicator.Attributes.Indeterminate)
			ref.setAttribute('aria-valuemin', String(min))
			ref.setAttribute('aria-valuemax', String(max))
			ref.setAttribute('aria-valuenow', String(val))
			ref.style.setProperty(
				BrLinearProgressIndicator.CSSVars.Progress,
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

	/** Scoped default provider propagating `BrLinearProgressIndicatorDefaultOptions`. */
	static Default: BrDefaultProvider<BrLinearProgressIndicatorDefaultOptions> = _linearProgressDefault.Default

	/** CSS class names applied by `BrLinearProgressIndicator`. */
	static Classes = {
		LinearProgressIndicator: 'br:linear-progress-indicator',
	} as const

	/** Custom `br:*` attributes written by `BrLinearProgressIndicator`. */
	static Attributes = {
		Size         : 'br:size',
		Indeterminate: 'br:indeterminate',
		HideTrack    : 'br:hide-track',
	} as const

	/** CSS custom property names controlled by `BrLinearProgressIndicator`. */
	static CSSVars = {
		Progress: '--br-linear-progress',
		Buffer  : '--br-linear-progress-buffer',
		Height  : '--br-linear-progress-height',
	} as const

	/** Size presets for `size` and `br:size`. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
		Large : 'large',
	} as const
}
