import type { OptionalStateData, StateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type {
	BrPopoverOpenOptions,
	BrPopoverOptions,
	BrPopoverPosition,
} from "../popover/popover.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { Check, ChevronRight } from "../../enums/icons.enum.ts"
import {
	currentDefaultsMap,
	withDefaultsMap,
	withoutDefaults,
	type DefaultsMap,
} from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrPopover } from "../popover/popover.ts"
import { manageSlot } from "../_input.ts"
import { isEditableTarget, isRtlElement, manageChildren, renderChildren } from "../_utils.ts"
import './menu.css.ts'

/** Size preset for `BrMenu`. */
export type BrMenuSize = (typeof BrMenu.Size)[keyof typeof BrMenu.Size]

/** Single child or child list accepted by menu item `leading` and `trailing` slots. */
export type BrMenuSlot = InputSlot

/** Options for `BrMenu.open()`, specifying lazy mount container and placement overrides. */
export type BrMenuOpenOptions = BrPopoverOpenOptions

/** Configuration options for `BrMenu`, extending `BrPopoverOptions` without `role`. */
export type BrMenuOptions = Omit<BrPopoverOptions, 'role'> & {
	size         ?: OptionalStateData<BrMenuSize>
	closeOnSelect?: OptionalStateData<boolean>
	onClose      ?: () => unknown
}

/** Scoped default options inherited by descendant `BrMenu` instances via `BrMenu.Default`. */
export type BrMenuDefaultOptions = Pick<
	BrMenuOptions,
	| 'style'
	| 'mode'
	| 'position'
	| 'gap'
	| 'padding'
	| 'margin'
	| 'matchAnchorWidth'
	| 'size'
	| 'closeOnSelect'
>

/** Internal descendant element options accepted by `BrMenuItemOptions.parts`. */
export type BrMenuItemParts = {
	leading ?: BrElementOptions<'span'>
	content ?: BrElementOptions<'span'>
	trailing?: BrElementOptions<'span'>
}

/** Configuration options for `BrMenuItem`. */
export type BrMenuItemOptions = BrElementOptions<'button' | 'a'> & {
	leading      ?: BrMenuSlot
	trailing     ?: BrMenuSlot
	disabled     ?: OptionalStateData<boolean>
	closeOnSelect?: OptionalStateData<boolean>
	destructive  ?: OptionalStateData<boolean>
	indent       ?: OptionalStateData<boolean>
	href         ?: OptionalStateData<string>
	target       ?: OptionalStateData<string>
	rel          ?: OptionalStateData<string>
	download     ?: OptionalStateData<boolean | string>
	onSelect     ?: (ev: Event) => unknown
	parts        ?: BrMenuItemParts
}

/** Scoped default options inherited by descendant `BrMenuItem` instances via `BrMenuItem.Default`. */
export type BrMenuItemDefaultOptions = Pick<
	BrMenuItemOptions,
	'style' | 'disabled' | 'closeOnSelect' | 'destructive' | 'indent'
>

/** Internal descendant element options accepted by `BrMenuItemCheckBoxOptions.parts`. */
export type BrMenuItemCheckBoxParts = {
	indicator?: BrElementOptions<'span'>
	content  ?: BrElementOptions<'span'>
	trailing ?: BrElementOptions<'span'>
}

/** Configuration options for `BrMenuItemCheckBox`. */
export type BrMenuItemCheckBoxOptions = BrElementOptions<'button'> & {
	checked      ?: OptionalStateData<boolean>
	disabled     ?: OptionalStateData<boolean>
	closeOnSelect?: OptionalStateData<boolean>
	trailing     ?: BrMenuSlot
	onChange     ?: (checked: boolean) => unknown
	parts        ?: BrMenuItemCheckBoxParts
}

/** Scoped default options inherited via `BrMenuItemCheckBox.Default`. */
export type BrMenuItemCheckBoxDefaultOptions = Pick<
	BrMenuItemCheckBoxOptions,
	'style' | 'disabled' | 'closeOnSelect'
>

/** Internal descendant element options accepted by `BrMenuItemRadioOptions.parts`. */
export type BrMenuItemRadioParts = {
	indicator?: BrElementOptions<'span'>
	content  ?: BrElementOptions<'span'>
	trailing ?: BrElementOptions<'span'>
}

/** Configuration options for `BrMenuItemRadio`, requiring a group `name`. */
export type BrMenuItemRadioOptions = BrElementOptions<'button'> & {
	name          : StateData<string>
	value        ?: OptionalStateData<string>
	checked      ?: OptionalStateData<boolean>
	disabled     ?: OptionalStateData<boolean>
	closeOnSelect?: OptionalStateData<boolean>
	trailing     ?: BrMenuSlot
	onChange     ?: (checked: boolean, value: string | undefined) => unknown
	parts        ?: BrMenuItemRadioParts
}

/** Scoped default options inherited via `BrMenuItemRadio.Default`. */
export type BrMenuItemRadioDefaultOptions = Pick<
	BrMenuItemRadioOptions,
	'style' | 'disabled' | 'closeOnSelect'
>

/** Internal descendant element options accepted by `BrSubMenuOptions.parts`. */
export type BrSubMenuParts = {
	trigger ?: BrElementOptions<'button'>
	leading ?: BrElementOptions<'span'>
	content ?: BrElementOptions<'span'>
	trailing?: BrElementOptions<'span'>
}

/** Configuration options for `BrSubMenu`. */
export type BrSubMenuOptions = BrElementOptions<'div'> & {
	label         : OptionalComponentChildren | StateData<string>
	leading      ?: BrMenuSlot
	trailing     ?: BrMenuSlot
	disabled     ?: OptionalStateData<boolean>
	indent       ?: OptionalStateData<boolean>
	open         ?: OptionalStateData<boolean>
	position     ?: OptionalStateData<BrPopoverPosition>
	gap          ?: OptionalStateData<number>
	size         ?: OptionalStateData<BrMenuSize>
	closeOnSelect?: OptionalStateData<boolean>
	ariaLabel    ?: OptionalStateData<string>
	parts        ?: BrSubMenuParts
}

/** Scoped default options inherited by descendant `BrSubMenu` instances via `BrSubMenu.Default`. */
export type BrSubMenuDefaultOptions = Pick<
	BrSubMenuOptions,
	'style' | 'disabled' | 'indent' | 'position' | 'gap' | 'size' | 'closeOnSelect'
>

/** Configuration options for `BrMenuItemDivider`. */
export type BrMenuItemDividerOptions = BrElementOptions<'hr'>

/** Scoped default options inherited via `BrMenuItemDivider.Default`. */
export type BrMenuItemDividerDefaultOptions = Pick<BrMenuItemDividerOptions, 'style'>

/** Configuration options for `BrMenuItemHeader`. */
export type BrMenuItemHeaderOptions = BrElementOptions<'div'>

/** Scoped default options inherited via `BrMenuItemHeader.Default`. */
export type BrMenuItemHeaderDefaultOptions = Pick<BrMenuItemHeaderOptions, 'style'>

