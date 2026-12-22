import type { OptionalStateData, StateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { RouterLinkBinding, RouterLinkOptions } from "../../router/link.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { ChevronRight } from "../../enums/icons.enum.ts"
import { createMediaQuery } from "../../router/media.ts"
import { bindRouterLink } from "../../router/link.ts"
import { Router } from "../../router/router.ts"
import { BrComponent, withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrPopover } from "../popover/popover.ts"
import { BrTooltip } from "../tooltip/tooltip.ts"
import {
	isEditableTarget,
	isRtlElement,
	manageChildren,
	onChildrenChange,
	renderChildren,
	resolveConfigContainer,
	syncChildren,
	trackOpenModal,
	untrackOpenModal,
} from "../_utils.ts"
import './navigation-rail.css.ts'

/** Wide-screen expansion mode for `BrNavigationRail`. */
export type BrNavigationRailMode = 'collapsed' | 'expanded'

/** Active rendered mode of `BrNavigationRail`, including `'modal'` on narrow viewports. */
export type BrNavigationRailResolvedMode =
	(typeof BrNavigationRail.Mode)[keyof typeof BrNavigationRail.Mode]

/** Layout behavior of `BrNavigationRail` when expanded on wide viewports. */
export type BrNavigationRailLayout =
	(typeof BrNavigationRail.Layout)[keyof typeof BrNavigationRail.Layout]

/** Horizontal viewport/container edge placement for `BrNavigationRail`. */
export type BrNavigationRailSide =
	(typeof BrNavigationRail.Side)[keyof typeof BrNavigationRail.Side]

/** Size preset for `BrNavigationRail` items (`'small'` or `'medium'`). */
export type BrNavigationRailSize =
	(typeof BrNavigationRail.Size)[keyof typeof BrNavigationRail.Size]

/** Internal descendant element options accepted by `BrNavigationRailOptions.parts`. */
export type BrNavigationRailParts = {
	panel ?: BrElementOptions<'dialog'>
	header?: BrElementOptions<'header'>
	nav   ?: BrElementOptions<'nav'>
	footer?: BrElementOptions<'footer'>
}

/**
 * Configuration options for `BrNavigationRail`, supporting reactive wide-screen `mode`,
 * modal drawer `open`, `value` selection, `layout`, `hideLabel`, `modalBreakpoint`,
 * `side`, router integration, `header`/`footer` slots, ARIA attributes, and `parts`.
 */
export type BrNavigationRailOptions<T extends string = string> =
	BrElementOptions<'div'> & RouterLinkOptions & {
		mode           ?: OptionalStateData<BrNavigationRailMode>
		open           ?: OptionalStateData<boolean>
		value          ?: NoInfer<T> | undefined | State<T> | State<T | undefined>
		layout          ?: OptionalStateData<BrNavigationRailLayout>
		hideLabel       ?: OptionalStateData<boolean>
		hideHeaderBorder?: OptionalStateData<boolean>
		hideFooterBorder?: OptionalStateData<boolean>
		modalBreakpoint ?: OptionalStateData<string | false>
		side           ?: OptionalStateData<BrNavigationRailSide>
		size           ?: OptionalStateData<BrNavigationRailSize>
		dismissible    ?: OptionalStateData<boolean>
		header         ?: OptionalComponentChildren
		footer         ?: OptionalComponentChildren
		ariaLabel      ?: OptionalStateData<string>
		ariaLabelledBy ?: OptionalStateData<string>
		ariaDescribedBy?: OptionalStateData<string>
		onChange       ?: (
			value: T | undefined,
			item: BrNavigationRailItem<T> | undefined
		) => unknown
		parts          ?: BrNavigationRailParts
	}

/** Scoped default options inherited by descendant `BrNavigationRail` instances. */
export type BrNavigationRailDefaultOptions = Pick<
	BrNavigationRailOptions<string>,
	| 'style'
	| 'mode'
	| 'layout'
	| 'hideLabel'
	| 'hideHeaderBorder'
	| 'hideFooterBorder'
	| 'modalBreakpoint'
	| 'side'
	| 'size'
	| 'dismissible'
>

/** Icon input accepted by `BrNavigationRailItemOptions.icon` (SVG path or component). */
export type BrNavigationRailItemIcon = string | BrComponent<any>

/** Badge value accepted by `BrNavigationRailItemOptions.badge` (`true` renders a dot). */
export type BrNavigationRailItemBadge = boolean | number | string

/** Internal descendant element options accepted by `BrNavigationRailItemOptions.parts`. */
export type BrNavigationRailItemParts = {
	row      ?: BrElementOptions<'div'>
	control  ?: BrElementOptions<'a' | 'button'>
	indicator?: BrElementOptions<'span'>
	label    ?: BrElementOptions<'span'>
	badge    ?: BrElementOptions<'span'>
	group    ?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrNavigationRailItem`, supporting required `label`,
 * optional `icon`, `initials` override, `value`, `href`, router options, `badge`,
 * `selected`, `disabled`, two-way `expanded` group state, `onSelect`, and `parts`.
 */
export type BrNavigationRailItemOptions<T extends string = string> =
	BrElementOptions<'div'> & RouterLinkOptions & {
		label   : StateData<string>
		icon    ?: OptionalStateData<BrNavigationRailItemIcon>
		initials?: OptionalStateData<string>
		value   ?: OptionalStateData<T>
		href    ?: OptionalStateData<string>
		target  ?: OptionalStateData<string>
		rel     ?: OptionalStateData<string>
		download?: OptionalStateData<boolean | string>
		selected?: OptionalStateData<boolean>
		disabled?: OptionalStateData<boolean>
		badge   ?: OptionalStateData<BrNavigationRailItemBadge>
		expanded?: OptionalStateData<boolean>
		onSelect?: (ev?: Event) => unknown
		parts   ?: BrNavigationRailItemParts
	}

/** Scoped default options inherited by descendant `BrNavigationRailItem` instances. */
export type BrNavigationRailItemDefaultOptions = Pick<
	BrNavigationRailItemOptions<string>,
	'style' | 'disabled'
>

const _railDefault: BrDefaultScope<BrNavigationRailDefaultOptions> = createDefaultScope(
	'br:navigation-rail:default'
)
const _itemDefault: BrDefaultScope<BrNavigationRailItemDefaultOptions> = createDefaultScope(
	'br:navigation-rail-item:default'
)

const _itemByElement = new WeakMap<Element, BrNavigationRailItem<any>>()

let _panelIdCounter = 0

function _readOption<T>(prop: OptionalStateData<T> | undefined): T | undefined {
	return isState(prop) ? prop.value : prop
}

function _isPointInsideRect(ev: MouseEvent, rect: DOMRect): boolean {
	return (
		ev.clientX >= rect.left
		&& ev.clientX <= rect.right
		&& ev.clientY >= rect.top
		&& ev.clientY <= rect.bottom
	)
}

function _computeInitials(label: string): string {
	const words = label.trim().split(/\s+/).filter(Boolean)
	if (words.length === 0) {
		return ''
	}

	if (words.length === 1) {
		return (Array.from(words[0]!)[0] ?? '').toUpperCase()
	}

	const first = Array.from(words[0]!)[0] ?? ''
	const second = Array.from(words[1]!)[0] ?? ''
	return `${first}${second}`.toUpperCase()
}

function _collectItemsFromElement(
	root: Element,
	out: BrNavigationRailItem<any>[]
): void {
	const children = root.children
	for (let i = 0; i < children.length; i++) {
		const child = children[i]
		if (!(child instanceof Element)) {
			continue
		}

		const item = _itemByElement.get(child)
		if (item) {
			out.push(item)
		}
		else {
			_collectItemsFromElement(child, out)
		}
	}
}

/**
 * Navigation item for `BrNavigationRail`. Supports level-1 items with optional
 * level-2 child `BrNavigationRailItem`s, icon or automatic initials in collapsed mode,
 * badges, tooltips when labels are hidden, inline expansion, and collapsed flyout menus.
 */
export class BrNavigationRailItem<T extends string = string> extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#options          : BrNavigationRailItemOptions<T>
	#resolvedOptions ?: BrNavigationRailItemOptions<T>
	#children        ?: OptionalComponentChildren
	#rail            ?: BrNavigationRail<any>
	#parent          ?: BrNavigationRailItem<any>
	#level            = 1
	#rowComp         ?: BrElement<'div'>
	#controlComp     ?: BrElement<'a' | 'button'>
	#controlEl       ?: HTMLAnchorElement | HTMLButtonElement
	#tooltipComp     ?: BrTooltip
	#tooltipDisabled  = new State<boolean>(true)
	#tooltipLabel     = new State<string>('')
	#tooltipPos       = new State<any>(BrTooltip.Position.RightCenter)
	#indicatorComp   ?: BrElement<'span'>
	#iconEl          ?: HTMLSpanElement
	#initialsEl      ?: HTMLSpanElement
	#iconComp        ?: BrComponent<any>
	#labelComp       ?: BrElement<'span'>
	#badgeComp       ?: BrElement<'span'>
	#chevronEl       ?: HTMLSpanElement
	#chevronIcon     ?: BrIcon
	#chevronBtnEl    ?: HTMLButtonElement
	#chevronBtnIcon  ?: BrIcon
	#groupComp       ?: BrElement<'div'>
	#groupContentEl  ?: HTMLDivElement
	#groupChangeCleanup?: () => void
	#refChildren      : BrComponent<any>[] = []
	#childItems       : BrNavigationRailItem<any>[] = []
	#childSubs        = new Map<number, () => void>()
	#subscribers      : (() => void)[] = []
	#routerBinding   ?: RouterLinkBinding
	#routerLocationSub?: () => void
	#lastSelectedChild?: BrNavigationRailItem<any>
	#expanded         = false
	#flyoutPopover   ?: BrPopover
	#flyoutOpen       = false
	#flyoutExtras     : Node[] = []
	#warnedDepth      = false

	/** Creates a navigation rail item with `options` and optional level-2 `children`. */
	constructor(
		options: BrNavigationRailItemOptions<T>,
		children?: OptionalComponentChildren
	) {
		super('div', options, undefined, _itemDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Resolved label string for this item. */
	public get label(): string {
		const opt = this.#resolvedOptions ?? this.#options
		return String(_readOption(opt?.label) ?? '')
	}

	/** Resolved selection value for this item, if any. */
	public get value(): T | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.value)
	}

	/** Whether this item is currently disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.disabled))
	}

	/** Whether this item has level-2 child items (only applicable at level 1). */
	public get hasChildren(): boolean {
		return this.#level === 1 && this.#childItems.length > 0
	}

	/** Whether this item acts as a navigable destination (`href` or `value` set). */
	public get isPage(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.href) !== undefined || _readOption(opt?.value) !== undefined
	}

	/** Whether this item's inline group is expanded (or its flyout is open). */
	public get expanded(): boolean {
		return this.#expanded
	}

	/** Sets the expanded state of this item's child group. */
	public set expanded(next: boolean) {
		this.#setExpanded(next)
	}

	/** Whether this item is currently selected. */
	public get isSelected(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const explicit = _readOption(opt?.selected)
		if (explicit !== undefined) {
			return Boolean(explicit)
		}

		if (this.#routerBinding && this.#controlEl?.getAttribute('aria-current')) {
			return true
		}

		const val = this.value
		if (val !== undefined && this.#rail) {
			return this.#rail.value === val
		}

		return false
	}

	/** Whether the collapsed-mode flyout menu is currently open for this item. */
	public get isFlyoutOpen(): boolean {
		return this.#flyoutOpen
	}

	/** Returns the primary interactive `<button>` or `<a>` element when mounted. */
	public get controlElement(): HTMLAnchorElement | HTMLButtonElement | undefined {
		return this.#controlEl
	}

	/** Returns the child level-2 `BrNavigationRailItem` instances, if any. */
	public get childItems(): readonly BrNavigationRailItem<any>[] {
		return this.#childItems
	}

	/** Toggles the child group (or collapsed flyout) and returns the new open state. */
	public toggleExpanded(force?: boolean): boolean {
		if (!this.hasChildren || this.disabled) {
			return false
		}

		if (this.#rail?.resolvedMode === BrNavigationRail.Mode.Collapsed) {
			const next = force ?? !this.#flyoutOpen
			if (next) {
				this.#openFlyout()
			}
			else {
				this.closeFlyout()
			}

			return this.#flyoutOpen
		}

		const next = force ?? !this.#expanded
		this.#setExpanded(next)
		return this.#expanded
	}

	/** Closes the collapsed-mode flyout menu if currently open. */
	public closeFlyout(restoreFocus = false): void {
		if (!this.#flyoutOpen && !this.#flyoutPopover) {
			return
		}

		this.#flyoutOpen = false
		const pop = this.#flyoutPopover
		this.#restoreFlyoutNodes()
		if (pop) {
			this.#flyoutPopover = undefined
			pop.close()
			pop.remove()
		}

		this.#syncAriaAndVisuals()
		if (restoreFocus) {
			this.#controlEl?.focus()
		}
	}

	/** @internal Attaches this item to an owning `BrNavigationRail` at `level` (1 or 2). */
	public _attachToRail(
		rail: BrNavigationRail<any>,
		level: number,
		parent?: BrNavigationRailItem<any>
	): void {
		const changed = this.#rail !== rail || this.#level !== level || this.#parent !== parent
		this.#rail = rail
		this.#level = level
		this.#parent = parent

		if (this.#ref) {
			this.#ref.setAttribute(BrNavigationRailItem.Attributes.Level, String(level))
		}

		if (level > 1 && this.#refChildren.length > 0 && !this.#warnedDepth) {
			this.#warnedDepth = true
			console.warn(
				'BrNavigationRailItem: navigation rail supports at most 2 levels; '
				+ 'nested children on level-2 items are ignored.'
			)
		}

		if (changed) {
			this.#rebindRouter()
			this.#syncChildrenStructure()
		}

		this._syncFromRail()
	}

	/** @internal Synchronizes this item and its level-2 children with the owning rail's state. */
	public _syncFromRail(): void {
		const rail = this.#rail
		if (rail && rail.resolvedMode !== BrNavigationRail.Mode.Collapsed && this.#flyoutOpen) {
			this.closeFlyout()
		}

		this.#syncTooltipState()
		this.#syncRouterActive()
		this.#syncAriaAndVisuals()

		for (const child of this.#childItems) {
			child._syncFromRail()
		}

		this.#syncParentHasSelected()
	}

	/** @internal Returns this item's parent level-1 item, if this is a level-2 item. */
	public _getParent(): BrNavigationRailItem<any> | undefined {
		return this.#parent
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _itemDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		_itemByElement.set(ref, this)
		ref.classList.add(BrNavigationRailItem.Classes.Item)
		ref.setAttribute(BrNavigationRailItem.Attributes.Level, String(this.#level))

		const initialExpanded = _readOption(opt?.expanded)
		if (initialExpanded !== undefined) {
			this.#expanded = Boolean(initialExpanded)
		}

		const isLink = _readOption(opt?.href) !== undefined
		const rowComp = new BrElement('div', opt?.parts?.row)
		this.#rowComp = rowComp
		const rowEl = rowComp.element()
		rowEl.setAttribute(BrNavigationRailItem.Attributes.Row, '')

		const controlComp = new BrElement<'a' | 'button'>(
			isLink ? 'a' : 'button',
			opt?.parts?.control
		)
		this.#controlComp = controlComp
		const controlEl = controlComp.element()
		this.#controlEl = controlEl
		controlEl.setAttribute(BrNavigationRailItem.Attributes.Control, '')
		if (!isLink && controlEl.getAttribute('type') === null) {
			(controlEl as HTMLButtonElement).type = 'button'
		}

		const indicatorComp = new BrElement('span', opt?.parts?.indicator)
		this.#indicatorComp = indicatorComp
		const indicatorEl = indicatorComp.element()
		indicatorEl.setAttribute(BrNavigationRailItem.Attributes.Indicator, '')
		indicatorEl.setAttribute('aria-hidden', 'true')

		const iconEl = document.createElement('span')
		iconEl.setAttribute(BrNavigationRailItem.Attributes.Icon, '')
		this.#iconEl = iconEl

		const initialsEl = document.createElement('span')
		initialsEl.setAttribute(BrNavigationRailItem.Attributes.Initials, '')
		this.#initialsEl = initialsEl

		indicatorEl.append(iconEl, initialsEl)

		const labelComp = new BrElement('span', opt?.parts?.label)
		this.#labelComp = labelComp
		const labelEl = labelComp.element()
		labelEl.setAttribute(BrNavigationRailItem.Attributes.Label, '')

		controlEl.append(indicatorEl, labelEl)

		const tooltipComp = withoutDefaults(() => new BrTooltip({
			content: this.#tooltipLabel,
			disabled: this.#tooltipDisabled,
			target: BrTooltip.Target.Anchor,
			position: this.#tooltipPos,
			ariaMode: BrTooltip.AriaMode.None,
		}, [controlComp]))
		this.#tooltipComp = tooltipComp
		rowEl.append(...tooltipComp.nodes())

		ref.append(rowEl)

		manageChildren(
			this.#children,
			this.#refChildren,
			this.#subscribers,
			this.#childSubs,
			() => this.#syncChildrenStructure()
		)

		const stateProps: unknown[] = [
			opt?.label,
			opt?.icon,
			opt?.initials,
			opt?.value,
			opt?.href,
			opt?.target,
			opt?.rel,
			opt?.download,
			opt?.selected,
			opt?.disabled,
			opt?.badge,
		]
		for (const prop of stateProps) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#syncAll()))
			}
		}

		if (opt?.expanded instanceof State) {
			this.#subscribers.push(opt.expanded.subscribe((next) => {
				this.#expanded = Boolean(next)
				this.#syncAriaAndVisuals()
			}))
		}

		const onClick = (ev: MouseEvent) => this.#handleControlClick(ev)
		controlEl.addEventListener('click', onClick as EventListener)
		this.#subscribers.push(() => {
			controlEl.removeEventListener('click', onClick as EventListener)
		})

		this.#rebindRouter()
		this.#syncChildrenStructure()
		this.#syncAll()
	}

	#onRemove(): void {
		this.closeFlyout()
		this.#routerBinding?.cleanup()
		this.#routerBinding = undefined
		this.#routerLocationSub?.()
		this.#routerLocationSub = undefined
		this.#lastSelectedChild = undefined

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		for (const fn of this.#childSubs.values()) {
			fn()
		}
		this.#childSubs.clear()
		this.#refChildren.forEach(c => c.remove())
		this.#refChildren.length = 0
		this.#childItems.length = 0

		this.#iconComp?.remove()
		this.#iconComp = undefined
		this.#chevronIcon?.remove()
		this.#chevronIcon = undefined
		this.#chevronBtnIcon?.remove()
		this.#chevronBtnIcon = undefined
		this.#badgeComp?.remove()
		this.#badgeComp = undefined
		this.#indicatorComp?.remove()
		this.#indicatorComp = undefined
		this.#labelComp?.remove()
		this.#labelComp = undefined
		this.#tooltipComp?.remove()
		this.#tooltipComp = undefined
		this.#controlComp?.remove()
		this.#controlComp = undefined
		this.#rowComp?.remove()
		this.#rowComp = undefined
		this.#groupChangeCleanup?.()
		this.#groupChangeCleanup = undefined
		this.#groupComp?.remove()
		this.#groupComp = undefined

		if (this.#ref) {
			_itemByElement.delete(this.#ref)
		}

		this.#ref = undefined
		this.#controlEl = undefined
		this.#iconEl = undefined
		this.#initialsEl = undefined
		this.#chevronEl = undefined
		this.#chevronBtnEl = undefined
		this.#groupContentEl = undefined
		this.#rail = undefined
		this.#parent = undefined
		this.#resolvedOptions = undefined
	}

	#setExpanded(next: boolean): void {
		if (this.#expanded === next) {
			return
		}

		this.#expanded = next
		if (this.#options?.expanded instanceof State) {
			this.#options.expanded.set(next)
		}

		this.#syncAriaAndVisuals()
	}

	#rebindRouter(): void {
		this.#routerBinding?.cleanup()
		this.#routerBinding = undefined
		this.#routerLocationSub?.()
		this.#routerLocationSub = undefined

		const controlEl = this.#controlEl
		if (!controlEl || controlEl.tagName?.toUpperCase() !== 'A') {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const routerOpt = opt?.router ?? this.#rail?._getRouterOptions()
		if (!routerOpt) {
			return
		}

		const routerOptions: RouterLinkOptions = typeof routerOpt === 'object'
			&& 'router' in routerOpt
			? {
				...routerOpt,
				...(opt?.router !== undefined ? { router: opt.router } : {}),
				...(opt?.replace !== undefined ? { replace: opt.replace } : {}),
				...(opt?.exact !== undefined ? { exact: opt.exact } : {}),
				...(opt?.ariaCurrent !== undefined ? { ariaCurrent: opt.ariaCurrent } : {}),
			}
			: {
				router: routerOpt as RouterLinkOptions['router'],
				replace: opt?.replace,
				exact: opt?.exact,
				ariaCurrent: opt?.ariaCurrent,
			}

		this.#routerBinding = bindRouterLink(
			controlEl as HTMLAnchorElement,
			routerOptions,
			() => _readOption(opt?.href),
			() => _readOption(opt?.target),
			() => _readOption(opt?.download),
			() => this.disabled
		)

		const router = routerOptions.router === true
			? Router.default
			: routerOptions.router
		if (router && typeof router === 'object' && 'location' in router) {
			this.#routerLocationSub = router.location.subscribe(() => {
				this.#syncAriaAndVisuals()
				if (this.#parent) {
					this.#parent.#syncParentHasSelected()
				}
			})
		}
	}

	#syncRouterActive(): void {
		this.#routerBinding?.syncActive()
	}

	#handleControlClick(ev: MouseEvent): void {
		if (this.disabled) {
			ev.preventDefault()
			return
		}

		const isCollapsed = this.#rail?.resolvedMode === BrNavigationRail.Mode.Collapsed

		if (this.hasChildren) {
			if (isCollapsed) {
				ev.preventDefault()
				this.toggleExpanded()
				return
			}

			if (!this.isPage) {
				ev.preventDefault()
				this.toggleExpanded()
				return
			}

			this.toggleExpanded()
		}

		this.#activateItem(ev)
	}

	#activateItem(ev?: Event): void {
		const opt = this.#resolvedOptions ?? this.#options
		if (this.value !== undefined) {
			this.#rail?._selectItem(this.value, this)
		}

		opt?.onSelect?.(ev)
		this.#parent?.closeFlyout()

		if (this.#rail?.isModal.value) {
			this.#rail.close()
		}
	}

	#syncChildrenStructure(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		if (this.#level > 1 || this.#refChildren.length === 0) {
			if (this.#level > 1 && this.#refChildren.length > 0 && !this.#warnedDepth) {
				this.#warnedDepth = true
				console.warn(
					'BrNavigationRailItem: navigation rail supports at most 2 levels; '
					+ 'nested children on level-2 items are ignored.'
				)
			}

			this.#childItems.length = 0
			this.#groupChangeCleanup?.()
			this.#groupChangeCleanup = undefined
			this.#groupComp?.remove()
			this.#groupComp = undefined
			this.#groupContentEl = undefined
			this.#syncChevrons()
			this.#syncAriaAndVisuals()
			this.#syncParentHasSelected()
			return
		}

		if (!this.#groupComp) {
			const groupComp = new BrElement('div', opt?.parts?.group)
			this.#groupComp = groupComp
			const groupEl = groupComp.element()
			groupEl.setAttribute(BrNavigationRailItem.Attributes.Group, '')
			groupEl.setAttribute('role', 'group')

			const contentEl = document.createElement('div')
			contentEl.setAttribute(BrNavigationRailItem.Attributes.GroupContent, '')
			this.#groupContentEl = contentEl
			groupEl.append(contentEl)
			ref.append(groupEl)

			this.#groupChangeCleanup?.()
			this.#groupChangeCleanup = onChildrenChange(contentEl, () => {
				if (!this.#flyoutOpen) {
					this.#syncChildItemsFromDom()
				}
			}, { subtree: true })
		}

		if (this.#groupContentEl && !this.#flyoutOpen) {
			renderChildren(this.#groupContentEl, this.#refChildren)
		}

		this.#syncChildItemsFromDom()
	}

	#syncChildItemsFromDom(): void {
		const found: BrNavigationRailItem<any>[] = []
		if (this.#groupContentEl) {
			_collectItemsFromElement(this.#groupContentEl, found)
		}
		this.#childItems = found

		if (this.#rail) {
			for (const child of this.#childItems) {
				child._attachToRail(this.#rail, 2, this)
			}
		}

		this.#syncChevrons()
		this.#syncAriaAndVisuals()
		this.#syncParentHasSelected()
	}

	#syncChevrons(): void {
		const rowEl = this.#rowComp?.element()
		const controlEl = this.#controlEl
		if (!rowEl || !controlEl) {
			return
		}

		const needInlineChevron = this.hasChildren && !this.isPage
		const needSeparateChevron = this.hasChildren && this.isPage

		if (needInlineChevron) {
			if (!this.#chevronEl) {
				const span = document.createElement('span')
				span.setAttribute(BrNavigationRailItem.Attributes.Chevron, '')
				span.setAttribute('aria-hidden', 'true')
				const icon = new BrIcon(ChevronRight)
				this.#chevronIcon = icon
				span.append(icon.element())
				this.#chevronEl = span
				controlEl.append(span)
			}
		}
		else if (this.#chevronEl) {
			this.#chevronIcon?.remove()
			this.#chevronIcon = undefined
			this.#chevronEl.remove()
			this.#chevronEl = undefined
		}

		if (needSeparateChevron) {
			if (!this.#chevronBtnEl) {
				const btn = document.createElement('button')
				btn.type = 'button'
				btn.setAttribute(BrNavigationRailItem.Attributes.ChevronButton, '')
				const icon = new BrIcon(ChevronRight)
				this.#chevronBtnIcon = icon
				btn.append(icon.element())
				const onChevronClick = (ev: Event) => {
					ev.stopPropagation()
					this.toggleExpanded()
				}
				btn.addEventListener('click', onChevronClick)
				this.#subscribers.push(() => {
					btn.removeEventListener('click', onChevronClick)
				})
				this.#chevronBtnEl = btn
				rowEl.append(btn)
			}
		}
		else if (this.#chevronBtnEl) {
			this.#chevronBtnIcon?.remove()
			this.#chevronBtnIcon = undefined
			this.#chevronBtnEl.remove()
			this.#chevronBtnEl = undefined
		}
	}

	#syncAll(): void {
		this.#syncLabelAndInitials()
		this.#syncIcon()
		this.#syncBadge()
		this.#syncChevrons()
		this.#syncLinkAttributes()
		this.#syncTooltipState()
		this.#syncAriaAndVisuals()
		if (this.#parent) {
			this.#parent.#syncParentHasSelected()
		}
	}

	#syncLabelAndInitials(): void {
		const opt = this.#resolvedOptions ?? this.#options
		const label = this.label
		const labelEl = this.#labelComp?.element()
		if (labelEl) {
			labelEl.textContent = label
		}

		this.#tooltipLabel.set(label)

		const customInitials = _readOption(opt?.initials)
		const initials = customInitials && customInitials.trim() !== ''
			? customInitials.trim()
			: _computeInitials(label)
		if (this.#initialsEl) {
			this.#initialsEl.textContent = initials
		}

		if (this.#chevronBtnEl) {
			this.#chevronBtnEl.setAttribute('aria-label', `Toggle ${label}`)
		}
	}

	#syncIcon(): void {
		const ref = this.#ref
		const iconEl = this.#iconEl
		const initialsEl = this.#initialsEl
		if (!ref || !iconEl || !initialsEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const iconVal = _readOption(opt?.icon)

		this.#iconComp?.remove()
		this.#iconComp = undefined
		iconEl.replaceChildren()

		if (iconVal !== undefined && iconVal !== '') {
			ref.removeAttribute(BrNavigationRailItem.Attributes.NoIcon)
			if (iconVal instanceof BrComponent) {
				this.#iconComp = iconVal
				iconEl.append(...iconVal.nodes())
			}
			else {
				const icon = new BrIcon(iconVal)
				this.#iconComp = icon
				iconEl.append(icon.element())
			}
			initialsEl.setAttribute('hidden', '')
			iconEl.removeAttribute('hidden')
		}
		else {
			ref.setAttribute(BrNavigationRailItem.Attributes.NoIcon, '')
			iconEl.setAttribute('hidden', '')
			initialsEl.removeAttribute('hidden')
		}
	}

	#syncBadge(): void {
		const controlEl = this.#controlEl
		if (!controlEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const badgeVal = _readOption(opt?.badge)
		const showBadge = badgeVal !== undefined && badgeVal !== false && badgeVal !== ''

		if (!showBadge) {
			this.#badgeComp?.remove()
			this.#badgeComp = undefined
			return
		}

		if (!this.#badgeComp) {
			const comp = new BrElement('span', opt?.parts?.badge)
			this.#badgeComp = comp
			const el = comp.element()
			if (this.#chevronEl && this.#chevronEl.parentNode === controlEl) {
				controlEl.insertBefore(el, this.#chevronEl)
			}
			else {
				controlEl.append(el)
			}
		}

		const badgeEl = this.#badgeComp.element()
		if (badgeVal === true) {
			badgeEl.setAttribute(BrNavigationRailItem.Attributes.Badge, 'dot')
			badgeEl.textContent = ''
		}
		else {
			badgeEl.setAttribute(BrNavigationRailItem.Attributes.Badge, '')
			badgeEl.textContent = String(badgeVal)
		}
	}

	#syncLinkAttributes(): void {
		const controlEl = this.#controlEl
		if (!controlEl || controlEl.tagName?.toUpperCase() !== 'A') {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const rawHref = _readOption(opt?.href)
		const resolvedHref = this.#routerBinding?.resolveHref(rawHref) ?? rawHref

		if (resolvedHref && !this.disabled) {
			controlEl.setAttribute('href', resolvedHref)
		}
		else {
			controlEl.removeAttribute('href')
		}

		const target = _readOption(opt?.target)
		if (target) {
			controlEl.setAttribute('target', target)
		}
		else {
			controlEl.removeAttribute('target')
		}

		const rel = _readOption(opt?.rel)
		if (rel) {
			controlEl.setAttribute('rel', rel)
		}
		else {
			controlEl.removeAttribute('rel')
		}

		const download = _readOption(opt?.download)
		if (download === true) {
			controlEl.setAttribute('download', '')
		}
		else if (typeof download === 'string') {
			controlEl.setAttribute('download', download)
		}
		else {
			controlEl.removeAttribute('download')
		}
	}

	#syncTooltipState(): void {
		const rail = this.#rail
		const shouldShowTooltip = Boolean(
			rail
			&& this.#level === 1
			&& rail.resolvedMode === BrNavigationRail.Mode.Collapsed
			&& rail.hideLabel
			&& !this.disabled
		)

		this.#tooltipDisabled.set(!shouldShowTooltip)
		this.#tooltipPos.set(
			rail?.side === BrNavigationRail.Side.Right
				? BrTooltip.Position.LeftCenter
				: BrTooltip.Position.RightCenter
		)
	}

	#syncAriaAndVisuals(): void {
		const ref = this.#ref
		const controlEl = this.#controlEl
		if (!ref || !controlEl) {
			return
		}

		const disabled = this.disabled
		if (disabled) {
			ref.setAttribute('aria-disabled', 'true')
			controlEl.setAttribute('aria-disabled', 'true')
			if (controlEl.tagName?.toUpperCase() === 'BUTTON') {
				(controlEl as HTMLButtonElement).disabled = true
			}
		}
		else {
			ref.removeAttribute('aria-disabled')
			controlEl.removeAttribute('aria-disabled')
			if (controlEl.tagName?.toUpperCase() === 'BUTTON') {
				(controlEl as HTMLButtonElement).disabled = false
			}
		}

		const rail = this.#rail
		const isCollapsed = rail?.resolvedMode === BrNavigationRail.Mode.Collapsed
		const hideLabel = Boolean(isCollapsed && rail?.hideLabel && this.#level === 1)

		if (hideLabel) {
			controlEl.setAttribute('aria-label', this.label)
		}
		else {
			controlEl.removeAttribute('aria-label')
		}

		const selected = this.isSelected
		if (selected) {
			ref.setAttribute(BrNavigationRailItem.Attributes.Selected, '')
			if (!this.#routerBinding) {
				controlEl.setAttribute('aria-current', 'page')
			}
		}
		else {
			ref.removeAttribute(BrNavigationRailItem.Attributes.Selected)
			if (!this.#routerBinding) {
				controlEl.removeAttribute('aria-current')
			}
		}

		if (this.hasChildren) {
			if (this.#expanded && !isCollapsed) {
				ref.setAttribute(BrNavigationRailItem.Attributes.Expanded, '')
			}
			else {
				ref.removeAttribute(BrNavigationRailItem.Attributes.Expanded)
			}

			if (isCollapsed) {
				controlEl.setAttribute('aria-haspopup', 'menu')
				controlEl.setAttribute('aria-expanded', String(this.#flyoutOpen))
			}
			else if (!this.isPage) {
				controlEl.removeAttribute('aria-haspopup')
				controlEl.setAttribute('aria-expanded', String(this.#expanded))
			}
			else {
				controlEl.removeAttribute('aria-haspopup')
				controlEl.removeAttribute('aria-expanded')
			}

			if (this.#chevronBtnEl) {
				this.#chevronBtnEl.setAttribute('aria-expanded', String(this.#expanded))
				this.#chevronBtnEl.disabled = disabled
			}
		}
		else {
			ref.removeAttribute(BrNavigationRailItem.Attributes.Expanded)
			controlEl.removeAttribute('aria-haspopup')
			controlEl.removeAttribute('aria-expanded')
		}
	}

	#syncParentHasSelected(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const selectedChild = this.#childItems.find(c => c.isSelected)
		const prevSelectedChild = this.#lastSelectedChild
		this.#lastSelectedChild = selectedChild

		if (selectedChild) {
			ref.setAttribute(BrNavigationRailItem.Attributes.HasSelected, '')
			// Auto-open only when a different child becomes selected so manual collapse stays intact
			if (selectedChild !== prevSelectedChild && this.hasChildren) {
				this.#setExpanded(true)
			}
		}
		else {
			ref.removeAttribute(BrNavigationRailItem.Attributes.HasSelected)
		}
	}

	#openFlyout(): void {
		const controlEl = this.#controlEl
		const groupContentEl = this.#groupContentEl
		if (!controlEl || !groupContentEl || !this.hasChildren || this.#flyoutOpen) {
			return
		}

		this.#rail?._closeOtherFlyouts(this)

		const position = this.#rail?.side === BrNavigationRail.Side.Right
			? BrPopover.Position.LeftCenterToBottom
			: BrPopover.Position.RightCenterToBottom

		const onToggle = (ev: Event) => {
			const toggleEv = ev as Event & { newState?: string }
			if (toggleEv.newState === 'closed' && this.#flyoutPopover === popover) {
				this.#flyoutOpen = false
				this.#restoreFlyoutNodes()
				this.#flyoutPopover = undefined
				popover.remove()
				this.#syncAriaAndVisuals()
			}
		}

		const onKeyDown = (ev: KeyboardEvent) => {
			if (isEditableTarget(ev.target)) {
				return
			}

			if (ev.key === 'Escape') {
				ev.stopPropagation()
				this.closeFlyout(true)
			}
		}

		const popover = withoutDefaults(() => new BrPopover({
			className: BrNavigationRail.Classes.Flyout,
			mode: BrPopover.Mode.Auto,
			role: BrPopover.Role.Menu,
			ariaLabel: this.label,
			anchor: controlEl,
			position,
			gap: 8,
			events: {
				toggle: onToggle,
				keydown: onKeyDown,
			},
			onCreate: (popEl) => {
				if (this.#rail) {
					popEl.setAttribute(BrNavigationRail.Attributes.Size, this.#rail.size)
				}

				this.#flyoutExtras = []
				if (this.isPage) {
					const headerItem = this.#createFlyoutParentEntry()
					const divider = document.createElement('hr')
					divider.setAttribute(BrNavigationRail.Attributes.Divider, '')
					this.#flyoutExtras.push(headerItem, divider)
					popEl.append(headerItem, divider)
				}

				// Move existing level-2 item DOM nodes into the flyout so state/listeners stay intact
				const childNodes = Array.from(groupContentEl.childNodes ?? (groupContentEl as any).children)
				for (const node of childNodes) {
					popEl.append(node)
				}
			},
		}, []))

		this.#flyoutPopover = popover
		this.#flyoutOpen = true

		const container = resolveConfigContainer(undefined, controlEl)
		if (container) {
			container.append(...withoutDefaults(() => popover.nodes()))
		}

		void popover.open({ anchor: controlEl, position })
		this.#syncAriaAndVisuals()
	}

	#createFlyoutParentEntry(): HTMLElement {
		const wrapper = document.createElement('div')
		wrapper.classList.add(BrNavigationRailItem.Classes.Item)
		wrapper.setAttribute(BrNavigationRailItem.Attributes.Level, '1')
		if (this.isSelected) {
			wrapper.setAttribute(BrNavigationRailItem.Attributes.Selected, '')
		}

		const row = document.createElement('div')
		row.setAttribute(BrNavigationRailItem.Attributes.Row, '')

		const opt = this.#resolvedOptions ?? this.#options
		const rawHref = _readOption(opt?.href)
		const isLink = rawHref !== undefined
		const ctrl = document.createElement(isLink ? 'a' : 'button')
		ctrl.setAttribute(BrNavigationRailItem.Attributes.Control, '')
		if (isLink) {
			const resolved = this.#routerBinding?.resolveHref(rawHref) ?? rawHref
			if (resolved) {
				ctrl.setAttribute('href', resolved)
			}
		}
		else {
			(ctrl as HTMLButtonElement).type = 'button'
		}

		const labelSpan = document.createElement('span')
		labelSpan.setAttribute(BrNavigationRailItem.Attributes.Label, '')
		labelSpan.textContent = this.label
		ctrl.append(labelSpan)

		ctrl.addEventListener('click', (ev) => {
			if (isLink && this.#controlEl) {
				ev.preventDefault()
				this.closeFlyout()
				this.#activateItem(ev)
				const routerOpt = opt?.router ?? this.#rail?._getRouterOptions()
				if (routerOpt && rawHref) {
					const routerObj = typeof routerOpt === 'object' && 'router' in routerOpt
						? routerOpt.router
						: routerOpt
					if (routerObj && typeof routerObj === 'object' && 'navigate' in routerObj) {
						routerObj.navigate(rawHref, { replace: opt?.replace })
					}
				}
				return
			}

			this.closeFlyout()
			this.#activateItem(ev)
		})

		row.append(ctrl)
		wrapper.append(row)
		return wrapper
	}

	#restoreFlyoutNodes(): void {
		const groupContentEl = this.#groupContentEl
		const popEl = this.#flyoutPopover?.popoverElement

		for (const extra of this.#flyoutExtras) {
			if ('remove' in extra && typeof extra.remove === 'function') {
				extra.remove()
			}
		}
		this.#flyoutExtras = []

		if (groupContentEl && popEl) {
			const remaining = Array.from(popEl.childNodes ?? (popEl as any).children)
			for (const node of remaining) {
				groupContentEl.append(node)
			}
			this.#syncChildItemsFromDom()
		}
	}

	/** Scoped default provider propagating `BrNavigationRailItemDefaultOptions`. */
	static Default: BrDefaultProvider<BrNavigationRailItemDefaultOptions> = _itemDefault.Default

	/** CSS class names applied by `BrNavigationRailItem`. */
	static Classes = {
		Item: 'br:navigation-rail-item',
	} as const

	/** Attribute names managed by `BrNavigationRailItem`. */
	static Attributes = {
		Level        : 'br:level',
		Row          : 'br:row',
		Control      : 'br:control',
		Indicator    : 'br:indicator',
		Icon         : 'br:icon',
		Initials     : 'br:initials',
		Label        : 'br:label',
		Badge        : 'br:badge',
		Chevron      : 'br:chevron',
		ChevronButton: 'br:chevron-btn',
		Group        : 'br:group',
		GroupContent : 'br:group-content',
		Selected     : 'br:selected',
		HasSelected  : 'br:has-selected',
		Expanded     : 'br:expanded',
		NoIcon       : 'br:no-icon',
	} as const
}

/**
 * Material Design 3 inspired navigation rail with a circle indicator in collapsed mode,
 * full-row pill indicator in expanded mode, automatic modal drawer below a configurable
 * breakpoint, two-level tree navigation with flyouts, and external trigger binding.
 */
export class BrNavigationRail<T extends string = string> extends BrElement<'div'> {
	#ref                  ?: HTMLDivElement
	#options               : BrNavigationRailOptions<T>
	#resolvedOptions      ?: BrNavigationRailOptions<T>
	#children             ?: OptionalComponentChildren
	#panelComp            ?: BrElement<'dialog'>
	#panelEl              ?: HTMLDialogElement
	#headerComp           ?: BrElement<'header'>
	#navComp              ?: BrElement<'nav'>
	#navEl                ?: HTMLElement
	#footerComp           ?: BrElement<'footer'>
	#refHeader             : BrComponent<any>[] = []
	#refChildren           : BrComponent<any>[] = []
	#refFooter             : BrComponent<any>[] = []
	#headerSubs            = new Map<number, () => void>()
	#childSubs             = new Map<number, () => void>()
	#footerSubs            = new Map<number, () => void>()
	#items                 : BrNavigationRailItem<any>[] = []
	#subscribers           : (() => void)[] = []
	#mediaCleanup         ?: () => void
	#mode                  : BrNavigationRailMode = 'collapsed'
	#isModal               = new State<boolean>(false)
	#wantOpen              = false
	#value                ?: T
	#pointerDownInside     = false
	#suppressCloseSync     = false
	#triggers              = new Set<{ el: Element, cleanup: () => void }>()
	#lastTriggerEl        ?: HTMLElement
	#overlayOutsideCleanup?: () => void

	/** Creates a navigation rail with `options` and `children` (items and any other elements). */
	constructor(
		options: BrNavigationRailOptions<T> = {},
		children?: OptionalComponentChildren
	) {
		super('div', options, undefined, _railDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Reactive read-only state indicating whether the rail is currently in modal drawer mode. */
	public get isModal(): State<boolean> {
		return this.#isModal
	}

	/** Wide-screen expansion mode (`'collapsed'` or `'expanded'`). */
	public get mode(): BrNavigationRailMode {
		return this.#mode
	}

	/** Active rendered mode (`'collapsed'`, `'expanded'`, or `'modal'`). */
	public get resolvedMode(): BrNavigationRailResolvedMode {
		if (this.#isModal.value) {
			return BrNavigationRail.Mode.Modal
		}

		return this.#mode
	}

	/** Whether the modal drawer is currently open. */
	public get isOpen(): boolean {
		return Boolean(this.#isModal.value && (this.#panelEl?.open || this.#wantOpen))
	}

	/** Whether the rail is visually expanded (wide-screen expanded or open modal drawer). */
	public get isExpanded(): boolean {
		return this.#isModal.value ? this.isOpen : this.#mode === 'expanded'
	}

	/** Resolved expanded layout behavior (`'push'` or `'overlay'`). */
	public get layout(): BrNavigationRailLayout {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.layout)
		return isValidEnumValue(raw, BrNavigationRail.Layout)
			? raw
			: BrNavigationRail.Layout.Push
	}

	/** Resolved edge placement (`'left'` or `'right'`). */
	public get side(): BrNavigationRailSide {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.side)
		return isValidEnumValue(raw, BrNavigationRail.Side)
			? raw
			: BrNavigationRail.Side.Left
	}

	/** Resolved item size preset (`'small'` or `'medium'`). */
	public get size(): BrNavigationRailSize {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.size)
		return isValidEnumValue(raw, BrNavigationRail.Size)
			? raw
			: BrNavigationRail.Size.Medium
	}

	/** Whether labels are hidden in collapsed mode. */
	public get hideLabel(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.hideLabel))
	}

	/** Whether the bottom border of the header slot is hidden. */
	public get hideHeaderBorder(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.hideHeaderBorder))
	}

	/** Whether the top border of the footer slot is hidden. */
	public get hideFooterBorder(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.hideFooterBorder))
	}

	/** Currently selected item value, if any. */
	public get value(): T | undefined {
		return this.#value
	}

	/** Sets the selected item value programmatically. */
	public set value(next: T | undefined) {
		this.#setValue(next, undefined, false)
	}

	/**
	 * Toggles the rail: switches `collapsed` <-> `expanded` on wide viewports,
	 * or opens/closes the modal drawer on narrow viewports.
	 */
	public toggle(): boolean {
		if (this.#isModal.value) {
			if (this.isOpen) {
				this.close()
				return false
			}

			this.show()
			return true
		}

		if (this.#mode === 'expanded') {
			this.collapse()
			return false
		}

		this.expand()
		return true
	}

	/** Expands the rail on wide viewports, or opens the modal drawer on narrow viewports. */
	public expand(): void {
		if (this.#isModal.value) {
			this.show()
			return
		}

		this.#setMode('expanded')
	}

	/** Collapses the rail on wide viewports, or closes the modal drawer on narrow viewports. */
	public collapse(): void {
		if (this.#isModal.value) {
			this.close()
			return
		}

		this.#setMode('collapsed')
	}

	/** Opens the modal drawer (when in modal mode) and syncs reactive `open` state. */
	public show(): void {
		this.#wantOpen = true
		if (this.#options?.open instanceof State) {
			this.#options.open.set(true)
		}

		this.#applyModalOpen(true)
		this.#syncTriggers()
	}

	/** Closes the modal drawer and syncs reactive `open` state. */
	public close(): void {
		this.#wantOpen = false
		if (this.#options?.open instanceof State) {
			this.#options.open.set(false)
		}

		this.#applyModalOpen(false)
		this.#syncTriggers()
	}

	/**
	 * Binds an external trigger button or component so its `aria-controls` and
	 * `aria-expanded` stay synced with the rail and focus returns to it when a
	 * modal drawer closes. Returns an unbind function.
	 */
	public bindTrigger(target: Element | BrComponent<any>): () => void {
		const el = target instanceof BrComponent ? target.element() : target
		const panelId = this.#ensurePanelId()
		if (panelId) {
			el.setAttribute('aria-controls', panelId)
		}
		el.setAttribute('aria-expanded', String(this.isExpanded))

		const onTriggerClick = () => {
			if (el instanceof Element) {
				this.#lastTriggerEl = el as HTMLElement
			}
		}

		el.addEventListener('click', onTriggerClick)

		const entry = {
			el,
			cleanup: () => {
				el.removeEventListener('click', onTriggerClick)
				el.removeAttribute('aria-controls')
				el.removeAttribute('aria-expanded')
			},
		}
		this.#triggers.add(entry)

		return () => {
			if (this.#triggers.delete(entry)) {
				entry.cleanup()
			}
		}
	}

	/** @internal Returns router options configured on this rail, if any. */
	public _getRouterOptions(): RouterLinkOptions | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		if (!opt?.router) {
			return undefined
		}

		return {
			router: opt.router,
			replace: opt.replace,
			exact: opt.exact,
			ariaCurrent: opt.ariaCurrent,
		}
	}

	/** @internal Called by child items when selected by user interaction. */
	public _selectItem(nextValue: T, item: BrNavigationRailItem<T>): void {
		this.#setValue(nextValue, item, true)
	}

	/** @internal Closes any open flyouts on other items before opening a new one. */
	public _closeOtherFlyouts(except?: BrNavigationRailItem<any>): void {
		for (const item of this.#items) {
			if (item !== except && item.isFlyoutOpen) {
				item.closeFlyout()
			}
		}
	}

	#isDismissible(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.dismissible) ?? true
	}

	#ensurePanelId(): string | undefined {
		const panelEl = this.#panelEl
		if (!panelEl) {
			return undefined
		}

		let id = panelEl.getAttribute('id')
		if (!id) {
			id = `br-nav-rail-${++_panelIdCounter}`
			panelEl.setAttribute('id', id)
		}

		return id
	}

	#setMode(next: BrNavigationRailMode): void {
		if (this.#mode === next) {
			return
		}

		this.#mode = next
		if (this.#options?.mode instanceof State) {
			this.#options.mode.set(next)
		}

		this.#syncAttributes()
		this.#syncItemsState()
		this.#syncTriggers()
		this.#syncOverlayOutsideListener()
	}

	#setValue(
		next: T | undefined,
		item: BrNavigationRailItem<T> | undefined,
		fireOnChange: boolean
	): void {
		if (this.#value === next) {
			return
		}

		this.#value = next
		if (this.#options?.value instanceof State) {
			(this.#options.value as State<T | undefined>).set(next)
		}

		this.#syncItemsState()
		this.#collapseIfOverlay()

		if (fireOnChange) {
			const resolvedItem = item ?? this.#findItemByValue(next)
			this.#options?.onChange?.(next, resolvedItem)
		}
	}

	#collapseIfOverlay(): void {
		if (
			this.resolvedMode === BrNavigationRail.Mode.Expanded
			&& this.layout === BrNavigationRail.Layout.Overlay
		) {
			this.collapse()
		}
	}

	#findItemByValue(val: T | undefined): BrNavigationRailItem<T> | undefined {
		if (val === undefined) {
			return undefined
		}

		for (const item of this.#items) {
			if (item.value === val) {
				return item
			}

			for (const child of item.childItems) {
				if (child.value === val) {
					return child
				}
			}
		}

		return undefined
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _railDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#pointerDownInside = false
		ref.classList.add(BrNavigationRail.Classes.Rail)

		const initialMode = _readOption(opt.mode)
		this.#mode = initialMode === 'expanded' ? 'expanded' : 'collapsed'

		const initialVal = opt.value instanceof State ? opt.value.value : opt.value
		this.#value = initialVal

		const initialOpen = _readOption(opt.open)
		this.#wantOpen = Boolean(initialOpen)

		const panelComp = new BrElement('dialog', opt.parts?.panel)
		this.#panelComp = panelComp
		const panelEl = panelComp.element()
		this.#panelEl = panelEl
		panelEl.setAttribute(BrNavigationRail.Attributes.Panel, '')

		const navComp = new BrElement('nav', opt.parts?.nav)
		this.#navComp = navComp
		const navEl = navComp.element()
		this.#navEl = navEl

		ref.append(panelEl)

		const onStructureUpdate = () => this.#updateHTMLStructure()
		manageChildren(
			opt.header,
			this.#refHeader,
			this.#subscribers,
			this.#headerSubs,
			onStructureUpdate
		)
		manageChildren(
			this.#children,
			this.#refChildren,
			this.#subscribers,
			this.#childSubs,
			onStructureUpdate
		)
		manageChildren(
			opt.footer,
			this.#refFooter,
			this.#subscribers,
			this.#footerSubs,
			onStructureUpdate
		)

		if (opt.mode instanceof State) {
			this.#subscribers.push(opt.mode.subscribe((next) => {
				const valid: BrNavigationRailMode = next === 'expanded' ? 'expanded' : 'collapsed'
				if (this.#mode !== valid) {
					this.#mode = valid
					this.#syncAttributes()
					this.#syncItemsState()
					this.#syncTriggers()
					this.#syncOverlayOutsideListener()
				}
			}))
		}

		if (opt.open instanceof State) {
			this.#subscribers.push(opt.open.subscribe((next) => {
				this.#wantOpen = Boolean(next)
				this.#applyModalOpen(this.#wantOpen)
				this.#syncTriggers()
			}))
		}

		if (opt.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe((next) => {
				if (this.#value !== next) {
					this.#value = next
					this.#syncItemsState()
					this.#collapseIfOverlay()
				}
			}))
		}

		const attrStates: unknown[] = [
			opt.layout,
			opt.side,
			opt.size,
			opt.hideLabel,
			opt.hideHeaderBorder,
			opt.hideFooterBorder,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#syncAttributes()
					this.#syncItemsState()
					this.#syncOverlayOutsideListener()
				}))
			}
		}

		if (opt.modalBreakpoint instanceof State) {
			this.#subscribers.push(opt.modalBreakpoint.subscribe(() => {
				this.#setupBreakpoint()
			}))
		}

		const onClose = () => {
			untrackOpenModal(panelEl)
			this.#pointerDownInside = false
			if (this.#suppressCloseSync) {
				return
			}

			this.#wantOpen = false
			if (this.#options?.open instanceof State) {
				this.#options.open.set(false)
			}

			this.#syncTriggers()
			if (this.#isModal.value) {
				this.#lastTriggerEl?.focus()
			}
		}

		const onCancel = (ev: Event) => {
			if (!this.#isModal.value || !this.#isDismissible()) {
				ev.preventDefault()
			}
		}

		const onPointerDown = (ev: PointerEvent) => {
			if (!this.#isModal.value) {
				return
			}

			if (ev.target !== panelEl) {
				this.#pointerDownInside = true
				return
			}

			const rect = panelEl.getBoundingClientRect()
			this.#pointerDownInside = _isPointInsideRect(ev, rect)
		}

		const onClick = (ev: MouseEvent) => {
			if (!this.#isModal.value) {
				return
			}

			const wasInside = this.#pointerDownInside
			this.#pointerDownInside = false
			if (wasInside || !this.#isDismissible() || ev.target !== panelEl) {
				return
			}

			if (ev.detail === 0 && ev.clientX === 0 && ev.clientY === 0) {
				return
			}

			const rect = panelEl.getBoundingClientRect()
			if (!_isPointInsideRect(ev, rect)) {
				this.close()
			}
		}

		const onKeyDown = (ev: KeyboardEvent) => this.#handleKeyDown(ev)

		panelEl.addEventListener('close', onClose)
		panelEl.addEventListener('cancel', onCancel)
		panelEl.addEventListener('pointerdown', onPointerDown)
		panelEl.addEventListener('click', onClick)
		navEl.addEventListener('keydown', onKeyDown)
		this.#subscribers.push(() => {
			panelEl.removeEventListener('close', onClose)
			panelEl.removeEventListener('cancel', onCancel)
			panelEl.removeEventListener('pointerdown', onPointerDown)
			panelEl.removeEventListener('click', onClick)
			navEl.removeEventListener('keydown', onKeyDown)
		})

		this.#setupBreakpoint()
		this.#syncAttributes()
		this.#updateHTMLStructure()
		this.#subscribers.push(onChildrenChange(navEl, () => this.#syncItemsFromDom(), {
			subtree: true,
		}))
		if (this.#isModal.value && this.#wantOpen) {
			this.#applyModalOpen(true)
		}
		this.#syncTriggers()
		this.#syncOverlayOutsideListener()
	}

	#onRemove(): void {
		this._closeOtherFlyouts()

		this.#overlayOutsideCleanup?.()
		this.#overlayOutsideCleanup = undefined

		this.#mediaCleanup?.()
		this.#mediaCleanup = undefined

		for (const entry of this.#triggers) {
			entry.cleanup()
		}
		this.#triggers.clear()
		this.#lastTriggerEl = undefined

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		if (this.#panelEl) {
			untrackOpenModal(this.#panelEl)
			if (this.#panelEl.open) {
				this.#suppressCloseSync = true
				this.#panelEl.close()
				this.#suppressCloseSync = false
			}
		}

		this.#headerComp?.remove()
		this.#navComp?.remove()
		this.#footerComp?.remove()
		this.#panelComp?.remove()

		for (const refs of [this.#refHeader, this.#refChildren, this.#refFooter]) {
			refs.forEach(v => v.remove())
			refs.length = 0
		}

		for (const subs of [this.#headerSubs, this.#childSubs, this.#footerSubs]) {
			for (const fn of subs.values()) {
				fn()
			}
			subs.clear()
		}

		this.#items.length = 0
		this.#ref = undefined
		this.#panelComp = undefined
		this.#panelEl = undefined
		this.#headerComp = undefined
		this.#navComp = undefined
		this.#navEl = undefined
		this.#footerComp = undefined
		this.#resolvedOptions = undefined
		this.#wantOpen = false
		this.#pointerDownInside = false
	}

	#setupBreakpoint(): void {
		this.#mediaCleanup?.()
		this.#mediaCleanup = undefined

		const opt = this.#resolvedOptions ?? this.#options
		const rawBp = _readOption(opt?.modalBreakpoint)
		const bp = rawBp === undefined ? '37.5rem' : rawBp

		if (bp === false || bp === '') {
			this.#applyModalState(false)
			return
		}

		const mq = createMediaQuery(`(max-width: ${bp})`)
		const stop = mq.subscribe((matches) => {
			this.#applyModalState(matches)
		}, true)
		this.#mediaCleanup = stop
	}

	#applyModalState(nextModal: boolean): void {
		const prev = this.#isModal.value
		if (prev === nextModal) {
			return
		}

		this.#isModal.set(nextModal)

		if (nextModal) {
			this._closeOtherFlyouts()
			this.#syncAttributes()
			this.#syncItemsState()
			if (this.#wantOpen) {
				this.#applyModalOpen(true)
			}
		}
		else {
			if (this.#panelEl?.open) {
				this.#suppressCloseSync = true
				this.#panelEl.close()
				this.#suppressCloseSync = false
			}

			this.#panelEl?.removeAttribute('aria-modal')
			this.#syncAttributes()
			this.#syncItemsState()
		}

		this.#syncTriggers()
		this.#syncOverlayOutsideListener()
	}

	#syncOverlayOutsideListener(): void {
		const shouldListen = this.resolvedMode === BrNavigationRail.Mode.Expanded
			&& this.layout === BrNavigationRail.Layout.Overlay

		if (!shouldListen) {
			this.#overlayOutsideCleanup?.()
			this.#overlayOutsideCleanup = undefined
			return
		}

		if (this.#overlayOutsideCleanup || typeof document === 'undefined') {
			return
		}

		const onPointerDown = (ev: Event) => {
			const target = ev.target as Node | null
			if (!target) {
				return
			}

			if (this.#panelEl?.contains(target) || this.#ref?.contains(target)) {
				return
			}

			for (const entry of this.#triggers) {
				if (entry.el.contains(target)) {
					return
				}
			}

			this.collapse()
		}

		document.addEventListener('pointerdown', onPointerDown, true)
		this.#overlayOutsideCleanup = () => {
			document.removeEventListener('pointerdown', onPointerDown, true)
		}
	}

	#applyModalOpen(nextOpen: boolean): void {
		const panelEl = this.#panelEl
		if (!panelEl || !this.#isModal.value) {
			return
		}

		if (nextOpen) {
			panelEl.setAttribute('aria-modal', 'true')
			if (panelEl.open) {
				return
			}

			if (!panelEl.isConnected) {
				queueMicrotask(() => {
					if (
						this.#panelEl?.isConnected
						&& this.#isModal.value
						&& this.#wantOpen
						&& !this.#panelEl.open
					) {
						this.#panelEl.showModal()
						trackOpenModal(this.#panelEl)
					}
				})
				return
			}

			panelEl.showModal()
			trackOpenModal(panelEl)
		}
		else {
			untrackOpenModal(panelEl)
			if (!panelEl.open) {
				return
			}

			panelEl.close()
		}
	}

	#syncAttributes(): void {
		const ref = this.#ref
		const navEl = this.#navEl
		const panelEl = this.#panelEl
		if (!ref || !navEl || !panelEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const resolvedMode = this.resolvedMode

		ref.setAttribute(BrNavigationRail.Attributes.Mode, resolvedMode)
		ref.setAttribute(BrNavigationRail.Attributes.Layout, this.layout)
		ref.setAttribute(BrNavigationRail.Attributes.Side, this.side)
		ref.setAttribute(BrNavigationRail.Attributes.Size, this.size)

		if (this.hideLabel) {
			ref.setAttribute(BrNavigationRail.Attributes.HideLabel, '')
		}
		else {
			ref.removeAttribute(BrNavigationRail.Attributes.HideLabel)
		}

		if (this.hideHeaderBorder) {
			ref.setAttribute(BrNavigationRail.Attributes.HideHeaderBorder, '')
		}
		else {
			ref.removeAttribute(BrNavigationRail.Attributes.HideHeaderBorder)
		}

		if (this.hideFooterBorder) {
			ref.setAttribute(BrNavigationRail.Attributes.HideFooterBorder, '')
		}
		else {
			ref.removeAttribute(BrNavigationRail.Attributes.HideFooterBorder)
		}

		if (this.#isModal.value) {
			panelEl.setAttribute('aria-modal', 'true')
		}
		else {
			panelEl.removeAttribute('aria-modal')
		}

		const ariaLabel = _readOption(opt?.ariaLabel)
		const ariaLabelledBy = _readOption(opt?.ariaLabelledBy)
		const ariaDescribedBy = _readOption(opt?.ariaDescribedBy)

		if (ariaLabelledBy) {
			navEl.setAttribute('aria-labelledby', ariaLabelledBy)
			navEl.removeAttribute('aria-label')
		}
		else {
			navEl.removeAttribute('aria-labelledby')
			navEl.setAttribute('aria-label', ariaLabel || 'Navigation')
		}

		if (ariaDescribedBy) {
			navEl.setAttribute('aria-describedby', ariaDescribedBy)
		}
		else {
			navEl.removeAttribute('aria-describedby')
		}
	}

	#syncOptionalSection<K extends 'header' | 'footer'>(
		tag: K,
		attrName: string,
		existing: BrElement<K> | undefined,
		partOpts: BrElementOptions<K> | undefined,
		refs: BrComponent<any>[],
		sections: Node[]
	): BrElement<K> | undefined {
		if (refs.length === 0) {
			existing?.remove()
			return undefined
		}

		const comp = existing ?? new BrElement(tag, partOpts)
		const el = comp.element()
		el.setAttribute(attrName, '')
		renderChildren(el, refs)
		sections.push(el)
		return comp
	}

	#updateHTMLStructure(): void {
		const panelEl = this.#panelEl
		const navEl = this.#navEl
		if (!panelEl || !navEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const sections: Node[] = []

		this.#headerComp = this.#syncOptionalSection(
			'header',
			BrNavigationRail.Attributes.Header,
			this.#headerComp,
			opt?.parts?.header,
			this.#refHeader,
			sections
		)

		renderChildren(navEl, this.#refChildren)
		sections.push(navEl)

		this.#footerComp = this.#syncOptionalSection(
			'footer',
			BrNavigationRail.Attributes.Footer,
			this.#footerComp,
			opt?.parts?.footer,
			this.#refFooter,
			sections
		)

		syncChildren(panelEl, sections)
		this.#syncItemsFromDom()
	}

	#syncItemsFromDom(): void {
		const navEl = this.#navEl
		if (!navEl) {
			return
		}

		const found: BrNavigationRailItem<any>[] = []
		_collectItemsFromElement(navEl, found)
		this.#items = found
		for (const item of this.#items) {
			item._attachToRail(this, 1)
		}
	}

	#syncItemsState(): void {
		for (const item of this.#items) {
			item._syncFromRail()
		}
	}

	#syncTriggers(): void {
		const expanded = String(this.isExpanded)
		const panelId = this.#triggers.size > 0 ? this.#ensurePanelId() : undefined
		for (const entry of this.#triggers) {
			if (panelId) {
				entry.el.setAttribute('aria-controls', panelId)
			}
			entry.el.setAttribute('aria-expanded', expanded)
		}
	}

	#getVisibleItems(): BrNavigationRailItem<any>[] {
		const list: BrNavigationRailItem<any>[] = []
		const isCollapsed = this.resolvedMode === BrNavigationRail.Mode.Collapsed

		for (const item of this.#items) {
			if (item.disabled) {
				continue
			}

			list.push(item)
			if (!isCollapsed && item.hasChildren && item.expanded) {
				for (const child of item.childItems) {
					if (!child.disabled) {
						list.push(child)
					}
				}
			}
		}

		return list
	}

	#handleKeyDown(ev: KeyboardEvent): void {
		if (isEditableTarget(ev.target)) {
			return
		}

		const visible = this.#getVisibleItems()
		if (visible.length === 0) {
			return
		}

		const target = ev.target as Element | null
		const currentIdx = visible.findIndex(item => item.controlElement === target)
		if (currentIdx === -1) {
			return
		}

		const current = visible[currentIdx]!
		const rtl = isRtlElement(this.#ref)
		const expandKey = rtl ? 'ArrowLeft' : 'ArrowRight'
		const collapseKey = rtl ? 'ArrowRight' : 'ArrowLeft'

		if (ev.key === 'ArrowDown') {
			ev.preventDefault()
			const next = visible[(currentIdx + 1) % visible.length]
			next?.controlElement?.focus()
		}
		else if (ev.key === 'ArrowUp') {
			ev.preventDefault()
			const prev = visible[(currentIdx - 1 + visible.length) % visible.length]
			prev?.controlElement?.focus()
		}
		else if (ev.key === 'Home') {
			ev.preventDefault()
			visible[0]?.controlElement?.focus()
		}
		else if (ev.key === 'End') {
			ev.preventDefault()
			visible[visible.length - 1]?.controlElement?.focus()
		}
		else if (ev.key === expandKey) {
			if (current.hasChildren) {
				ev.preventDefault()
				if (this.resolvedMode === BrNavigationRail.Mode.Collapsed) {
					current.toggleExpanded(true)
				}
				else if (!current.expanded) {
					current.toggleExpanded(true)
				}
				else {
					const firstChild = current.childItems.find(c => !c.disabled)
					firstChild?.controlElement?.focus()
				}
			}
		}
		else if (ev.key === collapseKey) {
			if (current.hasChildren && current.expanded) {
				ev.preventDefault()
				current.toggleExpanded(false)
			}
			else {
				const parent = current._getParent()
				if (parent) {
					ev.preventDefault()
					parent.controlElement?.focus()
				}
			}
		}
		else if (ev.key === 'Escape') {
			const openItem = this.#items.find(item => item.isFlyoutOpen)
			if (openItem) {
				ev.preventDefault()
				openItem.closeFlyout(true)
			}
		}
	}

	/** Scoped default provider propagating `BrNavigationRailDefaultOptions`. */
	static Default: BrDefaultProvider<BrNavigationRailDefaultOptions> = _railDefault.Default

	/** CSS class names applied by `BrNavigationRail`. */
	static Classes = {
		Rail  : 'br:navigation-rail',
		Flyout: 'br:navigation-rail-flyout',
	} as const

	/** Attribute names managed by `BrNavigationRail`. */
	static Attributes = {
		Mode            : 'br:mode',
		Layout          : 'br:layout',
		Side            : 'br:side',
		Size            : 'br:size',
		HideLabel       : 'br:hide-label',
		HideHeaderBorder: 'br:hide-header-border',
		HideFooterBorder: 'br:hide-footer-border',
		Panel           : 'br:panel',
		Header          : 'br:header',
		Footer          : 'br:footer',
		Divider         : 'br:divider',
	} as const

	/** CSS custom properties used by `BrNavigationRail`. */
	static CSSVars = {
		CollapsedWidth  : '--br-navigation-rail-collapsed-width',
		ExpandedWidth   : '--br-navigation-rail-expanded-width',
		IndicatorSize   : '--br-navigation-rail-indicator-size',
		IconSize        : '--br-navigation-rail-icon-size',
		ItemHeight      : '--br-navigation-rail-item-height',
		ItemBorderRadius: '--br-navigation-rail-item-border-radius',
		Gap             : '--br-navigation-rail-gap',
		Padding         : '--br-navigation-rail-padding',
	} as const

	/** Active mode presets for `BrNavigationRail`. */
	static Mode = {
		Collapsed: 'collapsed',
		Expanded : 'expanded',
		Modal    : 'modal',
	} as const

	/** Expanded layout presets for `BrNavigationRail`. */
	static Layout = {
		Push   : 'push',
		Overlay: 'overlay',
	} as const

	/** Horizontal placement presets for `BrNavigationRail`. */
	static Side = {
		Left : 'left',
		Right: 'right',
	} as const

	/** Size presets for `BrNavigationRail`. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const
}
