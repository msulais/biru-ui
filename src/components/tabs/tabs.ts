import type { OptionalStateData, StateData } from "../../utils/state.ts"
import type { DefaultsMap } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { BrComponent, currentDefaultsMap, withDefaultsMap } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { manageSlot } from "../_input.ts"
import {
	clearRange,
	isEditableTarget,
	isRtlElement,
	manageChildren,
	onChildrenChange,
	renderChildren,
	syncChildren,
	syncRange,
} from "../_utils.ts"
import './tabs.css.ts'

/** Orientation preset for `BrTabs`. */
export type BrTabsOrientation =
	(typeof BrTabs.Orientation)[keyof typeof BrTabs.Orientation]

/** Size preset for `BrTabs`. */
export type BrTabsSize =
	(typeof BrTabs.Size)[keyof typeof BrTabs.Size]

/** Visual hover/surface variant preset for `BrTabs`. */
export type BrTabsVariant =
	(typeof BrTabs.Variant)[keyof typeof BrTabs.Variant]

/** Keyboard focus-to-selection mode for `BrTabs`. */
export type BrTabsActivation =
	(typeof BrTabs.Activation)[keyof typeof BrTabs.Activation]

/** Single child or child list accepted by `BrTabs` `leading` and `trailing` slots. */
export type BrTabsSlot = InputSlot

