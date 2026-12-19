import type { OptionalStateData, StateData } from "../../utils/state.ts"
import type { DefaultsMap } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { BrPopoverPosition } from "../popover/popover.ts"
import type { Locale } from "../../locales/types.ts"
import type {
	ComponentChildren,
	OptionalComponentChildren,
	SlotGroup,
} from "../_utils.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { ArrowKeyboardDown, Check, Close, Search } from "../../enums/icons.enum.ts"
import {
	BrComponent,
	currentDefaultsMap,
	withDefaultsMap,
	withoutDefaults,
} from "../component/component.ts"
import { BrButton } from "../button/button.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIf } from "../if/if.ts"
import { BrInput } from "../input/input.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrPopover } from "../popover/popover.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import {
	collectSlotNodes,
	manageChildren,
	mountSlotGroup,
	onChildrenChange,
	renderChildren,
	unmountSlotGroup,
} from "../_utils.ts"
import { InputSize, InputVariant, manageSlot } from "../_input.ts"
import './combobox.css.ts'

/** Visual container variant preset for `BrComboBox`. */
export type BrComboBoxVariant = InputVariant

/** Size preset for `BrComboBox`. */
export type BrComboBoxSize = InputSize

/** Internal descendant element options accepted by `BrComboBoxItemOptions.parts`. */
export type BrComboBoxItemParts = {
	content?: BrElementOptions<'span'>
}

/**
 * Configuration options for `BrComboBoxItem`, requiring a `value` alongside
 * optional search `label`/`keywords`, `disabled`, `id`, `parts`, and `BrElementOptions<'button'>`.
 */
export type BrComboBoxItemOptions<T extends string = string> =
	Omit<BrElementOptions<'button'>, 'id'> & {
		value   : StateData<T>
		label   ?: OptionalStateData<string>
		keywords?: OptionalStateData<readonly string[]>
		disabled?: OptionalStateData<boolean>
		id      ?: OptionalStateData<string>
		parts   ?: BrComboBoxItemParts
	}

/** Scoped default options inherited by descendant `BrComboBoxItem` instances via `BrComboBoxItem.Default`. */
export type BrComboBoxItemDefaultOptions = Pick<
	BrComboBoxItemOptions<string>,
	'style' | 'disabled'
>

/** Internal descendant element options accepted by `BrComboBoxGroupOptions.parts`. */
export type BrComboBoxGroupParts = {
	heading?: BrElementOptions<'div'>
	body   ?: BrElementOptions<'div'>
}

/** Configuration options for `BrComboBoxGroup`. */
export type BrComboBoxGroupOptions = BrElementOptions<'div'> & {
	parts?: BrComboBoxGroupParts
}

/** Scoped default options inherited by descendant `BrComboBoxGroup` instances via `BrComboBoxGroup.Default`. */
export type BrComboBoxGroupDefaultOptions = Pick<BrComboBoxGroupOptions, 'style'>

/** Internal descendant element options accepted by `BrComboBoxOptions.parts`. */
export type BrComboBoxParts = {
	trigger    ?: BrElementOptions<'button'>
	leading    ?: BrElementOptions<'span'>
	value      ?: BrElementOptions<'span'>
	listbox    ?: BrElementOptions<'div'>
	empty      ?: BrElementOptions<'p'>
	hiddenInput?: BrElementOptions<'input'>
}

/**
 * Configuration options for `BrComboBox`, supporting reactive `value`, `open`,
 * `variant`, `size`, `leading` adornment, popover `searchable` input, custom
 * filtering, `renderSelected`, popover placement, form `name`, ARIA fields,
 * and `parts` alongside `BrElementOptions<'div'>` (with `id` routed to the trigger `<button>`).
 */
export type BrComboBoxOptions<T extends string = string> =
	Omit<BrElementOptions<'div'>, 'id'> & {
		id               ?: OptionalStateData<string>
		name             ?: OptionalStateData<string>
		value            ?: NoInfer<T> | undefined | State<T> | State<T | undefined>
		open             ?: OptionalStateData<boolean>
		placeholder      ?: OptionalStateData<string>
		variant          ?: OptionalStateData<BrComboBoxVariant>
		size             ?: OptionalStateData<BrComboBoxSize>
		leading          ?: InputSlot
		disabled         ?: OptionalStateData<boolean>
		required         ?: OptionalStateData<boolean>
		searchable       ?: OptionalStateData<boolean>
		searchPlaceholder?: OptionalStateData<string>
		searchQuery      ?: OptionalStateData<string>
		filter           ?: (item: BrComboBoxItem<T>, query: string) => boolean
		emptyText        ?: OptionalStateData<string>
		renderSelected   ?: (item: BrComboBoxItem<T>) => ComponentChildren
		position         ?: OptionalStateData<BrPopoverPosition>
		gap              ?: OptionalStateData<number>
		ariaLabel        ?: OptionalStateData<string>
		ariaLabelledBy   ?: OptionalStateData<string>
		ariaDescribedBy  ?: OptionalStateData<string>
		ariaInvalid      ?: OptionalStateData<boolean>
		onChange         ?: (value: T | undefined, item: BrComboBoxItem<T> | undefined) => unknown
		parts            ?: BrComboBoxParts
	}

/** Scoped default options inherited by descendant `BrComboBox` instances via `BrComboBox.Default`. */
export type BrComboBoxDefaultOptions = Pick<
	BrComboBoxOptions<string>,
	| 'style'
	| 'variant'
	| 'size'
	| 'placeholder'
	| 'disabled'
	| 'required'
	| 'searchable'
	| 'searchPlaceholder'
	| 'emptyText'
	| 'position'
	| 'gap'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
>

const _comboBoxDefault: BrDefaultScope<BrComboBoxDefaultOptions> = createDefaultScope(
	'br:combobox:default'
)
const _comboBoxItemDefault: BrDefaultScope<BrComboBoxItemDefaultOptions> = createDefaultScope(
	'br:combobox-item:default'
)
const _comboBoxGroupDefault: BrDefaultScope<BrComboBoxGroupDefaultOptions> = createDefaultScope(
	'br:combobox-group:default'
)

type _InitialFocusMode = 'selected-or-first' | 'selected-or-last' | 'first' | 'last'
type _MoveDirection = 'next' | 'prev' | 'first' | 'last' | 'page-up' | 'page-down'

type _ItemController = {
	setSelected   : (selected: boolean) => void
	setActive     : (active: boolean) => void
	setHidden     : (hidden: boolean) => void
	setSize       : (size: InputSize) => void
	isHidden      : () => boolean
	getContentText: () => string
}

type _GroupController = {
	setHidden: (hidden: boolean) => void
}

type _ComboBoxController = {
	onItemClick      : (item: BrComboBoxItem<any>, ev: Event) => void
	onItemPointerMove: (item: BrComboBoxItem<any>) => void
	onItemUpdate     : (item: BrComboBoxItem<any>) => void
}

const DEFAULT_POPOVER_POSITION = BrPopover.Position.CenterBottomToRight
const DEFAULT_POPOVER_GAP = 4
const DEFAULT_SEARCH_PLACEHOLDER = 'Search...'
const DEFAULT_EMPTY_TEXT = 'No results found'
const TYPE_AHEAD_TIMEOUT_MS = 500
const PAGE_JUMP_SIZE = 10

let _nextId = 0

const _itemByElement = new WeakMap<Element, BrComboBoxItem<any>>()
const _groupByElement = new WeakMap<Element, BrComboBoxGroup>()
const _listboxByElement = new WeakMap<Element, BrComboBox<any>>()
const _itemOwner = new WeakMap<BrComboBoxItem<any>, BrComboBox<any>>()
const _itemControllers = new WeakMap<BrComboBoxItem<any>, _ItemController>()
const _groupControllers = new WeakMap<BrComboBoxGroup, _GroupController>()
const _comboControllers = new WeakMap<BrComboBox<any>, _ComboBoxController>()

function _collectItems(root: Element): BrComboBoxItem<any>[] {
	const result: BrComboBoxItem<any>[] = []
	const visit = (node: Element) => {
		const item = _itemByElement.get(node)
		if (item) {
			result.push(item)
			return
		}

		for (const child of Array.from(node.children)) {
			if (child instanceof Element) {
				visit(child)
			}
		}
	}

	for (const child of Array.from(root.children)) {
		if (child instanceof Element) {
			visit(child)
		}
	}

	return result
}

