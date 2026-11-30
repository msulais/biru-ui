import type { OptionalStateData, StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { State } from "../utils/state"
import { BrComponent } from "./component"
import { createDefaultScope } from "./default"
import { manageChildren, renderChildren } from "./_utils"
import './switch.scss'

type _Children = OptionalStateData<StateData<BrComponent<any>>[]>

/**
 * Configuration options for `BrSwitch`, supporting reactive `checked`, `name`,
 * `value`, `disabled`, `required`, and ARIA attributes alongside `ComponentArgs`.
 */
export type BrSwitchOptions = ComponentArgs<HTMLLabelElement> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	checked        ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
}

/** Scoped default options inherited by descendant `BrSwitch` instances via `BrSwitch.Default`. */
export type BrSwitchDefaultOptions = Pick<
	BrSwitchOptions,
	'style' | 'name' | 'disabled' | 'required' | 'ariaDescribedBy' | 'ariaInvalid'
>

const _switchDefault = createDefaultScope<BrSwitchDefaultOptions>('br:switch:default')

/**
 * Reactive toggle switch `<label>` component wrapping `<input type="checkbox" role="switch">`
 * and a CSS-styled pill track/thumb, supporting optional label children and two-way
 * `checked` `State` binding.
 */
export class BrSwitch extends BrComponent<HTMLLabelElement> {
	#ref            ?: HTMLLabelElement
	#ref_input      ?: HTMLInputElement
	#ref_track      ?: HTMLSpanElement
	#ref_label      ?: HTMLSpanElement
	#options        ?: BrSwitchOptions
	#resolvedOptions?: BrSwitchOptions
	#children       ?: _Children
	#ref_children    : BrComponent<any>[] = []
	#subscribers     : (() => void)[] = []
	#childSubscribers = new Map<State<BrComponent<any>>, () => void>()
	#pendingChecked ?: boolean

	/** Creates a switch component with optional label `children` and `BrSwitchOptions`. */
	constructor(children?: _Children, options?: BrSwitchOptions) {
		super(() => document.createElement('label'), options, _switchDefault.key)
		this.#children = children
		this.#options = options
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
		if (checked instanceof State) {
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

		const input = document.createElement('input')
		input.setAttribute('type', 'checkbox')
		input.type = 'checkbox'
		input.setAttribute('role', 'switch')
		this.#ref_input = input

		const track = document.createElement('span')
		track.setAttribute('aria-hidden', 'true')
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
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_input = undefined
		this.#ref_track = undefined
		this.#ref_label = undefined
		this.#pendingChecked = undefined

		// Detach listeners before removing children so teardown leaves external States untouched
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
		if (!this.#ref || !this.#ref_track) {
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

	/** Scoped default provider propagating `BrSwitchDefaultOptions` to descendant `BrSwitch` components. */
	static Default = _switchDefault.Default

	/** CSS class names applied by `BrSwitch`. */
	static Classes = {
		Switch: 'br:switch'
	} as const
}
