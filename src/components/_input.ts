import type { OptionalStateData, StateData } from "../utils/state"
import type { BrComponent } from "./component"
import type { BrElementOptions } from "./element"
import { State } from "../utils/state"
import { isValidEnumValue } from "../utils/enums"
import { currentDefaultsMap, withDefaultsMap } from "./component"
import { BrElement } from "./element"
import { renderChildren } from "./_utils"

/** Visual container variants shared by `BrInput` and `BrMultiLineInput`. */
export const InputVariant = {
	Outlined   : 'outlined',
	Tonal      : 'tonal',
	Transparent: 'transparent',
} as const

/** Size presets shared by `BrInput` and `BrMultiLineInput`. */
export const InputSize = {
	Small : 'small',
	Medium: 'medium',
	Large : 'large',
} as const

/** Visual style variant preset for `BrInput` and `BrMultiLineInput`. */
export type BrInputVariant = (typeof InputVariant)[keyof typeof InputVariant]

/** Size preset for `BrInput` and `BrMultiLineInput`. */
export type BrInputSize = (typeof InputSize)[keyof typeof InputSize]

/** DOM event listener map attached directly to the inner `<input>` or `<textarea>`. */
export type BrInputEventMap = {
	[K in keyof GlobalEventHandlersEventMap]?: (
		ev: GlobalEventHandlersEventMap[K]
	) => unknown
}

type _SlotValue = StateData<BrComponent<any>> | StateData<BrComponent<any>>[]

/** Single component or component list accepted by input adornment slots. */
export type BrInputSlot =
	| OptionalStateData<BrComponent<any>>
	| OptionalStateData<StateData<BrComponent<any>>[]>
	| OptionalStateData<_SlotValue>

/**
 * Shared configuration options for `BrInput` and `BrMultiLineInput`,
 * combining wrapper `BrElementOptions<'div'>` with inner control attributes,
 * `leading`/`trailing` slots, and `inputEvents`.
 */
export type BrBaseInputOptions = Omit<BrElementOptions<'div'>, 'id'> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	placeholder    ?: OptionalStateData<string>
	size           ?: OptionalStateData<BrInputSize>
	variant        ?: OptionalStateData<BrInputVariant>
	leading        ?: BrInputSlot
	trailing       ?: BrInputSlot
	disabled       ?: OptionalStateData<boolean>
	readOnly       ?: OptionalStateData<boolean>
	required       ?: OptionalStateData<boolean>
	minLength      ?: OptionalStateData<number>
	maxLength      ?: OptionalStateData<number>
	autocomplete   ?: OptionalStateData<string>
	spellcheck     ?: OptionalStateData<boolean>
	autofocus      ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	inputEvents    ?: BrInputEventMap
}

type _TextControl = HTMLInputElement | HTMLTextAreaElement

const _INTERACTIVE_TAGS = new Set([
	'BUTTON',
	'A',
	'INPUT',
	'TEXTAREA',
	'SELECT',
	'LABEL',
	'SUMMARY',
])

const _INTERACTIVE_ROLES = new Set([
	'button',
	'link',
	'menuitem',
	'switch',
	'checkbox',
	'radio',
	'option',
	'tab',
])

function _isInteractiveTarget(target: EventTarget | null, boundary: Element): boolean {
	let node: Element | null = target instanceof Element
		? target
		: (target && typeof target === 'object' && 'parentNode' in target
			&& (target as { parentNode: unknown }).parentNode instanceof Element
			? (target as { parentNode: Element }).parentNode
			: null)

	while (node && node !== boundary) {
		if (_INTERACTIVE_TAGS.has(node.tagName)) {
			return true
		}

		const role = node.getAttribute('role')
		if (role && _INTERACTIVE_ROLES.has(role)) {
			return true
		}

		const tabIndex = node.getAttribute('tabindex')
		if (tabIndex !== null) {
			return true
		}

		const contentEditable = node.getAttribute('contenteditable')
		if (contentEditable !== null && contentEditable !== 'false') {
			return true
		}

		node = node.parentNode instanceof Element ? node.parentNode : null
	}

	return false
}

/**
 * Synchronizes a `leading` or `trailing` slot (`BrInputSlot`) with `refs`,
 * subscribing to outer and inner `State` changes and invoking `onUpdate`.
 */
