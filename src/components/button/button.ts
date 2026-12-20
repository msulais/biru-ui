import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import './button.css.ts'
import type { OptionalComponentChildren } from "../_utils.ts"

/** Visual style variant token from `BrButton.Variant`. */
export type BrButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

/** Size preset token from `BrButton.Size`. */
export type BrButtonSize = (typeof BrButton.Size)[keyof typeof BrButton.Size]

/** Native `<button>` type value from `BrButton.Type`. */
export type BrButtonType = (typeof BrButton.Type)[keyof typeof BrButton.Type]

/**
 * Configuration options for `BrButton`, supporting reactive `variant`,
 * `size`, `type`, and `disabled` options alongside `BrElementOptions`.
 */
export type BrButtonOptions = BrElementOptions<'button'> & {
	size    ?: OptionalStateData<BrButtonSize>
	variant ?: OptionalStateData<BrButtonVariant[]>
	type    ?: OptionalStateData<BrButtonType>
	disabled?: OptionalStateData<boolean>
}

/** Scoped default options inherited by descendant `BrButton` instances via `BrButton.Default`. */
export type BrButtonDefaultOptions = Pick<
	BrButtonOptions,
	'style' | 'size' | 'variant' | 'type' | 'disabled'
>

const _buttonDefault: BrDefaultScope<BrButtonDefaultOptions> = createDefaultScope(
	'br:button:default'
)

/**
 * Reactive `<button>` component supporting static or reactive child component lists,
 * visual `br:variant` attributes, and `br:size` presets.
 */
export class BrButton extends BrElement<'button'> {
	#ref             ?: HTMLButtonElement
	#options          : BrButtonOptions
	#resolvedOptions ?: BrButtonOptions
	#subscribers      : (() => void)[] = []

	/** Creates a button component with `BrButtonOptions` and static or reactive `children`. */
	constructor(
		options: BrButtonOptions,
		children: OptionalComponentChildren
	) {
		super('button', options, children, _buttonDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLButtonElement): void {
		const opt = _buttonDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrButton.Classes.Button)

		{ // disabled, type, variant, & size
			if (opt?.disabled instanceof State) {
				const sb = opt.disabled.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
			if (opt?.type instanceof State) {
				const sb = opt.type.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
			if (opt?.variant instanceof State) {
				const sb = opt.variant.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
			if (opt?.size instanceof State) {
				const sb = opt.size.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		this.#updateAttributes()
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		{ // variant
			const variant = opt?.variant
			const value = (isState(variant)
				? variant.value?.join(' ')
				: variant?.join(' ')
			) ?? ''
			if (value === '') {
				this.#ref.removeAttribute(BrButton.Attributes.Variant)
			}
			else {
				this.#ref.setAttribute(BrButton.Attributes.Variant, value)
			}
		}

		{ // size
			const size = opt?.size
			const value = (size instanceof State ? size.value : size) ?? ''
			if (value === '') {
				this.#ref.removeAttribute(BrButton.Attributes.Size)
			}
			else {
				this.#ref.setAttribute(BrButton.Attributes.Size, value)
			}
		}

		{ // disabled
			const disabled = opt?.disabled
			const value = (disabled instanceof State ? disabled.value : disabled) ?? false
			this.#ref.disabled = value
		}

		{ // type
			const type = opt?.type
			const value = (type instanceof State ? type.value : type) ?? BrButton.Type.Button
			this.#ref.type = value
		}
	}

	/** Scoped default provider propagating `BrButtonDefaultOptions` to descendant `BrButton` components. */
	static Default: BrDefaultProvider<BrButtonDefaultOptions> = _buttonDefault.Default

	/** Attribute names managed by `BrButton`. */
	static Attributes = {
		Variant: 'br:variant',
		Size: 'br:size'
	} as const

	/** CSS class names applied by `BrButton`. */
	static Classes = {
		Button: 'br:button'
	} as const

	/** Available button style variants. */
	static Variant = {
		Filled     : 'filled',
		Tonal      : 'tonal',
		Colored    : 'colored',
		Outlined   : 'outlined',
		Icon       : 'icon',
	} as const

	/** Available button size presets. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
		Large : 'large',
	} as const

	/** Available button type values. */
	static Type = {
		Button: 'button',
		Submit: 'submit',
		Reset : 'reset'
	} as const
}