function _collectGroups(root: Element): BrComboBoxGroup[] {
	const result: BrComboBoxGroup[] = []
	const visit = (node: Element) => {
		const group = _groupByElement.get(node)
		if (group) {
			result.push(group)
		}

		for (const child of Array.from(node.children)) {
			if (child instanceof Element) {
				visit(child)
			}
		}
	}

	for (const child of Array.from(root.children)) {
		if (child instanceof Element) {
			visit(child)
		}
	}

	return result
}

function _findOwnerFromElement(el: Element | undefined): BrComboBox<any> | undefined {
	let curr: unknown = el
	while (curr) {
		if (curr instanceof Element) {
			const owner = _listboxByElement.get(curr)
			if (owner) {
				return owner
			}
		}

		curr = typeof curr === 'object' && 'parentNode' in curr
			? (curr as { parentNode: unknown }).parentNode
			: null
	}

	return undefined
}

function _dispatchChange(el: Element): void {
	if (typeof EventTarget !== 'undefined' && el instanceof EventTarget) {
		el.dispatchEvent(new Event('change', { bubbles: true }))
		return
	}

	el.dispatchEvent({ type: 'change', bubbles: true } as unknown as Event)
}

function _isPrintableKey(ev: KeyboardEvent): boolean {
	return ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey
}

/**
 * Option item component for `BrComboBox` wrapping arbitrary `BrComponent` children
 * inside a `BrButton` (`role="option"`, sized `'small'` or `'medium'` to match its
 * owning `BrComboBox`) with a selection checkmark indicator.
 */
export class BrComboBoxItem<T extends string = string> extends BrElement<'button'> {
	#ref            ?: HTMLButtonElement
	#ref_content    ?: HTMLSpanElement
	#ref_content_el ?: BrElement<'span'>
	#ref_check      ?: BrIcon
	#options         : BrComboBoxItemOptions<T>
	#resolvedOptions?: BrComboBoxItemOptions<T>
	#children        : OptionalComponentChildren
	#ref_children    : BrComponent<any>[] = []
	#subscribers     : (() => void)[] = []
	#childSubscribers = new Map<number, () => void>()
	#autoId          : string
	#selected        = false
	#active          = false
	#hidden          = false
	#size            : InputSize = BrButton.Size.Medium

	/** Creates an option item bound to `options.value` and displaying `children`. */
	constructor(options: BrComboBoxItemOptions<T>, children: OptionalComponentChildren) {
		// Strip `id` so `itemId` manages the option's DOM id with `#autoId` fallback
		const { id: _id, ...buttonOptions } = options
		super('button', buttonOptions, undefined, _comboBoxItemDefault.key)
		this.#options = options
		this.#children = children
		this.#autoId = `br-combobox-item-${++_nextId}`

		_itemControllers.set(this, {
			setSelected: (selected) => {
				if (this.#selected !== selected) {
					this.#selected = selected
					this.#syncStateAttributes()
				}
			},
			setActive: (active) => {
				if (this.#active !== active) {
					this.#active = active
					this.#syncStateAttributes()
				}
			},
			setHidden: (hidden) => {
				if (this.#hidden !== hidden) {
					this.#hidden = hidden
					this.#syncStateAttributes()
				}
			},
			setSize: (size) => {
				if (this.#size !== size) {
					this.#size = size
					this.#syncStateAttributes()
				}
			},
			isHidden: () => this.#hidden,
			getContentText: () => this.#ref_content?.textContent?.trim() ?? '',
		})

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Resolved string value represented by this option item. */
	public get value(): T {
		const raw = this.#options.value
		return raw instanceof State ? raw.value : raw
	}

	/**
	 * Display/search label for this option. Uses explicit `options.label` when
	 * non-empty, otherwise falls back to the rendered child text content.
	 */
	public get label(): string {
		const raw = this.#options.label
		const resolved = raw instanceof State ? raw.value : raw
		if (resolved !== undefined && resolved !== '') {
			return resolved
		}

		return this.#ref_content?.textContent?.trim() ?? ''
	}

	/** Additional search keywords associated with this option. */
	public get keywords(): readonly string[] {
		const raw = this.#options.keywords
		return (raw instanceof State ? raw.value : raw) ?? []
	}

	/** Whether this option item is disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt.disabled
		return (raw instanceof State ? raw.value : raw) ?? false
	}

	/** Whether this option item is currently selected in its owning `BrComboBox`. */
	public get selected(): boolean {
		return this.#selected
	}

	/** Whether this option item currently holds active keyboard/pointer highlight. */
	public get active(): boolean {
		return this.#active
	}

	/** Resolved DOM `id` attribute used for `aria-activedescendant`. */
	public get itemId(): string {
		const idOpt = this.#options.id
		const raw = idOpt instanceof State ? idOpt.value : idOpt
		return raw !== undefined && raw !== '' ? raw : this.#autoId
	}

	#getOwnerController(): _ComboBoxController | undefined {
		const owner = _itemOwner.get(this) ?? _findOwnerFromElement(this.#ref)
		if (owner) {
			_itemOwner.set(this, owner)
			return _comboControllers.get(owner)
		}

		return undefined
	}

	#notifyOwner(): void {
		this.#getOwnerController()?.onItemUpdate(this)
	}

	#onCreate(ref: HTMLButtonElement): void {
		const opt = _comboBoxItemDefault.resolve(this.#options)!
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrButton.Classes.Button)
		ref.setAttribute('type', BrButton.Type.Button)
		ref.type = BrButton.Type.Button
		ref.setAttribute('role', 'option')
		ref.setAttribute('tabindex', '-1')

		const contentEl = new BrElement('span', opt.parts?.content)
		const content = contentEl.element()
		this.#ref_content_el = contentEl
		this.#ref_content = content

		const check = new BrIcon(Check)
		const checkEl = withoutDefaults(() => check.element())
		checkEl.setAttribute('aria-hidden', 'true')
		this.#ref_check = check

		// Keep content span and check icon mounted so child updates never detach them
		ref.replaceChildren(content, checkEl)
		_itemByElement.set(ref, this)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#onChildrenUpdate()
		)

		for (const prop of [opt.disabled, opt.id]) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => {
					this.#updateAttributes()
					this.#notifyOwner()
				})
				this.#subscribers.push(sb)
			}
		}

		for (const prop of [opt.value, opt.label, opt.keywords]) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => {
					this.#notifyOwner()
				})
				this.#subscribers.push(sb)
			}
		}

		const onMouseDown = (ev: Event) => {
			// Keep focus on trigger or search input while clicking an option
			ev.preventDefault()
		}
		const onPointerMove = () => {
			this.#getOwnerController()?.onItemPointerMove(this)
		}
		const onClick = (ev: Event) => {
			this.#getOwnerController()?.onItemClick(this, ev)
		}

		ref.addEventListener('mousedown', onMouseDown)
		ref.addEventListener('pointermove', onPointerMove)
		ref.addEventListener('click', onClick)
		this.#subscribers.push(() => ref.removeEventListener('mousedown', onMouseDown))
		this.#subscribers.push(() => ref.removeEventListener('pointermove', onPointerMove))
		this.#subscribers.push(() => ref.removeEventListener('click', onClick))

		this.#updateAttributes()
		this.#syncStateAttributes()
		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		const ref = this.#ref
		const check = this.#ref_check
		const contentEl = this.#ref_content_el
		if (ref) {
			_itemByElement.delete(ref)
		}

		_itemOwner.delete(this)
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_content = undefined
		this.#ref_content_el = undefined
		this.#ref_check = undefined
		this.#size = BrButton.Size.Medium

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		check?.remove()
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
		if (!this.#ref) {
			return
		}

		this.#ref.setAttribute('id', this.itemId)

		const isDisabled = this.disabled
		this.#ref.disabled = isDisabled
		if (isDisabled) {
			this.#ref.setAttribute('aria-disabled', 'true')
		}
		else {
			this.#ref.removeAttribute('aria-disabled')
		}
	}

	#syncStateAttributes(): void {
		if (!this.#ref) {
			return
		}

		this.#ref.setAttribute('aria-selected', this.#selected ? 'true' : 'false')
		this.#ref.setAttribute(BrComboBoxItem.Attributes.Size, this.#size)

		if (this.#active) {
			this.#ref.setAttribute(BrComboBoxItem.Attributes.Active, '')
		}
		else {
			this.#ref.removeAttribute(BrComboBoxItem.Attributes.Active)
		}

		if (this.#hidden) {
			this.#ref.setAttribute('hidden', '')
		}
		else {
			this.#ref.removeAttribute('hidden')
		}
	}

	#updateHTMLStructure(): void {
		if (!this.#ref_content) {
			return
		}

		renderChildren(this.#ref_content, this.#ref_children)
	}

	#onChildrenUpdate(): void {
		this.#updateHTMLStructure()
		this.#notifyOwner()
	}

	/** Scoped default provider propagating `BrComboBoxItemDefaultOptions` to descendant `BrComboBoxItem` components. */
	static Default: BrDefaultProvider<BrComboBoxItemDefaultOptions> = _comboBoxItemDefault.Default

	/** Attribute names managed by `BrComboBoxItem`. */
	static Attributes: {
		readonly Active: 'br:active'
		readonly Size  : typeof BrButton.Attributes.Size
	} = {
		Active: 'br:active',
		Size  : BrButton.Attributes.Size,
	} as const

	/** CSS class names applied by `BrComboBoxItem`. */
	static Classes: typeof BrButton.Classes = BrButton.Classes
}