export function manageSlot(
	slot: BrInputSlot | undefined,
	refs: BrComponent<any>[],
	subscribers: (() => void)[],
	childSubscribers: Map<State<BrComponent<any>>, () => void>,
	onUpdate: () => unknown
): void {
	const capturedDefaults = currentDefaultsMap()

	function clearSlot(): void {
		childSubscribers.forEach(fn => fn())
		childSubscribers.clear()
		refs.forEach(v => v.remove())
		refs.length = 0
	}

	function updateSlot(nextItems: StateData<BrComponent<any>>[]): void {
		clearSlot()

		for (let i = 0; i < nextItems.length; i++) {
			const child = nextItems[i]!
			if (child instanceof State) {
				refs.push(child.value)
				const sb = child.subscribe(v => {
					refs[i]?.remove()
					refs[i] = v
					withDefaultsMap(capturedDefaults, () => onUpdate())
				})
				childSubscribers.get(child)?.()
				childSubscribers.set(child, sb)
			}
			else {
				refs.push(child)
			}
		}
	}

	function applyRaw(raw: unknown): void {
		if (raw === undefined) {
			clearSlot()
		}
		else if (Array.isArray(raw)) {
			updateSlot(raw as StateData<BrComponent<any>>[])
		}
		else {
			updateSlot([raw as StateData<BrComponent<any>>])
		}
	}

	if (slot instanceof State) {
		applyRaw(slot.value)
		const sb = slot.subscribe(raw => {
			withDefaultsMap(capturedDefaults, () => {
				applyRaw(raw)
				onUpdate()
			})
		})
		subscribers.push(sb)
	}
	else if (slot !== undefined) {
		applyRaw(slot)
	}
}

/**
 * Renders `refs` inside an optional `BrElement<'div'>` slot anchored before (`leading`) or
 * after (`trailing`) `control`, keeping `control` mounted in `wrapper` so focus
 * and selection survive reactive slot updates.
 */
export function syncSlotElement(
	wrapper: HTMLDivElement,
	control: HTMLElement,
	position: 'leading' | 'trailing',
	existing: BrElement<'div'> | undefined,
	refs: BrComponent<any>[],
	partOptions?: BrElementOptions<'div'>
): BrElement<'div'> | undefined {
	if (refs.length === 0) {
		existing?.remove()
		return undefined
	}

	const comp = existing ?? new BrElement('div', partOptions)
	const slotEl = comp.element()
	renderChildren(slotEl, refs)

	if (position === 'leading') {
		if (slotEl.parentNode !== wrapper || slotEl.nextSibling !== control) {
			wrapper.insertBefore(slotEl, control)
		}
	}
	else if (slotEl.parentNode !== wrapper || control.nextSibling !== slotEl) {
		wrapper.append(slotEl)
	}

	return comp
}

/** Attaches declarative `inputEvents` listeners directly to `control` with cleanup. */
export function bindInputEvents(
	control: _TextControl,
	inputEvents: BrInputEventMap | undefined,
	subscribers: (() => void)[]
): void {
	for (const [key, value] of Object.entries(inputEvents ?? {})) {
		if (typeof value === 'function') {
			const handler = value as EventListener
			control.addEventListener(key, handler)
			subscribers.push(() => control.removeEventListener(key, handler))
		}
	}
}

/**
 * Forwards primary `mousedown` events on empty wrapper space or static slot
 * adornments to `control.focus()` while ignoring interactive slot descendants.
 */
export function bindWrapperFocusForwarding(
	wrapper: HTMLDivElement,
	control: _TextControl,
	subscribers: (() => void)[]
): void {
	const onMouseDown = (ev: Event) => {
		const mouseEv = ev as MouseEvent
		if (
			ev.defaultPrevented
			|| (typeof mouseEv.button === 'number' && mouseEv.button !== 0)
			|| control.disabled
			|| ev.target === control
		) {
			return
		}

		if (_isInteractiveTarget(ev.target, wrapper)) {
			return
		}

		ev.preventDefault()
		control.focus?.()
	}

	wrapper.addEventListener('mousedown', onMouseDown)
	subscribers.push(() => wrapper.removeEventListener('mousedown', onMouseDown))
}

