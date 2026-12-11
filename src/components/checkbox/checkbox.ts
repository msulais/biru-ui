import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { Check } from "../../enums/icons.enum.ts"
import { BrComponent, withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { manageChildren, renderChildren, type OptionalComponentChildren } from "../_utils.ts"
import './checkbox.css.ts'

/** Size preset for `BrCheckBox`. */
export type BrCheckBoxSize = (typeof BrCheckBox.Size)[keyof typeof BrCheckBox.Size]

/** Internal descendant element options accepted by `BrCheckBoxOptions.parts`. */
export type BrCheckBoxParts = {
	input    ?: BrElementOptions<'input'>
	indicator?: BrElementOptions<'span'>
	content  ?: BrElementOptions<'span'>
}

/**
 * Configuration options for `BrCheckBox`, supporting reactive `checked`,
 * `indeterminate`, `size`, `name`, `value`, `disabled`, `required`, ARIA attributes,
 * and `parts` alongside `BrElementOptions<'label'>` (with `id` routed to `<input>`).
 */
export type BrCheckBoxOptions = Omit<BrElementOptions<'label'>, 'id'> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	size           ?: OptionalStateData<BrCheckBoxSize>
	checked        ?: OptionalStateData<boolean>
	indeterminate  ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	parts          ?: BrCheckBoxParts
}

/** Scoped default options inherited by descendant `BrCheckBox` instances via `BrCheckBox.Default`. */
export type BrCheckBoxDefaultOptions = Pick<
	BrCheckBoxOptions,
	'style' | 'size' | 'name' | 'disabled' | 'required' | 'ariaDescribedBy' | 'ariaInvalid'
>

const _checkBoxDefault: BrDefaultScope<BrCheckBoxDefaultOptions> = createDefaultScope(
	'br:checkbox:default'
)

/**
 * Reactive checkbox `<label>` component wrapping `<input type="checkbox">` and a
 * styled indicator box using `Icons.Check`, supporting optional label children and
 * two-way `checked`/`indeterminate` `State` bindings.
 */
export class BrCheckBox extends BrElement<'label'> {
	#ref                 ?: HTMLLabelElement
	#ref_input           ?: HTMLInputElement
	#ref_input_el        ?: BrElement<'input'>
	#ref_box             ?: HTMLSpanElement
	#ref_indicator_el    ?: BrElement<'span'>
	#ref_label           ?: HTMLSpanElement
	#ref_content_el      ?: BrElement<'span'>
	#options              : BrCheckBoxOptions
	#resolvedOptions     ?: BrCheckBoxOptions
	#children            ?: OptionalComponentChildren
	#ref_children         : BrComponent<any>[] = []
	#subscribers          : (() => void)[] = []
	#childSubscribers     = new Map<number, () => void>()
	#pendingChecked      ?: boolean
	#pendingIndeterminate?: boolean

	/** Creates a checkbox component with `BrCheckBoxOptions` and optional label `children`. */
	constructor(options: BrCheckBoxOptions, children?: OptionalComponentChildren) {
		// Strip `id` so `<label>` does not duplicate the inner `<input>` id attribute
		const { id: _id, ...labelOptions } = options
		super('label', labelOptions, undefined, _checkBoxDefault.key)
		this.#options = options
		this.#children = children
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

		const inputEl = new BrElement('input', opt?.parts?.input)
		const input = inputEl.element()
		input.setAttribute('type', 'checkbox')
		input.type = 'checkbox'
		this.#ref_input_el = inputEl
		this.#ref_input = input

		const icon = new BrIcon(Check)
		const indicatorEl = new BrElement('span', opt?.parts?.indicator, [icon])
		const box = withoutDefaults(() => indicatorEl.element())
		box.setAttribute('aria-hidden', 'true')
		this.#ref_indicator_el = indicatorEl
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
			opt?.size,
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
		const inputEl = this.#ref_input_el
		const indicatorEl = this.#ref_indicator_el
		const contentEl = this.#ref_content_el

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_input = undefined
		this.#ref_input_el = undefined
		this.#ref_box = undefined
		this.#ref_indicator_el = undefined
		this.#ref_label = undefined
		this.#ref_content_el = undefined
		this.#pendingChecked = undefined
		this.#pendingIndeterminate = undefined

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

		const sizeOpt = opt?.size
		const rawSize = sizeOpt instanceof State ? sizeOpt.value : sizeOpt
		const size = isValidEnumValue(rawSize, BrCheckBox.Size)
			? rawSize
			: BrCheckBox.Size.Medium
		ref.setAttribute(BrCheckBox.Attributes.Size, size)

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
		if (!this.#ref || !this.#ref_box) {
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
			const contentEl = new BrElement('span', opt?.parts?.content)
			const labelSpan = contentEl.element()
			this.#ref_content_el = contentEl
			this.#ref_label = labelSpan
			this.#ref.append(labelSpan)
		}

		renderChildren(this.#ref_label!, this.#ref_children)
	}

	/** Scoped default provider propagating `BrCheckBoxDefaultOptions` to descendant `BrCheckBox` components. */
	static Default: BrDefaultProvider<BrCheckBoxDefaultOptions> = _checkBoxDefault.Default

	/** Attribute names managed by `BrCheckBox`. */
	static Attributes = {
		Size: 'br:size',
	} as const

	/** CSS class names applied by `BrCheckBox`. */
	static Classes = {
		CheckBox: 'br:checkbox'
	} as const

	/** Available checkbox size presets. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const
}
