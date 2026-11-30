import type { OptionalStateData, StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { State } from "../utils/state"
import { Check } from "../enums/icons.enum"
import { BrComponent, withoutDefaults } from "./component"
import { createDefaultScope } from "./default"
import { BrIcon } from "./icon"
import { manageChildren, renderChildren } from "./_utils"
import './checkbox.scss'

type _Children = OptionalStateData<StateData<BrComponent<any>>[]>

/**
 * Configuration options for `BrCheckBox`, supporting reactive `checked`,
 * `indeterminate`, `name`, `value`, `disabled`, `required`, and ARIA attributes
 * alongside `ComponentArgs`.
 */
export type BrCheckBoxOptions = ComponentArgs<HTMLLabelElement> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	checked        ?: OptionalStateData<boolean>
	indeterminate  ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
}

/** Scoped default options inherited by descendant `BrCheckBox` instances via `BrCheckBox.Default`. */
export type BrCheckBoxDefaultOptions = Pick<
	BrCheckBoxOptions,
	'style' | 'name' | 'disabled' | 'required' | 'ariaDescribedBy' | 'ariaInvalid'
>

const _checkBoxDefault = createDefaultScope<BrCheckBoxDefaultOptions>('br:checkbox:default')

/**
 * Reactive checkbox `<label>` component wrapping `<input type="checkbox">` and a
 * styled indicator box using `Icons.Check`, supporting optional label children and
 * two-way `checked`/`indeterminate` `State` bindings.
 */
export class BrCheckBox extends BrComponent<HTMLLabelElement> {
	#ref                 ?: HTMLLabelElement
	#ref_input           ?: HTMLInputElement
	#ref_box             ?: HTMLSpanElement
	#ref_icon            ?: BrIcon
	#ref_label           ?: HTMLSpanElement
	#options             ?: BrCheckBoxOptions
	#resolvedOptions     ?: BrCheckBoxOptions
	#children            ?: _Children
	#ref_children         : BrComponent<any>[] = []
	#subscribers          : (() => void)[] = []
	#childSubscribers     = new Map<State<BrComponent<any>>, () => void>()
	#pendingChecked      ?: boolean
	#pendingIndeterminate?: boolean