const _menuDefault: BrDefaultScope<BrMenuDefaultOptions> = createDefaultScope('br:menu:default')
const _menuItemDefault: BrDefaultScope<BrMenuItemDefaultOptions> = createDefaultScope(
	'br:menu-item:default'
)
const _menuItemCheckBoxDefault: BrDefaultScope<BrMenuItemCheckBoxDefaultOptions> = createDefaultScope(
	'br:menu-item-checkbox:default'
)
const _menuItemRadioDefault: BrDefaultScope<BrMenuItemRadioDefaultOptions> = createDefaultScope(
	'br:menu-item-radio:default'
)
const _subMenuDefault: BrDefaultScope<BrSubMenuDefaultOptions> = createDefaultScope(
	'br:submenu:default'
)
const _menuDividerDefault: BrDefaultScope<BrMenuItemDividerDefaultOptions> = createDefaultScope(
	'br:menu-divider:default'
)
const _menuHeaderDefault: BrDefaultScope<BrMenuItemHeaderDefaultOptions> = createDefaultScope(
	'br:menu-header:default'
)

const _menuByElement = new WeakMap<Element, BrMenu>()
const _subMenuByTrigger = new WeakMap<Element, BrSubMenu>()
const _subMenuByMenu = new WeakMap<BrMenu, BrSubMenu>()
const _activeMenuRadios = new Set<BrMenuItemRadio>()

const SUBMENU_HOVER_OPEN_DELAY_MS = 120
const SUBMENU_HOVER_CLOSE_DELAY_MS = 180
const TYPEAHEAD_RESET_DELAY_MS = 500

function _readOption<T>(v: OptionalStateData<T> | undefined): T | undefined {
	return isState(v) ? v.value : v
}

function _findOwningMenu(el: Element | undefined | null): BrMenu | undefined {
	let curr: unknown = el?.parentNode
	while (curr && typeof curr === 'object') {
		const mapped = _menuByElement.get(curr as Element)
		if (mapped) {
			return mapped
		}

		curr = (curr as { parentNode?: unknown }).parentNode
	}

	return undefined
}

function _isItemDisabled(el: Element): boolean {
	const btn = el as HTMLButtonElement
	return Boolean(btn.disabled) || el.getAttribute('aria-disabled') === 'true'
}

function _collectDirectMenuItems(menuEl: Element): HTMLElement[] {
	const items: HTMLElement[] = []
	const visit = (parent: Element) => {
		const children = parent.children
		if (!children) {
			return
		}

		for (let i = 0; i < children.length; i++) {
			const child = children[i] as Element | undefined
			if (!child || typeof child.getAttribute !== 'function') {
				continue
			}

			// Stop before entering a nested submenu's own popover menu container
			if (child.classList?.contains(BrMenu.Classes.Menu)) {
				continue
			}

			const role = child.getAttribute('role')
			if (
				role === 'menuitem'
				|| role === 'menuitemcheckbox'
				|| role === 'menuitemradio'
			) {
				if (!_isItemDisabled(child)) {
					items.push(child as HTMLElement)
				}
				continue
			}

			visit(child)
		}
	}

	visit(menuEl)
	return items
}

function _applyDisabled(el: HTMLElement, disabled: boolean): void {
	if (el.tagName?.toUpperCase() === 'BUTTON') {
		(el as HTMLButtonElement).disabled = disabled
	}

	if (disabled) {
		el.setAttribute('aria-disabled', 'true')
	}
	else {
		el.removeAttribute('aria-disabled')
	}
}

function _applyIndent(el: HTMLElement, indent: boolean | undefined): void {
	if (indent === true) {
		el.setAttribute('br:indent', 'true')
	}
	else if (indent === false) {
		el.setAttribute('br:indent', 'false')
	}
	else {
		el.removeAttribute('br:indent')
	}
}

function _shouldCloseOnSelect(
	itemOpt: OptionalStateData<boolean> | undefined,
	owningMenu: BrMenu | undefined
): boolean {
	const explicit = _readOption(itemOpt)
	if (explicit !== undefined) {
		return explicit
	}

	return owningMenu?.closeOnSelect ?? true
}

function _syncSpanSlot(
	parent: HTMLElement,
	existing: BrElement<'span'> | undefined,
	refs: BrComponent<any>[],
	partOptions: BrElementOptions<'span'> | undefined,
	slotName: 'leading' | 'trailing',
	insertBeforeEl?: Node | null
): BrElement<'span'> | undefined {
	if (refs.length === 0) {
		existing?.remove()
		return undefined
	}

	const comp = existing ?? new BrElement('span', partOptions)
	const el = comp.element()
	el.setAttribute(`br:${slotName}`, '')
	el.setAttribute('aria-hidden', 'true')
	renderChildren(el, refs)

	if (insertBeforeEl !== undefined) {
		if (el.parentNode !== parent || el.nextSibling !== insertBeforeEl) {
			parent.insertBefore(el, insertBeforeEl)
		}
	}
	else if (el.parentNode !== parent) {
		parent.append(el)
	}

	return comp
}

function _normalizeLabelChildren(
	label: OptionalComponentChildren | StateData<string>
): OptionalComponentChildren {
	if (Array.isArray(label)) {
		return label
	}

	return [label as string | BrComponent<any>]
}

/**
 * Popover-backed WAI-ARIA `role="menu"` container supporting nested `BrSubMenu`s,
 * roving keyboard navigation, type-ahead search, `size` presets, `closeOnSelect`,
 * and scoped defaults via `BrMenu.Default`.
 */
export class BrMenu extends BrPopover {
	#ref            ?: HTMLDivElement
	#menuOptions     : BrMenuOptions
	#resolvedMenuOpt?: BrMenuOptions
	#menuSubscribers : (() => void)[] = []
	#subMenus        = new Set<BrSubMenu>()
	#typeAhead       = ''
	#typeAheadTimer ?: ReturnType<typeof setTimeout>

	/** Creates a menu popover with optional `BrMenuOptions` and `children`. */
	constructor(options: BrMenuOptions = {}, children: OptionalComponentChildren = []) {
		super(
			{
				...options,
				role: BrPopover.Role.Menu,
			},
			children,
			_menuDefault.key
		)
		this.#menuOptions = options
	}

	protected override resolvePopoverOptions(
		options: BrPopoverOptions
	): BrPopoverOptions | undefined {
		const resolved = _menuDefault.resolve(options as BrMenuOptions)
		return {
			...resolved,
			role: BrPopover.Role.Menu,
		}
	}

	protected override get defaultMatchAnchorWidth(): boolean {
		return true
	}

	/** Effective visual density preset (`'small'` or `'medium'`). */
	public get size(): BrMenuSize {
		const opt = this.#resolvedMenuOpt ?? this.#menuOptions
		const raw = _readOption(opt?.size)
		if (isValidEnumValue(raw, BrMenu.Size)) {
			return raw
		}

		const parentSub = _subMenuByMenu.get(this)
		const parentMenu = parentSub ? _findOwningMenu(parentSub.element()) : undefined
		return parentMenu ? parentMenu.size : BrMenu.Size.Medium
	}

	/** Whether selecting an item closes the menu tree by default (`true`). */
	public get closeOnSelect(): boolean {
		const opt = this.#resolvedMenuOpt ?? this.#menuOptions
		const explicit = _readOption(opt?.closeOnSelect)
		if (explicit !== undefined) {
			return explicit
		}

		const parentSub = _subMenuByMenu.get(this)
		const parentMenu = parentSub ? _findOwningMenu(parentSub.element()) : undefined
		return parentMenu ? parentMenu.closeOnSelect : true
	}

