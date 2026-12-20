import type { OptionalStateData, StateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { BrComponent } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { manageChildren, renderChildren, type OptionalComponentChildren } from "../_utils.ts"
import './radio-button.css.ts'

const _activeRadioButtons = new Set<BrRadioButton>()

/** Size preset for `BrRadioButton`. */
export type BrRadioButtonSize = (typeof BrRadioButton.Size)[keyof typeof BrRadioButton.Size]

/** Internal descendant element options accepted by `BrRadioButtonOptions.parts`. */
export type BrRadioButtonParts = {
	input    ?: BrElementOptions<'input'>
	indicator?: BrElementOptions<'span'>
	content  ?: BrElementOptions<'span'>
}

/**
 * Configuration options for `BrRadioButton`, requiring `name` alongside reactive
 * `checked`, `size`, `value`, `disabled`, `required`, ARIA attributes, and `parts` on
 * `BrElementOptions<'label'>`.
 */
export type BrRadioButtonOptions = Omit<BrElementOptions<'label'>, 'id'> & {
	name            : StateData<string>
	id             ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	size           ?: OptionalStateData<BrRadioButtonSize>
	checked        ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	parts          ?: BrRadioButtonParts
}

/** Scoped default options inherited by descendant `BrRadioButton` instances via `BrRadioButton.Default`. */
export type BrRadioButtonDefaultOptions = Pick<
	BrRadioButtonOptions,
	'style' | 'size' | 'disabled' | 'required' | 'ariaDescribedBy' | 'ariaInvalid'
>

const _radioButtonDefault: BrDefaultScope<BrRadioButtonDefaultOptions> = createDefaultScope(
	'br:radio-button:default'
)

/**
 * Reactive radio button `<label>` component wrapping `<input type="radio" name="...">`
 * and a CSS-styled indicator circle, with same-group mutual exclusion.
 */
export class BrRadioButton extends BrElement<'label'> {
	#ref             ?: HTMLLabelElement
	#ref_input       ?: HTMLInputElement
	#ref_input_el    ?: BrElement<'input'>
	#ref_circle      ?: HTMLSpanElement
	#ref_indicator_el?: BrElement<'span'>
	#ref_label       ?: HTMLSpanElement
	#ref_content_el  ?: BrElement<'span'>
	#options          : BrRadioButtonOptions
	#resolvedOptions ?: BrRadioButtonOptions
	#children        ?: OptionalComponentChildren
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers = new Map<number, () => void>()
	#pendingChecked  ?: boolean

	/** Creates a radio button with required `BrRadioButtonOptions` (`name`) and optional label `children`. */
	constructor(options: BrRadioButtonOptions, children?: OptionalComponentChildren) {
		// Strip `id` so `<label>` does not duplicate the inner `<input>` id attribute
		const { id: _id, ...labelOptions } = options
		super('label', labelOptions, undefined, _radioButtonDefault.key)
		this.#options = options
		this.#children = children
		this.#resolveName()
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<input type="radio">` element when instantiated. */
	public get input(): HTMLInputElement | undefined {
		return this.#ref_input
	}

	/** Whether this radio button is currently selected. */
	public get checked(): boolean {
		if (this.#ref_input) {
			return this.#ref_input.checked
		}

		const checked = this.#options.checked
		if (isState(checked)) {
			return checked.value ?? false
		}

		if (this.#pendingChecked !== undefined) {
			return this.#pendingChecked
		}

		return checked ?? false
	}

	/** Sets the radio button selection state and unchecks same-group peers when `true`. */
	public set checked(value: boolean) {
		State.batch(() => {
			if (this.#ref_input) {
				this.#ref_input.checked = value
			}
			else if (!(this.#options.checked instanceof State)) {
				this.#pendingChecked = value
			}

			if (this.#options.checked instanceof State) {
				this.#options.checked.set(value)
			}

			if (value) {
				this.#uncheckPeers()
			}
		})
	}

	/** Required form control `name` identifying this radio button's group. */
	public get name(): string {
		if (this.#ref_input) {
			return this.#ref_input.name
		}

		return this.#resolveName()
	}

	/** Configured form control `value` (defaults to `'on'` when unset). */
	public get value(): string {
		if (this.#ref_input) {
			return this.#ref_input.value
		}

		const value = this.#options.value
		return (value instanceof State ? value.value : value) ?? 'on'
	}

	/** Selects this radio button and unchecks other buttons in the same group. */
	public select(): void {
		this.checked = true
	}

	#resolveName(): string {
		const raw = this.#options?.name
		const value = raw instanceof State ? raw.value : raw
		if (typeof value !== 'string' || value.trim() === '') {
			throw new TypeError('BrRadioButton requires a non-empty "name" attribute')
		}

		return value
	}

	#isSameGroup(other: BrRadioButton): boolean {
		if (other === this || !this.#ref_input || !other.#ref_input) {
			return false
		}

		const thisName = this.#ref_input.getAttribute('name')
		const otherName = other.#ref_input.getAttribute('name')
		if (!thisName || thisName !== otherName) {
			return false
		}

		const thisForm = (this.#ref_input as HTMLInputElement & { form?: unknown }).form ?? null
		const otherForm = (other.#ref_input as HTMLInputElement & { form?: unknown }).form ?? null
		if (thisForm !== null || otherForm !== null) {
			return thisForm === otherForm
		}

		const thisRoot = this.#ref_input.getRootNode?.() ?? null
		const otherRoot = other.#ref_input.getRootNode?.() ?? null
		return thisRoot !== null && thisRoot === otherRoot
	}

	#uncheckPeers(): void {
		State.batch(() => {
			for (const peer of _activeRadioButtons) {
				if (this.#isSameGroup(peer) && peer.#ref_input) {
					peer.#ref_input.checked = false
					if (peer.#options.checked instanceof State) {
						peer.#options.checked.set(false)
					}
				}
			}
		})
	}

	#onCreate(ref: HTMLLabelElement): void {
		const opt = _radioButtonDefault.resolve(this.#options)!
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrRadioButton.Classes.RadioButton)

		const inputEl = new BrElement('input', opt.parts?.input)
		const input = inputEl.element()
		input.setAttribute('type', 'radio')
		input.type = 'radio'
		this.#ref_input_el = inputEl
		this.#ref_input = input

		const indicatorEl = new BrElement('span', opt.parts?.indicator)
		const circle = indicatorEl.element()
		circle.setAttribute('aria-hidden', 'true')
		this.#ref_indicator_el = indicatorEl
		this.#ref_circle = circle

		// Keep <input> and indicator circle mounted so label updates never detach them
		this.#ref.replaceChildren(input, circle)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateHTMLStructure()
		)

		if (opt.name instanceof State) {
			const sb = opt.name.subscribe(() => {
				this.#updateAttributes()
				if (this.#ref_input?.checked) {
					this.#uncheckPeers()
				}
			})
			this.#subscribers.push(sb)
		}

		const attrStates = [
			opt.id,
			opt.value,
			opt.size,
			opt.disabled,
			opt.required,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
			opt.ariaInvalid,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		if (opt.checked instanceof State) {
			const sb = opt.checked.subscribe((v) => {
				const next = v ?? false
				if (this.#ref_input) {
					this.#ref_input.checked = next
				}
				if (next) {
					this.#uncheckPeers()
				}
			})
			this.#subscribers.push(sb)
		}

		const onChange = () => {
			State.batch(() => {
				if (opt.checked instanceof State) {
					opt.checked.set(input.checked)
				}
				if (input.checked) {
					this.#uncheckPeers()
				}
			})
		}
		input.addEventListener('change', onChange)
		this.#subscribers.push(() => input.removeEventListener('change', onChange))

		this.#updateAttributes()
		_activeRadioButtons.add(this)

		const checkedOpt = opt.checked
		const initialChecked = (checkedOpt instanceof State
			? checkedOpt.value
			: (this.#pendingChecked ?? checkedOpt)) ?? false
		input.checked = initialChecked
		if (initialChecked) {
			this.#uncheckPeers()
		}

		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		const inputEl = this.#ref_input_el
		const indicatorEl = this.#ref_indicator_el
		const contentEl = this.#ref_content_el

		_activeRadioButtons.delete(this)
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_input = undefined
		this.#ref_input_el = undefined
		this.#ref_circle = undefined
		this.#ref_indicator_el = undefined
		this.#ref_label = undefined
		this.#ref_content_el = undefined
		this.#pendingChecked = undefined

		// Detach listeners before removing children so teardown leaves external States untouched
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		inputEl?.remove()
		indicatorEl?.remove()
		contentEl?.remove()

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
		const ref = this.#ref
		const input = this.#ref_input
		if (!ref || !input) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		const sizeOpt = opt.size
		const rawSize = sizeOpt instanceof State ? sizeOpt.value : sizeOpt
		const size = isValidEnumValue(rawSize, BrRadioButton.Size)
			? rawSize
			: BrRadioButton.Size.Medium
		ref.setAttribute(BrRadioButton.Attributes.Size, size)

		const name = this.#resolveName()
		input.setAttribute('name', name)
		input.name = name

		if (opt.value !== undefined) {
			const val = opt.value
			const value = val instanceof State ? val.value : val
			if (value === undefined) {
				input.removeAttribute('value')
			}
			else {
				input.setAttribute('value', value)
			}
		}

		if (opt.disabled !== undefined) {
			const disabled = opt.disabled
			input.disabled = (disabled instanceof State ? disabled.value : disabled) ?? false
		}

		if (opt.required !== undefined) {
			const required = opt.required
			input.required = (required instanceof State ? required.value : required) ?? false
		}

		if (opt.ariaInvalid !== undefined) {
			const ariaInvalid = opt.ariaInvalid
			const invalid = (ariaInvalid instanceof State ? ariaInvalid.value : ariaInvalid) ?? false
			if (invalid) {
				input.setAttribute('aria-invalid', 'true')
			}
			else {
				input.removeAttribute('aria-invalid')
			}
		}

		const attrs: [string, OptionalStateData<string> | undefined][] = [
			['id', opt.id],
			['aria-label', opt.ariaLabel],
			['aria-labelledby', opt.ariaLabelledBy],
			['aria-describedby', opt.ariaDescribedBy],
		]
		for (const [attrName, attr] of attrs) {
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
	}

	#updateHTMLStructure(): void {
		if (!this.#ref || !this.#ref_circle) {
			return
		}

		if (this.#ref_children.length === 0) {
			this.#ref_content_el?.remove()
			this.#ref_content_el = undefined
			this.#ref_label = undefined
			return
		}

		if (!this.#ref_content_el) {
			const opt = this.#resolvedOptions ?? this.#options
			const contentEl = new BrElement('span', opt.parts?.content)
			const labelSpan = contentEl.element()
			this.#ref_content_el = contentEl
			this.#ref_label = labelSpan
			this.#ref.append(labelSpan)
		}

		renderChildren(this.#ref_label!, this.#ref_children)
	}

	/** Scoped default provider propagating `BrRadioButtonDefaultOptions` to descendant `BrRadioButton` components. */
	static Default: BrDefaultProvider<BrRadioButtonDefaultOptions> = _radioButtonDefault.Default

	/** Attribute names managed by `BrRadioButton`. */
	static Attributes = {
		Size: 'br:size',
	} as const

	/** CSS class names applied by `BrRadioButton`. */
	static Classes = {
		RadioButton: 'br:radio-button'
	} as const

	/** Available radio button size presets. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const
}