/** Internal descendant element options accepted by `BrTabsOptions.parts`. */
export type BrTabsParts = {
	leading  ?: BrElementOptions<'div'>
	list     ?: BrElementOptions<'div'>
	indicator?: BrElementOptions<'span'>
	trailing ?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrTabs`, supporting reactive `value`, `orientation`,
 * `size`, `variant`, `activation`, `leading`/`trailing` slots, ARIA attributes,
 * `onChange`, and `parts` alongside `BrElementOptions<'div'>`.
 */
export type BrTabsOptions<T extends string = string> = BrElementOptions<'div'> & {
	value          ?: NoInfer<T> | undefined | State<T> | State<T | undefined>
	orientation    ?: OptionalStateData<BrTabsOrientation>
	size           ?: OptionalStateData<BrTabsSize>
	variant        ?: OptionalStateData<BrTabsVariant>
	activation     ?: OptionalStateData<BrTabsActivation>
	leading        ?: BrTabsSlot
	trailing       ?: BrTabsSlot
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	onChange       ?: (value: T | undefined, tab: BrTab<T> | undefined) => unknown
	parts          ?: BrTabsParts
}

/** Scoped default options inherited by descendant `BrTabs` instances via `BrTabs.Default`. */
export type BrTabsDefaultOptions = Pick<
	BrTabsOptions<string>,
	'style' | 'orientation' | 'size' | 'variant' | 'activation'
>

/** Single child or child list accepted by `BrTab` `leading` and `trailing` slots. */
export type BrTabSlot = InputSlot

/** Internal descendant element options accepted by `BrTabOptions.parts`. */
export type BrTabParts = {
	leading ?: BrElementOptions<'span'>
	content ?: BrElementOptions<'span'>
	trailing?: BrElementOptions<'span'>
}

/**
 * Configuration options for `BrTab`, supporting optional `value`, linked `panel`,
 * `selected`, `disabled`, `leading`/`trailing` slots, ARIA attributes, `onSelect`,
 * and `parts` alongside `BrElementOptions<'button'>`.
 */
export type BrTabOptions<T extends string = string> = BrElementOptions<'button'> & {
	value          ?: StateData<T>
	panel          ?: OptionalStateData<BrTabPanel>
	selected       ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	leading        ?: BrTabSlot
	trailing       ?: BrTabSlot
	ariaLabel      ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	onSelect       ?: (ev?: Event) => unknown
	parts          ?: BrTabParts
}

/** Scoped default options inherited by descendant `BrTab` instances via `BrTab.Default`. */
export type BrTabDefaultOptions = Pick<
	BrTabOptions<string>,
	'style' | 'disabled'
>

/** Static, reactive, or lazy factory children accepted by `BrTabPanel`. */
export type BrTabPanelChildren =
	| OptionalComponentChildren
	| (() => OptionalComponentChildren)

/**
 * Configuration options for `BrTabPanel`, supporting `keepMounted` (default `false`),
 * standalone `active`, comment `label`, and ARIA attributes alongside `BrElementOptions<'div'>`.
 */
export type BrTabPanelOptions = BrElementOptions<'div'> & {
	keepMounted    ?: OptionalStateData<boolean>
	active         ?: OptionalStateData<boolean>
	label          ?: string
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
}

/** Scoped default options inherited by descendant `BrTabPanel` instances via `BrTabPanel.Default`. */
export type BrTabPanelDefaultOptions = Pick<
	BrTabPanelOptions,
	'style' | 'keepMounted'
>

const _tabsDefault: BrDefaultScope<BrTabsDefaultOptions> = createDefaultScope(
	'br:tabs:default'
)
const _tabDefault: BrDefaultScope<BrTabDefaultOptions> = createDefaultScope(
	'br:tab:default'
)
const _tabPanelDefault: BrDefaultScope<BrTabPanelDefaultOptions> = createDefaultScope(
	'br:tab-panel:default'
)

type _TabController = {
	setSelected        : (selected: boolean) => void
	getTabId           : () => string
	isInitiallySelected: () => boolean
	fireSelect         : (ev?: Event) => void
	getPanel           : () => BrTabPanel | undefined
	syncAriaControls   : () => void
}

type _PanelController = {
	setActive    : (active: boolean) => void
	setLinkedTab : (tab: BrTab<any> | undefined) => void
	getPanelId   : () => string
	isMounted    : () => boolean
}

let _nextId = 0

const _tabsByElement = new WeakMap<Element, BrTabs<any>>()
const _tabByElement = new WeakMap<Element, BrTab<any>>()
const _tabControllers = new WeakMap<BrTab<any>, _TabController>()
const _panelControllers = new WeakMap<BrTabPanel, _PanelController>()
const _owningTabsByTab = new WeakMap<BrTab<any>, BrTabs<any>>()

function _readOption<T>(
	v: OptionalStateData<T> | Pick<State<T>, 'value' | 'subscribe'> | undefined
): T | undefined {
	return v instanceof State ? v.value : (v as T | undefined)
}

function _hasOwnKey(obj: unknown, key: string): boolean {
	return obj !== null && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, key)
}

function _findOwningTabs(el: Element | undefined | null): BrTabs<any> | undefined {
	let curr: unknown = el?.parentNode
	while (curr && typeof curr === 'object') {
		const mapped = _tabsByElement.get(curr as Element)
		if (mapped) {
			return mapped
		}

		curr = (curr as { parentNode?: unknown }).parentNode
	}

	return undefined
}

function _collectTabs<T extends string>(
	root: Element,
	owner: BrTabs<T>
): BrTab<T>[] {
	const collected: BrTab<T>[] = []
	const visit = (parent: Element) => {
		const children = parent.children
		if (!children) {
			return
		}

		for (let i = 0; i < children.length; i++) {
			const child = children[i] as Element | undefined
			if (!child) {
				continue
			}

			// Skip nested BrTabs subtrees inside slots or descendants
			if (child.classList?.contains(BrTabs.Classes.Tabs)) {
				continue
			}

			const tab = _tabByElement.get(child)
			if (tab) {
				collected.push(tab as BrTab<T>)
				_owningTabsByTab.set(tab, owner)
				continue
			}

			visit(child)
		}
	}

	visit(root)
	return collected
}

function _setAttrOrRemove(
	el: Element,
	name: string,
	value: string | undefined
): void {
	if (value === undefined || value === '') {
		el.removeAttribute(name)
	}
	else {
		el.setAttribute(name, value)
	}
}

function _syncTabSpanSlot(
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

function _reconcileSections(parent: HTMLElement, sections: Node[]): void {
	let cursor: Node | null = parent.firstChild
	for (const section of sections) {
		if (cursor === section) {
			cursor = cursor.nextSibling
			continue
		}

		parent.insertBefore(section, cursor)
	}

	while (cursor) {
		const next = cursor.nextSibling
		parent.removeChild(cursor)
		cursor = next
	}
}

function _measureTabSpan(
	tabEl: HTMLElement,
	listEl: HTMLElement,
	vertical: boolean
): { offset: number; size: number } {
	const rawOffset = vertical ? tabEl.offsetTop : tabEl.offsetLeft
	const rawSize = vertical ? tabEl.offsetHeight : tabEl.offsetWidth
	if (rawSize > 0) {
		return { offset: rawOffset, size: rawSize }
	}

	if (
		typeof tabEl.getBoundingClientRect === 'function'
		&& typeof listEl.getBoundingClientRect === 'function'
	) {
		const tabRect = tabEl.getBoundingClientRect()
		const listRect = listEl.getBoundingClientRect()
		if (vertical) {
			const h = tabRect.height ?? (tabRect.bottom - tabRect.top)
			const top = tabRect.top - listRect.top + (listEl.scrollTop ?? 0)
			if (h > 0) {
				return { offset: top, size: h }
			}
		}
		else {
			const w = tabRect.width ?? (tabRect.right - tabRect.left)
			const left = tabRect.left - listRect.left + (listEl.scrollLeft ?? 0)
			if (w > 0) {
				return { offset: left, size: w }
			}
		}
	}

	return { offset: 0, size: 0 }
}

/**
 * Comment-anchored `role="tabpanel"` container (`DocumentFragment`) linked to a `BrTab`.
 * Panels are only added to the DOM when selected; by default (`keepMounted: false`)
 * deselecting unmounts the panel `<div>` cleanly, while `keepMounted: true` keeps
 * previously activated panels in the DOM with `hidden`.
 */
export class BrTabPanel extends BrComponent<DocumentFragment> {
	#options          : BrTabPanelOptions
	#resolvedOptions ?: BrTabPanelOptions
	#children        ?: BrTabPanelChildren
	#defaultId        : string
	#label            : string
	#start           ?: Comment
	#end             ?: Comment
	#fragmentMounted  = false
	#panelComp       ?: BrElement<'div'>
	#panelEl         ?: HTMLDivElement
	#controlledActive?: boolean
	#linkedTab       ?: BrTab<any>
	#hasActivated     = false
	#capturedDefaults : DefaultsMap = currentDefaultsMap()
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#panelSubscribers : (() => void)[] = []
	#childSubscribers = new Map<number, () => void>()

	/** Creates a tab panel with optional `BrTabPanelOptions` and static, reactive, or lazy factory `children`. */
	constructor(options: BrTabPanelOptions = {}, children?: BrTabPanelChildren) {
		super(() => document.createDocumentFragment())
		this.#options = options
		this.#children = children
		this.#defaultId = `br-tab-panel-${++_nextId}`
		this.#label = options.label?.trim() || 'br:tab-panel'

		_panelControllers.set(this, {
			setActive: (active) => {
				this.#controlledActive = active
				if (active) {
					this.#hasActivated = true
				}
				this.#syncPanelState()
			},
			setLinkedTab: (tab) => {
				this.#linkedTab = tab
				this.#updatePanelAttributes()
			},
			getPanelId: () => this.panelId,
			isMounted: () => this.mounted,
		})

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Whether this panel is currently active and visible. */
	public get active(): boolean {
		if (this.#controlledActive !== undefined) {
			return this.#controlledActive
		}

		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.active))
	}

	/** Whether previously activated panels stay in the DOM with `hidden` when deselected (`false` by default). */
	public get keepMounted(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.keepMounted)
		return value ?? false
	}

	/** Whether the panel `<div role="tabpanel">` is currently mounted in the DOM. */
	public get mounted(): boolean {
		return Boolean(this.#panelEl)
	}

	/** Currently mounted `<div role="tabpanel">` element, or `undefined` when unmounted. */
	public get panelElement(): HTMLDivElement | undefined {
		return this.#panelEl
	}

	/** Opening `Comment` boundary marker when created, or `undefined` when unmounted. */
	public get startMarker(): Comment | undefined {
		return this.#start
	}

	/** Closing `Comment` boundary marker when created, or `undefined` when unmounted. */
	public get endMarker(): Comment | undefined {
		return this.#end
	}

	/** Resolved DOM `id` used for `aria-controls` / `aria-labelledby` wiring. */
	public get panelId(): string {
		const opt = this.#resolvedOptions ?? this.#options
		const custom = _readOption<string | undefined>(opt?.id)?.trim()
		return custom || this.#defaultId
	}

	/**
	 * Returns `[startMarker, ...panelOrEmpty, endMarker]`, creating the boundary
	 * markers and mounting the panel `<div>` only when active.
	 */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		return this.#panelEl
			? [this.#start, this.#panelEl, this.#end]
			: [this.#start, this.#end]
	}

	/** Unsubscribes panel listeners and removes any mounted panel element and boundary markers. */
	public override remove(): void {
		this.#fragmentMounted = false
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		super.remove()
	}

	#onCreate(ref: DocumentFragment): void {
		this.#capturedDefaults = currentDefaultsMap()
		const opt = withDefaultsMap(this.#capturedDefaults, () => (
			_tabPanelDefault.resolve(this.#options) ?? {}
		))
		this.#resolvedOptions = opt
		this.#start = document.createComment(this.#label)
		this.#end = document.createComment(`/${this.#label}`)
		ref.append(this.#start, this.#end)
		this.#fragmentMounted = true

		if (this.active) {
			this.#hasActivated = true
		}

		if (opt.id instanceof State) {
			this.#subscribers.push(opt.id.subscribe(() => {
				this.#updatePanelAttributes()
				if (this.#linkedTab) {
					_tabControllers.get(this.#linkedTab)?.syncAriaControls()
				}
			}))
		}

		const attrStates = [
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#updatePanelAttributes()))
			}
		}

		if (opt.active instanceof State) {
			this.#subscribers.push(opt.active.subscribe(() => {
				if (this.active) {
					this.#hasActivated = true
				}
				this.#syncPanelState()
			}))
		}

		if (opt.keepMounted instanceof State) {
			this.#subscribers.push(opt.keepMounted.subscribe(() => this.#syncPanelState()))
		}

		this.#syncPanelState()
	}

	#onRemove(): void {
		this.#fragmentMounted = false
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		this.#unmountPanelDiv()
		clearRange(this.#start, this.#end)
		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined
		this.#resolvedOptions = undefined
		this.#hasActivated = false
	}

	#shouldBeInDom(): boolean {
		if (!this.#fragmentMounted) {
			return false
		}

		if (this.active) {
			return true
		}

		if (this.keepMounted) {
			return this.#hasActivated
		}

		return false
	}

	#syncPanelState(): void {
		if (!this.#fragmentMounted) {
			return
		}

		const shouldMount = this.#shouldBeInDom()
		if (shouldMount && !this.#panelEl) {
			this.#mountPanelDiv()
		}
		else if (!shouldMount && this.#panelEl) {
			this.#unmountPanelDiv()
		}
		else if (shouldMount && this.#panelEl) {
			this.#updatePanelAttributes()
		}
	}

	#updatePanelAttributes(): void {
		const el = this.#panelEl
		if (!el) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		el.setAttribute('id', this.panelId)

		if (this.active) {
			el.removeAttribute('hidden')
		}
		else {
			el.setAttribute('hidden', '')
		}

		const rawAttrs = _readOption<Record<string, unknown> | undefined>(
			opt?.attributes as OptionalStateData<Record<string, unknown> | undefined>
		)
		if (!_hasOwnKey(rawAttrs, 'tabindex') && el.getAttribute('tabindex') === null) {
			el.setAttribute('tabindex', '0')
		}

		const explicitLabelledBy = _readOption(opt?.ariaLabelledBy)?.trim()
		const linkedTabId = this.#linkedTab
			? (_tabControllers.get(this.#linkedTab)?.getTabId() ?? this.#linkedTab.tabId)
			: undefined
		const labelledBy = explicitLabelledBy || linkedTabId
		_setAttrOrRemove(el, 'aria-labelledby', labelledBy)
		_setAttrOrRemove(el, 'aria-label', _readOption(opt?.ariaLabel))
		_setAttrOrRemove(el, 'aria-describedby', _readOption(opt?.ariaDescribedBy))
	}

	#mountPanelDiv(): void {
		if (this.#panelEl || !this.#start || !this.#end) {
			return
		}

		const opt = this.#resolvedOptions
			?? withDefaultsMap(this.#capturedDefaults, () => _tabPanelDefault.resolve(this.#options) ?? {})
		this.#resolvedOptions = opt

		const {
			keepMounted: _km,
			active: _act,
			label: _lbl,
			id: _id,
			ariaLabel: _al,
			ariaLabelledBy: _alb,
			ariaDescribedBy: _adb,
			...divOptions
		} = opt

		const defaults = this.#capturedDefaults
		let mountedEl!: HTMLDivElement

		withDefaultsMap(defaults, () => {
			const comp = new BrElement('div', divOptions)
			const el = comp.element()
			el.classList.add(BrTabPanel.Classes.Panel)
			el.setAttribute('role', 'tabpanel')
			this.#panelComp = comp
			this.#panelEl = el
			mountedEl = el

			this.#updatePanelAttributes()

			const raw = this.#children
			const resolved = typeof raw === 'function' ? raw() : raw
			manageChildren(
				resolved,
				this.#ref_children,
				this.#panelSubscribers,
				this.#childSubscribers,
				() => {
					if (this.#panelEl) {
						withDefaultsMap(defaults, () => {
							renderChildren(this.#panelEl!, this.#ref_children)
						})
					}
				}
			)

			renderChildren(el, this.#ref_children)
		})

		syncRange(this.#start, this.#end, [mountedEl])

		if (this.#linkedTab) {
			_tabControllers.get(this.#linkedTab)?.syncAriaControls()
		}
	}

	#unmountPanelDiv(): void {
		this.#panelSubscribers.forEach(fn => fn())
		this.#panelSubscribers.length = 0

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}
		this.#childSubscribers.clear()

		this.#ref_children.forEach(comp => comp.remove())
		this.#ref_children.length = 0

		const comp = this.#panelComp
		this.#panelComp = undefined
		this.#panelEl = undefined
		comp?.remove()

		if (this.#start && this.#end) {
			syncRange(this.#start, this.#end, [])
		}

		if (this.#linkedTab) {
			_tabControllers.get(this.#linkedTab)?.syncAriaControls()
		}
	}

	/** Scoped default provider propagating `BrTabPanelDefaultOptions` to descendant `BrTabPanel`s. */
	static Default: BrDefaultProvider<BrTabPanelDefaultOptions> = _tabPanelDefault.Default

	/** CSS class names applied by `BrTabPanel`. */
	static Classes = {
		Panel: 'br:tab-panel',
	} as const
}

/**
 * Interactive `<button role="tab">` item used inside `BrTabs`, supporting `value`,
 * linked `panel`, `leading`/`trailing` slots, `disabled`, and WAI-ARIA selection state.
 */
export class BrTab<T extends string = string> extends BrElement<'button'> {
	#ref              ?: HTMLButtonElement
	#options           : BrTabOptions<T>
	#resolvedOptions  ?: BrTabOptions<T>
	#children         ?: OptionalComponentChildren
	#defaultId         : string
	#linkedPanel      ?: BrTabPanel
	#controlledSelected?: boolean
	#leadingComp      ?: BrElement<'span'>
	#contentComp      ?: BrElement<'span'>
	#trailingComp     ?: BrElement<'span'>
	#leadingRefs       : BrComponent<any>[] = []
	#contentRefs       : BrComponent<any>[] = []
	#trailingRefs      : BrComponent<any>[] = []
	#subscribers       : (() => void)[] = []
	#leadingSubs       = new Map<number, () => void>()
	#contentSubs       = new Map<number, () => void>()
	#trailingSubs      = new Map<number, () => void>()
	#textSyncSubs      : (() => void)[] = []

	/** Creates a tab button with `BrTabOptions<T>` and label `children`. */
	constructor(options: BrTabOptions<T> = {}, children?: OptionalComponentChildren) {
		const { id: _id, ...buttonOptions } = options
		super('button', buttonOptions, undefined, _tabDefault.key)
		this.#options = options
		this.#children = children
		this.#defaultId = `br-tab-${++_nextId}`

		_tabControllers.set(this, {
			setSelected: (selected) => {
				this.#controlledSelected = selected
				if (this.#resolvedOptions?.selected instanceof State) {
					this.#resolvedOptions.selected.set(selected)
				}
				else if (this.#options.selected instanceof State) {
					this.#options.selected.set(selected)
				}
				this.#updateAttributes()
			},
			getTabId: () => this.tabId,
			isInitiallySelected: () => {
				const opt = this.#resolvedOptions ?? this.#options
				return Boolean(_readOption(opt?.selected))
			},
			fireSelect: (ev) => {
				const opt = this.#resolvedOptions ?? this.#options
				opt?.onSelect?.(ev)
			},
			getPanel: () => this.panel,
			syncAriaControls: () => this.#updateAttributes(),
		})

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Optional string value identifying this tab within `BrTabs`. */
	public get value(): T | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.value)
	}

	/** Optional `BrTabPanel` linked to this tab. */
	public get panel(): BrTabPanel | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.panel)
	}

	/** Whether this tab is currently selected. */
	public get selected(): boolean {
		if (this.#controlledSelected !== undefined) {
			return this.#controlledSelected
		}

		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.selected))
	}

	/** Whether this tab is currently disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.disabled))
	}

	/** Resolved DOM `id` used for `aria-labelledby` and `aria-controls` wiring. */
	public get tabId(): string {
		const opt = this.#resolvedOptions ?? this.#options
		const custom = _readOption<string | undefined>(opt?.id)?.trim()
		return custom || this.#defaultId
	}

	/** Selects this tab in its owning `BrTabs` (or updates standalone selection when unowned). */
	public select(ev?: Event): void {
		if (this.disabled) {
			return
		}

		const owner = _owningTabsByTab.get(this)
			?? (this.#ref ? _findOwningTabs(this.#ref) : undefined)
		if (owner) {
			owner.select(this, ev)
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		if (opt?.selected instanceof State) {
			opt.selected.set(true)
		}
		else {
			this.#controlledSelected = true
			this.#updateAttributes()
		}

		const panel = this.panel
		if (panel) {
			_panelControllers.get(panel)?.setActive(true)
		}

		opt?.onSelect?.(ev)
	}

	#onCreate(ref: HTMLButtonElement): void {
		const opt = _tabDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = opt
		this.#ref = ref
		_tabByElement.set(ref, this)
		ref.classList.add(BrTab.Classes.Tab)
		ref.setAttribute('role', 'tab')
		if (ref.getAttribute('type') === null) {
			ref.setAttribute('type', 'button')
			ref.type = 'button'
		}

		const contentComp = new BrElement('span', opt.parts?.content)
		this.#contentComp = contentComp
		const contentEl = contentComp.element()
		contentEl.setAttribute(BrTab.Attributes.Content, '')
		ref.append(contentEl)

		const sync = () => {
			this.#syncSlots()
			this.#notifyOwnerLayout()
		}

		manageSlot(
			opt.leading,
			this.#leadingRefs,
			this.#subscribers,
			this.#leadingSubs,
			sync
		)
		manageChildren(
			this.#children,
			this.#contentRefs,
			this.#subscribers,
			this.#contentSubs,
			sync
		)
		manageSlot(
			opt.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingSubs,
			sync
		)

		const attrStates = [
			opt.id,
			opt.ariaLabel,
			opt.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#updateAttributes()
					this.#syncPanelLink()
				}))
			}
		}

		if (opt.disabled instanceof State) {
			this.#subscribers.push(opt.disabled.subscribe(() => {
				this.#updateAttributes()
				this.#notifyOwnerSelection()
			}))
		}

		if (opt.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe(() => {
				this.#notifyOwnerSelection()
			}))
		}

		if (opt.panel instanceof State) {
			this.#subscribers.push(opt.panel.subscribe(() => {
				this.#updateAttributes()
				this.#syncPanelLink()
				this.#notifyOwnerSelection()
			}))
		}

		if (opt.selected instanceof State) {
			this.#subscribers.push(opt.selected.subscribe((next) => {
				const owner = this.#getOwner()
				if (owner) {
					if (next && owner.selectedTab !== this && !this.disabled) {
						owner.select(this)
					}
					return
				}

				this.#controlledSelected = undefined
				this.#updateAttributes()
				const panel = this.panel
				if (panel) {
					_panelControllers.get(panel)?.setActive(Boolean(next))
				}
			}))
		}

		const onClick = (ev: Event) => {
			if (this.disabled) {
				ev.preventDefault()
				return
			}

			const owner = this.#getOwner()
			if (owner) {
				owner.select(this, ev)
				return
			}

			this.select(ev)
		}

		ref.addEventListener('click', onClick)
		this.#subscribers.push(() => ref.removeEventListener('click', onClick))

		this.#syncSlots()
		this.#updateAttributes()
		this.#syncPanelLink()

		queueMicrotask(() => {
			if (!this.#ref) {
				return
			}

			const owner = this.#getOwner()
			if (owner && !owner.tabs.includes(this)) {
				owner._syncFromChild()
			}
		})
	}

	#onRemove(): void {
		const owner = this.#getOwner()
		if (this.#linkedPanel) {
			_panelControllers.get(this.#linkedPanel)?.setLinkedTab(undefined)
			this.#linkedPanel = undefined
		}
		if (this.#ref) {
			_tabByElement.delete(this.#ref)
		}
		_owningTabsByTab.delete(this)

		const leadingComp = this.#leadingComp
		const contentComp = this.#contentComp
		const trailingComp = this.#trailingComp
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#leadingComp = undefined
		this.#contentComp = undefined
		this.#trailingComp = undefined

		this.#textSyncSubs.forEach(fn => fn())
		this.#textSyncSubs.length = 0

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		leadingComp?.remove()
		contentComp?.remove()
		trailingComp?.remove()

		for (const refs of [this.#leadingRefs, this.#contentRefs, this.#trailingRefs]) {
			refs.forEach(v => v.remove())
			refs.length = 0
		}

		for (const subs of [this.#leadingSubs, this.#contentSubs, this.#trailingSubs]) {
			for (const fn of subs.values()) {
				fn()
			}
			subs.clear()
		}

		owner?._syncFromChild()
	}

	#getOwner(): BrTabs<any> | undefined {
		return _owningTabsByTab.get(this)
			?? (this.#ref ? _findOwningTabs(this.#ref) : undefined)
	}

	#notifyOwnerSelection(): void {
		const owner = this.#getOwner()
		if (owner) {
			(owner as unknown as { _syncFromChild?: () => void })._syncFromChild?.()
		}
	}

	#notifyOwnerLayout(): void {
		const owner = this.#getOwner()
		if (owner) {
			(owner as unknown as { _refreshLayout?: () => void })._refreshLayout?.()
		}
	}

	#syncPanelLink(): void {
		const panel = this.panel
		if (this.#linkedPanel && this.#linkedPanel !== panel) {
			_panelControllers.get(this.#linkedPanel)?.setLinkedTab(undefined)
		}

		this.#linkedPanel = panel
		if (!panel) {
			return
		}

		_panelControllers.get(panel)?.setLinkedTab(this)
	}

	#syncSlots(): void {
		const ref = this.#ref
		const contentEl = this.#contentComp?.element()
		if (!ref || !contentEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		this.#leadingComp = _syncTabSpanSlot(
			ref,
			this.#leadingComp,
			this.#leadingRefs,
			opt?.parts?.leading,
			'leading',
			contentEl
		)

		renderChildren(contentEl, this.#contentRefs)
		this.#syncTextReserveAttribute(contentEl)

		this.#trailingComp = _syncTabSpanSlot(
			ref,
			this.#trailingComp,
			this.#trailingRefs,
			opt?.parts?.trailing,
			'trailing'
		)
	}

	#syncTextReserveAttribute(contentEl: HTMLElement): void {
		this.#textSyncSubs.forEach(fn => fn())
		this.#textSyncSubs.length = 0

		const updateTextAttr = () => {
			let hasElement = false
			const children = contentEl.childNodes ?? (contentEl as unknown as { children?: unknown[] }).children ?? []
			for (let i = 0; i < children.length; i++) {
				const node = children[i] as { tagName?: string; nodeType?: number } | undefined
				if (node && (node.nodeType === 1 || typeof node.tagName === 'string')) {
					hasElement = true
					break
				}
			}

			if (hasElement) {
				contentEl.removeAttribute(BrTab.Attributes.Text)
				return
			}

			const text = contentEl.textContent ?? ''
			if (text === '') {
				contentEl.removeAttribute(BrTab.Attributes.Text)
			}
			else {
				contentEl.setAttribute(BrTab.Attributes.Text, text)
			}
		}

		const watchChildren = (raw: OptionalComponentChildren) => {
			if (raw instanceof State) {
				this.#textSyncSubs.push(raw.subscribe(() => updateTextAttr()))
				if (Array.isArray(raw.value)) {
					for (const item of raw.value) {
						if (item instanceof State) {
							this.#textSyncSubs.push(item.subscribe(() => updateTextAttr()))
						}
					}
				}
				return
			}

			if (Array.isArray(raw)) {
				for (const item of raw) {
					if (item instanceof State) {
						this.#textSyncSubs.push(item.subscribe(() => updateTextAttr()))
					}
				}
			}
		}

		watchChildren(this.#children)
		updateTextAttr()
	}

	#updateAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const selected = this.selected
		const disabled = this.disabled

		ref.setAttribute('id', this.tabId)
		ref.setAttribute('aria-selected', selected ? 'true' : 'false')
		ref.setAttribute('tabindex', selected ? '0' : '-1')

		ref.disabled = disabled
		if (disabled) {
			ref.setAttribute('aria-disabled', 'true')
		}
		else {
			ref.removeAttribute('aria-disabled')
		}

		const panel = this.panel
		const isPanelMounted = panel
			? (_panelControllers.get(panel)?.isMounted() ?? panel.mounted)
			: false
		if (panel && isPanelMounted) {
			const panelId = _panelControllers.get(panel)?.getPanelId() ?? panel.panelId
			ref.setAttribute('aria-controls', panelId)
		}
		else {
			ref.removeAttribute('aria-controls')
		}

		_setAttrOrRemove(ref, 'aria-label', _readOption(opt?.ariaLabel))
		_setAttrOrRemove(ref, 'aria-describedby', _readOption(opt?.ariaDescribedBy))
	}

	/** Scoped default provider propagating `BrTabDefaultOptions` to descendant `BrTab`s. */
	static Default: BrDefaultProvider<BrTabDefaultOptions> = _tabDefault.Default

	/** CSS class names applied by `BrTab`. */
	static Classes = {
		Tab: 'br:tab',
	} as const

	/** Attribute names managed by `BrTab`. */
	static Attributes = {
		Leading : 'br:leading',
		Content : 'br:content',
		Trailing: 'br:trailing',
		Text    : 'br:text',
	} as const
}