	/** Registers a child `BrSubMenu` owned by this menu (called internally by `BrSubMenu`). */
	public registerSubMenu(subMenu: BrSubMenu): () => void {
		this.#subMenus.add(subMenu)
		return () => {
			this.#subMenus.delete(subMenu)
		}
	}

	/** Closes all open child `BrSubMenu`s inside this menu (except `except` if supplied). */
	public closeChildSubMenus(except?: BrSubMenu): void {
		for (const sub of this.#subMenus) {
			if (sub !== except && sub.isOpen) {
				sub.closeMenu(false)
			}
		}
	}

	/** Closes this menu and walks up to close any enclosing parent `BrMenu` tree. */
	public closeTree(): void {
		this.closeChildSubMenus()
		const parentSub = _subMenuByMenu.get(this)
		if (parentSub) {
			const parentMenu = _findOwningMenu(parentSub.element())
			this.close()
			parentMenu?.closeTree()
			return
		}

		this.close()
	}

	/** Moves keyboard focus to the first enabled item inside this menu if present. */
	public focusFirstItem(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const items = _collectDirectMenuItems(ref)
		items[0]?.focus?.()
	}

	protected override onPopoverCreate(ref: HTMLDivElement): void {
		const opt = _menuDefault.resolve(this.#menuOptions)
		this.#resolvedMenuOpt = opt
		this.#ref = ref
		_menuByElement.set(ref, this)
		ref.classList.add(BrMenu.Classes.Menu)
		if (ref.getAttribute('tabindex') === null) {
			ref.setAttribute('tabindex', '-1')
		}

		if (opt?.size instanceof State) {
			this.#menuSubscribers.push(opt.size.subscribe(() => this.#updateMenuAttributes()))
		}

		const onToggle = (ev: Event) => {
			const toggleEv = ev as ToggleEvent
			if (toggleEv.newState === 'open') {
				this.#updateMenuAttributes()
				const active = typeof document !== 'undefined' ? document.activeElement : null
				if (!active || !ref.contains(active)) {
					ref.focus?.({ preventScroll: true })
				}
			}
			else if (toggleEv.newState === 'closed') {
				this.closeChildSubMenus()
				opt?.onClose?.()
			}
		}
		const onKeyDown = (ev: KeyboardEvent) => this.#onKeyDown(ev)

		ref.addEventListener('toggle', onToggle)
		ref.addEventListener('keydown', onKeyDown)
		this.#menuSubscribers.push(() => {
			ref.removeEventListener('toggle', onToggle)
			ref.removeEventListener('keydown', onKeyDown)
		})

		this.#updateMenuAttributes()
		queueMicrotask(() => this.#updateMenuAttributes())
	}

