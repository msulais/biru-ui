import type { StateData } from "../utils/state"
import { State } from "../utils/state"
import type { ComponentArgs } from "./component"
import { BrComponent, BrIcon } from "./component"

/** Available button style variants (`Filled`, `Tonal`, `Colored`, `Transparent`, `Outlined`). */
export const BrButtonVariant = {
	Filled     : 1,
	Tonal      : 2,
	Colored    : 3,
	Transparent: 4,
	Outlined   : 5,
} as const

/** Visual style variants supported by `BrButton`, derived from `BrButton.Variant`. */
export type BrButtonVariant = (typeof BrButtonVariant)[keyof typeof BrButtonVariant]

/** Available button size presets (`Small`, `Medium`, `Large`). */
export const BrButtonSize = {
	Small : 1,
	Medium: 2,
	Large : 3,
} as const

/** Size presets supported by `BrButton`, derived from `BrButton.Size`. */
export type BrButtonSize = (typeof BrButtonSize)[keyof typeof BrButtonSize]

/** Configuration options for `BrButton`, supporting static or reactive `StateData` values alongside `ComponentArgs`. */
export type BrButtonOptions = ComponentArgs & {
	variant     ?: StateData<BrButtonVariant> | StateData<BrButtonVariant[]> | StateData<BrButtonVariant | BrButtonVariant[] | undefined>
	size        ?: StateData<BrButtonSize> | StateData<BrButtonSize | undefined>
	leadingIcon ?: StateData<BrIcon> | StateData<BrIcon | undefined>
	trailingIcon?: StateData<BrIcon> | StateData<BrIcon | undefined>
}

/**
 * Reactive `<button>` component supporting static or reactive text labels,
 * visual variant(s), size presets, and optional leading/trailing `BrIcon` elements.
 */
export class BrButton extends BrComponent<HTMLButtonElement> {
	#ref             ?: HTMLButtonElement
	#ref_labelNode   ?: Text
	#ref_leadingIcon ?: BrIcon
	#ref_trailingIcon?: BrIcon
	#options         ?: BrButtonOptions
	#label            : StateData<string>
	#subscribers      : (() => void)[] = []

