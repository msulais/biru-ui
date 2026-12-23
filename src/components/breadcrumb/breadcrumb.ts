import type { OptionalStateData } from "../../utils/state.ts"
import type { RouterLinkOptions } from "../../router/link.ts"
import type { BrComponent, DefaultsMap } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import type { BrMenuItemOptions } from "../menu/menu.ts"
import type { Locale } from "../../locales/types.ts"
import { ChevronRight, MoreHoriz } from "../../enums/icons.enum.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { isExternalHref } from "../../router/history.ts"
import { Router } from "../../router/router.ts"
import { currentDefaultsMap, withDefaultsMap } from "../component/component.ts"
import { BrButton } from "../button/button.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrLinkButton } from "../link-button/link-button.ts"
import { BrMenu, BrMenuItem } from "../menu/menu.ts"
import { BrPopover } from "../popover/popover.ts"
import { manageSlot } from "../_input.ts"
import { manageChildren, onChildrenChange, renderChildren } from "../_utils.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import './breadcrumb.css.ts'

/** Size preset accepted by `BrBreadcrumbOptions.size`. */
export type BrBreadcrumbSize = (typeof BrBreadcrumb.Size)[keyof typeof BrBreadcrumb.Size]

/** Separator value accepted by `BrBreadcrumbOptions.separator`. */
export type BrBreadcrumbSeparator = string | (() => BrComponent<any>)

/** Single child or child list accepted by `BrBreadcrumbItem` `leading` and `trailing` slots. */
export type BrBreadcrumbSlot = InputSlot

/** Localizable ARIA labels used by `BrBreadcrumb`. */
export type BrBreadcrumbLabels = {
	nav            ?: string
	expandCollapsed?: string
}

/** Internal descendant element options accepted by `BrBreadcrumbOptions.parts`. */
export type BrBreadcrumbParts = {
	list     ?: BrElementOptions<'ol'>
	separator?: BrElementOptions<'li'>
	ellipsis ?: BrElementOptions<'button'>
}

/**
 * Configuration options for `BrBreadcrumb`, supporting custom `separator`
 * (defaulting to a `ChevronRight` icon), `maxItems` collapsing into a `BrMenu`
 * dropdown, `wrap`, `labels`, ARIA attributes, and `parts`.
 */
export type BrBreadcrumbOptions = BrElementOptions<'nav'> & {
	size               ?: OptionalStateData<BrBreadcrumbSize>
	separator          ?: OptionalStateData<BrBreadcrumbSeparator>
	maxItems           ?: OptionalStateData<number>
	itemsBeforeCollapse?: OptionalStateData<number>
	itemsAfterCollapse ?: OptionalStateData<number>
	wrap               ?: OptionalStateData<boolean>
	ariaLabel          ?: OptionalStateData<string>
	ariaLabelledBy     ?: OptionalStateData<string>
	ariaDescribedBy    ?: OptionalStateData<string>
	labels             ?: BrBreadcrumbLabels
	parts              ?: BrBreadcrumbParts
}

/** Scoped default options inherited by descendant `BrBreadcrumb` instances via `BrBreadcrumb.Default`. */
export type BrBreadcrumbDefaultOptions = Pick<
	BrBreadcrumbOptions,
	| 'style'
	| 'size'
	| 'separator'
	| 'maxItems'
	| 'itemsBeforeCollapse'
	| 'itemsAfterCollapse'
	| 'wrap'
	| 'labels'
>

/** Internal descendant element options accepted by `BrBreadcrumbItemOptions.parts`. */
export type BrBreadcrumbItemParts = {
	control ?: BrElementOptions<'a' | 'button' | 'span'>
	leading ?: BrElementOptions<'span'>
	label   ?: BrElementOptions<'span'>
	trailing?: BrElementOptions<'span'>
}

/**
 * Configuration options for `BrBreadcrumbItem`, supporting `href` and
 * `RouterLinkOptions` (`router`, `replace`, `exact`), `onClick`, `leading`/`trailing`
 * slots, `current`, `disabled`, and `parts`.
 */