	#updateMenuAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		ref.setAttribute(BrMenu.Attributes.Size, this.size)
		for (const sub of this.#subMenus) {
			if (sub.menu) {
				sub.menu.#updateMenuAttributes()
			}
		}
	}

	#onKeyDown(ev: KeyboardEvent): void {
		const ref = this.#ref
		if (!ref || isEditableTarget(ev.target)) {
			return
		}

		const target = ev.target as Element | null
		if (target && target !== ref && _findOwningMenu(target) !== this) {
			return
		}

		const items = _collectDirectMenuItems(ref)
		const active = (
			target && items.includes(target as HTMLElement)
				? (target as HTMLElement)
				: (typeof document !== 'undefined'
					? (document.activeElement as HTMLElement | null)
					: null)
		)
		const currentIndex = active ? items.indexOf(active) : -1
		const key = ev.key

		if (key === 'ArrowDown') {
			ev.preventDefault()
			ev.stopPropagation()
			if (items.length > 0) {
				const next = currentIndex >= 0 ? (currentIndex + 1) % items.length : 0
				items[next]?.focus?.()
			}

			return
		}

		if (key === 'ArrowUp') {
			ev.preventDefault()
			ev.stopPropagation()
			if (items.length > 0) {
				const prev = currentIndex >= 0
					? (currentIndex - 1 + items.length) % items.length
					: items.length - 1
				items[prev]?.focus?.()
			}

			return
		}

		if (key === 'Home') {
			ev.preventDefault()
			ev.stopPropagation()
			items[0]?.focus?.()
			return
		}

		if (key === 'End') {
			ev.preventDefault()
			ev.stopPropagation()
			items[items.length - 1]?.focus?.()
			return
		}

		const rtl = isRtlElement(this.#ref)
		const openSubKey = rtl ? 'ArrowLeft' : 'ArrowRight'
		const closeSubKey = rtl ? 'ArrowRight' : 'ArrowLeft'

		if (key === openSubKey || key === 'Enter' || key === ' ') {
			const sub = active ? _subMenuByTrigger.get(active) : undefined
			if (sub) {
				ev.preventDefault()
				ev.stopPropagation()
				sub.openMenu(true)
			}

			return
		}

		if (key === closeSubKey) {
			const parentSub = _subMenuByMenu.get(this)
			if (parentSub) {
				ev.preventDefault()
				ev.stopPropagation()
				parentSub.closeMenu(true)
			}

			return
		}

		if (key === 'Escape') {
			ev.preventDefault()
			ev.stopPropagation()
			const parentSub = _subMenuByMenu.get(this)
			if (parentSub) {
				parentSub.closeMenu(true)
			}
			else {
				this.close()
			}

			return
		}

		if (key === 'Tab') {
			this.closeTree()
			return
		}

		if (key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
			this.#handleTypeAhead(key.toLowerCase(), items, currentIndex)
		}
	}

	#handleTypeAhead(ch: string, items: HTMLElement[], currentIndex: number): void {
		if (items.length === 0) {
			return
		}

		if (this.#typeAheadTimer !== undefined) {
			clearTimeout(this.#typeAheadTimer)
		}

		this.#typeAhead += ch
		this.#typeAheadTimer = setTimeout(() => {
			this.#typeAhead = ''
			this.#typeAheadTimer = undefined
		}, TYPEAHEAD_RESET_DELAY_MS)

		const query = this.#typeAhead
		const start = currentIndex >= 0 ? (currentIndex + 1) % items.length : 0
		for (let offset = 0; offset < items.length; offset++) {
			const item = items[(start + offset) % items.length]!
			const text = (item.textContent ?? '').trim().toLowerCase()
			if (text.startsWith(query)) {
				item.focus?.()
				return
			}
		}
	}

	protected override onPopoverRemove(): void {
		if (this.#typeAheadTimer !== undefined) {
			clearTimeout(this.#typeAheadTimer)
			this.#typeAheadTimer = undefined
		}

		this.#typeAhead = ''
		if (this.#ref) {
			_menuByElement.delete(this.#ref)
		}

		this.#subMenus.clear()
		this.#menuSubscribers.forEach(fn => fn())
		this.#menuSubscribers.length = 0
		this.#ref = undefined
		this.#resolvedMenuOpt = undefined
	}

	/** Scoped default provider propagating `BrMenuDefaultOptions` to descendant `BrMenu`s. */
	static Default: BrDefaultProvider<BrMenuDefaultOptions> = _menuDefault.Default

	/** CSS class names applied by `BrMenu`. */
	static Classes: {
		readonly Popover: typeof BrPopover.Classes.Popover
		readonly Menu   : 'br:menu'
	} = {
		Popover: BrPopover.Classes.Popover,
		Menu   : 'br:menu',
	} as const

	/** Custom `br:*` attributes written by `BrMenu`. */
	static Attributes = {
		Size: 'br:size',
	} as const

	/** Visual density presets for `size` and `br:size`. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const

	/** Re-exported `BrPopover.Mode` constants. */
	static override Mode: typeof BrPopover.Mode = BrPopover.Mode

	/** Re-exported `BrPopover.Position` constants. */
	static override Position: typeof BrPopover.Position = BrPopover.Position
}

/**
 * Interactive menu action item (`role="menuitem"`), rendering as `<button>` or
 * `<a>` when `href` is provided, with optional `leading`/`trailing` slots,
 * `destructive` styling, and `closeOnSelect` behavior.
 */
export class BrMenuItem extends BrElement<'button' | 'a'> {
	#ref             ?: HTMLButtonElement | HTMLAnchorElement
	#options          : BrMenuItemOptions
	#resolvedOptions ?: BrMenuItemOptions
	#leadingComp     ?: BrElement<'span'>
	#contentComp     ?: BrElement<'span'>
	#trailingComp    ?: BrElement<'span'>
	#leadingRefs      : BrComponent<any>[] = []
	#contentRefs      : BrComponent<any>[] = []
	#trailingRefs     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#leadingSubs      = new Map<number, () => void>()
	#contentSubs      = new Map<number, () => void>()
	#trailingSubs     = new Map<number, () => void>()
	#capturedDefaults?: DefaultsMap

	/** Creates a menu item with `BrMenuItemOptions` and label `children`. */
	constructor(options: BrMenuItemOptions = {}, children: OptionalComponentChildren = []) {
		super(
			() => (_readOption(options?.href) !== undefined ? 'a' : 'button'),
			options,
			undefined,
			_menuItemDefault.key
		)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref, children))
		super.onRemove(() => this.#onRemove())
	}

	/** Whether this menu item is currently disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.disabled))
	}

	#onCreate(
		ref: HTMLButtonElement | HTMLAnchorElement,
		children: OptionalComponentChildren
	): void {
		const opt = _menuItemDefault.resolve(this.#options)
		this.#capturedDefaults = currentDefaultsMap()
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrMenuItem.Classes.Item)
		ref.setAttribute('role', 'menuitem')
		if (ref.getAttribute('tabindex') === null) {
			ref.setAttribute('tabindex', '-1')
		}

		if (ref.tagName?.toUpperCase() === 'BUTTON' && ref.getAttribute('type') === null) {
			(ref as HTMLButtonElement).type = 'button'
		}

		const contentComp = new BrElement('span', opt?.parts?.content)
		this.#contentComp = contentComp
		const contentEl = contentComp.element()
		contentEl.setAttribute('br:content', '')
		ref.append(contentEl)

		manageSlot(
			opt?.leading,
			this.#leadingRefs,
			this.#subscribers,
			this.#leadingSubs,
			() => this.#syncSlots()
		)
		manageChildren(
			children,
			this.#contentRefs,
			this.#subscribers,
			this.#contentSubs,
			() => this.#syncSlots()
		)
		manageSlot(
			opt?.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingSubs,
			() => this.#syncSlots()
		)

		const stateProps = [
			opt?.disabled,
			opt?.destructive,
			opt?.indent,
			opt?.href,
			opt?.target,
			opt?.rel,
			opt?.download,
		]
		for (const prop of stateProps) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#updateAttributes()))
			}
		}

		const onClick = (ev: Event) => {
			if (this.disabled) {
				ev.preventDefault()
				return
			}

			const owningMenu = _findOwningMenu(ref)
			if (_shouldCloseOnSelect(opt?.closeOnSelect, owningMenu)) {
				owningMenu?.closeTree()
			}

			const captured = this.#capturedDefaults
			if (captured) {
				withDefaultsMap(captured, () => opt?.onSelect?.(ev))
			}
			else {
				opt?.onSelect?.(ev)
			}
		}
		const onPointerEnter = (ev: PointerEvent) => {
			if (ev.pointerType === 'touch') {
				return
			}

			_findOwningMenu(ref)?.closeChildSubMenus()
		}
		const onFocus = () => {
			_findOwningMenu(ref)?.closeChildSubMenus()
		}

		ref.addEventListener('click', onClick)
		ref.addEventListener('pointerenter', onPointerEnter as EventListener)
		ref.addEventListener('focus', onFocus)
		this.#subscribers.push(() => {
			ref.removeEventListener('click', onClick)
			ref.removeEventListener('pointerenter', onPointerEnter as EventListener)
			ref.removeEventListener('focus', onFocus)
		})

		this.#syncSlots()
		this.#updateAttributes()
	}

	#syncSlots(): void {
		const ref = this.#ref
		const contentEl = this.#contentComp?.element()
		if (!ref || !contentEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		renderChildren(contentEl, this.#contentRefs)
		this.#leadingComp = _syncSpanSlot(
			ref,
			this.#leadingComp,
			this.#leadingRefs,
			opt?.parts?.leading,
			'leading',
			contentEl
		)
		this.#trailingComp = _syncSpanSlot(
			ref,
			this.#trailingComp,
			this.#trailingRefs,
			opt?.parts?.trailing,
			'trailing'
		)
	}

	#updateAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		_applyDisabled(ref, Boolean(_readOption(opt?.disabled)))
		_applyIndent(ref, _readOption(opt?.indent))

		if (_readOption(opt?.destructive)) {
			ref.setAttribute('br:variant', 'error')
		}
		else {
			ref.removeAttribute('br:variant')
		}

		if (ref.tagName?.toUpperCase() === 'A') {
			const href = _readOption(opt?.href)
			if (href && !this.disabled) {
				ref.setAttribute('href', href)
			}
			else {
				ref.removeAttribute('href')
			}

			const target = _readOption(opt?.target)
			if (target) {
				ref.setAttribute('target', target)
			}
			else {
				ref.removeAttribute('target')
			}

			const rel = _readOption(opt?.rel)
			if (rel) {
				ref.setAttribute('rel', rel)
			}
			else {
				ref.removeAttribute('rel')
			}

			const download = _readOption(opt?.download)
			if (download === true) {
				ref.setAttribute('download', '')
			}
			else if (typeof download === 'string') {
				ref.setAttribute('download', download)
			}
			else {
				ref.removeAttribute('download')
			}
		}
	}

	#onRemove(): void {
		this.#leadingRefs.forEach(r => r.remove())
		this.#contentRefs.forEach(r => r.remove())
		this.#trailingRefs.forEach(r => r.remove())
		this.#leadingRefs.length = 0
		this.#contentRefs.length = 0
		this.#trailingRefs.length = 0
		this.#leadingSubs.forEach(fn => fn())
		this.#contentSubs.forEach(fn => fn())
		this.#trailingSubs.forEach(fn => fn())
		this.#leadingSubs.clear()
		this.#contentSubs.clear()
		this.#trailingSubs.clear()
		this.#leadingComp?.remove()
		this.#contentComp?.remove()
		this.#trailingComp?.remove()
		this.#leadingComp = undefined
		this.#contentComp = undefined
		this.#trailingComp = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	/** Scoped default provider propagating `BrMenuItemDefaultOptions`. */
	static Default: BrDefaultProvider<BrMenuItemDefaultOptions> = _menuItemDefault.Default

	/** CSS class names applied by `BrMenuItem`. */
	static Classes = {
		Item: 'br:menu-item',
	} as const
}