/**
 * TabList container (`<div>` wrapping `role="tablist"`) coordinating
 * `BrTab` selection, sliding accent indicator animation, keyboard navigation,
 * optional `BrTabPanel` visibility, and `leading`/`trailing` slots.
 */
export class BrTabs<T extends string = string> extends BrElement<'div'> {
	#ref                ?: HTMLDivElement
	#ref_leading_comp   ?: BrElement<'div'>
	#ref_list_comp      ?: BrElement<'div'>
	#ref_list_el        ?: HTMLDivElement
	#ref_indicator_comp ?: BrElement<'span'>
	#ref_indicator_el   ?: HTMLSpanElement
	#ref_trailing_comp  ?: BrElement<'div'>
	#options             : BrTabsOptions<T>
	#resolvedOptions    ?: BrTabsOptions<T>
	#children           ?: OptionalComponentChildren
	#ref_leading         : BrComponent<any>[] = []
	#ref_children        : BrComponent<any>[] = []
	#ref_trailing        : BrComponent<any>[] = []
	#subscribers         : (() => void)[] = []
	#leadingSubscribers  = new Map<number, () => void>()
	#childSubscribers    = new Map<number, () => void>()
	#trailingSubscribers = new Map<number, () => void>()
	#tabs                : BrTab<T>[] = []
	#selectedTab        ?: BrTab<T>
	#managedPanels       = new Set<BrTabPanel>()
	#syncingValue        = false
	#ready               = false
	#resizeObserver     ?: ResizeObserver