export type BrBreadcrumbItemOptions = BrElementOptions<'li'> & RouterLinkOptions & {
	href      ?: OptionalStateData<string>
	target    ?: OptionalStateData<string>
	rel       ?: OptionalStateData<string>
	download  ?: OptionalStateData<boolean | string>
	leading   ?: BrBreadcrumbSlot
	trailing  ?: BrBreadcrumbSlot
	current   ?: OptionalStateData<boolean>
	disabled  ?: OptionalStateData<boolean>
	ariaLabel ?: OptionalStateData<string>
	onClick   ?: (ev: MouseEvent) => unknown
	parts     ?: BrBreadcrumbItemParts
}

/** Scoped default options inherited by descendant `BrBreadcrumbItem` instances via `BrBreadcrumbItem.Default`. */
export type BrBreadcrumbItemDefaultOptions = Pick<
	BrBreadcrumbItemOptions,
	'style' | 'target' | 'rel' | 'router' | 'replace' | 'exact' | 'ariaCurrent' | 'disabled'
>

const _breadcrumbDefault: BrDefaultScope<BrBreadcrumbDefaultOptions> = createDefaultScope(
	'br:breadcrumb:default'
)
const _breadcrumbItemDefault: BrDefaultScope<BrBreadcrumbItemDefaultOptions> = createDefaultScope(
	'br:breadcrumb-item:default'
)

type _ItemSnapshot = {
	label   : string
	href    : string | undefined
	target  : string | undefined
	rel     : string | undefined
	download: boolean | string | undefined
	router  : Router | boolean | undefined
	replace : boolean | undefined
	disabled: boolean
	onClick : ((ev: MouseEvent) => unknown) | undefined
}

type _ItemController = {
	setAutoCurrent: (isCurrent: boolean) => void
	setSize       : (size: BrBreadcrumbSize | undefined) => void
	getSnapshot   : () => _ItemSnapshot
}

const _itemControllers = new WeakMap<BrBreadcrumbItem, _ItemController>()
const _itemByElement = new WeakMap<Element, BrBreadcrumbItem>()

function _isElementNode(node: Node): node is Element {
	const candidate = node as { nodeType?: number, tagName?: string }
	return candidate.nodeType === 1 || typeof candidate.tagName === 'string'
}

function _readOption<T>(v: OptionalStateData<T> | undefined): T | undefined {
	return isState(v) ? v.value : v
}

function _setAttrOrRemove(el: Element, attr: string, value: string | undefined): void {
	if (value === undefined || value === '') {
		el.removeAttribute(attr)
	}
	else {
		el.setAttribute(attr, value)
	}
}

function _isModifiedClick(ev: MouseEvent): boolean {
	return Boolean(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0)
}

/**
 * Individual breadcrumb item (`<li>`) rendered inside `BrBreadcrumb`.
 * Renders a `BrLinkButton` when `href` is set, a `BrButton` when `onClick`
 * is provided without `href`, or a `<span>` for non-interactive/current items.
 */
export class BrBreadcrumbItem extends BrElement<'li'> {
	#ref             ?: HTMLLIElement
	#options          : BrBreadcrumbItemOptions
	#resolvedOptions ?: BrBreadcrumbItemOptions
	#children        ?: OptionalComponentChildren
	#capturedDefaults : DefaultsMap
	#controlComp     ?: BrElement<'a' | 'button' | 'span'>
	#leadingComp     ?: BrElement<'span'>
	#labelComp       ?: BrElement<'span'>
	#trailingComp    ?: BrElement<'span'>
	#leadingRefs      : BrComponent<any>[] = []
	#labelRefs        : BrComponent<any>[] = []
	#trailingRefs     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#leadingSubs      = new Map<number, () => void>()
	#labelSubs        = new Map<number, () => void>()
	#trailingSubs     = new Map<number, () => void>()
	#controlCleanup  ?: () => void
	#autoCurrent      = false
	#breadcrumbSize   : State<BrBreadcrumbSize | undefined> = new State<
		BrBreadcrumbSize | undefined
	>(undefined)

