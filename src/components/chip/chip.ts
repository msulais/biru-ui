import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { OptionalComponentChildren, ReadableState } from "../_utils.ts"
import type { Locale } from "../../locales/types.ts"
import { Check, Close } from "../../enums/icons.enum.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { manageSlot } from "../_input.ts"
import { manageChildren, renderChildren } from "../_utils.ts"
import './chip.css.ts'

/** Visual style variant preset shared by `BrFilterChip` and `BrInputChip`. */
export type BrChipVariant = (typeof _ChipVariant)[keyof typeof _ChipVariant]

/** Single child or child list accepted by chip adornment slots. */
export type BrChipSlot = InputSlot

/** Localizable ARIA labels used by `BrInputChip`. */
export type BrInputChipLabels = {
	remove?: string
}

/** Internal descendant element options accepted by `BrFilterChipOptions.parts`. */
export type BrFilterChipParts = {
	input    ?: BrElementOptions<'input'>
	checkmark?: BrElementOptions<'span'>
	leading  ?: BrElementOptions<'span'>
	label    ?: BrElementOptions<'span'>
	trailing ?: BrElementOptions<'span'>
}

/**
 * Configuration options for `BrFilterChip`, supporting reactive `selected`, `variant`,
 * `showCheckmark`, `leading`/`trailing` slots, native checkbox form attributes
 * (`id`, `name`, `value`, `disabled`, `required`), ARIA attributes, `onChange`, and `parts`.
 */
export type BrFilterChipOptions = Omit<BrElementOptions<'label'>, 'id'> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	variant        ?: OptionalStateData<BrChipVariant>
	selected       ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	showCheckmark  ?: OptionalStateData<boolean>
	leading        ?: BrChipSlot
	trailing       ?: BrChipSlot
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	onChange       ?: (selected: boolean, ev?: Event) => unknown
	parts          ?: BrFilterChipParts
}

/** Scoped default options inherited by descendant `BrFilterChip` instances via `BrFilterChip.Default`. */
export type BrFilterChipDefaultOptions = Pick<
	BrFilterChipOptions,
	| 'style'
	| 'variant'
	| 'name'
	| 'disabled'
	| 'required'
	| 'showCheckmark'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
>

/** Internal descendant element options accepted by `BrInputChipOptions.parts`. */
export type BrInputChipParts = {
	action ?: BrElementOptions<'button'>
	leading?: BrElementOptions<'span'>
	label  ?: BrElementOptions<'span'>
	remove ?: BrElementOptions<'button'>
}

/**
 * Configuration options for `BrInputChip`, supporting reactive `variant`, `selected`,
 * `selectable`, `removable`, `disabled`, `leading` slot, `labels`, ARIA attributes,
 * `onClick`, `onSelect`, `onRemove`, and `parts`.
 */
export type BrInputChipOptions = BrElementOptions<'div'> & {
	value          ?: OptionalStateData<string>
	variant        ?: OptionalStateData<BrChipVariant>
	selected       ?: OptionalStateData<boolean>
	selectable     ?: OptionalStateData<boolean>
	removable      ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	leading        ?: BrChipSlot
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	labels         ?: BrInputChipLabels
	onClick        ?: (ev: MouseEvent) => unknown
	onSelect       ?: (selected: boolean, ev?: Event) => unknown
	onRemove       ?: (ev: MouseEvent | KeyboardEvent) => unknown
	parts          ?: BrInputChipParts
}

/** Scoped default options inherited by descendant `BrInputChip` instances via `BrInputChip.Default`. */
export type BrInputChipDefaultOptions = Pick<
	BrInputChipOptions,
	'style' | 'variant' | 'selectable' | 'removable' | 'disabled' | 'labels'
>

const _ChipVariant = {
	Outlined: 'outlined',
	Tonal   : 'tonal',
} as const

function _unwrap<T>(
	value: T | ReadableState<T | undefined> | undefined
): T | undefined {
	return value instanceof State ? (value.value as T | undefined) : (value as T | undefined)
}

const _filterChipDefault: BrDefaultScope<BrFilterChipDefaultOptions> = createDefaultScope(
	'br:filter-chip:default'
)