	/** Creates a tab list with optional `BrTabsOptions<T>` and `BrTab` `children`. */
	constructor(options: BrTabsOptions<T> = {}, children?: OptionalComponentChildren) {
		super('div', options, undefined, _tabsDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Currently selected tab `value` (or `undefined`). */
	public get value(): T | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		if (opt.value instanceof State) {
			return opt.value.value
		}

		if (this.#selectedTab) {
			return this.#selectedTab.value
		}

		return opt.value
	}

	/** Programmatically selects the tab matching `nextValue` (or updates bound `State`). */
	public set value(nextValue: T | undefined) {
		const opt = this.#resolvedOptions ?? this.#options
		if (opt.value instanceof State) {
			opt.value.set(nextValue as T)
			return
		}

		this.#options.value = nextValue
		if (this.#resolvedOptions) {
			this.#resolvedOptions.value = nextValue
		}

		if (nextValue === undefined) {
			this.#applySelection(undefined, { emit: true, scroll: false, animate: true })
			return
		}

		const match = this.#tabs.find(t => !t.disabled && t.value === nextValue)
		if (match) {
			this.#applySelection(match, { emit: true, scroll: true, animate: true })
		}
		else {
			this.#applySelection(undefined, { emit: true, scroll: false, animate: true })
		}
	}

	/** Currently selected `BrTab` instance, if any. */
	public get selectedTab(): BrTab<T> | undefined {
		return this.#selectedTab
	}

	/** Ordered list of active `BrTab` children currently rendered inside the tablist. */
	public get tabs(): readonly BrTab<T>[] {
		if (this.#ref_list_el) {
			this.#tabs = _collectTabs(this.#ref_list_el, this)
		}

		return this.#tabs
	}

	/** Resolved tablist orientation (`'horizontal'` or `'vertical'`). */
	public get orientation(): BrTabsOrientation {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.orientation)
		return isValidEnumValue(value, BrTabs.Orientation)
			? value
			: BrTabs.Orientation.Horizontal
	}