	/** Creates a breadcrumb item with optional `BrBreadcrumbItemOptions` and label `children`. */
	constructor(options: BrBreadcrumbItemOptions = {}, children?: OptionalComponentChildren) {
		super('li', options, undefined, _breadcrumbItemDefault.key)
		this.#options = options
		this.#children = children
		this.#capturedDefaults = currentDefaultsMap()

		_itemControllers.set(this, {
			setAutoCurrent: (isCurrent) => {
				if (this.#autoCurrent !== isCurrent) {
					this.#autoCurrent = isCurrent
					this.#syncControlAttributes()
				}
			},
			setSize: (size) => {
				this.#breadcrumbSize.set(size)
			},
			getSnapshot: () => this.#getSnapshot(),
		})

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Whether this breadcrumb item represents the current page. */
	public get current(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const explicit = _readOption(opt.current)
		if (explicit !== undefined) {
			return explicit
		}

		return this.#autoCurrent
	}

	/** Whether this breadcrumb item is disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt.disabled))
	}

	#getSnapshot(): _ItemSnapshot {
		const opt = this.#resolvedOptions ?? this.#options
		const labelText = this.#labelComp?.element().textContent?.trim()
			|| this.#ref?.textContent?.trim()
			|| ''
		return {
			label   : labelText,
			href    : _readOption(opt.href),
			target  : _readOption(opt.target),
			rel     : _readOption(opt.rel),
			download: _readOption(opt.download),
			router  : opt.router,
			replace : opt.replace,
			disabled: this.disabled,
			onClick : opt.onClick,
		}
	}

	#controlTag(): 'a' | 'button' | 'span' {
		const opt = this.#resolvedOptions ?? this.#options
		const href = _readOption(opt.href)
		if (href !== undefined) {
			return 'a'
		}

		if (opt.onClick) {
			return 'button'
		}

		return 'span'
	}

	#mountControl(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const tag = this.#controlTag()
		const currentTag = this.#controlComp?.element().tagName.toLowerCase()
		if (this.#controlComp && currentTag === tag) {
			this.#syncControlAttributes()
			this.#renderControlChildren()
			return
		}

		this.#teardownControl()

		const controlComp = withDefaultsMap(this.#capturedDefaults, () => {
			if (tag === 'a') {
				const linkPart = opt.parts?.control as BrElementOptions<'a'> | undefined
				return new BrLinkButton({
					size: this.#breadcrumbSize,
					...linkPart,
					href       : opt.href,
					target     : opt.target,
					rel        : opt.rel,
					download   : opt.download,
					router     : opt.router,
					replace    : opt.replace,
					exact      : opt.exact,
					ariaCurrent: opt.ariaCurrent,
					disabled   : opt.disabled,
				}, []) as BrElement<'a' | 'button' | 'span'>
			}

			if (tag === 'button') {
				const btnPart = opt.parts?.control as BrElementOptions<'button'> | undefined
				return new BrButton({
					size: this.#breadcrumbSize,
					...btnPart,
					type    : BrButton.Type.Button,
					disabled: opt.disabled,
				}, []) as BrElement<'a' | 'button' | 'span'>
			}

			return new BrElement(
				'span',
				opt.parts?.control as BrElementOptions<'span'> | undefined
			) as unknown as BrElement<'a' | 'button' | 'span'>
		})

		this.#controlComp = controlComp
		const controlEl = controlComp.element()

		const onControlClick = (ev: Event): void => {
			if (this.disabled) {
				ev.preventDefault()
				ev.stopPropagation()
				return
			}

			opt.onClick?.(ev as MouseEvent)
		}

		controlEl.addEventListener('click', onControlClick)
		this.#controlCleanup = () => {
			controlEl.removeEventListener('click', onControlClick)
		}

		ref.replaceChildren(controlEl)
		this.#syncControlAttributes()
		this.#renderControlChildren()
	}

	#teardownControl(): void {
		this.#controlCleanup?.()
		this.#controlCleanup = undefined
		this.#leadingComp?.remove()
		this.#leadingComp = undefined
		this.#labelComp?.remove()
		this.#labelComp = undefined
		this.#trailingComp?.remove()
		this.#trailingComp = undefined
		this.#controlComp?.remove()
		this.#controlComp = undefined
	}

	#syncControlAttributes(): void {
		const ref = this.#ref
		const controlEl = this.#controlComp?.element()
		if (!ref || !controlEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const disabled = this.disabled
		const isCurrent = this.current
		const tag = controlEl.tagName.toLowerCase()

		if (disabled) {
			ref.setAttribute('aria-disabled', 'true')
			if (tag === 'span') {
				controlEl.setAttribute('aria-disabled', 'true')
			}
		}
		else {
			ref.removeAttribute('aria-disabled')
			if (tag === 'span') {
				controlEl.removeAttribute('aria-disabled')
			}
		}

		if (isCurrent) {
			controlEl.setAttribute('aria-current', 'page')
		}
		else if (!opt.router) {
			controlEl.removeAttribute('aria-current')
		}

		_setAttrOrRemove(controlEl, 'aria-label', _readOption(opt.ariaLabel))
	}

	#renderControlChildren(): void {
		const controlEl = this.#controlComp?.element()
		if (!controlEl) {
			return
		}

		const parts = (this.#resolvedOptions ?? this.#options).parts
		const nodes: HTMLElement[] = []

		if (this.#leadingRefs.length > 0) {
			const comp = this.#leadingComp ?? new BrElement('span', parts?.leading)
			this.#leadingComp = comp
			const el = comp.element()
			el.setAttribute(BrBreadcrumbItem.Attributes.Leading, '')
			renderChildren(el, this.#leadingRefs)
			nodes.push(el)
		}
		else {
			this.#leadingComp?.remove()
			this.#leadingComp = undefined
		}

		if (this.#labelRefs.length > 0) {
			const comp = this.#labelComp ?? new BrElement('span', parts?.label)
			this.#labelComp = comp
			const el = comp.element()
			el.setAttribute(BrBreadcrumbItem.Attributes.Label, '')
			renderChildren(el, this.#labelRefs)
			nodes.push(el)
		}
		else {
			this.#labelComp?.remove()
			this.#labelComp = undefined
		}

		if (this.#trailingRefs.length > 0) {
			const comp = this.#trailingComp ?? new BrElement('span', parts?.trailing)
			this.#trailingComp = comp
			const el = comp.element()
			el.setAttribute(BrBreadcrumbItem.Attributes.Trailing, '')
			renderChildren(el, this.#trailingRefs)
			nodes.push(el)
		}
		else {
			this.#trailingComp?.remove()
			this.#trailingComp = undefined
		}

		controlEl.replaceChildren(...nodes)
	}

	#onCreate(ref: HTMLLIElement): void {
		this.#capturedDefaults = currentDefaultsMap()
		const opt = withDefaultsMap(this.#capturedDefaults, () => (
			_breadcrumbItemDefault.resolve(this.#options) ?? {}
		))
		this.#resolvedOptions = opt
		this.#ref = ref
		_itemByElement.set(ref, this)
		ref.classList.add(BrBreadcrumbItem.Classes.Item)

		const syncProps = [
			opt.current,
			opt.disabled,
			opt.ariaLabel,
		]
		for (const prop of syncProps) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#syncControlAttributes()))
			}
		}

		if (opt.href instanceof State) {
			this.#subscribers.push(opt.href.subscribe(() => this.#mountControl()))
		}

		manageSlot(
			opt.leading,
			this.#leadingRefs,
			this.#subscribers,
			this.#leadingSubs,
			() => this.#renderControlChildren()
		)

		manageChildren(
			this.#children,
			this.#labelRefs,
			this.#subscribers,
			this.#labelSubs,
			() => this.#renderControlChildren()
		)

		manageSlot(
			opt.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingSubs,
			() => this.#renderControlChildren()
		)

		this.#mountControl()
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers = []

		this.#leadingSubs.forEach(fn => fn())
		this.#leadingSubs.clear()
		this.#labelSubs.forEach(fn => fn())
		this.#labelSubs.clear()
		this.#trailingSubs.forEach(fn => fn())
		this.#trailingSubs.clear()

		this.#leadingRefs.forEach(v => v.remove())
		this.#leadingRefs = []
		this.#labelRefs.forEach(v => v.remove())
		this.#labelRefs = []
		this.#trailingRefs.forEach(v => v.remove())
		this.#trailingRefs = []

		this.#teardownControl()
		if (this.#ref) {
			_itemByElement.delete(this.#ref)
		}
		this.#ref = undefined
		this.#resolvedOptions = undefined
	}

	/** Scoped default provider propagating `BrBreadcrumbItemDefaultOptions` to descendant items. */
	public static Default: BrDefaultProvider<BrBreadcrumbItemDefaultOptions> =
		_breadcrumbItemDefault.Default

	/** CSS class names used by `BrBreadcrumbItem`. */
	public static Classes = {
		Item: 'br:breadcrumb-item',
	} as const

	/** Custom attributes managed by `BrBreadcrumbItem`. */
	public static Attributes = {
		Leading : 'br:leading',
		Label   : 'br:label',
		Trailing: 'br:trailing',
	} as const
}

/**
 * Navigation breadcrumb trail (`<nav aria-label="Breadcrumb">`) displaying
 * hierarchical `BrBreadcrumbItem`s separated by a `ChevronRight` icon (or custom
 * `separator`) with optional `maxItems` collapsing into a `BrMenu` dropdown.
 */
export class BrBreadcrumb extends BrElement<'nav'> {
	#options          : BrBreadcrumbOptions
	#resolvedOptions ?: BrBreadcrumbOptions
	#localeState     ?: State<Locale>
	#children        ?: OptionalComponentChildren
	#capturedDefaults : DefaultsMap
	#listComp        ?: BrElement<'ol'>
	#stagingEl       ?: HTMLOListElement
	#itemElements     : Element[] = []
	#syncing          = false
	#childRefs        : BrComponent<any>[] = []
	#separatorComps   : BrComponent<any>[] = []
	#ellipsisLi      ?: BrElement<'li'>
	#ellipsisBtn     ?: BrButton
	#ellipsisMenu    ?: BrMenu
	#ellipsisCleanup ?: () => void
	#subscribers      : (() => void)[] = []
	#childSubs        = new Map<number, () => void>()
	#sizeState        = new State<BrBreadcrumbSize | undefined>(undefined)