/**
 * Accessible option group container (`role="group"`) for organizing `BrComboBoxItem`
 * children under a shared heading inside a `BrComboBox`.
 */
export class BrComboBoxGroup extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#ref_heading_el  ?: BrElement<'div'>
	#ref_body_el     ?: BrElement<'div'>
	#ref_body        ?: HTMLDivElement
	#label            : StateData<string>
	#children         : OptionalComponentChildren
	#options          : BrComboBoxGroupOptions
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers = new Map<number, () => void>()
	#headingId        : string
	#hidden           = false

	/** Creates an option group labeled `label` with `BrComboBoxGroupOptions` and `children`. */
	constructor(
		label: StateData<string>,
		options: BrComboBoxGroupOptions,
		children: OptionalComponentChildren
	) {
		super('div', options, undefined, _comboBoxGroupDefault.key)
		this.#label = label
		this.#options = options
		this.#children = children
		this.#headingId = `br-combobox-group-${++_nextId}`

		_groupControllers.set(this, {
			setHidden: (hidden) => {
				if (this.#hidden !== hidden) {
					this.#hidden = hidden
					this.#syncHiddenAttribute()
				}
			},
		})

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Resolved group heading text. */
	public get label(): string {
		return this.#label instanceof State ? this.#label.value : this.#label
	}

	#onCreate(ref: HTMLDivElement): void {
		this.#ref = ref
		ref.setAttribute('role', 'group')
		ref.setAttribute('aria-labelledby', this.#headingId)

		const headingEl = new BrElement('div', this.#options?.parts?.heading, [this.#label])
		const heading = headingEl.element()
		heading.setAttribute('id', this.#headingId)
		this.#ref_heading_el = headingEl

		const bodyEl = new BrElement('div', this.#options?.parts?.body)
		const body = bodyEl.element()
		this.#ref_body_el = bodyEl
		this.#ref_body = body

		ref.replaceChildren(heading, body)
		_groupByElement.set(ref, this)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateHTMLStructure()
		)

		this.#syncHiddenAttribute()
		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		const ref = this.#ref
		const headingEl = this.#ref_heading_el
		const bodyEl = this.#ref_body_el
		if (ref) {
			_groupByElement.delete(ref)
		}

		this.#ref = undefined
		this.#ref_heading_el = undefined
		this.#ref_body_el = undefined
		this.#ref_body = undefined

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		headingEl?.remove()
		bodyEl?.remove()

		if (this.#ref_children) {
			this.#ref_children.forEach(v => v.remove())
			this.#ref_children.length = 0
		}

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}

		this.#childSubscribers.clear()
	}

	#syncHiddenAttribute(): void {
		if (!this.#ref) {
			return
		}

		if (this.#hidden) {
			this.#ref.setAttribute('hidden', '')
		}
		else {
			this.#ref.removeAttribute('hidden')
		}
	}

	#updateHTMLStructure(): void {
		if (!this.#ref_body) {
			return
		}

		renderChildren(this.#ref_body, this.#ref_children)
	}

	/** Scoped default provider propagating `BrComboBoxGroupDefaultOptions` to descendant `BrComboBoxGroup` components. */
	static Default: BrDefaultProvider<BrComboBoxGroupDefaultOptions> = _comboBoxGroupDefault.Default
}

/**
 * Custom single-select combobox component built without `<select>`, pairing a
 * `BrInput`-styled trigger button with a `BrPopover` listbox, `BrButton`
 * options (`BrComboBoxItem`) and optional sticky search input scaled to `'small'`
 * or `'medium'`, and WAI-ARIA keyboard navigation.
 */
export class BrComboBox<T extends string = string> extends BrElement<'div'> {
	#ref                   ?: HTMLDivElement
	#ref_trigger           ?: HTMLButtonElement
	#ref_trigger_el        ?: BrElement<'button'>
	#ref_leading_comp      ?: BrElement<'span'>
	#ref_value             ?: HTMLSpanElement
	#ref_value_el          ?: BrElement<'span'>
	#ref_chevron           ?: BrIcon
	#ref_hidden_input      ?: HTMLInputElement
	#ref_hidden_input_comp ?: BrElement<'input'>
	#ref_listbox_comp      ?: BrElement<'div'>
	#ref_listbox           ?: HTMLDivElement
	#ref_empty             ?: HTMLParagraphElement
	#ref_search_input      ?: BrInput
	#popover               ?: BrPopover
	#localeState           ?: State<Locale>
	#options               : BrComboBoxOptions<T>
	#resolvedOptions       ?: BrComboBoxOptions<T>
	#capturedDefaults      ?: DefaultsMap
	#children               : OptionalComponentChildren
	#ref_children           : BrComponent<any>[] = []
	#ref_leading            : BrComponent<any>[] = []
	#subscribers            : (() => void)[] = []
	#childSubscribers       = new Map<number, () => void>()
	#leadingSubscribers     = new Map<number, () => void>()
	#selectedGroup         ?: SlotGroup
	#queryState            ?: State<string | undefined>
	#popoverSizeState      ?: State<InputSize>
	#resizeListener        ?: () => void
	#listboxId              : string
	#currentValue          ?: T
	#pendingValue          ?: T
	#hasPendingValue        = false
	#isOpen                 = false
	#pendingOpen            = false
	#syncingOpenState       = false
	#suppressNextClick      = false
	#activeItem            ?: BrComboBoxItem<T>
	#pendingInitialFocus   ?: _InitialFocusMode
	#pendingTypeAheadChar  ?: string
	#typeAheadBuffer        = ''
	#typeAheadTimer        ?: ReturnType<typeof setTimeout>