	static #defaultStyle = new CSSStyleSheet()
	static {
		BrButton.#defaultStyle.replaceSync(`
		button.br-btn {
			display: block;
			align-items: center;
			justify-content: center;
			gap: 0.5em;
			border: 1px solid transparent;
			border-radius: 4px;
			font-weight: 500;
			font-size: var(--g-font-size-xs);
			cursor: pointer;
			user-select: none;
			white-space: nowrap;
			min-height: 24px
		}

	`)
	}

	static #variantClassMap: Record<BrButtonVariant, string> = {
		1: 'br-btn--filled',
		2: 'br-btn--tonal',
		3: 'br-btn--colored',
		4: 'br-btn--transparent',
		5: 'br-btn--outlined',
	}

	static #variantAttrMap: Record<BrButtonVariant, string> = {
		1: 'filled',
		2: 'tonal',
		3: 'colored',
		4: 'transparent',
		5: 'outlined',
	}

	static #sizeClassMap: Record<BrButtonSize, string> = {
		1: 'br-btn--small',
		2: 'br-btn--medium',
		3: 'br-btn--large',
	} as const

	static #sizeAttrMap: Record<BrButtonSize, string> = {
		1: 'small',
		2: 'medium',
		3: 'large',
	} as const

	static #managedClasses = [
		'br-btn',
		...Object.values(BrButton.#variantClassMap),
		...Object.values(BrButton.#sizeClassMap),
	]

	/** Creates a button component with a static or reactive `label` and optional `BrButtonOptions`. */
	constructor(label: StateData<string>, options?: BrButtonOptions) {
		super(() => document.createElement('button'), options)
		this.#label = label
		this.#options = options
		super.onCreate(ref => this._onCreate(ref))
		super.onRemove(() => this._onRemove())
	}

	private _onCreate(ref: HTMLButtonElement): void {
		const opt = this.#options
		this.#ref = ref
		if (!document.adoptedStyleSheets.includes(BrButton.#defaultStyle)) {
			document.adoptedStyleSheets.push(BrButton.#defaultStyle)
		}

		LABEL_NODE: {
			const label = this.#label
			this.#ref_labelNode = document.createTextNode(label instanceof State ? label.value : label)
			if (!(label instanceof State)) {
				break LABEL_NODE
			}

			const sb = label.subscribe(v => {
				if (this.#ref_labelNode) {
					this.#ref_labelNode.nodeValue = v
				}
			})
			this.#subscribers.push(sb)
		}

		LEADING_ICON: {
			const icon = opt?.leadingIcon
			if (icon instanceof State) {
				this.#ref_leadingIcon = icon.value
				const sb = icon.subscribe(v => {
					if (this.#ref_leadingIcon !== v) {
						this.#ref_leadingIcon?.remove()
						this.#ref_leadingIcon = v
						this._updateHTMLStructure()
					}
				})

				this.#subscribers.push(sb)
			}
			else if (icon !== undefined) {
				this.#ref_leadingIcon = icon
			}

			break LEADING_ICON
		}

		TRAILING_ICON: {
			const icon = opt?.trailingIcon
			if (icon instanceof State) {
				this.#ref_trailingIcon = icon.value
				const sb = icon.subscribe(v => {
					if (this.#ref_trailingIcon !== v) {
						this.#ref_trailingIcon?.remove()
						this.#ref_trailingIcon = v
						this._updateHTMLStructure()
					}
				})

				this.#subscribers.push(sb)
			}
			else if (icon !== undefined) {
				this.#ref_trailingIcon = icon
			}

			break TRAILING_ICON
		}

		VARIANT_AND_SIZE: {
			if (opt?.variant instanceof State) {
				this.#subscribers.push(opt.variant.subscribe(() => {
					this._updateClasses()
				}))
			}
			if (opt?.size instanceof State) {
				this.#subscribers.push(opt.size.subscribe(() => {
					this._updateClasses()
				}))
			}
			break VARIANT_AND_SIZE
		}

		this._updateClasses()
		this._updateHTMLStructure()
	}

	private _onRemove(): void {
		this.#ref = undefined
		this.#ref_labelNode?.remove()
		this.#ref_leadingIcon?.remove()
		this.#ref_trailingIcon?.remove()
		this.#ref_labelNode = undefined
		this.#ref_leadingIcon = undefined
		this.#ref_trailingIcon = undefined
		this.#subscribers.forEach(fn => {
			fn()
		})
		this.#subscribers.length = 0
	}

	private _updateClasses(): void {
		if (!this.#ref) {
			return
		}

		const variantOpt = this.#options?.variant
		const variantVal = variantOpt instanceof State ? variantOpt.value : variantOpt
		const variants = variantVal === undefined
			? [BrButton.Variant.Filled]
			: Array.isArray(variantVal)
				? variantVal
				: [variantVal]

		const sizeOpt = this.#options?.size
		const sizeVal = (sizeOpt instanceof State ? sizeOpt.value : sizeOpt) ?? BrButton.Size.Medium

		const classes: string[] = ['br-btn']
		const variantAttrs: string[] = []
		for (const v of variants) {
			const cls = BrButton.#variantClassMap[v]
			if (cls) {
				classes.push(cls)
			}
			const attr = BrButton.#variantAttrMap[v]
			if (attr) {
				variantAttrs.push(attr)
			}
		}

		const sizeCls = BrButton.#sizeClassMap[sizeVal]
		if (sizeCls) {
			classes.push(sizeCls)
		}
		const sizeAttr = BrButton.#sizeAttrMap[sizeVal]
		if (sizeAttr) {
			this.#ref.dataset.size = sizeAttr
		}

		this.#ref.dataset.variant = variantAttrs.join(' ')
		this.#ref.classList.remove(...BrButton.#managedClasses)
		this.#ref.classList.add(...classes)
	}

	private _updateHTMLStructure(): void {
		if (!this.#ref) {
			return
		}

		const children: Node[] = []
		if (this.#ref_leadingIcon) {
			children.push(this.#ref_leadingIcon.element())
		}
		if (this.#ref_labelNode) {
			children.push(this.#ref_labelNode)
		}
		if (this.#ref_trailingIcon) {
			children.push(this.#ref_trailingIcon.element())
		}
		this.#ref.replaceChildren(...children)
	}

	/** Available button style variants (`Filled`, `Tonal`, `Colored`, `Transparent`, `Outlined`). */
	static Variant = BrButtonVariant

	/** Available button size presets (`Small`, `Medium`, `Large`). */
	static Size = BrButtonSize
}