/**
 * Custom toggleable checkbox menu item (`role="menuitemcheckbox"`) with a `Check`
 * icon indicator, two-way `checked` `State`, and `closeOnSelect` defaulting to `true`.
 */
export class BrMenuItemCheckBox extends BrElement<'button'> {
	#ref             ?: HTMLButtonElement
	#options          : BrMenuItemCheckBoxOptions
	#resolvedOptions ?: BrMenuItemCheckBoxOptions
	#indicatorComp   ?: BrElement<'span'>
	#checkIcon       ?: BrIcon
	#contentComp     ?: BrElement<'span'>
	#trailingComp    ?: BrElement<'span'>
	#contentRefs      : BrComponent<any>[] = []
	#trailingRefs     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#contentSubs         = new Map<number, () => void>()
	#trailingSubs        = new Map<number, () => void>()
	#currentChecked      = false
	#hasInitializedChecked = false

	/** Creates a checkbox menu item with `BrMenuItemCheckBoxOptions` and label `children`. */
	constructor(
		options: BrMenuItemCheckBoxOptions = {},
		children: OptionalComponentChildren = []
	) {
		super('button', options, undefined, _menuItemCheckBoxDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref, children))
		super.onRemove(() => this.#onRemove())
	}

	/** Current checked state of this menu checkbox item. */
	public get checked(): boolean {
		if (this.#ref) {
			return this.#currentChecked
		}

		return Boolean(_readOption(this.#options?.checked))
	}

	/** Updates the checked state and syncs any reactive `checked` `State`. */
	public set checked(next: boolean) {
		const normalized = Boolean(next)
		this.#currentChecked = normalized
		this.#updateCheckedAttr()
		if (this.#options?.checked instanceof State) {
			this.#options.checked.set(normalized)
		}
	}

	/** Toggles `checked` (or forces it to `force`) and returns the resulting boolean. */
	public toggle(force?: boolean): boolean {
		const next = force ?? !this.checked
		this.checked = next
		return next
	}

	#onCreate(ref: HTMLButtonElement, children: OptionalComponentChildren): void {
		const opt = _menuItemCheckBoxDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrMenuItemCheckBox.Classes.Item)
		ref.setAttribute('role', 'menuitemcheckbox')
		if (ref.getAttribute('type') === null) {
			ref.type = 'button'
		}

		if (ref.getAttribute('tabindex') === null) {
			ref.setAttribute('tabindex', '-1')
		}

		const indicatorComp = new BrElement('span', opt?.parts?.indicator)
		this.#indicatorComp = indicatorComp
		const indicatorEl = indicatorComp.element()
		indicatorEl.setAttribute('br:indicator', '')
		indicatorEl.setAttribute('aria-hidden', 'true')
		withoutDefaults(() => {
			const icon = new BrIcon(Check)
			this.#checkIcon = icon
			indicatorEl.append(icon.element())
		})

		const contentComp = new BrElement('span', opt?.parts?.content)
		this.#contentComp = contentComp
		const contentEl = contentComp.element()
		contentEl.setAttribute('br:content', '')

		ref.append(indicatorEl, contentEl)

		manageChildren(
			children,
			this.#contentRefs,
			this.#subscribers,
			this.#contentSubs,
			() => this.#syncSlots()
		)
		manageSlot(
			opt?.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingSubs,
			() => this.#syncSlots()
		)

		if (opt?.checked instanceof State || !this.#hasInitializedChecked) {
			this.#currentChecked = Boolean(_readOption(opt?.checked))
			this.#hasInitializedChecked = true
		}

		if (opt?.checked instanceof State) {
			this.#subscribers.push(opt.checked.subscribe(v => {
				this.#currentChecked = Boolean(v)
				this.#updateCheckedAttr()
			}))
		}

		if (opt?.disabled instanceof State) {
			this.#subscribers.push(opt.disabled.subscribe(() => this.#updateDisabledAttr()))
		}

		const onClick = (ev: Event) => {
			if (Boolean(_readOption(opt?.disabled))) {
				ev.preventDefault()
				return
			}

			const next = this.toggle()
			const owningMenu = _findOwningMenu(ref)
			if (_shouldCloseOnSelect(opt?.closeOnSelect, owningMenu)) {
				owningMenu?.closeTree()
			}

			opt?.onChange?.(next)
		}
		const onPointerEnter = (ev: PointerEvent) => {
			if (ev.pointerType === 'touch') {
				return
			}

			_findOwningMenu(ref)?.closeChildSubMenus()
		}
		const onFocus = () => {
			_findOwningMenu(ref)?.closeChildSubMenus()
		}

		ref.addEventListener('click', onClick)
		ref.addEventListener('pointerenter', onPointerEnter as EventListener)
		ref.addEventListener('focus', onFocus)
		this.#subscribers.push(() => {
			ref.removeEventListener('click', onClick)
			ref.removeEventListener('pointerenter', onPointerEnter as EventListener)
			ref.removeEventListener('focus', onFocus)
		})

		this.#syncSlots()
		this.#updateCheckedAttr()
		this.#updateDisabledAttr()
	}

	#syncSlots(): void {
		const ref = this.#ref
		const contentEl = this.#contentComp?.element()
		if (!ref || !contentEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		renderChildren(contentEl, this.#contentRefs)
		this.#trailingComp = _syncSpanSlot(
			ref,
			this.#trailingComp,
			this.#trailingRefs,
			opt?.parts?.trailing,
			'trailing'
		)
	}

	#updateCheckedAttr(): void {
		this.#ref?.setAttribute('aria-checked', String(this.#currentChecked))
	}

	#updateDisabledAttr(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		_applyDisabled(this.#ref, Boolean(_readOption(opt?.disabled)))
	}

	#onRemove(): void {
		this.#contentRefs.forEach(r => r.remove())
		this.#trailingRefs.forEach(r => r.remove())
		this.#contentRefs.length = 0
		this.#trailingRefs.length = 0
		this.#contentSubs.forEach(fn => fn())
		this.#trailingSubs.forEach(fn => fn())
		this.#contentSubs.clear()
		this.#trailingSubs.clear()
		this.#checkIcon?.remove()
		this.#indicatorComp?.remove()
		this.#contentComp?.remove()
		this.#trailingComp?.remove()
		this.#checkIcon = undefined
		this.#indicatorComp = undefined
		this.#contentComp = undefined
		this.#trailingComp = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	/** Scoped default provider propagating `BrMenuItemCheckBoxDefaultOptions`. */
	static Default: BrDefaultProvider<BrMenuItemCheckBoxDefaultOptions> = _menuItemCheckBoxDefault.Default

	/** CSS class names applied by `BrMenuItemCheckBox`. */
	static Classes = {
		Item: 'br:menu-item',
	} as const
}