	/** Creates a single-select combobox with `BrComboBoxOptions` and option `children`. */
	constructor(options: BrComboBoxOptions<T>, children: OptionalComponentChildren) {
		// Strip `id` so the wrapper `<div>` does not duplicate the trigger `<button>` id attribute
		const { id: _id, ...wrapperOptions } = options
		super('div', wrapperOptions, undefined, _comboBoxDefault.key)
		this.#options = options
		this.#children = children
		this.#listboxId = `br-combobox-listbox-${++_nextId}`

		_comboControllers.set(this, {
			onItemClick: (item, ev) => {
				ev.stopPropagation?.()
				this.#selectItem(item as BrComboBoxItem<T>)
			},
			onItemPointerMove: (item) => {
				if (
					this.#isOpen
					&& !item.disabled
					&& !_itemControllers.get(item)?.isHidden()
					&& this.#activeItem !== item
				) {
					this.#setActiveItem(item as BrComboBoxItem<T>, false)
				}
			},
			onItemUpdate: () => {
				this.#syncSelection()
				this.#updateTriggerDisplay()
				if (this.#isOpen) {
					this.#applyFilter()
				}
				else if (this.#activeItem) {
					this.#setActiveItem(this.#activeItem, false)
				}
			},
		})

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying trigger `<button role="combobox">` element when instantiated. */
	public get trigger(): HTMLButtonElement | undefined {
		return this.#ref_trigger
	}

	/** Embedded `BrPopover` hosting the listbox when instantiated. */
	public get popover(): BrPopover | undefined {
		return this.#popover
	}

	/** Inner `BrInput` search control (`'small'` or `'medium'`) when `searchable` is active and mounted. */
	public get searchInput(): BrInput | undefined {
		return this.#ref_search_input
	}

	/** Currently selected option value, or `undefined` when nothing is selected. */
	public get value(): T | undefined {
		if (this.#ref) {
			return this.#currentValue
		}

		const valOpt = this.#options?.value
		if (valOpt instanceof State) {
			return valOpt.value
		}

		if (this.#hasPendingValue) {
			return this.#pendingValue
		}

		return valOpt
	}

	/** Sets the selected option value programmatically and syncs `options.value`. */
	public set value(next: T | undefined) {
		if (this.#ref) {
			this.#applyValue(next, false)
			return
		}

		if (this.#options?.value instanceof State) {
			;(this.#options.value as State<T | undefined>).set(next)
		}
		else {
			this.#pendingValue = next
			this.#hasPendingValue = true
		}
	}

	/** Currently selected `BrComboBoxItem` matching `.value`, or `undefined`. */
	public get selectedItem(): BrComboBoxItem<T> | undefined {
		const val = this.value
		if (val === undefined) {
			return undefined
		}

		return this.#getItems().find(item => Object.is(item.value, val))
	}

	/** All mounted `BrComboBoxItem` instances in DOM order. */
	public get items(): BrComboBoxItem<T>[] {
		return this.#getItems()
	}

	/** Whether the combobox popover is currently open. */
	public get isOpen(): boolean {
		return this.#isOpen
	}

	/** Whether the combobox control is disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.disabled
		return (raw instanceof State ? raw.value : raw) ?? false
	}

	/** Whether the popover displays the search `BrInput`. */
	public get searchable(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.searchable
		return (raw instanceof State ? raw.value : raw) ?? false
	}

	/** Configured form control `name`. */
	public get name(): string {
		if (this.#ref_hidden_input) {
			return this.#ref_hidden_input.name
		}

		const raw = this.#options?.name
		return (raw instanceof State ? raw.value : raw) ?? ''
	}

	/** Opens the combobox popover if enabled. */
	public open(): void {
		if (this.disabled) {
			return
		}

		if (!this.#ref || !this.#popover) {
			this.#pendingOpen = true
			this.#syncExternalOpenState(true)
			return
		}

		if (this.#isOpen) {
			return
		}

		this.#syncWidth()
		void this.#popover.open()
		if (!this.#isOpen) {
			this.#syncExternalOpenState(true)
		}
	}

	/** Closes the combobox popover if open. */
	public close(): void {
		this.#pendingOpen = false
		if (!this.#popover || !this.#isOpen) {
			this.#syncExternalOpenState(false)
			return
		}

		this.#popover.close()
	}

	/** Toggles the combobox popover open/closed (or forces `force`) and returns open state. */
	public toggle(force?: boolean): boolean {
		const next = force ?? !this.#isOpen
		if (next) {
			if (this.disabled) {
				return this.#isOpen
			}

			this.open()
			return this.#popover?.startMarker?.isConnected ? this.#isOpen : true
		}

		this.close()
		return this.#isOpen
	}

	/** Focuses the search input while open and searchable, otherwise the trigger button. */
	public focus(options?: FocusOptions): void {
		if (this.#isOpen && this.#isSearchActive()) {
			this.#ref_search_input?.focus(options)
			return
		}

		this.#ref_trigger?.focus(options)
	}

	/** Blurs the active combobox control. */
	public blur(): void {
		if (this.#isOpen && this.#isSearchActive()) {
			this.#ref_search_input?.blur()
			return
		}

		this.#ref_trigger?.blur()
	}

	#onCreate(ref: HTMLDivElement): void {
		const capturedDefaults = currentDefaultsMap()
		const opt = _comboBoxDefault.resolve(this.#options)
		this.#capturedDefaults = capturedDefaults
		this.#resolvedOptions = opt
		this.#localeState = resolveLocaleState(ref)
		this.#ref = ref
		ref.classList.add(BrComboBox.Classes.ComboBox)

		const triggerEl = new BrElement('button', opt?.parts?.trigger)
		const trigger = triggerEl.element()
		trigger.setAttribute('type', 'button')
		trigger.type = 'button'
		trigger.setAttribute('role', 'combobox')
		trigger.setAttribute('aria-haspopup', 'listbox')
		trigger.setAttribute('aria-expanded', 'false')
		trigger.setAttribute('aria-controls', this.#listboxId)
		this.#ref_trigger_el = triggerEl
		this.#ref_trigger = trigger

		const valueComp = new BrElement('span', opt?.parts?.value)
		const valueEl = valueComp.element()
		this.#ref_value_el = valueComp
		this.#ref_value = valueEl

		const chevron = new BrIcon(ArrowKeyboardDown)
		const chevronEl = withoutDefaults(() => chevron.element())
		chevronEl.setAttribute('aria-hidden', 'true')
		this.#ref_chevron = chevron

		trigger.replaceChildren(valueEl, chevronEl)

		const queryState: State<string | undefined> = opt?.searchQuery instanceof State
			? (opt.searchQuery as State<string | undefined>)
			: new State<string | undefined>(opt?.searchQuery ?? '')
		this.#queryState = queryState
		this.#popoverSizeState = new State<InputSize>(this.#resolvePopoverSize())

		const querySb = queryState.subscribe(() => {
			if (this.#isOpen) {
				this.#applyFilter()
			}
		})
		this.#subscribers.push(querySb)

		const searchableWhen: StateData<boolean> = opt?.searchable instanceof State
			? State.computed(() => Boolean((opt.searchable as State<boolean | undefined>).value))
			: Boolean(opt?.searchable)

		const searchBranch = new BrIf(searchableWhen, {}, () => [this.#buildSearchHeader()])

		const listboxComp = new BrElement('div', opt?.parts?.listbox)
		this.#ref_listbox_comp = listboxComp
		listboxComp.onCreate((listboxEl) => {
			this.#ref_listbox = listboxEl
			listboxEl.setAttribute('id', this.#listboxId)
			listboxEl.setAttribute('role', 'listbox')
			_listboxByElement.set(listboxEl, this)
		})
		listboxComp.onRemove((listboxEl) => {
			_listboxByElement.delete(listboxEl)
			this.#ref_listbox = undefined
		})
		const listboxEl = withoutDefaults(() => listboxComp.element())
		const listboxSlot = new BrComponent(() => listboxEl)

		const emptyTextOpt = opt?.emptyText
		const emptyText = State.computed(() => {
			const explicit = emptyTextOpt instanceof State
				? (emptyTextOpt as State<string | undefined>).value
				: emptyTextOpt
			return explicit ?? this.#localeState?.value.comboBox.emptyText ?? DEFAULT_EMPTY_TEXT
		})
		const emptyComp = new BrElement('p', opt?.parts?.empty, [emptyText])
		emptyComp.onCreate((emptyEl) => {
			this.#ref_empty = emptyEl
			emptyEl.setAttribute('role', 'status')
			emptyEl.setAttribute('aria-live', 'polite')
		})
		emptyComp.onRemove(() => {
			this.#ref_empty = undefined
		})

		const positionOpt = opt?.position instanceof State
			? State.computed(() => {
				const raw = (opt.position as State<BrPopoverPosition | undefined>).value
				return isValidEnumValue(raw, BrPopover.Position)
					? raw
					: DEFAULT_POPOVER_POSITION
			})
			: (isValidEnumValue(opt?.position, BrPopover.Position)
				? opt.position
				: DEFAULT_POPOVER_POSITION)

		const gapOpt = opt?.gap instanceof State
			? State.computed(() => {
				const raw = (opt.gap as State<number | undefined>).value
				return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0
					? raw
					: DEFAULT_POPOVER_GAP
			})
			: (typeof opt?.gap === 'number' && Number.isFinite(opt.gap) && opt.gap >= 0
				? opt.gap
				: DEFAULT_POPOVER_GAP)

		const onBeforeToggle = (ev: Event) => {
			const toggleEv = ev as ToggleEvent
			if (toggleEv.newState !== 'open') {
				return
			}

			if (this.disabled) {
				ev.preventDefault?.()
				return
			}

			this.#syncWidth()
		}

		const onToggle = (ev: Event) => {
			if (!this.#ref) {
				return
			}

			const toggleEv = ev as ToggleEvent
			if (toggleEv.newState === 'open') {
				if (this.disabled) {
					this.#popover?.close()
					return
				}

				this.#onPopoverOpen()
			}
			else {
				this.#onPopoverClose()
			}
		}

		const popover = new BrPopover({
			mode: BrPopover.Mode.Auto,
			anchor: trigger,
			position: positionOpt,
			gap: gapOpt,
			events: {
				beforetoggle: onBeforeToggle,
				toggle: onToggle,
			},
		}, [searchBranch, listboxSlot, emptyComp])
		this.#popover = popover

		manageSlot(
			opt?.leading,
			this.#ref_leading,
			this.#subscribers,
			this.#leadingSubscribers,
			() => this.#updateTriggerLeading()
		)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateListbox()
		)
		withDefaultsMap(capturedDefaults, () => this.#updateListbox())

		const popoverNodes = withoutDefaults(() => popover.nodes())

		ref.replaceChildren(trigger, ...popoverNodes)

		const attrStates = [
			opt?.id,
			opt?.name,
			opt?.variant,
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
				const sb = prop.subscribe(() => {
					this.#updateAttributes()
					this.#updateHiddenInput()
					if (this.disabled && this.#isOpen) {
						this.close()
					}
				})
				this.#subscribers.push(sb)
			}
		}

		if (opt?.placeholder instanceof State) {
			const sb = opt.placeholder.subscribe(() => this.#updateTriggerDisplay())
			this.#subscribers.push(sb)
		}

		if (opt?.value instanceof State) {
			const sb = opt.value.subscribe((v) => this.#applyValue(v, false))
			this.#subscribers.push(sb)
		}

		if (opt?.open instanceof State) {
			const sb = opt.open.subscribe((v) => {
				if (this.#syncingOpenState) {
					return
				}

				if (v) {
					this.open()
				}
				else {
					this.close()
				}
			})
			this.#subscribers.push(sb)
		}

		if (opt?.searchable instanceof State) {
			const sb = opt.searchable.subscribe((next) => {
				if (!next) {
					this.#queryState?.set('')
					this.#applyFilter()
				}

				if (this.#isOpen) {
					if (next) {
						this.#focusSearchInput()
					}
					else {
						this.#ref_trigger?.focus()
					}

					this.#setActiveItem(this.#activeItem, false)
				}
			})
			this.#subscribers.push(sb)
		}

		const onTriggerPointerDown = (ev: Event) => {
			const mouseEv = ev as MouseEvent
			if (typeof mouseEv.button === 'number' && mouseEv.button !== 0) {
				return
			}

			// Record open state before native popover auto light-dismiss fires on pointerdown
			this.#suppressNextClick = this.#isOpen
		}

		const onTriggerClick = (ev: Event) => {
			if (this.disabled) {
				this.#suppressNextClick = false
				return
			}

			const mouseEv = ev as MouseEvent
			if (this.#suppressNextClick && mouseEv.detail !== 0) {
				this.#suppressNextClick = false
				this.close()
				return
			}

			this.#suppressNextClick = false
			this.toggle()
		}

		const onTriggerKeyDown = (ev: Event) => this.#onTriggerKeyDown(ev)

		trigger.addEventListener('pointerdown', onTriggerPointerDown)
		trigger.addEventListener('click', onTriggerClick)
		trigger.addEventListener('keydown', onTriggerKeyDown)
		this.#subscribers.push(() => trigger.removeEventListener('pointerdown', onTriggerPointerDown))
		this.#subscribers.push(() => trigger.removeEventListener('click', onTriggerClick))
		this.#subscribers.push(() => trigger.removeEventListener('keydown', onTriggerKeyDown))

		const valOpt = opt?.value
		this.#currentValue = valOpt instanceof State
			? valOpt.value
			: (this.#hasPendingValue ? this.#pendingValue : valOpt)

		this.#updateAttributes()
		this.#updateTriggerLeading()
		this.#syncItems()
		this.#syncSelection()
		this.#updateHiddenInput()
		this.#updateTriggerDisplay()
		this.#applyFilter()

		if (this.#ref_listbox) {
			this.#subscribers.push(
				onChildrenChange(this.#ref_listbox, () => this.#onListboxMutation(), {
					subtree: true,
				})
			)
		}

		const openOpt = opt?.open
		const initialOpen = ((openOpt instanceof State ? openOpt.value : openOpt) ?? false)
			|| this.#pendingOpen
		if (initialOpen && !this.disabled) {
			this.open()
		}
	}

	#onRemove(): void {
		const popover = this.#popover
		const chevron = this.#ref_chevron
		const triggerEl = this.#ref_trigger_el
		const valueEl = this.#ref_value_el
		const leadingComp = this.#ref_leading_comp
		const hiddenInputComp = this.#ref_hidden_input_comp
		const listboxComp = this.#ref_listbox_comp

		this.#clearTypeAhead()
		this.#detachResizeListener()

		if (this.#selectedGroup) {
			unmountSlotGroup(this.#selectedGroup)
			this.#selectedGroup = undefined
		}

		// Detach listeners before removing children so teardown leaves external States untouched
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		this.#isOpen = false
		this.#pendingOpen = false
		this.#suppressNextClick = false
		this.#activeItem = undefined
		this.#pendingInitialFocus = undefined
		this.#pendingTypeAheadChar = undefined
		this.#hasPendingValue = false
		this.#pendingValue = undefined
		this.#currentValue = undefined
		this.#queryState = undefined
		this.#popoverSizeState = undefined

		this.#popover = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#capturedDefaults = undefined
		this.#ref_trigger = undefined
		this.#ref_trigger_el = undefined
		this.#ref_leading_comp = undefined
		this.#ref_value = undefined
		this.#ref_value_el = undefined
		this.#ref_chevron = undefined
		this.#ref_hidden_input = undefined
		this.#ref_hidden_input_comp = undefined
		this.#ref_listbox_comp = undefined
		this.#ref_listbox = undefined
		this.#ref_empty = undefined
		this.#ref_search_input = undefined

		popover?.remove()
		chevron?.remove()
		triggerEl?.remove()
		valueEl?.remove()
		leadingComp?.remove()
		hiddenInputComp?.remove()
		listboxComp?.remove()

		this.#ref_leading.forEach(v => v.remove())
		this.#ref_leading.length = 0
		for (const fn of this.#leadingSubscribers.values()) {
			fn()
		}
		this.#leadingSubscribers.clear()

		this.#ref_children.forEach(v => v.remove())
		this.#ref_children.length = 0
		for (const fn of this.#childSubscribers.values()) {
			fn()
		}
		this.#childSubscribers.clear()
	}

	#buildSearchHeader(): BrComponent<HTMLDivElement> {
		const opt = this.#resolvedOptions ?? this.#options
		const queryState = this.#queryState!
		const searchPlaceholder = State.computed(() => {
			const explicit = opt?.searchPlaceholder instanceof State
				? (opt.searchPlaceholder as State<string | undefined>).value
				: opt?.searchPlaceholder
			return explicit
				?? this.#localeState?.value.comboBox.searchPlaceholder
				?? DEFAULT_SEARCH_PLACEHOLDER
		})

		const searchInput = new BrInput({
			value: queryState,
			type: BrInput.Type.Text,
			inputMode: BrInput.InputMode.Search,
			size: this.#popoverSizeState,
			variant: BrInput.Variant.Tonal,
			placeholder: searchPlaceholder,
			autocomplete: 'off',
			spellcheck: false,
			ariaLabel: 'Search options',
			leading: new BrIcon(Search),
			trailing: State.computed<BrComponent<any> | undefined>(() => (
				(queryState.value ?? '') !== ''
					? new BrButton({
						variant: [BrButton.Variant.Icon],
						size: BrButton.Size.Small,
						onCreate: (btn) => {
							btn.setAttribute('aria-label', 'Clear search')
							btn.setAttribute('tabindex', '-1')
						},
						events: {
							mousedown: (ev) => ev.preventDefault(),
							click: () => {
								queryState.set('')
								searchInput.focus()
							},
						},
					}, [new BrIcon(Close)])
					: undefined
			)),
			inputEvents: {
				keydown: (ev) => this.#onSearchKeyDown(ev),
			},
		})

		return new BrComponent(() => document.createElement('div'), {
			onCreate: (headerEl) => {
				const wrapper = searchInput.element()
				const inner = searchInput.input
				if (inner) {
					inner.setAttribute('role', 'combobox')
					inner.setAttribute('aria-autocomplete', 'list')
					inner.setAttribute('aria-expanded', 'true')
					inner.setAttribute('aria-controls', this.#listboxId)
				}

				headerEl.replaceChildren(wrapper)
				this.#ref_search_input = searchInput
			},
			onRemove: () => {
				if (this.#ref_search_input === searchInput) {
					this.#ref_search_input = undefined
				}

				searchInput.remove()
			},
		})
	}

	#getItems(): BrComboBoxItem<T>[] {
		if (!this.#ref_listbox) {
			return []
		}

		const items = _collectItems(this.#ref_listbox) as BrComboBoxItem<T>[]
		for (const item of items) {
			_itemOwner.set(item, this)
		}

		return items
	}

	#getGroups(): BrComboBoxGroup[] {
		if (!this.#ref_listbox) {
			return []
		}

		return _collectGroups(this.#ref_listbox)
	}

	#resolveSize(): BrComboBoxSize {
		const opt = this.#resolvedOptions ?? this.#options
		const sizeOpt = opt?.size
		const rawSize = sizeOpt instanceof State ? sizeOpt.value : sizeOpt
		return isValidEnumValue(rawSize, InputSize)
			? rawSize
			: InputSize.Medium
	}

	#resolvePopoverSize(): InputSize {
		return this.#resolveSize() === InputSize.Small
			? InputSize.Small
			: InputSize.Medium
	}

	#syncItems(): BrComboBoxItem<T>[] {
		const items = this.#getItems()
		const popoverSize = this.#resolvePopoverSize()
		for (const item of items) {
			_itemControllers.get(item)?.setSize(popoverSize)
		}

		return items
	}

	#getVisibleEnabledItems(): BrComboBoxItem<T>[] {
		return this.#getItems().filter(
			item => !item.disabled && !_itemControllers.get(item)?.isHidden()
		)
	}

	#isSearchActive(): boolean {
		return this.searchable && this.#ref_search_input !== undefined
	}

