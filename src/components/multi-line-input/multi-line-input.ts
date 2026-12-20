import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type {
	BaseInputOptions,
	InputEventMap,
	InputSlot,
} from "../_input.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import {
	InputSize,
	InputVariant,
	bindInputEvents,
	bindWrapperFocusForwarding,
	collectCommonAttrStates,
	manageSlot,
	syncCommonControlAttributes,
	syncIntAttribute,
	syncSlotElement,
	syncWrapperAttributes,
} from "../_input.ts"
import './multi-line-input.css.ts'

export type { InputSlot, InputVariant, InputSize, InputEventMap }

/** Internal descendant element options accepted by `BrMultiLineInputOptions.parts`. */
export type BrMultiLineInputParts = {
	leading ?: BrElementOptions<'div'>
	textarea?: BrElementOptions<'textarea'>
	trailing?: BrElementOptions<'div'>
}

/** Vertical alignment presets for `leading`/`trailing` slots in `BrMultiLineInput`. */
export type BrMultiLineInputAlign =
	(typeof BrMultiLineInput.Align)[keyof typeof BrMultiLineInput.Align]

/** HTML `<textarea>` `wrap` presets for `BrMultiLineInput`. */
export type BrMultiLineInputWrap =
	(typeof BrMultiLineInput.Wrap)[keyof typeof BrMultiLineInput.Wrap]

/**
 * Configuration options for `BrMultiLineInput`, supporting reactive `value`,
 * `lines`, `minLines`, `maxLines`, `cols`, `wrap`, `align`, `autoResize`,
 * `leading`/`trailing` slots, HTML/ARIA attributes, `inputEvents`, and `parts`.
 */
export type BrMultiLineInputOptions = BaseInputOptions & {
	lines     ?: OptionalStateData<number>
	minLines  ?: OptionalStateData<number>
	maxLines  ?: OptionalStateData<number>
	cols      ?: OptionalStateData<number>
	wrap      ?: OptionalStateData<BrMultiLineInputWrap>
	align     ?: OptionalStateData<BrMultiLineInputAlign>
	autoResize?: OptionalStateData<boolean>
	parts     ?: BrMultiLineInputParts
}

/** Scoped default options inherited by descendant `BrMultiLineInput` instances via `BrMultiLineInput.Default`. */
export type BrMultiLineInputDefaultOptions = Pick<
	BrMultiLineInputOptions,
	| 'style'
	| 'size'
	| 'variant'
	| 'placeholder'
	| 'lines'
	| 'minLines'
	| 'maxLines'
	| 'cols'
	| 'wrap'
	| 'align'
	| 'autoResize'
	| 'disabled'
	| 'readOnly'
	| 'required'
	| 'minLength'
	| 'maxLength'
	| 'autocomplete'
	| 'spellcheck'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
>

const _multiLineInputDefault: BrDefaultScope<BrMultiLineInputDefaultOptions> = createDefaultScope(
	'br:multi-line-input:default'
)

function _normalizeLines(raw: unknown): number | undefined {
	if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
		return Math.floor(raw)
	}

	return undefined
}

/**
 * Reactive multi-line `<textarea>` wrapper component with optional `leading` and
 * `trailing` slots, configurable vertical slot alignment, line-count limits
 * (`lines`/`minLines`/`maxLines`), optional pure-CSS `autoResize` (`field-sizing: content`),
 * and two-way `value` `State` binding.
 */
export class BrMultiLineInput extends BrElement<'div'> {
	#ref                ?: HTMLDivElement
	#ref_textarea       ?: HTMLTextAreaElement
	#ref_textarea_el    ?: BrElement<'textarea'>
	#ref_leading_comp   ?: BrElement<'div'>
	#ref_trailing_comp  ?: BrElement<'div'>
	#options            ?: BrMultiLineInputOptions
	#resolvedOptions    ?: BrMultiLineInputOptions
	#ref_leading         : BrComponent<any>[] = []
	#ref_trailing        : BrComponent<any>[] = []
	#subscribers         : (() => void)[] = []
	#leadingSubscribers  = new Map<number, () => void>()
	#trailingSubscribers = new Map<number, () => void>()
	#pendingValue       ?: string