/** Collects all reactive attribute states from `BrBaseInputOptions` for subscription. */
export function collectCommonAttrStates(opt: BrBaseInputOptions | undefined): unknown[] {
	if (!opt) {
		return []
	}

	return [
		opt.id,
		opt.name,
		opt.placeholder,
		opt.size,
		opt.variant,
		opt.disabled,
		opt.readOnly,
		opt.required,
		opt.minLength,
		opt.maxLength,
		opt.autocomplete,
		opt.spellcheck,
		opt.autofocus,
		opt.ariaLabel,
		opt.ariaLabelledBy,
		opt.ariaDescribedBy,
		opt.ariaInvalid,
	]
}

/** Synchronizes `br:variant` and `br:size` attributes on the wrapper `<div>`. */
export function syncWrapperAttributes(
	wrapper: HTMLDivElement,
	opt: BrBaseInputOptions | undefined,
	attrs: { Variant: string, Size: string }
): void {
	const variantOpt = opt?.variant
	const rawVariant = variantOpt instanceof State ? variantOpt.value : variantOpt
	const variant = isValidEnumValue(rawVariant, InputVariant)
		? rawVariant
		: InputVariant.Outlined
	wrapper.setAttribute(attrs.Variant, variant)

	const sizeOpt = opt?.size
	const rawSize = sizeOpt instanceof State ? sizeOpt.value : sizeOpt
	const size = isValidEnumValue(rawSize, InputSize)
		? rawSize
		: InputSize.Medium
	wrapper.setAttribute(attrs.Size, size)
}

/** Sets a non-negative integer attribute on `el`, removing it when unset or invalid. */
export function syncIntAttribute(
	el: Element,
	attrName: string,
	raw: OptionalStateData<number> | undefined,
	minValue = 0
): void {
	const value = raw instanceof State ? raw.value : raw
	if (typeof value === 'number' && Number.isFinite(value) && value >= minValue) {
		el.setAttribute(attrName, String(Math.floor(value)))
	}
	else {
		el.removeAttribute(attrName)
	}
}

/** Synchronizes shared HTML and ARIA attributes on an `<input>` or `<textarea>`. */
export function syncCommonControlAttributes(
	control: _TextControl,
	opt: BrBaseInputOptions | undefined
): void {
	if (opt?.disabled !== undefined) {
		const disabled = opt.disabled
		control.disabled = (disabled instanceof State ? disabled.value : disabled) ?? false
	}

	if (opt?.readOnly !== undefined) {
		const readOnly = opt.readOnly
		const isReadOnly = (readOnly instanceof State ? readOnly.value : readOnly) ?? false
		control.readOnly = isReadOnly
		if (isReadOnly) {
			control.setAttribute('readonly', '')
		}
		else {
			control.removeAttribute('readonly')
		}
	}

	if (opt?.required !== undefined) {
		const required = opt.required
		control.required = (required instanceof State ? required.value : required) ?? false
	}

	if (opt?.minLength !== undefined) {
		syncIntAttribute(control, 'minlength', opt.minLength, 0)
	}

	if (opt?.maxLength !== undefined) {
		syncIntAttribute(control, 'maxlength', opt.maxLength, 0)
	}

	if (opt?.spellcheck !== undefined) {
		const spellcheck = opt.spellcheck
		const raw = spellcheck instanceof State ? spellcheck.value : spellcheck
		if (typeof raw === 'boolean') {
			control.setAttribute('spellcheck', String(raw))
		}
		else {
			control.removeAttribute('spellcheck')
		}
	}

	if (opt?.autofocus !== undefined) {
		const autofocus = opt.autofocus
		const isAutoFocus = (autofocus instanceof State ? autofocus.value : autofocus) ?? false
		if (isAutoFocus) {
			control.setAttribute('autofocus', '')
		}
		else {
			control.removeAttribute('autofocus')
		}
	}

	if (opt?.ariaInvalid !== undefined) {
		const ariaInvalid = opt.ariaInvalid
		const invalid = (ariaInvalid instanceof State ? ariaInvalid.value : ariaInvalid) ?? false
		if (invalid) {
			control.setAttribute('aria-invalid', 'true')
		}
		else {
			control.removeAttribute('aria-invalid')
		}
	}

	const attrs: [string, OptionalStateData<string> | undefined][] = [
		['id', opt?.id],
		['name', opt?.name],
		['placeholder', opt?.placeholder],
		['autocomplete', opt?.autocomplete],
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
			control.removeAttribute(attrName)
		}
		else {
			control.setAttribute(attrName, value)
		}
	}
}