/**
 * Custom radio menu item (`role="menuitemradio"`) grouped by its required `name`
 * attribute within the enclosing `BrMenu` (or root node), displaying a simple dot
 * indicator when checked and closing on select by default.
 */
export class BrMenuItemRadio extends BrElement<'button'> {
	#ref             ?: HTMLButtonElement
	#options          : BrMenuItemRadioOptions
	#resolvedOptions ?: BrMenuItemRadioOptions
	#indicatorComp   ?: BrElement<'span'>
	#contentComp     ?: BrElement<'span'>
	#trailingComp    ?: BrElement<'span'>
	#contentRefs      : BrComponent<any>[] = []
	#trailingRefs     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#contentSubs         = new Map<number, () => void>()
	#trailingSubs        = new Map<number, () => void>()
	#currentChecked      = false
	#hasInitializedChecked = false

	/** Creates a radio menu item with required `name` in `BrMenuItemRadioOptions`. */
	constructor(
		options: BrMenuItemRadioOptions,
		children: OptionalComponentChildren = []
	) {
		super('button', options, undefined, _menuItemRadioDefault.key)
		this.#options = options
		this.#resolveName()
		super.onCreate((ref) => this.#onCreate(ref, children))
		super.onRemove(() => this.#onRemove())
	}

	/** Required group `name` scoping mutual exclusion among radio menu items. */
	public get name(): string {
		return this.#resolveName()
	}

	/** Optional string value associated with this radio item. */
	public get value(): string | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.value)
	}

	/** Whether this radio menu item is currently selected. */
	public get checked(): boolean {
		if (this.#ref) {
			return this.#currentChecked
		}

		return Boolean(_readOption(this.#options?.checked))
	}

	/** Updates selection state and unchecks same-name peers in the group when `true`. */
	public set checked(next: boolean) {
		const normalized = Boolean(next)
		State.batch(() => {
			this.#applyChecked(normalized)
			if (normalized) {
				this.#uncheckPeers()
			}
		})
	}

	/** Selects this radio item (`this.checked = true`) and unchecks same-name peers. */
	public select(): void {
		this.checked = true
	}

	#resolveName(): string {
		const raw = _readOption(this.#options.name)
		if (typeof raw !== 'string' || raw.trim() === '') {
			throw new TypeError('BrMenuItemRadio requires a non-empty "name" option')
		}

		return raw
	}

	#sameGroup(other: BrMenuItemRadio): boolean {
		if (other === this || !this.#ref || !other.#ref) {
			return false
		}

		if (this.name !== other.name) {
			return false
		}

		const menuA = _findOwningMenu(this.#ref)
		const menuB = _findOwningMenu(other.#ref)
		if (menuA || menuB) {
			return menuA === menuB
		}

		return this.#ref.getRootNode() === other.#ref.getRootNode()
	}

	#uncheckPeers(): void {
		for (const peer of _activeMenuRadios) {
			if (this.#sameGroup(peer)) {
				peer.#applyChecked(false)
			}
		}
	}

	#applyChecked(next: boolean): void {
		this.#currentChecked = next
		this.#ref?.setAttribute('aria-checked', String(next))
		if (this.#options.checked instanceof State) {
			this.#options.checked.set(next)
		}
	}

	#onCreate(ref: HTMLButtonElement, children: OptionalComponentChildren): void {
		const opt = _menuItemRadioDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		_activeMenuRadios.add(this)
		ref.classList.add(BrMenuItemRadio.Classes.Item)
		ref.setAttribute('role', 'menuitemradio')
		if (ref.getAttribute('type') === null) {
			ref.type = 'button'
		}

		if (ref.getAttribute('tabindex') === null) {
			ref.setAttribute('tabindex', '-1')
		}

		const indicatorComp = new BrElement('span', opt?.parts?.indicator)
		this.#indicatorComp = indicatorComp
		const indicatorEl = indicatorComp.element()
		indicatorEl.setAttribute('br:indicator', '')
		indicatorEl.setAttribute('aria-hidden', 'true')

		const contentComp = new BrElement('span', opt?.parts?.content)
		this.#contentComp = contentComp
		const contentEl = contentComp.element()
		contentEl.setAttribute('br:content', '')

		ref.append(indicatorEl, contentEl)

		manageChildren(
			children,
			this.#contentRefs,
			this.#subscribers,
			this.#contentSubs,
			() => this.#syncSlots()
		)
		manageSlot(
			opt?.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingSubs,
			() => this.#syncSlots()
		)

		if (opt?.checked instanceof State || !this.#hasInitializedChecked) {
			this.#currentChecked = Boolean(_readOption(opt?.checked))
			this.#hasInitializedChecked = true
		}

		if (opt?.checked instanceof State) {
			this.#subscribers.push(opt.checked.subscribe(v => {
				const next = Boolean(v)
				State.batch(() => {
					this.#currentChecked = next
					this.#ref?.setAttribute('aria-checked', String(next))
					if (next) {
						this.#uncheckPeers()
					}
				})
			}))
		}

		if (opt?.name instanceof State) {
			this.#subscribers.push(opt.name.subscribe(() => this.#updateAttributes()))
		}

		if (opt?.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe(() => this.#updateAttributes()))
		}

		if (opt?.disabled instanceof State) {
			this.#subscribers.push(opt.disabled.subscribe(() => this.#updateAttributes()))
		}

		const onClick = (ev: Event) => {
			if (Boolean(_readOption(opt?.disabled))) {
				ev.preventDefault()
				return
			}

			if (!this.checked) {
				this.select()
			}

			const checked = this.checked
			const value = this.value
			const owningMenu = _findOwningMenu(ref)
			if (_shouldCloseOnSelect(opt?.closeOnSelect, owningMenu)) {
				owningMenu?.closeTree()
			}

			opt?.onChange?.(checked, value)
		}
		const onPointerEnter = (ev: PointerEvent) => {
			if (ev.pointerType === 'touch') {
				return
			}

			_findOwningMenu(ref)?.closeChildSubMenus()
		}
		const onFocus = () => {
			_findOwningMenu(ref)?.closeChildSubMenus()
		}

		ref.addEventListener('click', onClick)
		ref.addEventListener('pointerenter', onPointerEnter as EventListener)
		ref.addEventListener('focus', onFocus)
		this.#subscribers.push(() => {
			ref.removeEventListener('click', onClick)
			ref.removeEventListener('pointerenter', onPointerEnter as EventListener)
			ref.removeEventListener('focus', onFocus)
		})

		this.#syncSlots()
		this.#updateAttributes()
		this.#ref.setAttribute('aria-checked', String(this.#currentChecked))
		if (this.#currentChecked) {
			this.#uncheckPeers()
		}
	}

	#syncSlots(): void {
		const ref = this.#ref
		const contentEl = this.#contentComp?.element()
		if (!ref || !contentEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		renderChildren(contentEl, this.#contentRefs)
		this.#trailingComp = _syncSpanSlot(
			ref,
			this.#trailingComp,
			this.#trailingRefs,
			opt?.parts?.trailing,
			'trailing'
		)
	}

	#updateAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		ref.setAttribute('name', this.#resolveName())
		const val = _readOption(opt?.value)
		if (val !== undefined) {
			ref.setAttribute('value', val)
		}
		else {
			ref.removeAttribute('value')
		}

		_applyDisabled(ref, Boolean(_readOption(opt?.disabled)))
	}

	#onRemove(): void {
		_activeMenuRadios.delete(this)
		this.#contentRefs.forEach(r => r.remove())
		this.#trailingRefs.forEach(r => r.remove())
		this.#contentRefs.length = 0
		this.#trailingRefs.length = 0
		this.#contentSubs.forEach(fn => fn())
		this.#trailingSubs.forEach(fn => fn())
		this.#contentSubs.clear()
		this.#trailingSubs.clear()
		this.#indicatorComp?.remove()
		this.#contentComp?.remove()
		this.#trailingComp?.remove()
		this.#indicatorComp = undefined
		this.#contentComp = undefined
		this.#trailingComp = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	/** Scoped default provider propagating `BrMenuItemRadioDefaultOptions`. */
	static Default: BrDefaultProvider<BrMenuItemRadioDefaultOptions> = _menuItemRadioDefault.Default

	/** CSS class names applied by `BrMenuItemRadio`. */
	static Classes = {
		Item: 'br:menu-item',
	} as const
}