	/** Creates a multi-line input component with optional `BrMultiLineInputOptions`. */
	constructor(options?: BrMultiLineInputOptions) {
		// Strip `id` so the wrapper `<div>` does not duplicate the inner `<textarea>` id attribute
		const { id: _id, ...wrapperOptions } = options ?? {}
		super('div', options ? wrapperOptions : undefined, undefined, _multiLineInputDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<textarea>` element when instantiated. */
	public get textarea(): HTMLTextAreaElement | undefined {
		return this.#ref_textarea
	}

	/** Current textarea string value. */
	public get value(): string {
		if (this.#ref_textarea) {
			return this.#ref_textarea.value
		}

		const val = this.#options?.value
		if (isState(val)) {
			return val.value ?? ''
		}

		if (this.#pendingValue !== undefined) {
			return this.#pendingValue
		}

		return val ?? ''
	}

	/** Sets the textarea value without resetting caret when unchanged and syncs `options.value`. */
	public set value(next: string) {
		if (this.#ref_textarea) {
			if (this.#ref_textarea.value !== next) {
				this.#ref_textarea.value = next
			}
		}
		else if (!(this.#options?.value instanceof State)) {
			this.#pendingValue = next
		}

		if (this.#options?.value instanceof State) {
			this.#options.value.set(next)
		}
	}

	/** Configured form control `name`. */
	public get name(): string {
		if (this.#ref_textarea) {
			return this.#ref_textarea.name
		}

		const name = this.#options?.name
		return (name instanceof State ? name.value : name) ?? ''
	}

	/** Resolved vertical slot alignment preset (defaults to `'top'`). */
	public get align(): BrMultiLineInputAlign {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.align
		const resolved = raw instanceof State ? raw.value : raw
		return isValidEnumValue(resolved, BrMultiLineInput.Align)
			? resolved
			: BrMultiLineInput.Align.Top
	}

	/** Normalized minimum visible line count when configured, or `undefined`. */
	public get minLines(): number | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.minLines
		return _normalizeLines(raw instanceof State ? raw.value : raw)
	}

	/**
	 * Normalized maximum visible line count when configured, clamped to at least
	 * `minLines` if both are specified, or `undefined`.
	 */
	public get maxLines(): number | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.maxLines
		const max = _normalizeLines(raw instanceof State ? raw.value : raw)
		if (max === undefined) {
			return undefined
		}

		const min = this.minLines
		if (min !== undefined && max < min) {
			return min
		}

		return max
	}

	/**
	 * Resolved default visible line count (defaults to `3`), clamped within
	 * `[minLines, maxLines]` when bounds are configured.
	 */
	public get lines(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.lines
		let resolved = _normalizeLines(raw instanceof State ? raw.value : raw) ?? 3
		const min = this.minLines
		const max = this.maxLines
		if (min !== undefined && resolved < min) {
			resolved = min
		}
		if (max !== undefined && resolved > max) {
			resolved = max
		}

		return resolved
	}

	/** Whether pure-CSS `field-sizing: content` auto-resize is enabled (defaults to `false`). */
	public get autoResize(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.autoResize
		return (raw instanceof State ? raw.value : raw) ?? false
	}

	/** Focuses the underlying `<textarea>` element when instantiated. */
	public focus(options?: FocusOptions): void {
		this.#ref_textarea?.focus(options)
	}

	/** Blurs the underlying `<textarea>` element when instantiated. */
	public blur(): void {
		this.#ref_textarea?.blur()
	}

	/** Selects the text inside the underlying `<textarea>` element when instantiated. */
	public select(): void {
		this.#ref_textarea?.select()
	}

	/** Returns whether the underlying `<textarea>` satisfies native validation constraints. */
	public checkValidity(): boolean {
		return this.#ref_textarea?.checkValidity() ?? true
	}

	/** Validates the underlying `<textarea>` and reports constraint errors to the user. */
	public reportValidity(): boolean {
		return this.#ref_textarea?.reportValidity() ?? true
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _multiLineInputDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrMultiLineInput.Classes.MultiLineInput)

		const textareaEl = new BrElement('textarea', opt?.parts?.textarea)
		const textarea = textareaEl.element()
		this.#ref_textarea_el = textareaEl
		this.#ref_textarea = textarea
		// Keep <textarea> permanently mounted so reactive slot updates preserve focus and caret
		this.#ref.replaceChildren(textarea)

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

		const attrStates = [
			...collectCommonAttrStates(opt),
			opt?.lines,
			opt?.minLines,
			opt?.maxLines,
			opt?.cols,
			opt?.wrap,
			opt?.align,
			opt?.autoResize,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		if (opt?.value instanceof State) {
			const sb = opt.value.subscribe((v) => {
				const next = v ?? ''
				if (this.#ref_textarea && this.#ref_textarea.value !== next) {
					this.#ref_textarea.value = next
				}
			})
			this.#subscribers.push(sb)
		}

		const onValueInput = () => {
			if (opt?.value instanceof State) {
				opt.value.set(textarea.value)
			}
		}
		textarea.addEventListener('input', onValueInput)
		textarea.addEventListener('change', onValueInput)
		this.#subscribers.push(() => textarea.removeEventListener('input', onValueInput))
		this.#subscribers.push(() => textarea.removeEventListener('change', onValueInput))

		bindInputEvents(textarea, opt?.inputEvents, this.#subscribers)
		bindWrapperFocusForwarding(ref, textarea, this.#subscribers)

		this.#updateAttributes()

		const valOpt = opt?.value
		const initialValue = (valOpt instanceof State
			? valOpt.value
			: (this.#pendingValue ?? valOpt)) ?? ''
		if (textarea.value !== initialValue) {
			textarea.value = initialValue
		}

		this.#updateSlotStructure()
	}

	#onRemove(): void {
		const textareaEl = this.#ref_textarea_el
		const leadingComp = this.#ref_leading_comp
		const trailingComp = this.#ref_trailing_comp

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_textarea = undefined
		this.#ref_textarea_el = undefined
		this.#ref_leading_comp = undefined
		this.#ref_trailing_comp = undefined
		this.#pendingValue = undefined

		// Detach listeners before removing slots so teardown leaves external States untouched
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		textareaEl?.remove()
		leadingComp?.remove()
		trailingComp?.remove()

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
	}

	#updateAttributes(): void {
		const ref = this.#ref
		const textarea = this.#ref_textarea
		if (!ref || !textarea) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		syncWrapperAttributes(ref, opt, BrMultiLineInput.Attributes)
		syncCommonControlAttributes(textarea, opt)

		ref.setAttribute(BrMultiLineInput.Attributes.Align, this.align)

		if (this.autoResize) {
			ref.setAttribute(BrMultiLineInput.Attributes.AutoResize, '')
		}
		else {
			ref.removeAttribute(BrMultiLineInput.Attributes.AutoResize)
		}

		if (opt?.lines !== undefined) {
			const rawLines = _normalizeLines(
				opt.lines instanceof State ? opt.lines.value : opt.lines
			)
			if (rawLines !== undefined) {
				ref.style.setProperty(BrMultiLineInput.CSSVars.Lines, String(rawLines))
			}
			else {
				ref.style.removeProperty(BrMultiLineInput.CSSVars.Lines)
			}
		}

		if (opt?.minLines !== undefined) {
			const min = this.minLines
			if (min !== undefined) {
				ref.style.setProperty(BrMultiLineInput.CSSVars.MinLines, String(min))
			}
			else {
				ref.style.removeProperty(BrMultiLineInput.CSSVars.MinLines)
			}
		}

		if (opt?.maxLines !== undefined) {
			const max = this.maxLines
			if (max !== undefined) {
				ref.style.setProperty(BrMultiLineInput.CSSVars.MaxLines, String(max))
			}
			else {
				ref.style.removeProperty(BrMultiLineInput.CSSVars.MaxLines)
			}
		}

		if (opt?.cols !== undefined) {
			syncIntAttribute(textarea, 'cols', opt.cols, 1)
		}

		if (opt?.wrap !== undefined) {
			const wrapOpt = opt.wrap
			const rawWrap = wrapOpt instanceof State ? wrapOpt.value : wrapOpt
			if (rawWrap !== undefined && isValidEnumValue(rawWrap, BrMultiLineInput.Wrap)) {
				textarea.setAttribute('wrap', rawWrap)
			}
			else {
				textarea.removeAttribute('wrap')
			}
		}
	}

	#updateSlotStructure(): void {
		if (!this.#ref || !this.#ref_textarea) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		this.#ref_leading_comp = syncSlotElement(
			this.#ref,
			this.#ref_textarea,
			'leading',
			this.#ref_leading_comp,
			this.#ref_leading,
			opt?.parts?.leading
		)
		this.#ref_trailing_comp = syncSlotElement(
			this.#ref,
			this.#ref_textarea,
			'trailing',
			this.#ref_trailing_comp,
			this.#ref_trailing,
			opt?.parts?.trailing
		)
	}

	/** Scoped default provider propagating `BrMultiLineInputDefaultOptions` to descendant `BrMultiLineInput` components. */
	static Default: BrDefaultProvider<BrMultiLineInputDefaultOptions> = _multiLineInputDefault.Default

	/** Attribute names managed by `BrMultiLineInput`. */
	static Attributes = {
		Variant   : 'br:variant',
		Size      : 'br:size',
		Align     : 'br:align',
		AutoResize: 'br:auto-resize',
	} as const

	/** CSS class names applied by `BrMultiLineInput`. */
	static Classes = {
		MultiLineInput: 'br:multi-line-input',
	} as const

	/** CSS custom properties managed by `BrMultiLineInput`. */
	static CSSVars = {
		Lines   : '--br-multi-line-input-lines',
		MinLines: '--br-multi-line-input-min-lines',
		MaxLines: '--br-multi-line-input-max-lines',
	} as const

	/** Available visual container variants. */
	static Variant: typeof InputVariant = InputVariant

	/** Available input size presets. */
	static Size: typeof InputSize = InputSize

	/** Vertical alignment presets for `leading` and `trailing` slots. */
	static Align = {
		Top   : 'top',
		Center: 'center',
		Bottom: 'bottom',
	} as const

	/** HTML `<textarea>` `wrap` attribute values. */
	static Wrap = {
		Soft: 'soft',
		Hard: 'hard',
	} as const
}