	#syncExternalOpenState(nextOpen: boolean): void {
		if (this.#options?.open instanceof State && !this.#syncingOpenState) {
			this.#syncingOpenState = true
			try {
				this.#options.open.set(nextOpen)
			}
			finally {
				this.#syncingOpenState = false
			}
		}
	}

	#syncWidth(): void {
		if (!this.#ref || !this.#ref_trigger) {
			return
		}

		const width = this.#ref_trigger.getBoundingClientRect().width
		if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
			this.#ref.style.setProperty(BrComboBox.CSSVars.Width, `${width}px`)
		}
		else {
			this.#ref.style.removeProperty(BrComboBox.CSSVars.Width)
		}
	}

	#attachResizeListener(): void {
		if (this.#resizeListener || typeof window === 'undefined') {
			return
		}

		if (typeof window.addEventListener !== 'function') {
			return
		}

		const onResize = () => this.#syncWidth()
		this.#resizeListener = onResize
		window.addEventListener('resize', onResize, { passive: true })
	}

	#detachResizeListener(): void {
		if (!this.#resizeListener || typeof window === 'undefined') {
			return
		}

		if (typeof window.removeEventListener === 'function') {
			window.removeEventListener('resize', this.#resizeListener)
		}

		this.#resizeListener = undefined
	}

	#updateAttributes(): void {
		const ref = this.#ref
		const trigger = this.#ref_trigger
		if (!ref || !trigger) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		const variantOpt = opt?.variant
		const rawVariant = variantOpt instanceof State ? variantOpt.value : variantOpt
		const variant = isValidEnumValue(rawVariant, InputVariant)
			? rawVariant
			: InputVariant.Outlined
		ref.setAttribute(BrComboBox.Attributes.Variant, variant)

		const size = this.#resolveSize()
		ref.setAttribute(BrComboBox.Attributes.Size, size)

		const popoverSize = size === InputSize.Small
			? InputSize.Small
			: InputSize.Medium
		if (this.#popoverSizeState && this.#popoverSizeState.value !== popoverSize) {
			this.#popoverSizeState.set(popoverSize)
		}

		this.#syncItems()

		trigger.disabled = this.disabled

		if (opt?.required !== undefined) {
			const reqOpt = opt.required
			const isRequired = (reqOpt instanceof State ? reqOpt.value : reqOpt) ?? false
			if (isRequired) {
				trigger.setAttribute('aria-required', 'true')
			}
			else {
				trigger.removeAttribute('aria-required')
			}
		}

		if (opt?.ariaInvalid !== undefined) {
			const invalidOpt = opt.ariaInvalid
			const isInvalid = (invalidOpt instanceof State ? invalidOpt.value : invalidOpt) ?? false
			if (isInvalid) {
				trigger.setAttribute('aria-invalid', 'true')
			}
			else {
				trigger.removeAttribute('aria-invalid')
			}
		}

		const strAttrs: [string, OptionalStateData<string> | undefined][] = [
			['id', opt?.id],
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [attrName, attr] of strAttrs) {
			if (attr === undefined) {
				continue
			}

			const value = (attr instanceof State ? attr.value : attr) ?? ''
			if (value === '') {
				trigger.removeAttribute(attrName)
			}
			else {
				trigger.setAttribute(attrName, value)
			}
		}
	}

	#updateTriggerLeading(): void {
		const trigger = this.#ref_trigger
		const valueEl = this.#ref_value
		if (!trigger || !valueEl) {
			return
		}

		if (this.#ref_leading.length === 0) {
			this.#ref_leading_comp?.remove()
			this.#ref_leading_comp = undefined
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const comp = this.#ref_leading_comp ?? new BrElement('span', opt?.parts?.leading)
		const slotEl = comp.element()
		renderChildren(slotEl, this.#ref_leading)
		if (slotEl.parentNode !== trigger || slotEl.nextSibling !== valueEl) {
			trigger.insertBefore(slotEl, valueEl)
		}

		this.#ref_leading_comp = comp
	}

	#updateHiddenInput(): void {
		if (!this.#ref || !this.#ref_trigger) {
			return
		}

		const rawName = this.#options?.name
		const name = (rawName instanceof State ? rawName.value : rawName) ?? ''
		if (name === '') {
			this.#ref_hidden_input_comp?.remove()
			this.#ref_hidden_input_comp = undefined
			this.#ref_hidden_input = undefined
			return
		}

		let hidden = this.#ref_hidden_input
		if (!hidden) {
			const opt = this.#resolvedOptions ?? this.#options
			const hiddenComp = new BrElement('input', opt?.parts?.hiddenInput)
			hidden = hiddenComp.element()
			hidden.setAttribute('type', 'hidden')
			hidden.type = 'hidden'
			this.#ref.insertBefore(hidden, this.#popover?.startMarker ?? null)
			this.#ref_hidden_input_comp = hiddenComp
			this.#ref_hidden_input = hidden
		}

		hidden.setAttribute('name', name)
		hidden.name = name
		hidden.disabled = this.disabled

		const val = this.#currentValue ?? ''
		hidden.setAttribute('value', val)
		hidden.value = val
	}

	#syncSelection(): void {
		const currentVal = this.#currentValue
		const items = this.#syncItems()
		for (const item of items) {
			const isSelected = currentVal !== undefined && Object.is(item.value, currentVal)
			_itemControllers.get(item)?.setSelected(isSelected)
		}
	}

	#syncSelectedNodes(): void {
		if (!this.#ref_value || !this.#selectedGroup) {
			return
		}

		this.#ref_value.replaceChildren(...collectSlotNodes(this.#selectedGroup))
	}

	#updateTriggerDisplay(): void {
		const valueEl = this.#ref_value
		if (!valueEl) {
			return
		}

		if (this.#selectedGroup) {
			unmountSlotGroup(this.#selectedGroup)
			this.#selectedGroup = undefined
		}

		const currentVal = this.#currentValue
		const selected = this.selectedItem

		if (selected && this.#options?.renderSelected) {
			valueEl.removeAttribute(BrComboBox.Attributes.Placeholder)
			const defaults = this.#capturedDefaults ?? currentDefaultsMap()
			this.#selectedGroup = withDefaultsMap(defaults, () => (
				mountSlotGroup(
					this.#options!.renderSelected!(selected),
					() => this.#syncSelectedNodes()
				)
			))
			withDefaultsMap(defaults, () => this.#syncSelectedNodes())
			return
		}

		if (selected) {
			valueEl.removeAttribute(BrComboBox.Attributes.Placeholder)
			valueEl.textContent = selected.label || selected.value
			return
		}

		if (currentVal !== undefined && currentVal !== '') {
			valueEl.removeAttribute(BrComboBox.Attributes.Placeholder)
			valueEl.textContent = currentVal
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const phOpt = opt?.placeholder
		const placeholder = (phOpt instanceof State ? phOpt.value : phOpt) ?? ''
		valueEl.setAttribute(BrComboBox.Attributes.Placeholder, '')
		valueEl.textContent = placeholder
	}

	#updateListbox(): void {
		if (!this.#ref_listbox) {
			return
		}

		renderChildren(this.#ref_listbox, this.#ref_children)
		this.#onListboxMutation()
	}

	#onListboxMutation(): void {
		this.#syncItems()
		this.#syncSelection()
		this.#updateTriggerDisplay()
		this.#applyFilter()
	}

	#applyValue(next: T | undefined, emitChange: boolean): void {
		const changed = !Object.is(this.#currentValue, next)
		this.#currentValue = next

		if (this.#options?.value instanceof State) {
			;(this.#options.value as State<T | undefined>).set(next)
		}

		this.#syncSelection()
		this.#updateTriggerDisplay()
		this.#updateHiddenInput()

		if (emitChange && changed) {
			this.#options?.onChange?.(next, this.selectedItem)
			if (this.#ref_trigger) {
				_dispatchChange(this.#ref_trigger)
			}
		}
	}

	#selectItem(item: BrComboBoxItem<T>): void {
		if (item.disabled) {
			return
		}

		this.#applyValue(item.value, true)
		this.close()
		this.#ref_trigger?.focus()
	}

	#setActiveItem(item: BrComboBoxItem<T> | undefined, scroll = true): void {
		if (this.#activeItem && this.#activeItem !== item) {
			_itemControllers.get(this.#activeItem)?.setActive(false)
		}

		this.#activeItem = item
		const searchInner = this.#isSearchActive() ? this.#ref_search_input?.input : undefined

		if (item) {
			_itemControllers.get(item)?.setActive(true)
			const activeId = item.itemId
			if (searchInner) {
				searchInner.setAttribute('aria-activedescendant', activeId)
				this.#ref_trigger?.removeAttribute('aria-activedescendant')
			}
			else {
				this.#ref_trigger?.setAttribute('aria-activedescendant', activeId)
			}

			if (scroll) {
				item.element().scrollIntoView?.({ block: 'nearest' })
			}
		}
		else {
			this.#ref_trigger?.removeAttribute('aria-activedescendant')
			searchInner?.removeAttribute('aria-activedescendant')
		}
	}

	#pickInitialActiveItem(mode: _InitialFocusMode): void {
		const visibleEnabled = this.#getVisibleEnabledItems()
		if (visibleEnabled.length === 0) {
			this.#setActiveItem(undefined, false)
			return
		}

		if (mode === 'first') {
			this.#setActiveItem(visibleEnabled[0])
			return
		}

		if (mode === 'last') {
			this.#setActiveItem(visibleEnabled[visibleEnabled.length - 1])
			return
		}

		const selected = this.selectedItem
		if (selected && visibleEnabled.includes(selected)) {
			this.#setActiveItem(selected)
			return
		}

		const fallback = mode === 'selected-or-last'
			? visibleEnabled[visibleEnabled.length - 1]
			: visibleEnabled[0]
		this.#setActiveItem(fallback)
	}

	#moveActive(direction: _MoveDirection): void {
		const items = this.#getVisibleEnabledItems()
		if (items.length === 0) {
			this.#setActiveItem(undefined, false)
			return
		}

		const idx = this.#activeItem ? items.indexOf(this.#activeItem) : -1
		let nextIdx = 0

		switch (direction) {
		case 'next':
			nextIdx = idx === -1 ? 0 : (idx + 1) % items.length
			break
		case 'prev':
			nextIdx = idx === -1 ? items.length - 1 : (idx - 1 + items.length) % items.length
			break
		case 'first':
			nextIdx = 0
			break
		case 'last':
			nextIdx = items.length - 1
			break
		case 'page-down':
			nextIdx = Math.min(items.length - 1, (idx === -1 ? 0 : idx) + PAGE_JUMP_SIZE)
			break
		case 'page-up':
			nextIdx = Math.max(0, (idx === -1 ? items.length - 1 : idx) - PAGE_JUMP_SIZE)
			break
		}

		this.#setActiveItem(items[nextIdx])
	}

	#clearTypeAhead(): void {
		this.#typeAheadBuffer = ''
		if (this.#typeAheadTimer !== undefined) {
			clearTimeout(this.#typeAheadTimer)
			this.#typeAheadTimer = undefined
		}
	}

	#handleTypeAhead(char: string): void {
		const items = this.#getVisibleEnabledItems()
		if (items.length === 0) {
			return
		}

		if (this.#typeAheadTimer !== undefined) {
			clearTimeout(this.#typeAheadTimer)
		}

		this.#typeAheadTimer = setTimeout(() => {
			this.#typeAheadBuffer = ''
			this.#typeAheadTimer = undefined
		}, TYPE_AHEAD_TIMEOUT_MS)

		this.#typeAheadBuffer += char.toLowerCase()
		const prefix = this.#typeAheadBuffer
		const firstChar = prefix[0]!
		const allSameChar = prefix.length > 1
			&& Array.from(prefix).every(ch => ch === firstChar)
		const query = allSameChar ? firstChar : prefix
		const currentIdx = this.#activeItem ? items.indexOf(this.#activeItem) : -1
		const startIdx = (prefix.length === 1 || allSameChar)
			? (currentIdx + 1) % items.length
			: Math.max(0, currentIdx)

		for (let offset = 0; offset < items.length; offset++) {
			const candidate = items[(startIdx + offset) % items.length]!
			const text = (candidate.label || candidate.value).trim().toLowerCase()
			if (text.startsWith(query)) {
				this.#setActiveItem(candidate)
				return
			}
		}
	}

	#matchesFilter(item: BrComboBoxItem<T>, rawQuery: string, normalized: string): boolean {
		if (this.#options?.filter) {
			return this.#options.filter(item, rawQuery)
		}

		if (normalized === '') {
			return true
		}

		const contentText = _itemControllers.get(item)?.getContentText() ?? ''
		const candidates = [item.label, contentText, item.value, ...item.keywords]
		return candidates.some(text => text.toLowerCase().includes(normalized))
	}

	#applyFilter(): void {
		const rawQuery = this.#queryState?.value ?? ''
		const normalized = rawQuery.trim().toLowerCase()
		const items = this.#syncItems()
		let visibleCount = 0

		for (const item of items) {
			const matches = this.#matchesFilter(item, rawQuery, normalized)
			_itemControllers.get(item)?.setHidden(!matches)
			if (matches) {
				visibleCount++
			}
		}

		const hasFilter = normalized !== ''
		for (const group of this.#getGroups()) {
			const groupItems = _collectItems(group.element())
			const hasVisible = groupItems.some(item => !_itemControllers.get(item)?.isHidden())
			const hideGroup = hasFilter ? !hasVisible : (groupItems.length > 0 && !hasVisible)
			_groupControllers.get(group)?.setHidden(hideGroup)
		}

		if (this.#ref_empty) {
			if (visibleCount === 0) {
				this.#ref_empty.removeAttribute('hidden')
			}
			else {
				this.#ref_empty.setAttribute('hidden', '')
			}
		}

		if (this.#isOpen) {
			const visibleEnabled = this.#getVisibleEnabledItems()
			if (!this.#activeItem || !visibleEnabled.includes(this.#activeItem)) {
				this.#setActiveItem(visibleEnabled[0], false)
			}

			this.#popover?.reposition()
		}
	}

	#focusSearchInput(): void {
		const inner = this.#ref_search_input?.input
		if (!inner) {
			return
		}

		inner.focus()
		if (typeof inner.setSelectionRange === 'function') {
			const len = inner.value.length
			inner.setSelectionRange(len, len)
		}
	}

	#onPopoverOpen(): void {
		this.#isOpen = true
		this.#ref_trigger?.setAttribute('aria-expanded', 'true')
		this.#syncWidth()
		this.#syncItems()
		this.#syncSelection()
		this.#updateTriggerDisplay()
		this.#applyFilter()

		if (this.#pendingTypeAheadChar !== undefined) {
			const ch = this.#pendingTypeAheadChar
			this.#pendingTypeAheadChar = undefined
			this.#handleTypeAhead(ch)
			if (!this.#activeItem) {
				this.#pickInitialActiveItem('selected-or-first')
			}
		}
		else {
			const mode = this.#pendingInitialFocus ?? 'selected-or-first'
			this.#pendingInitialFocus = undefined
			this.#pickInitialActiveItem(mode)
		}

		this.#attachResizeListener()

		if (this.#isSearchActive()) {
			this.#focusSearchInput()
		}

		this.#syncExternalOpenState(true)
	}

	#onPopoverClose(): void {
		this.#isOpen = false
		this.#pendingInitialFocus = undefined
		this.#pendingTypeAheadChar = undefined
		this.#ref_trigger?.setAttribute('aria-expanded', 'false')
		this.#setActiveItem(undefined, false)
		this.#clearTypeAhead()
		this.#detachResizeListener()

		if (this.#queryState && (this.#queryState.value ?? '') !== '') {
			this.#queryState.set('')
		}

		this.#applyFilter()
		this.#syncExternalOpenState(false)
	}

	#onTriggerKeyDown(ev: Event): void {
		const keyEv = ev as KeyboardEvent
		this.#suppressNextClick = false
		if (this.disabled) {
			return
		}

		if (!this.#isOpen) {
			switch (keyEv.key) {
			case 'ArrowDown':
			case 'Enter':
			case ' ':
				keyEv.preventDefault()
				this.#pendingInitialFocus = 'selected-or-first'
				this.open()
				return
			case 'ArrowUp':
				keyEv.preventDefault()
				this.#pendingInitialFocus = 'selected-or-last'
				this.open()
				return
			case 'Home':
				keyEv.preventDefault()
				this.#pendingInitialFocus = 'first'
				this.open()
				return
			case 'End':
				keyEv.preventDefault()
				this.#pendingInitialFocus = 'last'
				this.open()
				return
			}

			if (_isPrintableKey(keyEv) && keyEv.key !== ' ') {
				keyEv.preventDefault()
				if (this.searchable) {
					this.#queryState?.set(keyEv.key)
					this.#pendingInitialFocus = 'first'
					this.open()
				}
				else {
					this.#pendingTypeAheadChar = keyEv.key
					this.open()
				}
			}

			return
		}

		if (keyEv.altKey && keyEv.key === 'ArrowUp') {
			keyEv.preventDefault()
			if (this.#activeItem) {
				this.#selectItem(this.#activeItem)
			}
			else {
				this.close()
				this.#ref_trigger?.focus()
			}

			return
		}

		switch (keyEv.key) {
		case 'ArrowDown':
			keyEv.preventDefault()
			this.#moveActive('next')
			return
		case 'ArrowUp':
			keyEv.preventDefault()
			this.#moveActive('prev')
			return
		case 'PageDown':
			keyEv.preventDefault()
			this.#moveActive('page-down')
			return
		case 'PageUp':
			keyEv.preventDefault()
			this.#moveActive('page-up')
			return
		case 'Home':
			keyEv.preventDefault()
			this.#moveActive('first')
			return
		case 'End':
			keyEv.preventDefault()
			this.#moveActive('last')
			return
		case 'Enter':
			keyEv.preventDefault()
			if (this.#activeItem) {
				this.#selectItem(this.#activeItem)
			}
			else {
				this.close()
			}

			return
		case ' ':
			keyEv.preventDefault()
			if (this.#typeAheadBuffer !== '') {
				this.#handleTypeAhead(' ')
			}
			else if (this.#activeItem) {
				this.#selectItem(this.#activeItem)
			}

			return
		case 'Escape':
			keyEv.preventDefault()
			keyEv.stopPropagation?.()
			this.close()
			this.#ref_trigger?.focus()
			return
		case 'Tab':
			this.close()
			return
		}

		if (_isPrintableKey(keyEv)) {
			keyEv.preventDefault()
			if (this.searchable && this.#ref_search_input) {
				const next = (this.#queryState?.value ?? '') + keyEv.key
				this.#queryState?.set(next)
				this.#focusSearchInput()
			}
			else {
				this.#handleTypeAhead(keyEv.key)
			}
		}
	}

	#onSearchKeyDown(ev: Event): void {
		const keyEv = ev as KeyboardEvent
		if (this.disabled || !this.#isOpen) {
			return
		}

		if (keyEv.altKey && keyEv.key === 'ArrowUp') {
			keyEv.preventDefault()
			if (this.#activeItem) {
				this.#selectItem(this.#activeItem)
			}
			else {
				this.close()
				this.#ref_trigger?.focus()
			}

			return
		}

		switch (keyEv.key) {
		case 'ArrowDown':
			keyEv.preventDefault()
			this.#moveActive('next')
			return
		case 'ArrowUp':
			keyEv.preventDefault()
			this.#moveActive('prev')
			return
		case 'PageDown':
			keyEv.preventDefault()
			this.#moveActive('page-down')
			return
		case 'PageUp':
			keyEv.preventDefault()
			this.#moveActive('page-up')
			return
		case 'Home':
			if ((this.#queryState?.value ?? '') === '') {
				keyEv.preventDefault()
				this.#moveActive('first')
			}

			return
		case 'End':
			if ((this.#queryState?.value ?? '') === '') {
				keyEv.preventDefault()
				this.#moveActive('last')
			}

			return
		case 'Enter':
			keyEv.preventDefault()
			if (this.#activeItem) {
				this.#selectItem(this.#activeItem)
			}

			return
		case 'Escape':
			keyEv.preventDefault()
			keyEv.stopPropagation?.()
			this.close()
			this.#ref_trigger?.focus()
			return
		case 'Tab':
			this.#ref_trigger?.focus()
			this.close()
			return
		}
	}

	/** Scoped default provider propagating `BrComboBoxDefaultOptions` to descendant `BrComboBox` components. */
	static Default: BrDefaultProvider<BrComboBoxDefaultOptions> = _comboBoxDefault.Default

	/** Attribute names managed by `BrComboBox`. */
	static Attributes = {
		Variant    : 'br:variant',
		Size       : 'br:size',
		Placeholder: 'br:placeholder',
	} as const

	/** CSS class names applied by `BrComboBox`. */
	static Classes = {
		ComboBox: 'br:combobox',
	} as const

	/** CSS custom properties managed by `BrComboBox`. */
	static CSSVars = {
		Width: '--br-combobox-width',
	} as const

	/** Available visual container variants. */
	static Variant: typeof InputVariant = InputVariant

	/** Available combobox trigger size presets. */
	static Size: typeof InputSize = InputSize
}