	/** Creates a breadcrumb trail with optional `BrBreadcrumbOptions` and `BrBreadcrumbItem` children. */
	constructor(options: BrBreadcrumbOptions = {}, children?: OptionalComponentChildren) {
		super('nav', options, undefined, _breadcrumbDefault.key)
		this.#options = options
		this.#children = children
		this.#capturedDefaults = currentDefaultsMap()
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Effective resolved size preset (`'small'` or `'medium'`). */
	public get size(): BrBreadcrumbSize {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt.size)
		return isValidEnumValue(raw, BrBreadcrumb.Size)
			? raw
			: BrBreadcrumb.Size.Medium
	}

	#createSeparator(): BrElement<'li'> {
		const opt = this.#resolvedOptions ?? this.#options
		const sep = _readOption(opt.separator)
		let content: BrComponent<any> | string

		if (typeof sep === 'function') {
			content = sep()
		}
		else if (typeof sep === 'string') {
			content = sep
		}
		else {
			content = new BrIcon(ChevronRight)
		}

		const sepComp = new BrElement('li', opt.parts?.separator, [content])
		const sepEl = sepComp.element()
		sepEl.setAttribute(BrBreadcrumb.Attributes.Separator, '')
		sepEl.setAttribute('aria-hidden', 'true')
		this.#separatorComps.push(sepComp)
		return sepComp
	}