	/** Creates a checkbox component with optional label `children` and `BrCheckBoxOptions`. */
	constructor(children?: _Children, options?: BrCheckBoxOptions) {
		super(() => document.createElement('label'), options, _checkBoxDefault.key)
		this.#children = children
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<input type="checkbox">` element when instantiated. */
	public get input(): HTMLInputElement | undefined {
		return this.#ref_input
	}

	/** Whether the checkbox is currently checked. */
	public get checked(): boolean {
		if (this.#ref_input) {
			return this.#ref_input.checked
		}

		const checked = this.#options?.checked
		if (checked instanceof State) {
			return checked.value ?? false
		}

		if (this.#pendingChecked !== undefined) {
			return this.#pendingChecked
		}

		return checked ?? false
	}

	/** Sets the checkbox checked state and syncs any reactive `checked` `State`. */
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
	}

	/** Whether the checkbox is in an indeterminate state. */
	public get indeterminate(): boolean {
		if (this.#ref_input) {
			return this.#ref_input.indeterminate
		}

		const indeterminate = this.#options?.indeterminate
		if (indeterminate instanceof State) {
			return indeterminate.value ?? false
		}

		if (this.#pendingIndeterminate !== undefined) {
			return this.#pendingIndeterminate
		}

		return indeterminate ?? false
	}

	/** Sets the checkbox indeterminate state and syncs any reactive `indeterminate` `State`. */
	public set indeterminate(value: boolean) {
		if (this.#ref_input) {
			this.#ref_input.indeterminate = value
		}
		else if (!(this.#options?.indeterminate instanceof State)) {
			this.#pendingIndeterminate = value
		}

		if (this.#options?.indeterminate instanceof State) {
			this.#options.indeterminate.set(value)
		}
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

	/** Toggles `checked` (or forces it to `force`), clears `indeterminate`, and returns it. */
	public toggle(force?: boolean): boolean {
		const next = force ?? !this.checked
		State.batch(() => {
			this.checked = next
			this.indeterminate = false
		})
		return next
	}

	#onCreate(ref: HTMLLabelElement): void {
		const opt = _checkBoxDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrCheckBox.Classes.CheckBox)

		const input = document.createElement('input')
		input.setAttribute('type', 'checkbox')
		input.type = 'checkbox'
		this.#ref_input = input

		const icon = new BrIcon(Check)
		this.#ref_icon = icon

		const box = document.createElement('span')
		box.setAttribute('aria-hidden', 'true')
		box.replaceChildren(withoutDefaults(() => icon.element()))
		this.#ref_box = box

		// Keep <input> and indicator box permanently mounted so label updates never detach them
		this.#ref.replaceChildren(input, box)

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
				}
			})
			this.#subscribers.push(sb)
		}

		if (opt?.indeterminate instanceof State) {
			const sb = opt.indeterminate.subscribe((v) => {
				if (this.#ref_input) {
					this.#ref_input.indeterminate = v ?? false
				}
			})
			this.#subscribers.push(sb)
		}

		const onChange = () => {
			State.batch(() => {
				if (opt?.checked instanceof State) {
					opt.checked.set(input.checked)
				}
				if (opt?.indeterminate instanceof State) {
					opt.indeterminate.set(input.indeterminate)
				}
			})
		}
		input.addEventListener('change', onChange)
		this.#subscribers.push(() => input.removeEventListener('change', onChange))

		this.#updateAttributes()

		const checkedOpt = opt?.checked
		const initialChecked = (checkedOpt instanceof State
			? checkedOpt.value
			: (this.#pendingChecked ?? checkedOpt)) ?? false
		input.checked = initialChecked

		const indetOpt = opt?.indeterminate
		const initialIndet = (indetOpt instanceof State
			? indetOpt.value
			: (this.#pendingIndeterminate ?? indetOpt)) ?? false
		input.indeterminate = initialIndet

		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		const icon = this.#ref_icon
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_input = undefined
		this.#ref_box = undefined
		this.#ref_label = undefined
		this.#ref_icon = undefined
		this.#pendingChecked = undefined
		this.#pendingIndeterminate = undefined

		// Detach listeners before removing children so teardown leaves external States untouched
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		icon?.remove()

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
		const input = this.#ref_input
		if (!input) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		{ // name
			const name = opt?.name
			const value = (name instanceof State ? name.value : name) ?? ''
			if (value === '') {
				input.removeAttribute('name')
			}
			else {
				input.setAttribute('name', value)
			}
		}

		{ // value
			const val = opt?.value
			const value = val instanceof State ? val.value : val
			if (value === undefined) {
				input.removeAttribute('value')
			}
			else {
				input.setAttribute('value', value)
			}
		}

		{ // disabled
			const disabled = opt?.disabled
			input.disabled = (disabled instanceof State ? disabled.value : disabled) ?? false
		}

		{ // required
			const required = opt?.required
			input.required = (required instanceof State ? required.value : required) ?? false
		}

		{ // aria-invalid
			const ariaInvalid = opt?.ariaInvalid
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
		if (!this.#ref || !this.#ref_box) {
			return
		}

		if (this.#ref_children.length === 0) {
			this.#ref_label?.remove()
			this.#ref_label = undefined
			return
		}

		if (!this.#ref_label) {
			this.#ref_label = document.createElement('span')
			this.#ref.append(this.#ref_label)
		}

		renderChildren(this.#ref_label, this.#ref_children)
	}

	/** Scoped default provider propagating `BrCheckBoxDefaultOptions` to descendant `BrCheckBox` components. */
	static Default = _checkBoxDefault.Default

	/** CSS class names applied by `BrCheckBox`. */
	static Classes = {
		CheckBox: 'br:checkbox'
	} as const
}