const _inputChipDefault: BrDefaultScope<BrInputChipDefaultOptions> = createDefaultScope(
	'br:input-chip:default'
)

/**
 * Reactive Material 3 filter chip `<label>` component wrapping a native
 * `<input type="checkbox">`, showing a leading checkmark icon when selected
 * (configurable via `showCheckmark`), and supporting `outlined` and `tonal` variants.
 */
export class BrFilterChip extends BrElement<'label'> {
	#ref                  ?: HTMLLabelElement
	#ref_input            ?: HTMLInputElement
	#ref_input_el         ?: BrElement<'input'>
	#ref_checkmark_el     ?: BrElement<'span'>
	#ref_checkmark        ?: HTMLSpanElement
	#ref_leading_el       ?: BrElement<'span'>
	#ref_leading          ?: HTMLSpanElement
	#ref_label_el         ?: BrElement<'span'>
	#ref_label            ?: HTMLSpanElement
	#ref_trailing_el      ?: BrElement<'span'>
	#ref_trailing         ?: HTMLSpanElement
	#options               : BrFilterChipOptions
	#resolvedOptions      ?: BrFilterChipOptions
	#children             ?: OptionalComponentChildren
	#ref_children          : BrComponent<any>[] = []
	#ref_leading_children  : BrComponent<any>[] = []
	#ref_trailing_children : BrComponent<any>[] = []
	#subscribers           : (() => void)[] = []
	#childSubscribers      = new Map<number, () => void>()
	#leadingSubscribers    = new Map<number, () => void>()
	#trailingSubscribers   = new Map<number, () => void>()
	#pendingSelected      ?: boolean

