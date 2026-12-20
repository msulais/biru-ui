import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { BrComponent } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { manageChildren, renderChildren, type OptionalComponentChildren } from "../_utils.ts"
import './switch.css.ts'

/** Size preset for `BrSwitch`. */
export type BrSwitchSize = (typeof BrSwitch.Size)[keyof typeof BrSwitch.Size]

/** Internal descendant element options accepted by `BrSwitchOptions.parts`. */
export type BrSwitchParts = {
	input    ?: BrElementOptions<'input'>
	indicator?: BrElementOptions<'span'>
	content  ?: BrElementOptions<'span'>
}

/**
 * Configuration options for `BrSwitch`, supporting reactive `checked`, `size`, `name`,
 * `value`, `disabled`, `required`, ARIA attributes, and `parts` alongside
 * `BrElementOptions<'label'>` (with `id` routed to `<input>`).
 */
export type BrSwitchOptions = Omit<BrElementOptions<'label'>, 'id'> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	size           ?: OptionalStateData<BrSwitchSize>
	checked        ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	parts          ?: BrSwitchParts
}

/** Scoped default options inherited by descendant `BrSwitch` instances via `BrSwitch.Default`. */
export type BrSwitchDefaultOptions = Pick<
	BrSwitchOptions,
	'style' | 'size' | 'name' | 'disabled' | 'required' | 'ariaDescribedBy' | 'ariaInvalid'
>

const _switchDefault: BrDefaultScope<BrSwitchDefaultOptions> = createDefaultScope(
	'br:switch:default'
)

/**
 * Reactive toggle switch `<label>` component wrapping `<input type="checkbox" role="switch">`
 * and a CSS-styled pill track/thumb, supporting optional label children and two-way
 * `checked` `State` binding.
 */
export class BrSwitch extends BrElement<'label'> {
	#ref             ?: HTMLLabelElement
	#ref_input       ?: HTMLInputElement
	#ref_input_el    ?: BrElement<'input'>
	#ref_track       ?: HTMLSpanElement
	#ref_indicator_el?: BrElement<'span'>
	#ref_label       ?: HTMLSpanElement
	#ref_content_el  ?: BrElement<'span'>
	#options          : BrSwitchOptions
	#resolvedOptions ?: BrSwitchOptions
	#children        ?: OptionalComponentChildren
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers = new Map<number, () => void>()
	#pendingChecked  ?: boolean

	/** Creates a switch component with `BrSwitchOptions` and optional label `children`. */
	constructor(options: BrSwitchOptions, children?: OptionalComponentChildren) {
		// Strip `id` so `<label>` does not duplicate the inner `<input>` id attribute
		const { id: _id, ...labelOptions } = options
		super('label', labelOptions, undefined, _switchDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<input type="checkbox" role="switch">` element when instantiated. */
	public get input(): HTMLInputElement | undefined {
		return this.#ref_input
	}

	/** Whether the switch is currently on (`checked`). */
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

	/** Sets the switch state and syncs any reactive `checked` `State`. */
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
		const opt = _switchDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrSwitch.Classes.Switch)

		const inputEl = new BrElement('input', opt?.parts?.input)
		const input = inputEl.element()
		input.setAttribute('type', 'checkbox')
		input.type = 'checkbox'
		input.setAttribute('role', 'switch')
		this.#ref_input_el = inputEl
		this.#ref_input = input

		const indicatorEl = new BrElement('span', opt?.parts?.indicator)
		const track = indicatorEl.element()
		track.setAttribute('aria-hidden', 'true')
		this.#ref_indicator_el = indicatorEl
		this.#ref_track = track

		// Keep <input> and indicator track mounted so label updates never detach them
		this.#ref.replaceChildren(input, track)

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

		const onChange = () => {
			if (opt?.checked instanceof State) {
				opt.checked.set(input.checked)
			}
		}
		input.addEventListener('change', onChange)
		this.#subscribers.push(() => input.removeEventListener('change', onChange))

		this.#updateAttributes()

		const checkedOpt = opt?.checked
		const initialChecked = (checkedOpt instanceof State
			? checkedOpt.value
			: (this.#pendingChecked ?? checkedOpt)) ?? false
		input.checked = initialChecked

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
		this.#ref_track = undefined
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

		const sizeOpt = opt?.size
		const rawSize = sizeOpt instanceof State ? sizeOpt.value : sizeOpt
		const size = isValidEnumValue(rawSize, BrSwitch.Size)
			? rawSize
			: BrSwitch.Size.Medium
		ref.setAttribute(BrSwitch.Attributes.Size, size)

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
		if (!this.#ref || !this.#ref_track) {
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

	/** Scoped default provider propagating `BrSwitchDefaultOptions` to descendant `BrSwitch` components. */
	static Default: BrDefaultProvider<BrSwitchDefaultOptions> = _switchDefault.Default

	/** Attribute names managed by `BrSwitch`. */
	static Attributes = {
		Size: 'br:size',
	} as const

	/** CSS class names applied by `BrSwitch`. */
	static Classes = {
		Switch: 'br:switch'
	} as const

	/** Available switch size presets. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const
}
