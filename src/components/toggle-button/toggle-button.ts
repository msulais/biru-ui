import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { BrButton } from "../button/button.ts"
import { BrComponent } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { manageChildren } from "../_utils.ts"

/** Visual style variant preset for `BrToggleButton`. */
export type BrToggleButtonVariant = (typeof BrToggleButton.Variant)[keyof typeof BrToggleButton.Variant]

/** Size preset for `BrToggleButton`. */
export type BrToggleButtonSize = (typeof BrToggleButton.Size)[keyof typeof BrToggleButton.Size]

/** Internal descendant element options accepted by `BrToggleButtonOptions.parts`. */
export type BrToggleButtonParts = {
	input?: BrElementOptions<'input'>
}

/**
 * Configuration options for `BrToggleButton`, supporting reactive `checked`, `variant`,
 * `size`, `name`, `value`, `disabled`, `required`, ARIA attributes, and `parts` alongside
 * `BrElementOptions<'label'>` (with `id` routed to `<input>`).
 */
export type BrToggleButtonOptions = Omit<BrElementOptions<'label'>, 'id'> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	size           ?: OptionalStateData<BrToggleButtonSize>
	variant        ?: OptionalStateData<BrToggleButtonVariant[]>
	checked        ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	parts          ?: BrToggleButtonParts
}

/** Scoped default options inherited by descendant `BrToggleButton` instances via `BrToggleButton.Default`. */
export type BrToggleButtonDefaultOptions = Pick<
	BrToggleButtonOptions,
	| 'style'
	| 'size'
	| 'variant'
	| 'name'
	| 'disabled'
	| 'required'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
>

const _toggleButtonDefault: BrDefaultScope<BrToggleButtonDefaultOptions> = createDefaultScope(
	'br:toggle-button:default'
)

/**
 * Reactive toggle button `<label>` component styled via `.br:button` and wrapping an
 * `<input type="checkbox">` alongside direct button children, switching `br:variant`
 * to `'filled'` (while preserving `'icon'`) when checked.
 */
export class BrToggleButton extends BrElement<'label'> {
	#ref             ?: HTMLLabelElement
	#ref_input       ?: HTMLInputElement
	#ref_input_el    ?: BrElement<'input'>
	#options          : BrToggleButtonOptions
	#resolvedOptions ?: BrToggleButtonOptions
	#children        ?: OptionalComponentChildren
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers = new Map<number, () => void>()
	#pendingChecked  ?: boolean