	/** Creates a filter chip component with `BrFilterChipOptions` and optional `children`. */
	constructor(
		options: BrFilterChipOptions = {},
		children?: OptionalComponentChildren
	) {
		const { id: _id, ...labelOptions } = options
		super('label', labelOptions, undefined, _filterChipDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<input type="checkbox">` element when instantiated. */
	public get input(): HTMLInputElement | undefined {
		return this.#ref_input
	}

	/** Whether the filter chip is currently selected. */
	public get selected(): boolean {
		if (this.#ref_input) {
			return this.#ref_input.checked
		}

		const selected = this.#options?.selected
		if (selected instanceof State) {
			return selected.value ?? false
		}

		if (this.#pendingSelected !== undefined) {
			return this.#pendingSelected
		}

		return selected ?? false
	}

	/** Sets the filter chip selected state and syncs any `selected` `State`. */
	public set selected(value: boolean) {
		if (this.#ref_input) {
			this.#ref_input.checked = value
		}
		else if (!(this.#options?.selected instanceof State)) {
			this.#pendingSelected = value
		}

		if (this.#options?.selected instanceof State) {
			this.#options.selected.set(value)
		}

		this.#updateAttributes()
	}

	/** Configured form control `name`. */
	public get name(): string {
		if (this.#ref_input) {
			return this.#ref_input.name
		}

		const opt = this.#resolvedOptions ?? this.#options
		return _unwrap(opt?.name) ?? ''
	}

	/** Configured form control `value` (defaults to `'on'` when unset). */
	public get value(): string {
		if (this.#ref_input) {
			return this.#ref_input.value
		}

		return _unwrap(this.#options?.value) ?? 'on'
	}

	/** Whether the filter chip is currently disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_unwrap(opt?.disabled))
	}

	/** Toggles `selected` (or forces it to `force`) and returns the resulting boolean. */
	public toggle(force?: boolean): boolean {
		const next = force ?? !this.selected
		this.selected = next
		return next
	}

	/** Moves focus to the underlying checkbox input when mounted. */
	public focus(options?: FocusOptions): void {
		this.#ref_input?.focus(options)
	}

	#onCreate(ref: HTMLLabelElement): void {
		const opt = _filterChipDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrFilterChip.Classes.Chip)

		const inputEl = new BrElement('input', opt?.parts?.input)
		const input = inputEl.element()
		input.setAttribute('type', 'checkbox')
		input.type = 'checkbox'
		this.#ref_input_el = inputEl
		this.#ref_input = input

		const checkmarkEl = new BrElement('span', opt?.parts?.checkmark, [
			new BrIcon(Check),
		])
		const checkmark = checkmarkEl.element()
		checkmark.setAttribute(BrFilterChip.Attributes.Checkmark, '')
		checkmark.setAttribute('aria-hidden', 'true')
		this.#ref_checkmark_el = checkmarkEl
		this.#ref_checkmark = checkmark

		const labelEl = new BrElement('span', opt?.parts?.label)
		const label = labelEl.element()
		label.setAttribute(BrFilterChip.Attributes.Label, '')
		this.#ref_label_el = labelEl
		this.#ref_label = label

		this.#ref.replaceChildren(input, checkmark, label)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateLabelChildren()
		)

		manageSlot(
			opt?.leading,
			this.#ref_leading_children,
			this.#subscribers,
			this.#leadingSubscribers,
			() => this.#syncStructure()
		)

		manageSlot(
			opt?.trailing,
			this.#ref_trailing_children,
			this.#subscribers,
			this.#trailingSubscribers,
			() => this.#syncStructure()
		)

		const attrStates = [
			opt?.id,
			opt?.name,
			opt?.value,
			opt?.variant,
			opt?.disabled,
			opt?.required,
			opt?.showCheckmark,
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

		if (opt?.selected instanceof State) {
			const sb = opt.selected.subscribe((v) => {
				if (this.#ref_input) {
					this.#ref_input.checked = v ?? false
					this.#updateAttributes()
				}
			})
			this.#subscribers.push(sb)
		}

		const onChange = (ev: Event) => {
			if (opt?.selected instanceof State) {
				opt.selected.set(input.checked)
			}

			this.#updateAttributes()
			opt?.onChange?.(input.checked, ev)
		}
		input.addEventListener('change', onChange)
		this.#subscribers.push(() => input.removeEventListener('change', onChange))

		const selectedOpt = opt?.selected
		const initialSelected = (selectedOpt instanceof State
			? selectedOpt.value
			: (this.#pendingSelected ?? selectedOpt)) ?? false
		input.checked = initialSelected

		this.#updateAttributes()
		this.#updateLabelChildren()
		this.#syncStructure()
	}

	#onRemove(): void {
		const inputEl = this.#ref_input_el
		const checkmarkEl = this.#ref_checkmark_el
		const leadingEl = this.#ref_leading_el
		const labelEl = this.#ref_label_el
		const trailingEl = this.#ref_trailing_el

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_input = undefined
		this.#ref_input_el = undefined
		this.#ref_checkmark = undefined
		this.#ref_checkmark_el = undefined
		this.#ref_leading = undefined
		this.#ref_leading_el = undefined
		this.#ref_label = undefined
		this.#ref_label_el = undefined
		this.#ref_trailing = undefined
		this.#ref_trailing_el = undefined
		this.#pendingSelected = undefined

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		inputEl?.remove()
		checkmarkEl?.remove()
		leadingEl?.remove()
		labelEl?.remove()
		trailingEl?.remove()

		if (this.#ref_children) {
			this.#ref_children.forEach(v => v.remove())
			this.#ref_children.length = 0
		}

		this.#ref_leading_children.forEach(v => v.remove())
		this.#ref_leading_children.length = 0
		this.#ref_trailing_children.forEach(v => v.remove())
		this.#ref_trailing_children.length = 0

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}

		this.#childSubscribers.clear()
		for (const fn of this.#leadingSubscribers.values()) {
			fn()
		}

		this.#leadingSubscribers.clear()
		for (const fn of this.#trailingSubscribers.values()) {
			fn()
		}

		this.#trailingSubscribers.clear()
	}

	#updateAttributes(): void {
		const ref = this.#ref
		const input = this.#ref_input
		if (!ref || !input) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		{ // variant
			const rawVariant = _unwrap(opt?.variant)
			const variant = isValidEnumValue(rawVariant, BrFilterChip.Variant)
				? rawVariant
				: BrFilterChip.Variant.Outlined
			if (variant === BrFilterChip.Variant.Tonal) {
				ref.setAttribute(BrFilterChip.Attributes.Variant, variant)
			}
			else {
				ref.removeAttribute(BrFilterChip.Attributes.Variant)
			}
		}

		{ // showCheckmark
			const showCheckmark = _unwrap(opt?.showCheckmark) ?? true
			if (showCheckmark) {
				ref.removeAttribute(BrFilterChip.Attributes.Checkmark)
			}
			else {
				ref.setAttribute(BrFilterChip.Attributes.Checkmark, 'false')
			}
		}

		if (opt?.name !== undefined) {
			const value = _unwrap(opt.name) ?? ''
			if (value === '') {
				input.removeAttribute('name')
			}
			else {
				input.setAttribute('name', value)
			}
		}

		if (opt?.value !== undefined) {
			const value = _unwrap(opt.value)
			if (value === undefined) {
				input.removeAttribute('value')
			}
			else {
				input.setAttribute('value', value)
			}
		}

		input.disabled = Boolean(_unwrap(opt?.disabled))

		if (opt?.required !== undefined) {
			input.required = _unwrap(opt.required) ?? false
		}

		if (opt?.ariaInvalid !== undefined) {
			const invalid = _unwrap(opt.ariaInvalid) ?? false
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

			const value = _unwrap(attr) ?? ''
			if (value === '') {
				input.removeAttribute(attrName)
			}
			else {
				input.setAttribute(attrName, value)
			}
		}
	}

	#updateLabelChildren(): void {
		if (!this.#ref_label) {
			return
		}

		renderChildren(this.#ref_label, this.#ref_children)
	}

	#syncStructure(): void {
		const ref = this.#ref
		const input = this.#ref_input
		const checkmark = this.#ref_checkmark
		const label = this.#ref_label
		if (!ref || !input || !checkmark || !label) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const next: Node[] = [input, checkmark]

		if (this.#ref_leading_children.length > 0) {
			if (!this.#ref_leading_el) {
				this.#ref_leading_el = new BrElement('span', opt?.parts?.leading)
				this.#ref_leading = this.#ref_leading_el.element()
				this.#ref_leading.setAttribute(BrFilterChip.Attributes.Leading, '')
			}

			renderChildren(this.#ref_leading!, this.#ref_leading_children)
			next.push(this.#ref_leading!)
		}
		else if (this.#ref_leading_el) {
			this.#ref_leading_el.remove()
			this.#ref_leading_el = undefined
			this.#ref_leading = undefined
		}

		next.push(label)

		if (this.#ref_trailing_children.length > 0) {
			if (!this.#ref_trailing_el) {
				this.#ref_trailing_el = new BrElement('span', opt?.parts?.trailing)
				this.#ref_trailing = this.#ref_trailing_el.element()
				this.#ref_trailing.setAttribute(BrFilterChip.Attributes.Trailing, '')
			}

			renderChildren(this.#ref_trailing!, this.#ref_trailing_children)
			next.push(this.#ref_trailing!)
		}
		else if (this.#ref_trailing_el) {
			this.#ref_trailing_el.remove()
			this.#ref_trailing_el = undefined
			this.#ref_trailing = undefined
		}

		const nextSet = new Set<Node>(next)
		let curr = ref.firstChild
		while (curr) {
			const sibling = curr.nextSibling
			if (!nextSet.has(curr)) {
				ref.removeChild(curr)
			}

			curr = sibling
		}

		let anchor: Node | null = null
		for (let i = next.length - 1; i >= 0; i--) {
			const node = next[i]!
			if (node.parentNode !== ref || node.nextSibling !== anchor) {
				ref.insertBefore(node, anchor)
			}

			anchor = node
		}
	}

	/** Scoped default provider propagating `BrFilterChipDefaultOptions` to descendant `BrFilterChip` components. */
	static Default: BrDefaultProvider<BrFilterChipDefaultOptions> = _filterChipDefault.Default

	/** Attribute names managed by `BrFilterChip`. */
	static Attributes = {
		Variant  : 'br:variant',
		Checkmark: 'br:checkmark',
		Leading  : 'br:leading',
		Label    : 'br:label',
		Trailing : 'br:trailing',
	} as const

	/** CSS class names applied by `BrFilterChip`. */
	static Classes = {
		Chip: 'br:chip',
	} as const

	/** Available chip visual variants. */
	static Variant: typeof _ChipVariant = _ChipVariant
}

/**
 * Reactive Material 3 input chip component representing a discrete piece of user input
 * (such as a tag, contact, or applied value), supporting a leading icon/avatar slot,
 * clickable/selectable action button, and a trailing remove button that emits `onRemove`.
 */
export class BrInputChip extends BrElement<'div'> {
	#ref                 ?: HTMLDivElement
	#ref_action_el       ?: BrElement<'button'>
	#ref_action          ?: HTMLButtonElement
	#ref_leading_el      ?: BrElement<'span'>
	#ref_leading         ?: HTMLSpanElement
	#ref_label_el        ?: BrElement<'span'>
	#ref_label           ?: HTMLSpanElement
	#ref_remove_el       ?: BrElement<'button'>
	#ref_remove          ?: HTMLButtonElement
	#options              : BrInputChipOptions
	#resolvedOptions     ?: BrInputChipOptions
	#children            ?: OptionalComponentChildren
	#ref_children         : BrComponent<any>[] = []
	#ref_leading_children : BrComponent<any>[] = []
	#subscribers          : (() => void)[] = []
	#childSubscribers     = new Map<number, () => void>()
	#leadingSubscribers   = new Map<number, () => void>()
	#localeState         ?: State<Locale>
	#selectedState        = false
	#pendingSelected     ?: boolean

	/** Creates an input chip component with `BrInputChipOptions` and optional `children`. */
	constructor(
		options: BrInputChipOptions = {},
		children?: OptionalComponentChildren
	) {
		super('div', options, undefined, _inputChipDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Primary action `<button>` element when instantiated. */
	public get action(): HTMLButtonElement | undefined {
		return this.#ref_action
	}

	/** Trailing remove `<button>` element when mounted and removable. */
	public get removeButton(): HTMLButtonElement | undefined {
		return this.#ref_remove
	}

	/** Whether the input chip is currently selected. */
	public get selected(): boolean {
		if (this.#ref) {
			return this.#selectedState
		}

		const selected = this.#options?.selected
		if (selected instanceof State) {
			return selected.value ?? false
		}

		if (this.#pendingSelected !== undefined) {
			return this.#pendingSelected
		}

		return selected ?? false
	}

	/** Sets the input chip selected state and syncs any `selected` `State`. */
	public set selected(value: boolean) {
		this.#selectedState = value
		if (!this.#ref && !(this.#options?.selected instanceof State)) {
			this.#pendingSelected = value
		}

		if (this.#options?.selected instanceof State) {
			this.#options.selected.set(value)
		}

		this.#updateAttributes()
	}

	/** Configured chip `value`, if any. */
	public get value(): string | undefined {
		return _unwrap(this.#options?.value)
	}

	/** Whether the input chip is currently disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_unwrap(opt?.disabled))
	}

	/** Toggles `selected` (or forces it to `force`) and returns the resulting boolean. */
	public toggle(force?: boolean): boolean {
		const next = force ?? !this.selected
		this.selected = next
		return next
	}

	/** Moves focus to the primary chip action button when mounted. */
	public focus(options?: FocusOptions): void {
		this.#ref_action?.focus(options)
	}

	#isSelectable(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		if (opt?.selectable !== undefined) {
			return Boolean(_unwrap(opt.selectable))
		}

		return opt?.selected !== undefined
	}

	#isRemovable(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		if (opt?.removable !== undefined) {
			return Boolean(_unwrap(opt.removable))
		}

		return opt?.onRemove !== undefined
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _inputChipDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrInputChip.Classes.Chip)

		this.#localeState = resolveLocaleState(ref)
		this.#subscribers.push(
			this.#localeState.subscribe(() => this.#updateAttributes())
		)

		const actionEl = new BrElement('button', opt?.parts?.action)
		const action = actionEl.element()
		action.setAttribute('type', 'button')
		action.type = 'button'
		action.setAttribute(BrInputChip.Attributes.Action, '')
		this.#ref_action_el = actionEl
		this.#ref_action = action

		const labelEl = new BrElement('span', opt?.parts?.label)
		const label = labelEl.element()
		label.setAttribute(BrInputChip.Attributes.Label, '')
		this.#ref_label_el = labelEl
		this.#ref_label = label

		action.replaceChildren(label)
		this.#ref.replaceChildren(action)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateLabelChildren()
		)

		manageSlot(
			opt?.leading,
			this.#ref_leading_children,
			this.#subscribers,
			this.#leadingSubscribers,
			() => this.#syncActionStructure()
		)

		const onActionClick = (ev: MouseEvent) => {
			if (this.disabled) {
				return
			}

			opt?.onClick?.(ev)
			if (this.#isSelectable()) {
				const next = !this.#selectedState
				this.#selectedState = next
				if (opt?.selected instanceof State) {
					opt.selected.set(next)
				}

				this.#updateAttributes()
				opt?.onSelect?.(next, ev)
			}
		}
		action.addEventListener('click', onActionClick)
		this.#subscribers.push(() => action.removeEventListener('click', onActionClick))

		const onKeyDown = (ev: KeyboardEvent) => {
			if (this.disabled || !this.#isRemovable()) {
				return
			}

			if (ev.key === 'Backspace' || ev.key === 'Delete') {
				ev.preventDefault()
				opt?.onRemove?.(ev)
			}
		}
		action.addEventListener('keydown', onKeyDown)
		this.#subscribers.push(() => action.removeEventListener('keydown', onKeyDown))

		const attrStates = [
			opt?.value,
			opt?.variant,
			opt?.selectable,
			opt?.removable,
			opt?.disabled,
			opt?.ariaLabel,
			opt?.ariaLabelledBy,
			opt?.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		if (opt?.selected instanceof State) {
			const sb = opt.selected.subscribe((v) => {
				this.#selectedState = v ?? false
				this.#updateAttributes()
			})
			this.#subscribers.push(sb)
		}

		const selectedOpt = opt?.selected
		this.#selectedState = (selectedOpt instanceof State
			? selectedOpt.value
			: (this.#pendingSelected ?? selectedOpt)) ?? false

		this.#updateAttributes()
		this.#updateLabelChildren()
		this.#syncActionStructure()
	}

	#ensureRemoveButton(): HTMLButtonElement {
		if (this.#ref_remove) {
			return this.#ref_remove
		}

		const opt = this.#resolvedOptions ?? this.#options
		const removeEl = new BrElement('button', opt?.parts?.remove, [
			new BrIcon(Close),
		])
		const removeBtn = removeEl.element()
		removeBtn.setAttribute('type', 'button')
		removeBtn.type = 'button'
		removeBtn.setAttribute(BrInputChip.Attributes.Remove, '')

		const onRemoveClick = (ev: MouseEvent) => {
			ev.stopPropagation()
			if (this.disabled) {
				return
			}

			opt?.onRemove?.(ev)
		}
		const onRemoveKeyDown = (ev: KeyboardEvent) => {
			if (this.disabled) {
				return
			}

			if (ev.key === 'Backspace' || ev.key === 'Delete') {
				ev.preventDefault()
				opt?.onRemove?.(ev)
			}
		}
		removeBtn.addEventListener('click', onRemoveClick)
		removeBtn.addEventListener('keydown', onRemoveKeyDown)
		this.#subscribers.push(() => {
			removeBtn.removeEventListener('click', onRemoveClick)
			removeBtn.removeEventListener('keydown', onRemoveKeyDown)
		})

		this.#ref_remove_el = removeEl
		this.#ref_remove = removeBtn
		return removeBtn
	}

	#onRemove(): void {
		const actionEl = this.#ref_action_el
		const leadingEl = this.#ref_leading_el
		const labelEl = this.#ref_label_el
		const removeEl = this.#ref_remove_el

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_action = undefined
		this.#ref_action_el = undefined
		this.#ref_leading = undefined
		this.#ref_leading_el = undefined
		this.#ref_label = undefined
		this.#ref_label_el = undefined
		this.#ref_remove = undefined
		this.#ref_remove_el = undefined
		this.#localeState = undefined
		this.#pendingSelected = undefined

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		actionEl?.remove()
		leadingEl?.remove()
		labelEl?.remove()
		removeEl?.remove()

		if (this.#ref_children) {
			this.#ref_children.forEach(v => v.remove())
			this.#ref_children.length = 0
		}

		this.#ref_leading_children.forEach(v => v.remove())
		this.#ref_leading_children.length = 0

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}

		this.#childSubscribers.clear()
		for (const fn of this.#leadingSubscribers.values()) {
			fn()
		}

		this.#leadingSubscribers.clear()
	}

	#updateAttributes(): void {
		const ref = this.#ref
		const action = this.#ref_action
		if (!ref || !action) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		{ // variant
			const rawVariant = _unwrap(opt?.variant)
			const variant = isValidEnumValue(rawVariant, BrInputChip.Variant)
				? rawVariant
				: BrInputChip.Variant.Outlined
			if (variant === BrInputChip.Variant.Tonal) {
				ref.setAttribute(BrInputChip.Attributes.Variant, variant)
			}
			else {
				ref.removeAttribute(BrInputChip.Attributes.Variant)
			}
		}

		const disabled = this.disabled
		action.disabled = disabled
		if (disabled) {
			ref.setAttribute('aria-disabled', 'true')
		}
		else {
			ref.removeAttribute('aria-disabled')
		}

		if (this.#isSelectable()) {
			action.setAttribute('aria-pressed', this.#selectedState ? 'true' : 'false')
		}
		else {
			action.removeAttribute('aria-pressed')
		}

		const attrs: [string, OptionalStateData<string> | undefined][] = [
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [attrName, attr] of attrs) {
			if (attr === undefined) {
				continue
			}

			const value = _unwrap(attr) ?? ''
			if (value === '') {
				action.removeAttribute(attrName)
			}
			else {
				action.setAttribute(attrName, value)
			}
		}

		const removable = this.#isRemovable()
		if (removable) {
			const removeBtn = this.#ensureRemoveButton()
			const removeLabel = opt?.labels?.remove ?? this.#localeState?.value.common.remove ?? 'Remove'
			removeBtn.setAttribute('aria-label', removeLabel)
			removeBtn.disabled = disabled
			if (removeBtn.parentNode !== ref) {
				ref.append(removeBtn)
			}
		}
		else if (this.#ref_remove && this.#ref_remove.parentNode === ref) {
			ref.removeChild(this.#ref_remove)
		}
	}

	#updateLabelChildren(): void {
		if (!this.#ref_label) {
			return
		}

		renderChildren(this.#ref_label, this.#ref_children)
	}

	#syncActionStructure(): void {
		const action = this.#ref_action
		const label = this.#ref_label
		if (!action || !label) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const next: Node[] = []
		if (this.#ref_leading_children.length > 0) {
			if (!this.#ref_leading_el) {
				this.#ref_leading_el = new BrElement('span', opt?.parts?.leading)
				this.#ref_leading = this.#ref_leading_el.element()
				this.#ref_leading.setAttribute(BrInputChip.Attributes.Leading, '')
			}

			renderChildren(this.#ref_leading!, this.#ref_leading_children)
			next.push(this.#ref_leading!)
		}
		else if (this.#ref_leading_el) {
			this.#ref_leading_el.remove()
			this.#ref_leading_el = undefined
			this.#ref_leading = undefined
		}

		next.push(label)

		const nextSet = new Set<Node>(next)
		let curr = action.firstChild
		while (curr) {
			const sibling = curr.nextSibling
			if (!nextSet.has(curr)) {
				action.removeChild(curr)
			}

			curr = sibling
		}

		let anchor: Node | null = null
		for (let i = next.length - 1; i >= 0; i--) {
			const node = next[i]!
			if (node.parentNode !== action || node.nextSibling !== anchor) {
				action.insertBefore(node, anchor)
			}

			anchor = node
		}
	}

	/** Scoped default provider propagating `BrInputChipDefaultOptions` to descendant `BrInputChip` components. */
	static Default: BrDefaultProvider<BrInputChipDefaultOptions> = _inputChipDefault.Default

	/** Attribute names managed by `BrInputChip`. */
	static Attributes = {
		Variant: 'br:variant',
		Action : 'br:action',
		Leading: 'br:leading',
		Label  : 'br:label',
		Remove : 'br:remove',
	} as const

	/** CSS class names applied by `BrInputChip`. */
	static Classes = {
		Chip: 'br:chip',
	} as const

	/** Available chip visual variants. */
	static Variant: typeof _ChipVariant = _ChipVariant
}
