import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { manageSlot } from "../_input.ts"
import { manageChildren, renderChildren } from "../_utils.ts"
import './list.css.ts'

/** Visual style variant preset for `BrList`. */
export type BrListVariant = (typeof BrList.Variant)[keyof typeof BrList.Variant]

/** Size preset for `BrList`. */
export type BrListSize = (typeof BrList.Size)[keyof typeof BrList.Size]

/** Single child or child list accepted by `BrListItem` slots (`leading`, `subtitle`, `trailing`). */
export type BrListSlot = InputSlot

/**
 * Configuration options for `BrList`, supporting `variant`, `size`, `dividers`,
 * `interactive`, and ARIA attributes alongside `BrElementOptions<'ul'>`.
 */
export type BrListOptions = BrElementOptions<'ul'> & {
	variant        ?: OptionalStateData<BrListVariant>
	size           ?: OptionalStateData<BrListSize>
	dividers       ?: OptionalStateData<boolean>
	interactive    ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
}

/** Scoped default options inherited by descendant `BrList` instances via `BrList.Default`. */
export type BrListDefaultOptions = Pick<
	BrListOptions,
	'style' | 'variant' | 'size' | 'dividers' | 'interactive'
>

/** Internal descendant element options accepted by `BrListItemOptions.parts`. */
export type BrListItemParts = {
	leading ?: BrElementOptions<'div'>
	content ?: BrElementOptions<'div'>
	title   ?: BrElementOptions<'div'>
	subtitle?: BrElementOptions<'div'>
	trailing?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrListItem`, supporting `leading`, `subtitle`, `trailing`,
 * `interactive`, `role`, ARIA attributes, and `parts` alongside `BrElementOptions<'li'>`.
 */
export type BrListItemOptions = BrElementOptions<'li'> & {
	leading        ?: BrListSlot
	subtitle       ?: BrListSlot
	trailing       ?: BrListSlot
	interactive    ?: OptionalStateData<boolean>
	role           ?: OptionalStateData<string>
	ariaLabel      ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	parts          ?: BrListItemParts
}

/** Scoped default options inherited by descendant `BrListItem` instances via `BrListItem.Default`. */
export type BrListItemDefaultOptions = Pick<
	BrListItemOptions,
	'style' | 'interactive' | 'role'
>

/** Configuration options for `BrListDivider`, extending `BrElementOptions<'li'>`. */
export type BrListDividerOptions = BrElementOptions<'li'>

const _listDefault: BrDefaultScope<BrListDefaultOptions> = createDefaultScope('br:list:default')
const _listItemDefault: BrDefaultScope<BrListItemDefaultOptions> = createDefaultScope(
	'br:list-item:default'
)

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

		if (node.getAttribute('tabindex') !== null) {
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

function _syncStringAttr(
	el: HTMLElement,
	attr: string,
	value: OptionalStateData<string> | undefined,
	subscribers: (() => void)[]
): void {
	if (value === undefined) {
		return
	}

	const apply = (raw: string | undefined): void => {
		if (raw === undefined || raw === '') {
			el.removeAttribute(attr)
		}
		else {
			el.setAttribute(attr, raw)
		}
	}

	if (value instanceof State) {
		apply(value.value)
		subscribers.push(value.subscribe(apply))
	}
	else {
		apply(value)
	}
}

/**
 * Unordered list container (`<ul>`) with `transparent`, `outlined`, and `elevated`
 * variants, density-aware `size` presets, and optional row `dividers`.
 */
export class BrList extends BrElement<'ul'> {
	#ref          ?: HTMLUListElement
	#options       : BrListOptions
	#subscribers   : (() => void)[] = []
	#interactive   = false
	#managedItems  = new WeakMap<Element, { tabIndex: boolean, role: boolean }>()

	/** Creates a list container with `BrListOptions` and optional `children`. */
	constructor(options: BrListOptions = {}, children?: OptionalComponentChildren) {
		super('ul', options, children, _listDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#syncInteractiveItems(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		for (const node of Array.from(ref.children)) {
			if (!node.classList?.contains(BrList.Classes.Item)) {
				continue
			}

			const itemAttr = node.getAttribute(BrList.Attributes.Interactive)
			if (itemAttr !== null) {
				continue
			}

			const managed = this.#managedItems.get(node)
			if (this.#interactive) {
				const addedTab = node.getAttribute('tabindex') === null
				const addedRole = node.getAttribute('role') === null
				if (addedTab) {
					node.setAttribute('tabindex', '0')
				}
				if (addedRole) {
					node.setAttribute('role', 'button')
				}
				if (addedTab || addedRole) {
					this.#managedItems.set(node, {
						tabIndex: (managed?.tabIndex ?? false) || addedTab,
						role    : (managed?.role ?? false) || addedRole,
					})
				}
			}
			else if (managed) {
				if (managed.tabIndex && node.getAttribute('tabindex') === '0') {
					node.removeAttribute('tabindex')
				}
				if (managed.role && node.getAttribute('role') === 'button') {
					node.removeAttribute('role')
				}
				this.#managedItems.delete(node)
			}
		}
	}

	protected override onChildrenUpdate(): void {
		this.#syncInteractiveItems()
	}

	#onCreate(ref: HTMLUListElement): void {
		const opt = _listDefault.resolve(this.#options) ?? {}
		this.#ref = ref
		ref.classList.add(BrList.Classes.List)

		const applyVariant = (raw: BrListVariant | undefined): void => {
			const next = isValidEnumValue(raw, BrList.Variant)
				? raw
				: BrList.Variant.Transparent
			ref.setAttribute(BrList.Attributes.Variant, next)
		}

		if (opt.variant instanceof State) {
			applyVariant(opt.variant.value)
			this.#subscribers.push(opt.variant.subscribe(applyVariant))
		}
		else {
			applyVariant(opt.variant)
		}

		const applySize = (raw: BrListSize | undefined): void => {
			const next = isValidEnumValue(raw, BrList.Size)
				? raw
				: BrList.Size.Medium
			ref.setAttribute(BrList.Attributes.Size, next)
		}

		if (opt.size instanceof State) {
			applySize(opt.size.value)
			this.#subscribers.push(opt.size.subscribe(applySize))
		}
		else {
			applySize(opt.size)
		}

		const applyDividers = (raw: boolean | undefined): void => {
			if (raw) {
				ref.setAttribute(BrList.Attributes.Dividers, '')
			}
			else {
				ref.removeAttribute(BrList.Attributes.Dividers)
			}
		}

		if (opt.dividers instanceof State) {
			applyDividers(opt.dividers.value)
			this.#subscribers.push(opt.dividers.subscribe(applyDividers))
		}
		else {
			applyDividers(opt.dividers)
		}

		const applyInteractive = (raw: boolean | undefined): void => {
			this.#interactive = raw ?? false
			if (this.#interactive) {
				ref.setAttribute(BrList.Attributes.Interactive, '')
			}
			else {
				ref.removeAttribute(BrList.Attributes.Interactive)
			}
			this.#syncInteractiveItems()
		}

		if (opt.interactive instanceof State) {
			applyInteractive(opt.interactive.value)
			this.#subscribers.push(opt.interactive.subscribe(applyInteractive))
		}
		else {
			applyInteractive(opt.interactive)
		}

		_syncStringAttr(ref, 'aria-label', opt.ariaLabel, this.#subscribers)
		_syncStringAttr(ref, 'aria-labelledby', opt.ariaLabelledBy, this.#subscribers)
		_syncStringAttr(ref, 'aria-describedby', opt.ariaDescribedBy, this.#subscribers)
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers = []
		this.#ref = undefined
	}

	/** Scoped default provider propagating `BrListDefaultOptions` to descendant `BrList` instances. */
	public static Default: BrDefaultProvider<BrListDefaultOptions> = _listDefault.Default

	/** Default CSS class names used by `BrList`, `BrListItem`, and `BrListDivider`. */
	public static Classes = {
		List   : 'br:list',
		Item   : 'br:list-item',
		Divider: 'br:list-divider',
	} as const

	/** Custom attributes managed by `BrList` and `BrListItem`. */
	public static Attributes = {
		Variant    : 'br:variant',
		Size       : 'br:size',
		Dividers   : 'br:dividers',
		Interactive: 'br:interactive',
		Leading    : 'br:leading',
		Content    : 'br:content',
		Title      : 'br:title',
		Subtitle   : 'br:subtitle',
		Trailing   : 'br:trailing',
	} as const

	/** Visual style variant presets for `BrList`. */
	public static Variant = {
		Transparent: 'transparent',
		Outlined   : 'outlined',
		Elevated   : 'elevated',
	} as const

	/** Size presets for `BrList`. */
	public static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const
}

/**
 * Simple list row (`<li>`) supporting `leading`, primary `children`, `subtitle`,
 * and `trailing` slots.
 */
export class BrListItem extends BrElement<'li'> {
	#ref               ?: HTMLLIElement
	#options            : BrListItemOptions
	#resolvedOptions   ?: BrListItemOptions
	#children          ?: OptionalComponentChildren
	#subscribers        : (() => void)[] = []
	#managedTabIndex    = false
	#managedRole        = false
	#leadingRefs        : BrComponent<any>[] = []
	#leadingChildSubs   = new Map<number, () => void>()
	#titleRefs          : BrComponent<any>[] = []
	#titleChildSubs     = new Map<number, () => void>()
	#subtitleRefs       : BrComponent<any>[] = []
	#subtitleChildSubs  = new Map<number, () => void>()
	#trailingRefs       : BrComponent<any>[] = []
	#trailingChildSubs  = new Map<number, () => void>()
	#leadingComp       ?: BrElement<'div'>
	#contentComp       ?: BrElement<'div'>
	#titleComp         ?: BrElement<'div'>
	#subtitleComp      ?: BrElement<'div'>
	#trailingComp      ?: BrElement<'div'>

	/** Creates a list item with `BrListItemOptions` and optional primary `children`. */
	constructor(options: BrListItemOptions = {}, children?: OptionalComponentChildren) {
		super('li', options, undefined, _listItemDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#renderLayout(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const parts = this.#options.parts
		const nodes: HTMLElement[] = []

		if (this.#leadingRefs.length > 0) {
			const comp = this.#leadingComp ?? new BrElement('div', parts?.leading)
			this.#leadingComp = comp
			const el = comp.element()
			el.setAttribute(BrList.Attributes.Leading, '')
			renderChildren(el, this.#leadingRefs)
			nodes.push(el)
		}
		else {
			this.#leadingComp?.remove()
			this.#leadingComp = undefined
		}

		const contentComp = this.#contentComp ?? new BrElement('div', parts?.content)
		this.#contentComp = contentComp
		const contentEl = contentComp.element()
		contentEl.setAttribute(BrList.Attributes.Content, '')

		const contentNodes: HTMLElement[] = []

		const titleComp = this.#titleComp ?? new BrElement('div', parts?.title)
		this.#titleComp = titleComp
		const titleEl = titleComp.element()
		titleEl.setAttribute(BrList.Attributes.Title, '')
		renderChildren(titleEl, this.#titleRefs)
		contentNodes.push(titleEl)

		if (this.#subtitleRefs.length > 0) {
			const subComp = this.#subtitleComp ?? new BrElement('div', parts?.subtitle)
			this.#subtitleComp = subComp
			const subEl = subComp.element()
			subEl.setAttribute(BrList.Attributes.Subtitle, '')
			renderChildren(subEl, this.#subtitleRefs)
			contentNodes.push(subEl)
		}
		else {
			this.#subtitleComp?.remove()
			this.#subtitleComp = undefined
		}

		contentEl.replaceChildren(...contentNodes)
		nodes.push(contentEl)

		if (this.#trailingRefs.length > 0) {
			const comp = this.#trailingComp ?? new BrElement('div', parts?.trailing)
			this.#trailingComp = comp
			const el = comp.element()
			el.setAttribute(BrList.Attributes.Trailing, '')
			renderChildren(el, this.#trailingRefs)
			nodes.push(el)
		}
		else {
			this.#trailingComp?.remove()
			this.#trailingComp = undefined
		}

		ref.replaceChildren(...nodes)
	}

	#isInteractive(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const own = opt.interactive instanceof State ? opt.interactive.value : opt.interactive
		if (own !== undefined) {
			return own
		}

		const parent = this.#ref?.parentNode
		if (parent && 'getAttribute' in parent && typeof parent.getAttribute === 'function') {
			return parent.getAttribute(BrList.Attributes.Interactive) !== null
		}

		return false
	}

	#syncInteractiveAttrs(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const own = opt.interactive instanceof State ? opt.interactive.value : opt.interactive

		if (own === true) {
			ref.setAttribute(BrList.Attributes.Interactive, '')
			if (ref.getAttribute('tabindex') === null) {
				ref.setAttribute('tabindex', '0')
				this.#managedTabIndex = true
			}
			const explicitRole = opt.role instanceof State ? opt.role.value : opt.role
			if (!explicitRole && ref.getAttribute('role') === null) {
				ref.setAttribute('role', 'button')
				this.#managedRole = true
			}
		}
		else {
			if (own === false) {
				ref.setAttribute(BrList.Attributes.Interactive, 'false')
			}
			else {
				ref.removeAttribute(BrList.Attributes.Interactive)
			}

			if (this.#managedTabIndex) {
				ref.removeAttribute('tabindex')
				this.#managedTabIndex = false
			}
			if (this.#managedRole) {
				ref.removeAttribute('role')
				this.#managedRole = false
			}
		}
	}

	#onCreate(ref: HTMLLIElement): void {
		const opt = _listItemDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrList.Classes.Item)

		const applyRole = (raw: string | undefined): void => {
			if (raw !== undefined && raw !== '') {
				ref.setAttribute('role', raw)
				this.#managedRole = false
			}
			else {
				ref.removeAttribute('role')
				this.#syncInteractiveAttrs()
			}
		}

		if (opt.role instanceof State) {
			applyRole(opt.role.value)
			this.#subscribers.push(opt.role.subscribe(applyRole))
		}
		else if (opt.role !== undefined) {
			applyRole(opt.role)
		}

		if (opt.interactive instanceof State) {
			this.#syncInteractiveAttrs()
			this.#subscribers.push(opt.interactive.subscribe(() => this.#syncInteractiveAttrs()))
		}
		else {
			this.#syncInteractiveAttrs()
		}

		const onKeyDown = (ev: Event): void => {
			if (!this.#isInteractive()) {
				return
			}

			if (ev.defaultPrevented || _isInteractiveTarget(ev.target, ref)) {
				return
			}

			const key = (ev as KeyboardEvent).key
			if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
				ev.preventDefault()
				ref.click()
			}
		}

		ref.addEventListener('keydown', onKeyDown)
		this.#subscribers.push(() => ref.removeEventListener('keydown', onKeyDown))

		_syncStringAttr(ref, 'aria-label', opt.ariaLabel, this.#subscribers)
		_syncStringAttr(ref, 'aria-describedby', opt.ariaDescribedBy, this.#subscribers)

		manageSlot(
			opt.leading,
			this.#leadingRefs,
			this.#subscribers,
			this.#leadingChildSubs,
			() => this.#renderLayout()
		)

		manageChildren(
			this.#children,
			this.#titleRefs,
			this.#subscribers,
			this.#titleChildSubs,
			() => this.#renderLayout()
		)

		manageSlot(
			opt.subtitle,
			this.#subtitleRefs,
			this.#subscribers,
			this.#subtitleChildSubs,
			() => this.#renderLayout()
		)

		manageSlot(
			opt.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingChildSubs,
			() => this.#renderLayout()
		)

		this.#renderLayout()
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers = []

		this.#leadingChildSubs.forEach(fn => fn())
		this.#leadingChildSubs.clear()
		this.#titleChildSubs.forEach(fn => fn())
		this.#titleChildSubs.clear()
		this.#subtitleChildSubs.forEach(fn => fn())
		this.#subtitleChildSubs.clear()
		this.#trailingChildSubs.forEach(fn => fn())
		this.#trailingChildSubs.clear()

		this.#leadingRefs.forEach(v => v.remove())
		this.#leadingRefs = []
		this.#titleRefs.forEach(v => v.remove())
		this.#titleRefs = []
		this.#subtitleRefs.forEach(v => v.remove())
		this.#subtitleRefs = []
		this.#trailingRefs.forEach(v => v.remove())
		this.#trailingRefs = []

		this.#leadingComp?.remove()
		this.#leadingComp = undefined
		this.#titleComp?.remove()
		this.#titleComp = undefined
		this.#subtitleComp?.remove()
		this.#subtitleComp = undefined
		this.#contentComp?.remove()
		this.#contentComp = undefined
		this.#trailingComp?.remove()
		this.#trailingComp = undefined
		this.#managedTabIndex = false
		this.#managedRole = false
		this.#resolvedOptions = undefined
		this.#ref = undefined
	}

	/** Scoped default provider propagating `BrListItemDefaultOptions` to descendant `BrListItem` instances. */
	public static Default: BrDefaultProvider<BrListItemDefaultOptions> = _listItemDefault.Default
}

/** Horizontal separator item (`<li role="separator">`) for `BrList`. */
export class BrListDivider extends BrElement<'li'> {
	/** Creates a list divider with optional `BrListDividerOptions`. */
	constructor(options: BrListDividerOptions = {}) {
		super('li', options)
		super.onCreate((ref) => {
			ref.classList.add(BrList.Classes.Divider)
			if (ref.getAttribute('role') === null) {
				ref.setAttribute('role', 'separator')
			}
		})
	}
}