	/** Creates a toggle button component with `BrToggleButtonOptions` and optional `children`. */
	constructor(
		options: BrToggleButtonOptions = {},
		children?: OptionalComponentChildren
	) {
		// Strip `id` so `<label>` does not duplicate the inner `<input>` id attribute
		const { id: _id, ...labelOptions } = options
		super('label', labelOptions, undefined, _toggleButtonDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<input type="checkbox">` element when instantiated. */
	public get input(): HTMLInputElement | undefined {
		return this.#ref_input
	}

	/** Whether the toggle button is currently checked. */
	public get checked(): boolean {
		if (this.#ref_input) {
			return this.#ref_input.checked
		}

		const checked = this.#options?.checked
		if (isState(checked)) {
			return checked.value ?? false
		}

		if (this.#pendingChecked !== undefined) {
			return this.#pendingChecked
		}

		return checked ?? false
	}

	/** Sets the toggle button checked state, updates `br:variant`, and syncs any `checked` `State`. */
	public set checked(value: boolean) {
		if (this.#ref_input) {
			this.#ref_input.checked = value
		}
		else if (!(this.#options?.checked instanceof State)) {
			this.#pendingChecked = value
		}

		if (this.#options?.checked instanceof State) {
			this.#options.checked.set(value)
		}

		this.#updateAttributes()
	}

	/** Configured form control `name`. */
	public get name(): string {
		if (this.#ref_input) {
			return this.#ref_input.name
		}

		const opt = this.#resolvedOptions ?? this.#options
		const name = opt?.name
		return (name instanceof State ? name.value : name) ?? ''
	}

	/** Configured form control `value` (defaults to `'on'` when unset). */
	public get value(): string {
		if (this.#ref_input) {
			return this.#ref_input.value
		}

		const value = this.#options?.value
		return (value instanceof State ? value.value : value) ?? 'on'
	}

	/** Toggles `checked` (or forces it to `force`) and returns the resulting boolean. */
	public toggle(force?: boolean): boolean {
		const next = force ?? !this.checked
		this.checked = next
		return next
	}

	#onCreate(ref: HTMLLabelElement): void {
		const opt = _toggleButtonDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrToggleButton.Classes.Button)

		const inputEl = new BrElement('input', opt?.parts?.input)
		const input = inputEl.element()
		input.setAttribute('type', 'checkbox')
		input.type = 'checkbox'
		this.#ref_input_el = inputEl
		this.#ref_input = input

		// Keep <input> permanently mounted at index 0 so child updates never detach it
		this.#ref.replaceChildren(input)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateHTMLStructure()
		)

		const attrStates = [
			opt?.id,
			opt?.name,
			opt?.value,
			opt?.size,
			opt?.variant,
			opt?.disabled,
			opt?.required,
			opt?.ariaLabel,
			opt?.ariaLabelledBy,
			opt?.ariaDescribedBy,
			opt?.ariaInvalid,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		if (opt?.checked instanceof State) {
			const sb = opt.checked.subscribe((v) => {
				if (this.#ref_input) {
					this.#ref_input.checked = v ?? false
					this.#updateAttributes()
				}
			})
			this.#subscribers.push(sb)
		}

		const onChange = () => {
			if (opt?.checked instanceof State) {
				opt.checked.set(input.checked)
			}

			this.#updateAttributes()
		}
		input.addEventListener('change', onChange)
		this.#subscribers.push(() => input.removeEventListener('change', onChange))

		const checkedOpt = opt?.checked
		const initialChecked = (checkedOpt instanceof State
			? checkedOpt.value
			: (this.#pendingChecked ?? checkedOpt)) ?? false
		input.checked = initialChecked

		this.#updateAttributes()
		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		const inputEl = this.#ref_input_el

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_input = undefined
		this.#ref_input_el = undefined
		this.#pendingChecked = undefined

		// Detach listeners before removing children so teardown leaves external States untouched
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		inputEl?.remove()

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

		{ // variant
			const variant = opt?.variant
			const baseVariants = (variant instanceof State ? variant.value : variant) ?? []
			const effectiveVariants = input.checked
				? (baseVariants.includes(BrButton.Variant.Icon)
					? [BrButton.Variant.Icon, BrButton.Variant.Filled]
					: [BrButton.Variant.Filled])
				: baseVariants
			const value = effectiveVariants.join(' ')
			if (value === '') {
				ref.removeAttribute(BrToggleButton.Attributes.Variant)
			}
			else {
				ref.setAttribute(BrToggleButton.Attributes.Variant, value)
			}
		}

		{ // size
			const size = opt?.size
			const value = (size instanceof State ? size.value : size) ?? ''
			if (value === '') {
				ref.removeAttribute(BrToggleButton.Attributes.Size)
			}
			else {
				ref.setAttribute(BrToggleButton.Attributes.Size, value)
			}
		}

		if (opt?.name !== undefined) {
			const name = opt.name
			const value = (name instanceof State ? name.value : name) ?? ''
			if (value === '') {
				input.removeAttribute('name')
			}
			else {
				input.setAttribute('name', value)
			}
		}

		if (opt?.value !== undefined) {
			const val = opt.value
			const value = val instanceof State ? val.value : val
			if (value === undefined) {
				input.removeAttribute('value')
			}
			else {
				input.setAttribute('value', value)
			}
		}

		if (opt?.disabled !== undefined) {
			const disabled = opt.disabled
			input.disabled = (disabled instanceof State ? disabled.value : disabled) ?? false
		}

		if (opt?.required !== undefined) {
			const required = opt.required
			input.required = (required instanceof State ? required.value : required) ?? false
		}

		if (opt?.ariaInvalid !== undefined) {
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
			['id', opt?.id],
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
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
		const ref = this.#ref
		const input = this.#ref_input
		if (!ref || !input) {
			return
		}

		const nextNodes: Node[] = []
		for (const child of this.#ref_children) {
			nextNodes.push(...child.nodes())
		}

		const nextSet = new Set<Node>(nextNodes)
		let curr = input.nextSibling
		while (curr) {
			const next = curr.nextSibling
			if (!nextSet.has(curr)) {
				ref.removeChild(curr)
			}

			curr = next
		}

		// Reconcile strictly after <input> backwards so unchanged nodes keep position and focus
		let anchor: Node | null = null
		for (let i = nextNodes.length - 1; i >= 0; i--) {
			const node = nextNodes[i]!
			if (node.parentNode !== ref || node.nextSibling !== anchor) {
				ref.insertBefore(node, anchor)
			}

			anchor = node
		}
	}

	/** Scoped default provider propagating `BrToggleButtonDefaultOptions` to descendant `BrToggleButton` components. */
	static Default: BrDefaultProvider<BrToggleButtonDefaultOptions> = _toggleButtonDefault.Default

	/** Attribute names managed by `BrToggleButton`. */
	static Attributes: typeof BrButton.Attributes = BrButton.Attributes

	/** CSS class names applied by `BrToggleButton`. */
	static Classes: typeof BrButton.Classes = BrButton.Classes

	/** Available button style variants. */
	static Variant: typeof BrButton.Variant = BrButton.Variant

	/** Available button size presets. */
	static Size: typeof BrButton.Size = BrButton.Size
}