	#teardownDynamicChrome(): void {
		this.#ellipsisCleanup?.()
		this.#ellipsisCleanup = undefined
		this.#ellipsisMenu?.close()
		this.#ellipsisMenu?.remove()
		this.#ellipsisMenu = undefined
		this.#ellipsisBtn?.remove()
		this.#ellipsisBtn = undefined
		this.#ellipsisLi?.remove()
		this.#ellipsisLi = undefined
		this.#separatorComps.forEach(c => c.remove())
		this.#separatorComps = []
	}

	#createEllipsisItem(hiddenItems: Element[]): HTMLLIElement {
		const opt = this.#resolvedOptions ?? this.#options
		const locale = this.#localeState?.value
		const rawLabels = isState(opt.labels)
			? (opt.labels.value as BrBreadcrumbLabels | undefined)
			: opt.labels
		const expandLabel = rawLabels?.expandCollapsed
			?? locale?.breadcrumb.expandCollapsed
			?? 'Show hidden breadcrumb items'

		const btnComp = withDefaultsMap(this.#capturedDefaults, () => (
			new BrButton({
				size: this.#sizeState,
				...opt.parts?.ellipsis,
				type   : BrButton.Type.Button,
				variant: [BrButton.Variant.Icon],
			}, [new BrIcon(MoreHoriz)])
		))
		const btnEl = btnComp.element()
		btnEl.setAttribute('aria-haspopup', 'menu')
		btnEl.setAttribute('aria-expanded', 'false')
		btnEl.setAttribute('aria-label', expandLabel)

		const menuItems = hiddenItems.map((el) => {
			const comp = _itemByElement.get(el)
			if (comp) {
				// Ensure the item element is initialized so its label text is readable
				comp.element()
				const snap = _itemControllers.get(comp)?.getSnapshot()
				const label = snap?.label ?? ''
				const itemOpts: BrMenuItemOptions = {
					disabled: snap?.disabled,
					href    : snap?.disabled ? undefined : snap?.href,
					target  : snap?.target,
					rel     : snap?.rel,
					download: snap?.download,
					onSelect: (ev) => {
						if (snap?.disabled) {
							ev.preventDefault()
							return
						}

						if (snap?.href && snap.router) {
							const mouseEv = ev as MouseEvent
							const isSelfTarget = !snap.target || snap.target === '_self'
							if (
								isSelfTarget
								&& !snap.download
								&& !isExternalHref(snap.href)
								&& !_isModifiedClick(mouseEv)
							) {
								const router = snap.router === true ? Router.default : snap.router
								if (router) {
									ev.preventDefault()
									void router.navigate(snap.href, { replace: snap.replace })
								}
							}
						}

						snap?.onClick?.(ev as MouseEvent)
					},
				}

				return new BrMenuItem(itemOpts, [label])
			}

			const text = el.textContent?.trim() ?? ''
			return new BrMenuItem({}, [text])
		})

		const menu = new BrMenu({
			position: BrPopover.Position.CenterBottomToRight,
			onClose : () => {
				btnEl.setAttribute('aria-expanded', 'false')
			},
		}, menuItems)

		const onClick = (): void => {
			if (menu.isOpen) {
				menu.close()
				btnEl.setAttribute('aria-expanded', 'false')
			}
			else {
				btnEl.setAttribute('aria-expanded', 'true')
				void menu.open({ anchor: btnEl })
			}
		}

		btnEl.addEventListener('click', onClick)
		this.#ellipsisCleanup = () => {
			btnEl.removeEventListener('click', onClick)
		}

		const liComp = new BrElement('li', {}, [btnComp, menu])
		const liEl = liComp.element()
		liEl.setAttribute(BrBreadcrumb.Attributes.Ellipsis, '')

		this.#ellipsisBtn = btnComp
		this.#ellipsisLi = liComp
		this.#ellipsisMenu = menu
		return liEl
	}

	#renderList(): void {
		const listEl = this.#listComp?.element()
		if (!listEl) {
			return
		}

		this.#teardownDynamicChrome()

		const opt = this.#resolvedOptions ?? this.#options
		const items = this.#itemElements
		const total = items.length

		const explicitSize = _readOption(opt.size)
		const effectiveItemSize = isValidEnumValue(explicitSize, BrBreadcrumb.Size)
			? explicitSize
			: undefined
		for (let i = 0; i < total; i++) {
			const comp = _itemByElement.get(items[i]!)
			if (comp) {
				const ctrl = _itemControllers.get(comp)
				ctrl?.setAutoCurrent(i === total - 1)
				ctrl?.setSize(effectiveItemSize)
			}
		}

		const rawMax = _readOption(opt.maxItems)
		const maxItems = rawMax !== undefined && Number.isFinite(rawMax)
			? Math.floor(rawMax)
			: undefined
		const before = Math.max(1, Math.floor(_readOption(opt.itemsBeforeCollapse) ?? 1))
		const after = Math.max(1, Math.floor(_readOption(opt.itemsAfterCollapse) ?? 2))

		const shouldCollapse =
			maxItems !== undefined
			&& maxItems >= 2
			&& total > maxItems
			&& before + after < total

		const nodes: Node[] = []

		if (shouldCollapse) {
			const leadingItems = items.slice(0, before)
			const hiddenItems = items.slice(before, total - after)
			const trailingItems = items.slice(total - after)

			for (let i = 0; i < leadingItems.length; i++) {
				if (i > 0) {
					nodes.push(this.#createSeparator().element())
				}
				nodes.push(leadingItems[i]!)
			}

			nodes.push(this.#createSeparator().element())
			nodes.push(this.#createEllipsisItem(hiddenItems))

			for (let i = 0; i < trailingItems.length; i++) {
				nodes.push(this.#createSeparator().element())
				nodes.push(trailingItems[i]!)
			}
		}
		else {
			for (let i = 0; i < total; i++) {
				if (i > 0) {
					nodes.push(this.#createSeparator().element())
				}
				nodes.push(items[i]!)
			}
		}

		listEl.replaceChildren(...nodes)
	}

	#collectItemElements(): Element[] {
		const result: Element[] = []
		withDefaultsMap(this.#capturedDefaults, () => {
			for (const ref of this.#childRefs) {
				for (const node of ref.nodes()) {
					if (_isElementNode(node)) {
						result.push(node)
					}
				}
			}
		})

		return result
	}

	#syncSource(): void {
		const stagingEl = this.#stagingEl
		if (!stagingEl) {
			return
		}

		this.#syncing = true
		try {
			withDefaultsMap(this.#capturedDefaults, () => {
				renderChildren(stagingEl, this.#childRefs)
			})
		}
		finally {
			this.#syncing = false
		}

		this.#itemElements = this.#collectItemElements()
		this.#renderList()
	}

	#onCreate(ref: HTMLElement): void {
		this.#capturedDefaults = currentDefaultsMap()
		this.#localeState = resolveLocaleState(ref)
		const opt = withDefaultsMap(this.#capturedDefaults, () => (
			_breadcrumbDefault.resolve(this.#options) ?? {}
		))
		this.#resolvedOptions = opt
		ref.classList.add(BrBreadcrumb.Classes.Breadcrumb)

		const listComp = new BrElement('ol', opt.parts?.list)
		this.#listComp = listComp
		ref.replaceChildren(listComp.element())

		// Host raw child ranges (e.g. BrFor / BrIf / BrFragment) in a detached <ol>
		// so comment markers stay intact when dynamic ranges reconcile.
		const stagingEl = document.createElement('ol')
		this.#stagingEl = stagingEl
		this.#subscribers.push(onChildrenChange(stagingEl, () => {
			if (!this.#syncing) {
				this.#itemElements = this.#collectItemElements()
				this.#renderList()
			}
		}))

		const applySize = (): void => {
			const raw = _readOption(opt.size)
			const itemSize = isValidEnumValue(raw, BrBreadcrumb.Size) ? raw : undefined
			const navSize = itemSize ?? BrBreadcrumb.Size.Medium
			this.#sizeState.set(itemSize)
			ref.setAttribute(BrBreadcrumb.Attributes.Size, navSize)
			for (const el of this.#itemElements) {
				const comp = _itemByElement.get(el)
				if (comp) {
					_itemControllers.get(comp)?.setSize(itemSize)
				}
			}
		}

		applySize()
		if (isState(opt.size)) {
			this.#subscribers.push(opt.size.subscribe(applySize))
		}

		const applyWrap = (raw: boolean | undefined): void => {
			ref.setAttribute(BrBreadcrumb.Attributes.Wrap, (raw ?? true) ? 'true' : 'false')
		}

		if (isState(opt.wrap)) {
			applyWrap(opt.wrap.value)
			this.#subscribers.push(opt.wrap.subscribe(applyWrap))
		}
		else {
			applyWrap(opt.wrap)
		}

		const getLabels = (): BrBreadcrumbLabels | undefined => {
			const raw = opt.labels as BrBreadcrumbLabels | undefined
			return isState(raw) ? (raw.value as BrBreadcrumbLabels | undefined) : raw
		}

		const applyAria = (): void => {
			const explicitLabel = _readOption(opt.ariaLabel)
			const labelledBy = _readOption(opt.ariaLabelledBy)
			const labels = getLabels()
			if (labelledBy) {
				ref.setAttribute('aria-labelledby', labelledBy)
				_setAttrOrRemove(ref, 'aria-label', explicitLabel)
			}
			else {
				ref.removeAttribute('aria-labelledby')
				ref.setAttribute(
					'aria-label',
					explicitLabel ?? labels?.nav ?? this.#localeState?.value.breadcrumb.nav ?? 'Breadcrumb'
				)
			}

			_setAttrOrRemove(ref, 'aria-describedby', _readOption(opt.ariaDescribedBy))
		}

		applyAria()
		for (const prop of [opt.ariaLabel, opt.ariaLabelledBy, opt.ariaDescribedBy]) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(applyAria))
			}
		}

		const syncLabels = (): void => {
			applyAria()
			if (this.#ellipsisBtn) {
				const expandLabel = getLabels()?.expandCollapsed
					?? this.#localeState?.value.breadcrumb.expandCollapsed
					?? 'Show hidden breadcrumb items'
				this.#ellipsisBtn.element().setAttribute('aria-label', expandLabel)
			}
		}

		if (isState(opt.labels)) {
			this.#subscribers.push(opt.labels.subscribe(syncLabels))
		}

		this.#subscribers.push(this.#localeState.subscribe(syncLabels))

		const rerenderProps = [
			opt.separator,
			opt.maxItems,
			opt.itemsBeforeCollapse,
			opt.itemsAfterCollapse,
		]
		for (const prop of rerenderProps) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#renderList()))
			}
		}

		manageChildren(
			this.#children,
			this.#childRefs,
			this.#subscribers,
			this.#childSubs,
			() => this.#syncSource()
		)

		this.#syncSource()
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers = []

		this.#childSubs.forEach(fn => fn())
		this.#childSubs.clear()

		this.#teardownDynamicChrome()

		this.#childRefs.forEach(v => v.remove())
		this.#childRefs = []
		this.#itemElements = []
		this.#stagingEl = undefined

		this.#listComp?.remove()
		this.#listComp = undefined
		this.#resolvedOptions = undefined
		this.#localeState = undefined
	}

	/** Scoped default provider propagating `BrBreadcrumbDefaultOptions` to descendant breadcrumbs. */
	public static Default: BrDefaultProvider<BrBreadcrumbDefaultOptions> =
		_breadcrumbDefault.Default

	/** CSS class names used by `BrBreadcrumb`. */
	public static Classes = {
		Breadcrumb: 'br:breadcrumb',
	} as const

	/** Size presets for `size` and `br:size`. */
	public static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const

	/** Custom attributes managed by `BrBreadcrumb`. */
	public static Attributes = {
		Size     : 'br:size',
		Wrap     : 'br:wrap',
		Separator: 'br:separator',
		Ellipsis : 'br:ellipsis',
	} as const
}
