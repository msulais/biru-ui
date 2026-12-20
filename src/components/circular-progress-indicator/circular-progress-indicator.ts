import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import './circular-progress-indicator.css.ts'

/** Size preset for `BrCircularProgressIndicator`. */
export type BrCircularProgressIndicatorSize =
	(typeof BrCircularProgressIndicator.Size)[keyof typeof BrCircularProgressIndicator.Size]

/**
 * Configuration options for `BrCircularProgressIndicator`, supporting
 * indeterminate (`value: undefined`) and determinate (`value`, `min`, `max`)
 * progress modes, `size` presets, and ARIA attributes on `BrElementOptions<'div'>`.
 */
export type BrCircularProgressIndicatorOptions = BrElementOptions<'div'> & {
	value          ?: OptionalStateData<number>
	min            ?: OptionalStateData<number>
	max            ?: OptionalStateData<number>
	size           ?: OptionalStateData<BrCircularProgressIndicatorSize>
	hideTrack      ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaValueText  ?: OptionalStateData<string>
}

/** Scoped default options inherited via `BrCircularProgressIndicator.Default`. */
export type BrCircularProgressIndicatorDefaultOptions = Pick<
	BrCircularProgressIndicatorOptions,
	'style' | 'min' | 'max' | 'size' | 'hideTrack' | 'ariaLabel'
>

const _circularProgressDefault: BrDefaultScope<BrCircularProgressIndicatorDefaultOptions> = createDefaultScope(
	'br:circular-progress-indicator:default'
)

const SVG_NS = 'http://www.w3.org/2000/svg'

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
 * Reactive circular `role="progressbar"` progress indicator supporting both
 * indeterminate spinning and determinate progress (`value`, `min`, `max`) with
 * `small`, `medium`, and `large` size presets.
 */
export class BrCircularProgressIndicator extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#svgEl          ?: SVGSVGElement
	#options         : BrCircularProgressIndicatorOptions
	#resolvedOptions?: BrCircularProgressIndicatorOptions
	#subscribers     : (() => void)[] = []

	/** Creates a circular progress indicator with optional `BrCircularProgressIndicatorOptions`. */
	constructor(options: BrCircularProgressIndicatorOptions = {}) {
		super('div', options, undefined, _circularProgressDefault.key)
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

	/** Normalized progress in `[0, 1]` (`0` while indeterminate). */
	public get progress(): number {
		return _computeProgress(this.value, this.min, this.max)
	}

	/** Whether the indicator is currently in indeterminate mode (`value === undefined`). */
	public get isIndeterminate(): boolean {
		return this.value === undefined
	}

	/** Resolved visual size preset (`'small'`, `'medium'`, or `'large'`). */
	public get size(): BrCircularProgressIndicatorSize {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.size)
		return isValidEnumValue(raw, BrCircularProgressIndicator.Size)
			? raw
			: BrCircularProgressIndicator.Size.Medium
	}

	/** Whether the background track is hidden (`hideTrack`, defaulting to `false`). */
	public get hideTrack(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.hideTrack))
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _circularProgressDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrCircularProgressIndicator.Classes.CircularProgressIndicator)
		if (this.#ref.getAttribute('role') === null) {
			this.#ref.setAttribute('role', 'progressbar')
		}

		const svg = document.createElementNS(SVG_NS, 'svg')
		svg.setAttribute('viewBox', '0 0 36 36')
		svg.setAttribute('aria-hidden', 'true')

		const track = document.createElementNS(SVG_NS, 'circle')
		track.setAttribute('cx', '18')
		track.setAttribute('cy', '18')
		track.setAttribute('r', '15')

		const arc = document.createElementNS(SVG_NS, 'circle')
		arc.setAttribute('cx', '18')
		arc.setAttribute('cy', '18')
		arc.setAttribute('r', '15')

		svg.append(track, arc)
		this.#svgEl = svg
		this.#ref.replaceChildren(svg)

		const states = [
			opt?.value,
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
		ref.setAttribute(BrCircularProgressIndicator.Attributes.Size, this.size)

		if (this.hideTrack) {
			ref.setAttribute(BrCircularProgressIndicator.Attributes.HideTrack, '')
		}
		else {
			ref.removeAttribute(BrCircularProgressIndicator.Attributes.HideTrack)
		}

		const val = this.value
		if (val === undefined) {
			ref.setAttribute(BrCircularProgressIndicator.Attributes.Indeterminate, '')
			ref.removeAttribute('aria-valuemin')
			ref.removeAttribute('aria-valuemax')
			ref.removeAttribute('aria-valuenow')
			ref.style.removeProperty(BrCircularProgressIndicator.CSSVars.Progress)
		}
		else {
			const min = this.min
			const max = this.max
			const progress = _computeProgress(val, min, max)
			ref.removeAttribute(BrCircularProgressIndicator.Attributes.Indeterminate)
			ref.setAttribute('aria-valuemin', String(min))
			ref.setAttribute('aria-valuemax', String(max))
			ref.setAttribute('aria-valuenow', String(val))
			ref.style.setProperty(
				BrCircularProgressIndicator.CSSVars.Progress,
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
		this.#svgEl?.remove()
		this.#svgEl = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	/** Scoped default provider propagating `BrCircularProgressIndicatorDefaultOptions`. */
	static Default: BrDefaultProvider<BrCircularProgressIndicatorDefaultOptions> = _circularProgressDefault.Default

	/** CSS class names applied by `BrCircularProgressIndicator`. */
	static Classes = {
		CircularProgressIndicator: 'br:circular-progress-indicator',
	} as const

	/** Custom `br:*` attributes written by `BrCircularProgressIndicator`. */
	static Attributes = {
		Size         : 'br:size',
		Indeterminate: 'br:indeterminate',
		HideTrack    : 'br:hide-track',
	} as const

	/** CSS custom property names controlled by `BrCircularProgressIndicator`. */
	static CSSVars = {
		Progress : '--br-circular-progress',
		Size     : '--br-circular-progress-size',
		Thickness: '--br-circular-progress-thickness',
	} as const

	/** Size presets for `size` and `br:size`. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
		Large : 'large',
	} as const
}
