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
	syncSlotElement,
	syncWrapperAttributes,
} from "../_input.ts"
import './input.css.ts'

export type { InputSlot, InputVariant, InputSize, InputEventMap }

/** Internal descendant element options accepted by `BrInputOptions.parts`. */
export type BrInputParts = {
	leading ?: BrElementOptions<'div'>
	input   ?: BrElementOptions<'input'>
	trailing?: BrElementOptions<'div'>
}

/** Supported `<input>` `type` presets on `BrInput`. */
export type BrInputType = (typeof BrInput.Type)[keyof typeof BrInput.Type]

/** Supported `<input>` `inputmode` presets on `BrInput`. */
export type BrInputMode = (typeof BrInput.InputMode)[keyof typeof BrInput.InputMode]

/**
 * Configuration options for `BrInput`, supporting reactive `value`, `type`,
 * `size`, `variant`, `leading`/`trailing` slots, HTML/ARIA attributes,
 * `inputEvents`, and `parts`.
 */
export type BrInputOptions = BaseInputOptions & {
	type     ?: OptionalStateData<BrInputType>
	inputMode?: OptionalStateData<BrInputMode>
	pattern  ?: OptionalStateData<string>
	min      ?: OptionalStateData<string | number>
	max      ?: OptionalStateData<string | number>
	step     ?: OptionalStateData<string | number>
	list     ?: OptionalStateData<string>
	parts    ?: BrInputParts
}

/** Scoped default options inherited by descendant `BrInput` instances via `BrInput.Default`. */
export type BrInputDefaultOptions = Pick<
	BrInputOptions,
	| 'style'
	| 'type'
	| 'inputMode'
	| 'size'
	| 'variant'
	| 'placeholder'
	| 'disabled'
	| 'readOnly'
	| 'required'
	| 'minLength'
	| 'maxLength'
	| 'pattern'
	| 'min'
	| 'max'
	| 'step'
	| 'autocomplete'
	| 'spellcheck'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
>

const _inputDefault: BrDefaultScope<BrInputDefaultOptions> = createDefaultScope('br:input:default')

/**
 * Reactive single-line `<input>` wrapper component with optional `leading` and
 * `trailing` adornment slots, `outlined`/`tonal`/`transparent` variants, and
 * two-way `value` `State` binding.
 */
export class BrInput extends BrElement<'div'> {
	#ref                ?: HTMLDivElement
	#ref_input          ?: HTMLInputElement
	#ref_input_el       ?: BrElement<'input'>
	#ref_leading_comp   ?: BrElement<'div'>
	#ref_trailing_comp  ?: BrElement<'div'>
	#options            ?: BrInputOptions
	#resolvedOptions    ?: BrInputOptions
	#ref_leading         : BrComponent<any>[] = []
	#ref_trailing        : BrComponent<any>[] = []
	#subscribers         : (() => void)[] = []
	#leadingSubscribers  = new Map<number, () => void>()
	#trailingSubscribers = new Map<number, () => void>()
	#pendingValue       ?: string