	/** Resolved tab size preset (`'small'`, `'medium'`, or `'large'`). */
	public get size(): BrTabsSize {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.size)
		return isValidEnumValue(value, BrTabs.Size)
			? value
			: BrTabs.Size.Medium
	}

	/** Resolved tab hover/surface variant. */
	public get variant(): BrTabsVariant {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.variant)
		return isValidEnumValue(value, BrTabs.Variant)
			? value
			: BrTabs.Variant.Transparent
	}

	/** Resolved keyboard activation mode (`'automatic'` or `'manual'`). */
	public get activation(): BrTabsActivation {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.activation)
		return isValidEnumValue(value, BrTabs.Activation)
			? value
			: BrTabs.Activation.Automatic
	}

	/** Selects a `BrTab` instance or tab `value`; returns `true` if selection changed or matched. */
	public select(target: BrTab<T> | T, ev?: Event): boolean {
		const tab = typeof target === 'string'
			? this.#tabs.find(t => !t.disabled && t.value === target)
			: target
		if (!tab || tab.disabled || !this.#tabs.includes(tab)) {
			return false
		}

		this.#applySelection(tab, { emit: true, scroll: true, animate: true, ev })
		return true
	}

	/** @internal Invoked by owned `BrTab`s when `disabled`, `value`, or `panel` changes. */
	public _syncFromChild(): void {
		if (!this.#ref) {
			return
		}

		this.#syncTabsFromDom(false)
	}

	/** @internal Invoked by owned `BrTab`s when label/slot geometry changes. */
	public _refreshLayout(): void {
		this.#updateIndicator(false)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _tabsDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = opt
		this.#ref = ref
		_tabsByElement.set(ref, this)
		ref.classList.add(BrTabs.Classes.Tabs)

		const listComp = new BrElement('div', opt.parts?.list)
		const listEl = listComp.element()
		listEl.setAttribute(BrTabs.Attributes.List, '')
		listEl.setAttribute('role', 'tablist')
		this.#ref_list_comp = listComp
		this.#ref_list_el = listEl

		const indicatorComp = new BrElement('span', opt.parts?.indicator)
		const indicatorEl = indicatorComp.element()
		indicatorEl.setAttribute(BrTabs.Attributes.Indicator, '')
		indicatorEl.setAttribute('aria-hidden', 'true')
		this.#ref_indicator_comp = indicatorComp
		this.#ref_indicator_el = indicatorEl

		const onUpdate = () => this.#updateHTMLStructure()
		manageSlot(
			opt.leading,
			this.#ref_leading,
			this.#subscribers,
			this.#leadingSubscribers,
			onUpdate
		)
		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			onUpdate
		)
		manageSlot(
			opt.trailing,
			this.#ref_trailing,
			this.#subscribers,
			this.#trailingSubscribers,
			onUpdate
		)

		const attrStates = [
			opt.orientation,
			opt.size,
			opt.variant,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#updateAttributes()
					this.#updateIndicator(false)
				}))
			}
		}

		if (opt.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe(() => {
				if (this.#syncingValue) {
					return
				}
				this.#reconcileSelection({ emit: false, scroll: true, animate: true })
			}))
		}

		const onKeyDown = (ev: KeyboardEvent) => this.#onKeyDown(ev)
		listEl.addEventListener('keydown', onKeyDown)
		this.#subscribers.push(() => listEl.removeEventListener('keydown', onKeyDown))

		if (typeof ResizeObserver === 'function') {
			const ro = new ResizeObserver(() => this.#updateIndicator(false))
			ro.observe(listEl)
			this.#resizeObserver = ro
		}

		this.#updateAttributes()
		this.#updateHTMLStructure()
		this.#subscribers.push(onChildrenChange(listEl, () => {
			this.#syncTabsFromDom(false)
		}, { subtree: true }))

		if (typeof requestAnimationFrame === 'function') {
			requestAnimationFrame(() => {
				if (this.#ref_indicator_el) {
					this.#ready = true
					this.#updateIndicator(false)
				}
			})
		}
		else {
			this.#ready = true
		}
	}

	#onRemove(): void {
		if (this.#ref) {
			_tabsByElement.delete(this.#ref)
		}

		this.#resizeObserver?.disconnect()
		this.#resizeObserver = undefined

		const leadingComp = this.#ref_leading_comp
		const listComp = this.#ref_list_comp
		const indicatorComp = this.#ref_indicator_comp
		const trailingComp = this.#ref_trailing_comp

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_leading_comp = undefined
		this.#ref_list_comp = undefined
		this.#ref_list_el = undefined
		this.#ref_indicator_comp = undefined
		this.#ref_indicator_el = undefined
		this.#ref_trailing_comp = undefined
		this.#tabs = []
		this.#selectedTab = undefined
		this.#managedPanels.clear()
		this.#ready = false

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		leadingComp?.remove()
		listComp?.remove()
		indicatorComp?.remove()
		trailingComp?.remove()

		for (const refs of [this.#ref_leading, this.#ref_children, this.#ref_trailing]) {
			refs.forEach(v => v.remove())
			refs.length = 0
		}

		for (const subs of [
			this.#leadingSubscribers,
			this.#childSubscribers,
			this.#trailingSubscribers,
		]) {
			for (const fn of subs.values()) {
				fn()
			}
			subs.clear()
		}
	}

	#updateAttributes(): void {
		const ref = this.#ref
		const listEl = this.#ref_list_el
		if (!ref || !listEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		ref.setAttribute(BrTabs.Attributes.Size, this.size)
		ref.setAttribute(BrTabs.Attributes.Variant, this.variant)
		listEl.setAttribute('aria-orientation', this.orientation)

		_setAttrOrRemove(listEl, 'aria-label', _readOption(opt?.ariaLabel))
		_setAttrOrRemove(listEl, 'aria-labelledby', _readOption(opt?.ariaLabelledBy))
		_setAttrOrRemove(listEl, 'aria-describedby', _readOption(opt?.ariaDescribedBy))
	}

	#syncSlot(
		attrName: string,
		existing: BrElement<'div'> | undefined,
		partOpts: BrElementOptions<'div'> | undefined,
		refs: BrComponent<any>[],
		sections: Node[]
	): BrElement<'div'> | undefined {
		if (refs.length === 0) {
			existing?.remove()
			return undefined
		}

		const comp = existing ?? new BrElement('div', partOpts)
		const el = comp.element()
		el.setAttribute(attrName, '')
		renderChildren(el, refs)
		sections.push(el)
		return comp
	}

	#updateHTMLStructure(): void {
		const ref = this.#ref
		const listEl = this.#ref_list_el
		const indicatorEl = this.#ref_indicator_el
		if (!ref || !listEl || !indicatorEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const sections: Node[] = []

		this.#ref_leading_comp = this.#syncSlot(
			BrTabs.Attributes.Leading,
			this.#ref_leading_comp,
			opt?.parts?.leading,
			this.#ref_leading,
			sections
		)

		const childNodes: Node[] = []
		for (const child of this.#ref_children) {
			childNodes.push(...child.nodes())
		}
		childNodes.push(indicatorEl)
		syncChildren(listEl, childNodes)
		sections.push(listEl)

		this.#ref_trailing_comp = this.#syncSlot(
			BrTabs.Attributes.Trailing,
			this.#ref_trailing_comp,
			opt?.parts?.trailing,
			this.#ref_trailing,
			sections
		)

		_reconcileSections(ref, sections)
		this.#syncTabsFromDom(true)
	}

	#syncTabsFromDom(initialOrStructure: boolean): void {
		const listEl = this.#ref_list_el
		if (!listEl) {
			return
		}

		this.#tabs = _collectTabs(listEl, this)
		for (const tab of this.#tabs) {
			const ctrl = _tabControllers.get(tab)
			const panel = ctrl?.getPanel()
			if (panel) {
				this.#managedPanels.add(panel)
				_panelControllers.get(panel)?.setLinkedTab(tab)
			}
		}

		this.#reconcileSelection({
			emit: false,
			scroll: false,
			animate: !initialOrStructure,
		})
	}

	#resolveTargetTab(): BrTab<T> | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		if (opt?.value !== undefined) {
			const targetVal = _readOption<T | undefined>(opt.value as OptionalStateData<T | undefined>)
			if (targetVal === undefined) {
				return undefined
			}

			return this.#tabs.find(t => !t.disabled && t.value === targetVal)
		}

		if (
			this.#selectedTab
			&& this.#tabs.includes(this.#selectedTab)
			&& !this.#selectedTab.disabled
		) {
			return this.#selectedTab
		}

		const declared = this.#tabs.find(
			t => !t.disabled && Boolean(_tabControllers.get(t)?.isInitiallySelected())
		)
		if (declared) {
			return declared
		}

		return this.#tabs.find(t => !t.disabled)
	}

	#reconcileSelection(opts: { emit: boolean; scroll: boolean; animate: boolean }): void {
		const target = this.#resolveTargetTab()
		this.#applySelection(target, opts)
	}

	#applySelection(
		nextTab: BrTab<T> | undefined,
		opts: { emit: boolean; scroll: boolean; animate: boolean; ev?: Event }
	): void {
		const prevTab = this.#selectedTab
		this.#selectedTab = nextTab
		const activePanel = nextTab ? _tabControllers.get(nextTab)?.getPanel() : undefined

		State.batch(() => {
			for (const tab of this.#tabs) {
				const ctrl = _tabControllers.get(tab)
				ctrl?.setSelected(tab === nextTab)
				const panel = ctrl?.getPanel()
				if (panel) {
					this.#managedPanels.add(panel)
					_panelControllers.get(panel)?.setLinkedTab(tab)
				}
			}

			for (const panel of this.#managedPanels) {
				_panelControllers.get(panel)?.setActive(panel === activePanel)
			}

			const opt = this.#resolvedOptions ?? this.#options
			if (opt?.value instanceof State && nextTab?.value !== undefined) {
				const valState = opt.value
				if (valState.value !== nextTab.value) {
					this.#syncingValue = true
					try {
						valState.set(nextTab.value)
					}
					finally {
						this.#syncingValue = false
					}
				}
			}
		})

		if (opts.scroll && nextTab) {
			const tabEl = nextTab.element() as HTMLElement & {
				scrollIntoView?: (arg?: ScrollIntoViewOptions) => void
			}
			tabEl.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
		}

		this.#updateIndicator(opts.animate)

		if (opts.emit && nextTab !== prevTab) {
			if (nextTab) {
				_tabControllers.get(nextTab)?.fireSelect(opts.ev)
			}

			const opt = this.#resolvedOptions ?? this.#options
			opt?.onChange?.(nextTab?.value, nextTab)
		}
		else if (opts.emit && nextTab) {
			_tabControllers.get(nextTab)?.fireSelect(opts.ev)
		}
	}

	#updateIndicator(animate: boolean): void {
		const listEl = this.#ref_list_el
		const indicatorEl = this.#ref_indicator_el
		if (!listEl || !indicatorEl) {
			return
		}

		if (this.#ready && animate) {
			indicatorEl.setAttribute(BrTabs.Attributes.Ready, 'true')
		}
		else if (!this.#ready) {
			indicatorEl.removeAttribute(BrTabs.Attributes.Ready)
		}

		const activeTab = this.#selectedTab
		if (!activeTab) {
			indicatorEl.removeAttribute(BrTabs.Attributes.Positioned)
			indicatorEl.style.removeProperty(BrTabs.CSSVars.IndicatorOffset)
			indicatorEl.style.removeProperty(BrTabs.CSSVars.IndicatorSize)
			return
		}

		const vertical = this.orientation === BrTabs.Orientation.Vertical
		const tabEl = activeTab.element()
		const { offset, size } = _measureTabSpan(tabEl, listEl, vertical)
		if (size <= 0) {
			indicatorEl.removeAttribute(BrTabs.Attributes.Positioned)
			indicatorEl.style.removeProperty(BrTabs.CSSVars.IndicatorOffset)
			indicatorEl.style.removeProperty(BrTabs.CSSVars.IndicatorSize)
			return
		}

		const baseInset = vertical
			? 6
			: (this.size === BrTabs.Size.Small
				? 8
				: (this.size === BrTabs.Size.Large ? 16 : 12))
		const minIndicatorSize = Math.min(size, 12)
		const segmented = this.variant === BrTabs.Variant.Segmented
		const transparentHorizontal = !vertical && this.variant === BrTabs.Variant.Transparent
		let indicatorOffset: number
		let indicatorSize: number

		if (segmented) {
			indicatorOffset = offset
			indicatorSize = size
		}
		else if (transparentHorizontal) {
			const rtl = isRtlElement(this.#ref)
			const maxInset = Math.max(0, size - minIndicatorSize)
			const inset = Math.min(baseInset, maxInset)
			indicatorOffset = offset + (rtl ? inset : 0)
			indicatorSize = Math.max(0, size - inset)
		}
		else {
			const maxInset = Math.max(0, (size - minIndicatorSize) / 2)
			const inset = Math.min(baseInset, maxInset)
			indicatorOffset = offset + inset
			indicatorSize = Math.max(0, size - inset * 2)
		}

		indicatorEl.style.setProperty(BrTabs.CSSVars.IndicatorOffset, `${indicatorOffset}px`)
		indicatorEl.style.setProperty(BrTabs.CSSVars.IndicatorSize, `${indicatorSize}px`)
		indicatorEl.setAttribute(BrTabs.Attributes.Positioned, 'true')
	}

	#onKeyDown(ev: KeyboardEvent): void {
		const listEl = this.#ref_list_el
		if (!listEl || isEditableTarget(ev.target)) {
			return
		}

		const target = ev.target as Element | null
		if (target && target !== listEl && _findOwningTabs(target) !== this) {
			return
		}

		const enabledTabs = this.#tabs.filter(t => !t.disabled)
		if (enabledTabs.length === 0) {
			return
		}

		const activeEl = (
			target && _tabByElement.has(target)
				? target
				: (typeof document !== 'undefined' ? document.activeElement : null)
		)
		const activeTab = activeEl ? _tabByElement.get(activeEl) as BrTab<T> | undefined : undefined
		const currentIndex = activeTab ? enabledTabs.indexOf(activeTab) : -1

		const vertical = this.orientation === BrTabs.Orientation.Vertical
		const rtl = !vertical && isRtlElement(this.#ref)
		const nextKey = vertical ? 'ArrowDown' : (rtl ? 'ArrowLeft' : 'ArrowRight')
		const prevKey = vertical ? 'ArrowUp' : (rtl ? 'ArrowRight' : 'ArrowLeft')
		const key = ev.key

		let targetTab: BrTab<T> | undefined
		if (key === nextKey) {
			targetTab = enabledTabs[currentIndex >= 0 ? (currentIndex + 1) % enabledTabs.length : 0]
		}
		else if (key === prevKey) {
			targetTab = enabledTabs[
				currentIndex >= 0
					? (currentIndex - 1 + enabledTabs.length) % enabledTabs.length
					: enabledTabs.length - 1
			]
		}
		else if (key === 'Home') {
			targetTab = enabledTabs[0]
		}
		else if (key === 'End') {
			targetTab = enabledTabs[enabledTabs.length - 1]
		}
		else if ((key === 'Enter' || key === ' ') && this.activation === BrTabs.Activation.Manual) {
			if (activeTab && enabledTabs.includes(activeTab)) {
				ev.preventDefault()
				ev.stopPropagation()
				this.#applySelection(activeTab, { emit: true, scroll: true, animate: true, ev })
			}
			return
		}
		else {
			return
		}

		if (!targetTab) {
			return
		}

		ev.preventDefault()
		ev.stopPropagation()
		targetTab.element().focus?.()

		if (this.activation === BrTabs.Activation.Automatic) {
			this.#applySelection(targetTab, { emit: true, scroll: true, animate: true, ev })
		}
	}

	/** Scoped default provider propagating `BrTabsDefaultOptions` to descendant `BrTabs`. */
	static Default: BrDefaultProvider<BrTabsDefaultOptions> = _tabsDefault.Default

	/** CSS class names applied by `BrTabs`. */
	static Classes = {
		Tabs: 'br:tabs',
	} as const

	/** Attribute names managed by `BrTabs`. */
	static Attributes = {
		Leading   : 'br:leading',
		List      : 'br:list',
		Indicator : 'br:indicator',
		Trailing  : 'br:trailing',
		Size      : 'br:size',
		Variant   : 'br:variant',
		Positioned: 'br:positioned',
		Ready     : 'br:ready',
	} as const

	/** CSS custom property names controlled by `BrTabs`. */
	static CSSVars = {
		Gap            : '--br-tabs-gap',
		IndicatorOffset: '--br-tabs-indicator-offset',
		IndicatorSize  : '--br-tabs-indicator-size',
	} as const

	/** Available tablist orientations. */
	static Orientation = {
		Horizontal: 'horizontal',
		Vertical  : 'vertical',
	} as const

	/** Available tablist size presets. */
	static Size = {
		Small : 'small',
		Medium: 'medium',
		Large : 'large',
	} as const

	/** Available tablist hover/surface presets. */
	static Variant = {
		Transparent: 'transparent',
		Subtle     : 'subtle',
		Segmented  : 'segmented',
		Folder     : 'folder',
	} as const

	/** Available keyboard focus-to-selection activation modes. */
	static Activation = {
		Automatic: 'automatic',
		Manual   : 'manual',
	} as const
}
