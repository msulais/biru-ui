import type { OptionalStateData, StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { State } from "../utils/state"
import { BrComponent } from "./component"
import { createDefaultScope } from "./default"
import { manageChildren, renderChildren } from "./_utils"
import './button.scss'

type _Variant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]
type _Size = (typeof BrButton.Size)[keyof typeof BrButton.Size]
type _Type = (typeof BrButton.Type)[keyof typeof BrButton.Type]

/**
 * Configuration options for `BrButton`, supporting reactive `variant`,
 * `size`, `type`, and `disabled` options alongside `ComponentArgs`.
 */
export type BrButtonOptions = ComponentArgs<HTMLButtonElement> & {
	size    ?: OptionalStateData<_Size>
	variant ?: OptionalStateData<_Variant[]>
	type    ?: OptionalStateData<_Type>
	disabled?: OptionalStateData<boolean>
}

/** Scoped default options inherited by descendant `BrButton` instances via `BrButton.Default`. */
export type BrButtonDefaultOptions = Pick<
	BrButtonOptions,
	'style' | 'size' | 'variant' | 'type' | 'disabled'
>

const _buttonDefault = createDefaultScope<BrButtonDefaultOptions>('br:button:default')

/**
 * Reactive `<button>` component supporting static or reactive child component lists,
 * visual `br:variant` attributes, and `br:size` presets.
 */
export class BrButton extends BrComponent<HTMLButtonElement> {
	#ref             ?: HTMLButtonElement
	#options         ?: BrButtonOptions
	#resolvedOptions ?: BrButtonOptions
	#children         : OptionalStateData<StateData<BrComponent<any>>[]>
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers   = new Map<State<BrComponent<any>>, () => void>()

	/** Creates a button component with static or reactive `children` and optional `BrButtonOptions`. */
	constructor(children: OptionalStateData<StateData<BrComponent<any>>[]>, options?: BrButtonOptions) {
		super(() => document.createElement('button'), options, _buttonDefault.key)
		this.#children = children
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLButtonElement): void {
		const opt = _buttonDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrButton.Classes.Button)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateHTMLStructure()
		)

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
		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		if (this.#ref_children) {
			this.#ref_children.forEach(v => v.remove())
			this.#ref_children.length = 0
		}

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}

		this.#childSubscribers.clear()
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		{ // variant
			const variant = opt?.variant
			const value = (variant instanceof State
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

	#updateHTMLStructure(): void {
		if (!this.#ref) {
			return
		}

		renderChildren(this.#ref, this.#ref_children)
	}

	/** Scoped default provider propagating `BrButtonDefaultOptions` to descendant `BrButton` components. */
	static Default = _buttonDefault.Default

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
		Transparent: 'transparent',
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