	/** Creates a single-line input component with optional `BrInputOptions`. */
	constructor(options?: BrInputOptions) {
		// Strip `id` so the wrapper `<div>` does not duplicate the inner `<input>` id attribute
		const { id: _id, ...wrapperOptions } = options ?? {}
		super('div', options ? wrapperOptions : undefined, undefined, _inputDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<input>` element when instantiated. */
	public get input(): HTMLInputElement | undefined {
		return this.#ref_input
	}

	/** Current input string value. */
	public get value(): string {
		if (this.#ref_input) {
			return this.#ref_input.value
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

	/** Sets the input value without resetting caret when unchanged and syncs `options.value`. */
	public set value(next: string) {
		if (this.#ref_input) {
			if (this.#ref_input.value !== next) {
				this.#ref_input.value = next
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
		if (this.#ref_input) {
			return this.#ref_input.name
		}

		const name = this.#options?.name
		return (name instanceof State ? name.value : name) ?? ''
	}

	/** Resolved `<input>` `type` preset (defaults to `'text'`). */
	public get type(): BrInputType {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.type
		const resolved = raw instanceof State ? raw.value : raw
		return isValidEnumValue(resolved, BrInput.Type)
			? resolved
			: BrInput.Type.Text
	}

	/** Focuses the underlying `<input>` element when instantiated. */
	public focus(options?: FocusOptions): void {
		this.#ref_input?.focus(options)
	}

	/** Blurs the underlying `<input>` element when instantiated. */
	public blur(): void {
		this.#ref_input?.blur()
	}

	/** Selects the text inside the underlying `<input>` element when instantiated. */
	public select(): void {
		this.#ref_input?.select()
	}

	/** Returns whether the underlying `<input>` satisfies native validation constraints. */
	public checkValidity(): boolean {
		return this.#ref_input?.checkValidity() ?? true
	}

	/** Validates the underlying `<input>` and reports constraint errors to the user. */
	public reportValidity(): boolean {
		return this.#ref_input?.reportValidity() ?? true
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _inputDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrInput.Classes.Input)

		const inputEl = new BrElement('input', opt?.parts?.input)
		const input = inputEl.element()
		this.#ref_input_el = inputEl
		this.#ref_input = input
		// Keep <input> permanently mounted so reactive slot updates preserve focus and caret
		this.#ref.replaceChildren(input)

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
			opt?.type,
			opt?.inputMode,
			opt?.pattern,
			opt?.min,
			opt?.max,
			opt?.step,
			opt?.list,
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
				if (this.#ref_input && this.#ref_input.value !== next) {
					this.#ref_input.value = next
				}
			})
			this.#subscribers.push(sb)
		}

		const onValueInput = () => {
			if (opt?.value instanceof State) {
				opt.value.set(input.value)
			}
		}
		input.addEventListener('input', onValueInput)
		input.addEventListener('change', onValueInput)
		this.#subscribers.push(() => input.removeEventListener('input', onValueInput))
		this.#subscribers.push(() => input.removeEventListener('change', onValueInput))

		bindInputEvents(input, opt?.inputEvents, this.#subscribers)
		bindWrapperFocusForwarding(ref, input, this.#subscribers)

		this.#updateAttributes()

		const valOpt = opt?.value
		const initialValue = (valOpt instanceof State
			? valOpt.value
			: (this.#pendingValue ?? valOpt)) ?? ''
		if (input.value !== initialValue) {
			input.value = initialValue
		}

		this.#updateSlotStructure()
	}

	#onRemove(): void {
		const inputEl = this.#ref_input_el
		const leadingComp = this.#ref_leading_comp
		const trailingComp = this.#ref_trailing_comp

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_input = undefined
		this.#ref_input_el = undefined
		this.#ref_leading_comp = undefined
		this.#ref_trailing_comp = undefined
		this.#pendingValue = undefined

		// Detach listeners before removing slots so teardown leaves external States untouched
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		inputEl?.remove()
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
		const input = this.#ref_input
		if (!ref || !input) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		syncWrapperAttributes(ref, opt, BrInput.Attributes)
		syncCommonControlAttributes(input, opt)

		{ // type
			const nextType = this.type
			if (input.getAttribute('type') !== nextType) {
				input.setAttribute('type', nextType)
				input.type = nextType
			}
		}

		if (opt?.inputMode !== undefined) {
			const inputModeOpt = opt.inputMode
			const rawMode = inputModeOpt instanceof State ? inputModeOpt.value : inputModeOpt
			if (rawMode !== undefined && isValidEnumValue(rawMode, BrInput.InputMode)) {
				input.setAttribute('inputmode', rawMode)
			}
			else {
				input.removeAttribute('inputmode')
			}
		}

		const strAttrs: [string, OptionalStateData<string> | undefined][] = [
			['pattern', opt?.pattern],
			['list', opt?.list],
		]
		for (const [attrName, attr] of strAttrs) {
			if (attr === undefined) {
				continue
			}

			const value = (attr instanceof State ? attr.value : attr) ?? ''
			if (value === '') {
				input.removeAttribute(attrName)
			}
			else {
				input.setAttribute(attrName, value)
			}
		}

		const boundAttrs: [string, OptionalStateData<string | number> | undefined][] = [
			['min', opt?.min],
			['max', opt?.max],
			['step', opt?.step],
		]
		for (const [attrName, attr] of boundAttrs) {
			if (attr === undefined) {
				continue
			}

			const raw = attr instanceof State ? attr.value : attr
			if (
				raw === undefined
				|| raw === ''
				|| (typeof raw === 'number' && !Number.isFinite(raw))
			) {
				input.removeAttribute(attrName)
			}
			else {
				input.setAttribute(attrName, String(raw))
			}
		}
	}

	#updateSlotStructure(): void {
		if (!this.#ref || !this.#ref_input) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		this.#ref_leading_comp = syncSlotElement(
			this.#ref,
			this.#ref_input,
			'leading',
			this.#ref_leading_comp,
			this.#ref_leading,
			opt?.parts?.leading
		)
		this.#ref_trailing_comp = syncSlotElement(
			this.#ref,
			this.#ref_input,
			'trailing',
			this.#ref_trailing_comp,
			this.#ref_trailing,
			opt?.parts?.trailing
		)
	}

	/** Scoped default provider propagating `BrInputDefaultOptions` to descendant `BrInput` components. */
	static Default: BrDefaultProvider<BrInputDefaultOptions> = _inputDefault.Default

	/** Attribute names managed by `BrInput`. */
	static Attributes = {
		Variant: 'br:variant',
		Size   : 'br:size',
	} as const

	/** CSS class names applied by `BrInput`. */
	static Classes = {
		Input: 'br:input',
	} as const

	/** Available visual container variants. */
	static Variant: typeof InputVariant = InputVariant

	/** Available input size presets. */
	static Size: typeof InputSize = InputSize

	/** Supported HTML `<input>` types for text and data entry. */
	static Type = {
		Text         : 'text',
		Email        : 'email',
		Password     : 'password',
		Search       : 'search',
		Tel          : 'tel',
		Url          : 'url',
		Number       : 'number',
		Date         : 'date',
		Time         : 'time',
		DateTimeLocal: 'datetime-local',
		Month        : 'month',
		Week         : 'week',
	} as const

	/** Supported HTML `inputmode` virtual keyboard hints. */
	static InputMode = {
		None   : 'none',
		Text   : 'text',
		Decimal: 'decimal',
		Numeric: 'numeric',
		Tel    : 'tel',
		Search : 'search',
		Email  : 'email',
		Url    : 'url',
	} as const
}