/**
 * Nested submenu item (`BrElement<'div'>`) rendering a `role="menuitem"` trigger
 * with `aria-haspopup="menu"` and a nested side `BrMenu` popover.
 */
export class BrSubMenu extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#triggerComp     ?: BrElement<'button'>
	#triggerEl       ?: HTMLButtonElement
	#leadingComp     ?: BrElement<'span'>
	#contentComp     ?: BrElement<'span'>
	#trailingComp    ?: BrElement<'span'>
	#arrowIcon       ?: BrIcon
	#menuComp        ?: BrMenu
	#options          : BrSubMenuOptions
	#resolvedOptions ?: BrSubMenuOptions
	#children         : OptionalComponentChildren
	#leadingRefs      : BrComponent<any>[] = []
	#contentRefs      : BrComponent<any>[] = []
	#trailingRefs     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#leadingSubs      = new Map<number, () => void>()
	#contentSubs      = new Map<number, () => void>()
	#trailingSubs     = new Map<number, () => void>()
	#openState        = new State<boolean>(false)
	#openTimer       ?: ReturnType<typeof setTimeout>
	#closeTimer      ?: ReturnType<typeof setTimeout>
	#unregisterSub   ?: () => void

	/** Creates a nested submenu with `BrSubMenuOptions` and submenu `children`. */
	constructor(options: BrSubMenuOptions, children: OptionalComponentChildren = []) {
		super('div', options, undefined, _subMenuDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Trigger `<button role="menuitem">` element when instantiated. */
	public get trigger(): HTMLButtonElement | undefined {
		return this.#triggerEl
	}

	/** Nested `BrMenu` instance owned by this submenu. */
	public get menu(): BrMenu | undefined {
		return this.#menuComp
	}

	/** Whether the nested submenu popover is currently open. */
	public get isOpen(): boolean {
		return this.#menuComp?.isOpen ?? false
	}

	/** Opens the nested submenu anchored to its trigger, optionally focusing its first item. */
	public openMenu(focusFirst = false): void {
		this.#clearTimers()
		this.#ensureRegistered()
		if (Boolean(_readOption((this.#resolvedOptions ?? this.#options).disabled))) {
			return
		}

		const parentMenu = _findOwningMenu(this.#ref)
		parentMenu?.closeChildSubMenus(this)

		if (this.#triggerEl && this.#menuComp) {
			const opt = this.#resolvedOptions ?? this.#options
			const defaultPos = isRtlElement(this.#triggerEl)
				? BrPopover.Position.LeftCenterToBottom
				: BrPopover.Position.RightCenterToBottom
			void this.#menuComp.open({
				anchor: this.#triggerEl,
				source: this.#triggerEl,
				...(opt.position === undefined ? { position: defaultPos } : {}),
			})
			if (focusFirst) {
				this.#menuComp.focusFirstItem()
			}
		}
	}

	#ensureRegistered(): void {
		if (!this.#unregisterSub && this.#ref) {
			this.#unregisterSub = _findOwningMenu(this.#ref)?.registerSubMenu(this)
		}
	}

	/** Closes the nested submenu and optionally restores focus to its trigger button. */
	public closeMenu(restoreFocus = false): void {
		this.#clearTimers()
		this.#menuComp?.close()
		if (restoreFocus) {
			this.#triggerEl?.focus?.()
		}
	}

	#clearTimers(): void {
		if (this.#openTimer !== undefined) {
			clearTimeout(this.#openTimer)
			this.#openTimer = undefined
		}

		if (this.#closeTimer !== undefined) {
			clearTimeout(this.#closeTimer)
			this.#closeTimer = undefined
		}
	}

	#onCreate(ref: HTMLDivElement): void {
		this.#openState.set(false)
		const opt = _subMenuDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrSubMenu.Classes.SubMenu)
		if (ref.getAttribute('role') === null) {
			ref.setAttribute('role', 'none')
		}

		const triggerComp = new BrElement('button', opt?.parts?.trigger)
		this.#triggerComp = triggerComp
		const triggerEl = triggerComp.element()
		this.#triggerEl = triggerEl
		_subMenuByTrigger.set(triggerEl, this)
		triggerEl.classList.add(BrMenuItem.Classes.Item)
		triggerEl.setAttribute('role', 'menuitem')
		triggerEl.setAttribute('aria-haspopup', 'menu')
		triggerEl.setAttribute('aria-expanded', 'false')
		if (triggerEl.getAttribute('type') === null) {
			triggerEl.type = 'button'
		}

		if (triggerEl.getAttribute('tabindex') === null) {
			triggerEl.setAttribute('tabindex', '-1')
		}

		const contentComp = new BrElement('span', opt?.parts?.content)
		this.#contentComp = contentComp
		const contentEl = contentComp.element()
		contentEl.setAttribute('br:content', '')

		let arrowEl: SVGSVGElement | undefined
		withoutDefaults(() => {
			const arrow = new BrIcon(ChevronRight)
			this.#arrowIcon = arrow
			arrowEl = arrow.element()
			arrowEl.setAttribute('br:submenu-arrow', '')
		})

		triggerEl.append(contentEl, arrowEl!)

		manageSlot(
			opt?.leading,
			this.#leadingRefs,
			this.#subscribers,
			this.#leadingSubs,
			() => this.#syncSlots()
		)
		manageChildren(
			_normalizeLabelChildren(opt?.label ?? this.#options.label),
			this.#contentRefs,
			this.#subscribers,
			this.#contentSubs,
			() => this.#syncSlots()
		)
		manageSlot(
			opt?.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingSubs,
			() => this.#syncSlots()
		)

		const menuComp = new BrMenu({
			mode: BrPopover.Mode.Auto,
			position: opt?.position ?? BrPopover.Position.RightCenterToBottom,
			gap: opt?.gap ?? 4,
			matchAnchorWidth: false,
			size: opt?.size,
			closeOnSelect: opt?.closeOnSelect,
			ariaLabel: opt?.ariaLabel,
			open: this.#openState,
		}, this.#children)
		this.#menuComp = menuComp
		_subMenuByMenu.set(menuComp, this)

		ref.append(triggerEl, ...menuComp.nodes())

		this.#subscribers.push(this.#openState.subscribe(open => {
			triggerEl.setAttribute('aria-expanded', String(open))
			if (opt?.open instanceof State && opt.open.value !== open) {
				opt.open.set(open)
			}
		}))

		if (opt?.open instanceof State) {
			this.#subscribers.push(opt.open.subscribe(v => {
				if (v) {
					this.openMenu(false)
				}
				else {
					this.closeMenu(false)
				}
			}))
		}

		if (opt?.disabled instanceof State) {
			this.#subscribers.push(opt.disabled.subscribe(() => this.#updateAttributes()))
		}

		if (opt?.indent instanceof State) {
			this.#subscribers.push(opt.indent.subscribe(() => this.#updateAttributes()))
		}

		const onTriggerClick = (ev: Event) => {
			ev.stopPropagation()
			if (Boolean(_readOption(opt?.disabled))) {
				return
			}

			if (this.isOpen) {
				this.closeMenu(false)
			}
			else {
				this.openMenu(false)
			}
		}
		const onPointerEnter = (ev: PointerEvent) => {
			if (ev.pointerType === 'touch' || Boolean(_readOption(opt?.disabled))) {
				return
			}

			this.#clearTimers()
			if (!this.isOpen) {
				this.#openTimer = setTimeout(() => {
					this.#openTimer = undefined
					this.openMenu(false)
				}, SUBMENU_HOVER_OPEN_DELAY_MS)
			}
		}
		const onPointerLeave = (ev: PointerEvent) => {
			if (ev.pointerType === 'touch') {
				return
			}

			this.#clearTimers()
			if (this.isOpen) {
				this.#closeTimer = setTimeout(() => {
					this.#closeTimer = undefined
					this.closeMenu(false)
				}, SUBMENU_HOVER_CLOSE_DELAY_MS)
			}
		}

		triggerEl.addEventListener('click', onTriggerClick)
		ref.addEventListener('pointerenter', onPointerEnter)
		ref.addEventListener('pointerleave', onPointerLeave)
		this.#subscribers.push(() => {
			triggerEl.removeEventListener('click', onTriggerClick)
			ref.removeEventListener('pointerenter', onPointerEnter)
			ref.removeEventListener('pointerleave', onPointerLeave)
		})

		queueMicrotask(() => {
			this.#ensureRegistered()
		})

		this.#syncSlots()
		this.#updateAttributes()
		if (_readOption(opt?.open)) {
			this.openMenu(false)
		}
	}

	#syncSlots(): void {
		const triggerEl = this.#triggerEl
		const contentEl = this.#contentComp?.element()
		if (!triggerEl || !contentEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const arrowEl = this.#arrowIcon?.element() ?? null
		renderChildren(contentEl, this.#contentRefs)
		this.#leadingComp = _syncSpanSlot(
			triggerEl,
			this.#leadingComp,
			this.#leadingRefs,
			opt?.parts?.leading,
			'leading',
			contentEl
		)
		this.#trailingComp = _syncSpanSlot(
			triggerEl,
			this.#trailingComp,
			this.#trailingRefs,
			opt?.parts?.trailing,
			'trailing',
			arrowEl
		)
	}

	#updateAttributes(): void {
		if (!this.#triggerEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		_applyDisabled(this.#triggerEl, Boolean(_readOption(opt?.disabled)))
		_applyIndent(this.#triggerEl, _readOption(opt?.indent))
	}

	#onRemove(): void {
		this.#clearTimers()
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		this.#openState.set(false)
		this.#unregisterSub?.()
		this.#unregisterSub = undefined
		if (this.#triggerEl) {
			_subMenuByTrigger.delete(this.#triggerEl)
		}

		if (this.#menuComp) {
			_subMenuByMenu.delete(this.#menuComp)
		}

		this.#leadingRefs.forEach(r => r.remove())
		this.#contentRefs.forEach(r => r.remove())
		this.#trailingRefs.forEach(r => r.remove())
		this.#leadingRefs.length = 0
		this.#contentRefs.length = 0
		this.#trailingRefs.length = 0
		this.#leadingSubs.forEach(fn => fn())
		this.#contentSubs.forEach(fn => fn())
		this.#trailingSubs.forEach(fn => fn())
		this.#leadingSubs.clear()
		this.#contentSubs.clear()
		this.#trailingSubs.clear()
		this.#arrowIcon?.remove()
		this.#leadingComp?.remove()
		this.#contentComp?.remove()
		this.#trailingComp?.remove()
		this.#triggerComp?.remove()
		this.#menuComp?.remove()
		this.#arrowIcon = undefined
		this.#leadingComp = undefined
		this.#contentComp = undefined
		this.#trailingComp = undefined
		this.#triggerComp = undefined
		this.#triggerEl = undefined
		this.#menuComp = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
	}

	/** Scoped default provider propagating `BrSubMenuDefaultOptions`. */
	static Default: BrDefaultProvider<BrSubMenuDefaultOptions> = _subMenuDefault.Default

	/** CSS class names applied by `BrSubMenu`. */
	static Classes = {
		SubMenu: 'br:submenu',
	} as const
}

/** Visual separator `<hr role="separator">` between menu groups. */
export class BrMenuItemDivider extends BrElement<'hr'> {
	/** Creates a menu divider element with optional `BrMenuItemDividerOptions`. */
	constructor(options: BrMenuItemDividerOptions = {}) {
		super('hr', options, undefined, _menuDividerDefault.key)
		super.onCreate((ref) => {
			ref.classList.add(BrMenuItemDivider.Classes.Divider)
			if (ref.getAttribute('role') === null) {
				ref.setAttribute('role', 'separator')
			}
		})
	}

	/** Scoped default provider propagating `BrMenuItemDividerDefaultOptions`. */
	static Default: BrDefaultProvider<BrMenuItemDividerDefaultOptions> = _menuDividerDefault.Default

	/** CSS class names applied by `BrMenuItemDivider`. */
	static Classes = {
		Divider: 'br:menu-divider',
	} as const
}

/** Non-interactive section label `<div role="presentation">` inside a `BrMenu`. */
export class BrMenuItemHeader extends BrElement<'div'> {
	/** Creates a menu section header with `BrMenuItemHeaderOptions` and label `children`. */
	constructor(
		options: BrMenuItemHeaderOptions = {},
		children: OptionalComponentChildren = []
	) {
		super('div', options, children, _menuHeaderDefault.key)
		super.onCreate((ref) => {
			ref.classList.add(BrMenuItemHeader.Classes.Header)
			if (ref.getAttribute('role') === null) {
				ref.setAttribute('role', 'presentation')
			}
		})
	}

	/** Scoped default provider propagating `BrMenuItemHeaderDefaultOptions`. */
	static Default: BrDefaultProvider<BrMenuItemHeaderDefaultOptions> = _menuHeaderDefault.Default

	/** CSS class names applied by `BrMenuItemHeader`. */
	static Classes = {
		Header: 'br:menu-header',
	} as const
}
