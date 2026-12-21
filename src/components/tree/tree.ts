import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import { ChevronRight, DragIndicator } from "../../enums/icons.enum.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import { enUS } from "../../locales/en-US.ts"
import { formatLocaleTemplate } from "../../locales/types.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { isState, State } from "../../utils/state.ts"
import { BrCheckBox } from "../checkbox/checkbox.ts"
import { BrCircularProgressIndicator } from "../circular-progress-indicator/circular-progress-indicator.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { manageSlot } from "../_input.ts"
import {
	isEditableTarget,
	isRtlElement,
	manageChildren,
	onChildrenChange,
	renderChildren,
} from "../_utils.ts"
import './tree.css.ts'

/** Visual style variant preset for `BrTree`. */
export type BrTreeVariant = (typeof BrTree.Variant)[keyof typeof BrTree.Variant]

/** Size preset for `BrTree`. */
export type BrTreeSize = (typeof BrTree.Size)[keyof typeof BrTree.Size]

/** Selection mode preset for `BrTree`. */
export type BrTreeSelectionMode =
	(typeof BrTree.SelectionMode)[keyof typeof BrTree.SelectionMode]

/** Pointer drag trigger target for reorderable `BrTree` items. */
export type BrTreeReorderTrigger =
	(typeof BrTree.ReorderTrigger)[keyof typeof BrTree.ReorderTrigger]

/** Drop position relative to the target `BrTreeItem` during drag-and-drop reordering. */
export type BrTreeDropPosition = 'before' | 'after' | 'inside'

/** Single child or child list accepted by `BrTreeItem` slots. */
export type BrTreeSlot = InputSlot

/** Customizable labels for `BrTree` controls and screen-reader announcements. */
export type BrTreeLabels = {
	dragHandle?: string
	grabbed   ?: string
	moved     ?: string
	dropped   ?: string
	cancelled ?: string
	expand    ?: string
	collapse  ?: string
	loading   ?: string
	selectItem?: string
}

/** Detail payload passed to `BrTreeOptions.onReorder` when an item is moved. */
export type BrTreeReorderDetail = {
	item      : BrTreeItem
	fromParent: BrTreeItem | undefined
	toParent  : BrTreeItem | undefined
	fromIndex : number
	toIndex   : number
	position  : BrTreeDropPosition
}

/**
 * Configuration options for `BrTree`, supporting `variant`, `size`, `lines`,
 * `selectionMode`, `selected`, `expanded`, `cascadeSelection`, `reorderable`,
 * `onReorder`, `onItemSelect`, `onItemToggle`, `labels`, and ARIA attributes
 * alongside `BrElementOptions<'ul'>`.
 */
export type BrTreeOptions = BrElementOptions<'ul'> & {
	variant         ?: OptionalStateData<BrTreeVariant>
	size            ?: OptionalStateData<BrTreeSize>
	lines           ?: OptionalStateData<boolean>
	wrapText        ?: OptionalStateData<boolean>
	selectionMode   ?: OptionalStateData<BrTreeSelectionMode>
	selected        ?: OptionalStateData<readonly string[]>
	expanded        ?: OptionalStateData<readonly string[]>
	cascadeSelection?: OptionalStateData<boolean>
	hideCheckboxes  ?: OptionalStateData<boolean>
	reorderable     ?: OptionalStateData<boolean>
	reorderHandle   ?: OptionalStateData<boolean>
	reorderTrigger  ?: OptionalStateData<BrTreeReorderTrigger>
	onReorder       ?: (detail: BrTreeReorderDetail) => void
	onItemSelect    ?: (item: BrTreeItem, selected: boolean) => void
	onItemToggle    ?: (item: BrTreeItem, expanded: boolean) => void
	labels          ?: OptionalStateData<BrTreeLabels>
	ariaLabel       ?: OptionalStateData<string>
	ariaLabelledBy  ?: OptionalStateData<string>
	ariaDescribedBy ?: OptionalStateData<string>
}

/** Scoped default options inherited by descendant `BrTree` instances via `BrTree.Default`. */
export type BrTreeDefaultOptions = Pick<
	BrTreeOptions,
	| 'style'
	| 'variant'
	| 'size'
	| 'lines'
	| 'wrapText'
	| 'selectionMode'
	| 'cascadeSelection'
	| 'hideCheckboxes'
	| 'reorderable'
	| 'reorderHandle'
	| 'reorderTrigger'
>

/** Internal descendant element options accepted by `BrTreeItemOptions.parts`. */
export type BrTreeItemParts = {
	row       ?: BrElementOptions<'div'>
	dragHandle?: BrElementOptions<'button'>
	toggle    ?: BrElementOptions<'span'>
	leading   ?: BrElementOptions<'div'>
	content   ?: BrElementOptions<'div'>
	label     ?: BrElementOptions<'div'>
	subtitle  ?: BrElementOptions<'div'>
	trailing  ?: BrElementOptions<'div'>
	group     ?: BrElementOptions<'ul'>
}

/**
 * Configuration options for `BrTreeItem`, supporting declarative nesting,
 * `label`, `subtitle`, `leading`, `trailing`, `expanded`, `selected`, `disabled`,
 * `hasChildren`, `loading`, `onLoad`, `reorderable`, ARIA attributes, and `parts`.
 */
export type BrTreeItemOptions = Omit<BrElementOptions<'li'>, 'id'> & {
	id             ?: OptionalStateData<string>
	label          ?: BrTreeSlot
	subtitle       ?: BrTreeSlot
	leading        ?: BrTreeSlot
	trailing       ?: BrTreeSlot
	expanded       ?: OptionalStateData<boolean>
	selected       ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	hasChildren    ?: OptionalStateData<boolean>
	loading        ?: OptionalStateData<boolean>
	reorderable    ?: OptionalStateData<boolean>
	onLoad         ?: (item: BrTreeItem) => void | Promise<void>
	onToggle       ?: (expanded: boolean, item: BrTreeItem) => void
	onSelect       ?: (selected: boolean, item: BrTreeItem) => void
	ariaLabel      ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	parts          ?: BrTreeItemParts
}

/** Scoped default options inherited by descendant `BrTreeItem` instances via `BrTreeItem.Default`. */
export type BrTreeItemDefaultOptions = Pick<
	BrTreeItemOptions,
	'style' | 'disabled' | 'reorderable'
>

type _PointerDragState = {
	pointerId: number | undefined
	source   : BrTreeItem
	startY   : number
	active   : boolean
	target  ?: BrTreeItem
	position?: BrTreeDropPosition
	cleanup  : () => void
}

type _KeyboardGrabState = {
	item       : BrTreeItem
	focusTarget: HTMLElement
	fromParent : BrTreeItem | undefined
	fromIndex  : number
}

const _treeDefault: BrDefaultScope<BrTreeDefaultOptions> = createDefaultScope('br:tree:default')
const _treeItemDefault: BrDefaultScope<BrTreeItemDefaultOptions> = createDefaultScope(
	'br:tree-item:default'
)

const _itemInstanceMap = new WeakMap<Element, BrTreeItem>()
const _treeInstanceMap = new WeakMap<Element, BrTree>()

const _DRAG_THRESHOLD_PX = 4
const _TYPEAHEAD_RESET_MS = 500
let _nextTreeItemId = 0

const _INTERACTIVE_TAGS = new Set([
	'BUTTON',
	'A',
	'INPUT',
	'TEXTAREA',
	'SELECT',
	'LABEL',
])

function _isElementLike(target: unknown): target is HTMLElement {
	return Boolean(
		target
		&& typeof target === 'object'
		&& 'getAttribute' in target
		&& typeof (target as HTMLElement).getAttribute === 'function'
	)
}

function _isInteractiveDescendant(target: EventTarget | null, boundary: HTMLElement): boolean {
	let node: HTMLElement | null = _isElementLike(target) ? target : null
	while (node && node !== boundary) {
		if (_INTERACTIVE_TAGS.has(node.tagName)) {
			return true
		}
		if (node.getAttribute('role') === 'button' || node.getAttribute('role') === 'link') {
			return true
		}
		if (node.isContentEditable) {
			return true
		}
		node = node.parentElement
	}
	return false
}

function _readOption<T>(v: OptionalStateData<T> | undefined): T | undefined {
	return isState(v) ? v.value : v
}

function _sameStringArray(a: readonly string[], b: readonly string[]): boolean {
	if (a.length !== b.length) {
		return false
	}
	for (let i = 0; i < a.length; i++) {
		if (a[i] !== b[i]) {
			return false
		}
	}
	return true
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

	if (isState(value)) {
		apply(value.value)
		subscribers.push(value.subscribe(apply))
	}
	else {
		apply(value)
	}
}

function _findParentTree(el: HTMLElement): BrTree | undefined {
	let node = el.parentElement
	while (node) {
		const tree = _treeInstanceMap.get(node)
		if (tree) {
			return tree
		}
		node = node.parentElement
	}
	return undefined
}

function _findDirectChildItems(container: HTMLElement | undefined): BrTreeItem[] {
	if (!container) {
		return []
	}
	const items: BrTreeItem[] = []
	for (let i = 0; i < container.children.length; i++) {
		const child = container.children[i]
		const inst = _itemInstanceMap.get(child)
		if (inst) {
			items.push(inst)
		}
	}
	return items
}

function _findParentTreeItem(itemEl: HTMLElement): BrTreeItem | undefined {
	const groupEl = itemEl.parentElement
	if (!groupEl || !groupEl.classList.contains('br:tree-group')) {
		return undefined
	}
	const childrenWrap = groupEl.parentElement
	const parentLi = childrenWrap?.parentElement
	if (!parentLi) {
		return undefined
	}
	return _itemInstanceMap.get(parentLi)
}

function _isDescendantOf(candidate: BrTreeItem, ancestor: BrTreeItem): boolean {
	let current: BrTreeItem | undefined = candidate
	while (current) {
		if (current === ancestor) {
			return true
		}
		current = current.getParentItem()
	}
	return false
}

function _mergeClassName(base: string, extra?: BrElementOptions<'div'>['className']): string[] {
	if (!extra) {
		return [base]
	}
	if (typeof extra === 'string') {
		return [base, extra]
	}
	if (Array.isArray(extra)) {
		return [base, ...extra.filter((c): c is string => typeof c === 'string')]
	}
	return [base]
}

/**
 * Interactive hierarchical tree view (`ul[role="tree"]`) supporting declarative
 * `BrTreeItem` nesting, optional indent guide lines, `none` / `single` / `multiple`
 * (checkbox with parent-child cascade) selection, lazy/async child loading,
 * drag-and-drop & keyboard reordering, WAI-ARIA keyboard navigation, and
 * imperative expand/collapse/selection helpers.
 */
export class BrTree extends BrElement<'ul'> {
	#ref             ?: HTMLUListElement
	#liveRegion      ?: HTMLDivElement
	#options          : BrTreeOptions
	#resolvedOptions ?: BrTreeOptions
	#children        ?: OptionalComponentChildren
	#childRefs        : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers = new Map<number, () => void>()
	#treeObserver    ?: () => void
	#selectionMode    : BrTreeSelectionMode = 'none'
	#cascadeSelection = true
	#hideCheckboxes   = false
	#reorderable      = false
	#reorderHandle    = true
	#reorderTrigger   : BrTreeReorderTrigger = 'handle'
	#selectedIds      = new Set<string>()
	#expandedIds      = new Set<string>()
	#syncingSelected  = false
	#syncingExpanded  = false
	#refreshing       = false
	#dragState       ?: _PointerDragState
	#grabState       ?: _KeyboardGrabState
	#typeaheadBuffer  = ''
	#typeaheadTimer  ?: ReturnType<typeof setTimeout>
	#labels           : BrTreeLabels = {}
	#localeDrag       = enUS.list

	/** Creates a tree view component with `BrTreeOptions` and optional `BrTreeItem` children. */
	constructor(options: BrTreeOptions = {}, children?: OptionalComponentChildren) {
		super('ul', options, undefined, _treeDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Current selection mode (`'none'`, `'single'`, or `'multiple'`). */
	public get selectionMode(): BrTreeSelectionMode {
		return this.#selectionMode
	}

	/** Whether parent-child checkbox cascading is enabled in `multiple` mode. */
	public get cascadeSelection(): boolean {
		return this.#cascadeSelection
	}

	/** Whether drag-and-drop reordering is enabled on this tree. */
	public get reorderable(): boolean {
		return this.#reorderable
	}

	/** Whether drag handles should be displayed when reordering is enabled. */
	public get showReorderHandle(): boolean {
		return this.#reorderable && this.#reorderHandle
	}

	/** Returns the pointer reorder trigger target (`'handle'` or `'item'`). */
	public get reorderTrigger(): BrTreeReorderTrigger {
		return this.#reorderTrigger
	}

	/** Returns localized drag handle label. */
	public get dragHandleLabel(): string {
		return this.#labels.dragHandle ?? this.#localeDrag.dragHandle
	}

	/** Returns all mounted `BrTreeItem` instances in document order. */
	public getItems(): BrTreeItem[] {
		const result: BrTreeItem[] = []
		const walk = (container: HTMLElement | undefined): void => {
			const children = _findDirectChildItems(container)
			for (const item of children) {
				result.push(item)
				walk(item.groupElement)
			}
		}
		walk(this.#ref)
		return result
	}

	/** Finds a mounted `BrTreeItem` by its `id`. */
	public getItem(id: string): BrTreeItem | undefined {
		return this.getItems().find((item) => item.id === id)
	}

	/** Returns a copy of the currently selected item IDs. */
	public getSelectedIds(): string[] {
		return Array.from(this.#selectedIds)
	}

	/** Returns a copy of the currently expanded item IDs. */
	public getExpandedIds(): string[] {
		return Array.from(this.#expandedIds)
	}

	/** Expands a single item by `id` (and triggers lazy loading if applicable). */
	public expand(id: string): void {
		const item = this.getItem(id)
		if (item) {
			item.setExpandedInternal(true, true)
		}
	}

	/** Collapses a single item by `id`. */
	public collapse(id: string): void {
		const item = this.getItem(id)
		if (item) {
			item.setExpandedInternal(false, true)
		}
	}

	/** Toggles expanded state for a single item by `id`. */
	public toggle(id: string): void {
		const item = this.getItem(id)
		if (item) {
			item.setExpandedInternal(!item.expanded, true)
		}
	}

	/** Expands all branch items in the tree. */
	public expandAll(): void {
		for (const item of this.getItems()) {
			if (item.isBranch && !item.disabled) {
				item.setExpandedInternal(true, false)
			}
		}
		this.#emitExpandedChange()
		this.refresh()
	}

	/** Collapses all branch items in the tree. */
	public collapseAll(): void {
		for (const item of this.getItems()) {
			if (item.isBranch) {
				item.setExpandedInternal(false, false)
			}
		}
		this.#emitExpandedChange()
		this.refresh()
	}

	/** Selects an item by `id` respecting `selectionMode` and `cascadeSelection`. */
	public select(id: string): void {
		const item = this.getItem(id)
		if (!item || item.disabled || this.#selectionMode === 'none') {
			return
		}
		this._handleItemSelection(item, true, true)
	}

	/** Deselects an item by `id` respecting `selectionMode` and `cascadeSelection`. */
	public deselect(id: string): void {
		const item = this.getItem(id)
		if (!item || this.#selectionMode === 'none') {
			return
		}
		this._handleItemSelection(item, false, true)
	}

	/** Selects all non-disabled items (only applies in `'multiple'` selection mode). */
	public selectAll(): void {
		if (this.#selectionMode !== 'multiple') {
			return
		}
		for (const item of this.getItems()) {
			if (!item.disabled) {
				this.#selectedIds.add(item.id)
			}
		}
		this.#syncSelectionUI()
		this.#emitSelectedChange()
	}

	/** Clears all selected items. */
	public clearSelection(): void {
		if (this.#selectedIds.size === 0) {
			return
		}
		this.#selectedIds.clear()
		this.#syncSelectionUI()
		this.#emitSelectedChange()
	}

	/** Recomputes ARIA hierarchy attributes, branch states, checkboxes, and roving tabindex. */
	public refresh(): void {
		if (!this.#ref || this.#refreshing) {
			return
		}
		this.#refreshing = true
		try {
			const syncLevel = (container: HTMLElement | undefined, level: number): void => {
				const items = _findDirectChildItems(container)
				const size = items.length
				for (let i = 0; i < size; i++) {
					const item = items[i]!
					item._syncHierarchy(this, level, i + 1, size)
					syncLevel(item.groupElement, level + 1)
				}
			}
			syncLevel(this.#ref, 1)
			this.#syncSelectionUI()
			this.#ensureFocusableRow()
		}
		finally {
			this.#refreshing = false
		}
	}

	/** @internal Registers a mounted child item's initial expanded/selected state with this tree. */
	_registerItem(item: BrTreeItem): void {
		if (item._initialExpanded && !this.#expandedIds.has(item.id)) {
			this.#expandedIds.add(item.id)
		}
		if (item._initialSelected && this.#selectionMode !== 'none') {
			if (this.#selectionMode === 'single') {
				this.#selectedIds.clear()
			}
			this.#selectedIds.add(item.id)
		}
		this.refresh()
	}

	/** @internal Called by `BrTreeItem` when its expanded state changes. */
	_handleItemExpanded(item: BrTreeItem, expanded: boolean, emit = true): void {
		if (expanded) {
			this.#expandedIds.add(item.id)
		}
		else {
			this.#expandedIds.delete(item.id)
		}
		if (emit) {
			this.#resolvedOptions?.onItemToggle?.(item, expanded)
			this.#emitExpandedChange()
		}
		this.#ensureFocusableRow()
	}

	/** @internal Called by `BrTreeItem` when selected state changes from UI or API. */
	_handleItemSelection(item: BrTreeItem, selected: boolean, emit = true): void {
		if (this.#selectionMode === 'none') {
			return
		}
		if (this.#selectionMode === 'single') {
			if (selected) {
				this.#selectedIds.clear()
				this.#selectedIds.add(item.id)
			}
			else {
				this.#selectedIds.delete(item.id)
			}
		}
		else {
			const update = (target: BrTreeItem, next: boolean): void => {
				if (target.disabled) {
					return
				}
				if (next) {
					this.#selectedIds.add(target.id)
				}
				else {
					this.#selectedIds.delete(target.id)
				}
				if (this.#cascadeSelection) {
					for (const child of target.getChildItems()) {
						update(child, next)
					}
				}
			}
			update(item, selected)
		}

		this.#syncSelectionUI()
		if (emit) {
			item._emitSelect(selected)
			this.#resolvedOptions?.onItemSelect?.(item, selected)
			this.#emitSelectedChange()
		}
	}

	/** @internal Checks whether `id` is currently expanded. */
	_isExpanded(id: string): boolean {
		return this.#expandedIds.has(id)
	}

	/** @internal Checks whether `id` is currently selected. */
	_isSelected(id: string): boolean {
		return this.#selectedIds.has(id)
	}

	/** @internal Starts pointer-based drag reordering for a `BrTreeItem`. */
	_startPointerDrag(item: BrTreeItem, ev: PointerEvent): void {
		if (!this.#reorderable || !item.isReorderable || !this.#ref) {
			return
		}
		if (ev.button !== 0 && ev.pointerType === 'mouse') {
			return
		}
		this.#cancelPointerDrag()

		const startY = ev.clientY
		const onMove = (moveEv: PointerEvent): void => {
			if (!this.#dragState) {
				return
			}
			if (
				this.#dragState.pointerId !== undefined
				&& moveEv.pointerId !== this.#dragState.pointerId
			) {
				return
			}
			const delta = Math.abs(moveEv.clientY - this.#dragState.startY)
			if (!this.#dragState.active && delta < _DRAG_THRESHOLD_PX) {
				return
			}
			if (!this.#dragState.active) {
				this.#dragState.active = true
				this.#ref?.setAttribute('br:dragging', '')
				this.#dragState.source.liElement?.setAttribute('br:dragging', '')
			}
			moveEv.preventDefault()
			this.#updateDropTarget(moveEv.clientY)
		}

		const onUp = (upEv: PointerEvent): void => {
			if (!this.#dragState) {
				return
			}
			if (
				this.#dragState.pointerId !== undefined
				&& upEv.pointerId !== this.#dragState.pointerId
			) {
				return
			}
			const { active, source, target, position } = this.#dragState
			this.#cancelPointerDrag()
			if (active && target && position && target !== source) {
				this.#performMove(source, target, position)
			}
		}

		const onKey = (keyEv: KeyboardEvent): void => {
			if (keyEv.key === 'Escape') {
				this.#cancelPointerDrag()
				this.#announce(this.#labels.cancelled ?? this.#localeDrag.cancelled)
			}
		}

		const doc = this.#ref.ownerDocument ?? document
		doc.addEventListener('pointermove', onMove)
		doc.addEventListener('pointerup', onUp)
		doc.addEventListener('pointercancel', onUp)
		doc.addEventListener('keydown', onKey)

		this.#dragState = {
			pointerId: ev.pointerId,
			source   : item,
			startY,
			active   : false,
			cleanup  : () => {
				doc.removeEventListener('pointermove', onMove)
				doc.removeEventListener('pointerup', onUp)
				doc.removeEventListener('pointercancel', onUp)
				doc.removeEventListener('keydown', onKey)
			},
		}
	}

	/** @internal Handles keyboard navigation and reordering from any `BrTreeItem` row or handle. */
	_handleKeyDown(item: BrTreeItem, ev: KeyboardEvent): void {
		if (isEditableTarget(ev.target)) {
			return
		}

		const key = ev.key
		const isDragHandle = _isElementLike(ev.target)
			&& ev.target.classList.contains('br:tree-item-drag-handle')

		if (this.#grabState) {
			if (key === 'Escape') {
				ev.preventDefault()
				this.#cancelKeyboardGrab()
				return
			}
			if (key === ' ' || key === 'Enter') {
				ev.preventDefault()
				this.#commitKeyboardGrab()
				return
			}
			if (key === 'ArrowUp' || key === 'ArrowDown') {
				ev.preventDefault()
				this.#moveKeyboardGrabSibling(key === 'ArrowUp' ? -1 : 1)
				return
			}
			if (key === 'ArrowRight' || key === 'ArrowLeft') {
				ev.preventDefault()
				const rtl = this.#ref ? isRtlElement(this.#ref) : false
				const indent = (key === 'ArrowRight' && !rtl) || (key === 'ArrowLeft' && rtl)
				this.#moveKeyboardGrabDepth(indent ? 1 : -1)
				return
			}
			return
		}

		if (isDragHandle && (key === ' ' || key === 'Enter')) {
			ev.preventDefault()
			this.#startKeyboardGrab(item, ev.target as HTMLElement)
			return
		}

		const visible = this.#getVisibleItems()
		const currentIndex = visible.indexOf(item)
		const rtl = this.#ref ? isRtlElement(this.#ref) : false
		const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight'
		const backKey = rtl ? 'ArrowRight' : 'ArrowLeft'

		if (key === 'ArrowDown') {
			ev.preventDefault()
			const next = visible[currentIndex + 1]
			if (next) {
				this.#focusItem(next)
			}
			return
		}

		if (key === 'ArrowUp') {
			ev.preventDefault()
			const prev = visible[currentIndex - 1]
			if (prev) {
				this.#focusItem(prev)
			}
			return
		}

		if (key === forwardKey) {
			ev.preventDefault()
			if (item.isBranch && !item.disabled) {
				if (!item.expanded) {
					item.setExpandedInternal(true, true)
				}
				else {
					const firstChild = item.getChildItems()[0]
					if (firstChild) {
						this.#focusItem(firstChild)
					}
				}
			}
			return
		}

		if (key === backKey) {
			ev.preventDefault()
			if (item.isBranch && item.expanded) {
				item.setExpandedInternal(false, true)
			}
			else {
				const parent = item.getParentItem()
				if (parent) {
					this.#focusItem(parent)
				}
			}
			return
		}

		if (key === 'Home') {
			ev.preventDefault()
			if (visible[0]) {
				this.#focusItem(visible[0])
			}
			return
		}

		if (key === 'End') {
			ev.preventDefault()
			const last = visible[visible.length - 1]
			if (last) {
				this.#focusItem(last)
			}
			return
		}

		if (key === '*') {
			ev.preventDefault()
			const parent = item.getParentItem()
			const siblings = parent ? parent.getChildItems() : this.#getRootItems()
			for (const sib of siblings) {
				if (sib.isBranch && !sib.disabled && !sib.expanded) {
					sib.setExpandedInternal(true, false)
				}
			}
			this.#emitExpandedChange()
			this.refresh()
			return
		}

		if (key === 'Enter' || key === ' ') {
			if (isDragHandle) {
				return
			}
			ev.preventDefault()
			item._activateFromRow()
			return
		}

		if (key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
			this.#handleTypeahead(item, key)
		}
	}

	#getRootItems(): BrTreeItem[] {
		return _findDirectChildItems(this.#ref)
	}

	#getVisibleItems(): BrTreeItem[] {
		const visible: BrTreeItem[] = []
		const walk = (container: HTMLElement | undefined): void => {
			for (const item of _findDirectChildItems(container)) {
				visible.push(item)
				if (item.expanded && item.groupElement) {
					walk(item.groupElement)
				}
			}
		}
		walk(this.#ref)
		return visible
	}

	#focusItem(target: BrTreeItem): void {
		for (const item of this.getItems()) {
			item._setTabIndex(item === target ? 0 : -1)
		}
		target.rowElement?.focus()
	}

	#ensureFocusableRow(): void {
		const visible = this.#getVisibleItems()
		if (visible.length === 0) {
			return
		}
		const hasActive = visible.some((item) => item.rowElement?.getAttribute('tabindex') === '0')
		if (!hasActive) {
			const fallback = visible.find((item) => !item.disabled) ?? visible[0]
			for (const item of this.getItems()) {
				item._setTabIndex(item === fallback ? 0 : -1)
			}
		}
	}

	#handleTypeahead(current: BrTreeItem, char: string): void {
		if (this.#typeaheadTimer) {
			clearTimeout(this.#typeaheadTimer)
		}
		this.#typeaheadBuffer += char.toLowerCase()
		this.#typeaheadTimer = setTimeout(() => {
			this.#typeaheadBuffer = ''
		}, _TYPEAHEAD_RESET_MS)

		const visible = this.#getVisibleItems()
		const startIdx = visible.indexOf(current)
		for (let offset = 1; offset <= visible.length; offset++) {
			const candidate = visible[(startIdx + offset) % visible.length]!
			if (candidate.disabled) {
				continue
			}
			const text = candidate.textLabel.trim().toLowerCase()
			if (text.startsWith(this.#typeaheadBuffer)) {
				this.#focusItem(candidate)
				return
			}
		}
	}

	#updateDropTarget(clientY: number): void {
		if (!this.#dragState) {
			return
		}
		const prev = this.#dragState.target
		if (prev) {
			prev.liElement?.removeAttribute('br:drop-position')
		}
		this.#dragState.target = undefined
		this.#dragState.position = undefined

		const visible = this.#getVisibleItems()
		let best: BrTreeItem | undefined
		let bestPos: BrTreeDropPosition | undefined

		for (const candidate of visible) {
			if (candidate === this.#dragState.source) {
				continue
			}
			if (_isDescendantOf(candidate, this.#dragState.source)) {
				continue
			}
			const row = candidate.rowElement
			if (!row) {
				continue
			}
			const rect = row.getBoundingClientRect()
			if (clientY >= rect.top && clientY <= rect.bottom) {
				best = candidate
				const ratio = rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5
				if (ratio < 0.25) {
					bestPos = 'before'
				}
				else if (ratio > 0.75) {
					bestPos = 'after'
				}
				else {
					bestPos = 'inside'
				}
				break
			}
		}

		if (best && bestPos) {
			this.#dragState.target = best
			this.#dragState.position = bestPos
			best.liElement?.setAttribute('br:drop-position', bestPos)
		}
	}

	#cancelPointerDrag(): void {
		if (!this.#dragState) {
			return
		}
		this.#dragState.cleanup()
		this.#dragState.source.liElement?.removeAttribute('br:dragging')
		this.#dragState.target?.liElement?.removeAttribute('br:drop-position')
		this.#ref?.removeAttribute('br:dragging')
		this.#dragState = undefined
	}

	#performMove(
		source: BrTreeItem,
		target: BrTreeItem,
		position: BrTreeDropPosition
	): void {
		const sourceEl = source.liElement
		const targetEl = target.liElement
		if (!sourceEl || !targetEl || !this.#ref) {
			return
		}
		if (source === target || _isDescendantOf(target, source)) {
			return
		}

		const fromParent = source.getParentItem()
		const fromContainer = fromParent ? fromParent.groupElement : this.#ref
		const fromSiblings = _findDirectChildItems(fromContainer)
		const fromIndex = fromSiblings.indexOf(source)

		let toParent: BrTreeItem | undefined
		let toContainer: HTMLElement | undefined

		if (position === 'inside') {
			toParent = target
			toContainer = target.ensureGroupElement()
			toContainer.appendChild(sourceEl)
			if (!target.expanded) {
				target.setExpandedInternal(true, true)
			}
		}
		else {
			toParent = target.getParentItem()
			toContainer = toParent ? toParent.groupElement : this.#ref
			if (!toContainer) {
				return
			}
			const refNode = position === 'before' ? targetEl : targetEl.nextSibling
			toContainer.insertBefore(sourceEl, refNode)
		}

		const toSiblings = _findDirectChildItems(toContainer)
		const toIndex = toSiblings.indexOf(source)

		this.refresh()
		this.#resolvedOptions?.onReorder?.({
			item: source,
			fromParent,
			toParent,
			fromIndex,
			toIndex,
			position,
		})
	}

	#startKeyboardGrab(item: BrTreeItem, focusTarget: HTMLElement): void {
		if (!this.#reorderable || !item.isReorderable) {
			return
		}
		const fromParent = item.getParentItem()
		const siblings = fromParent ? fromParent.getChildItems() : this.#getRootItems()
		const fromIndex = siblings.indexOf(item)
		this.#grabState = { item, focusTarget, fromParent, fromIndex }
		item.liElement?.setAttribute('br:dragging', '')
		this.#ref?.setAttribute('br:dragging', '')
		this.#announce(
			formatLocaleTemplate(
				this.#labels.grabbed ?? this.#localeDrag.grabbed,
				{ position: fromIndex + 1, total: siblings.length },
				fromIndex + 1,
				siblings.length
			)
		)
	}

	#moveKeyboardGrabSibling(dir: -1 | 1): void {
		if (!this.#grabState || !this.#ref) {
			return
		}
		const { item } = this.#grabState
		const el = item.liElement
		if (!el) {
			return
		}
		const parent = item.getParentItem()
		const container = parent ? parent.groupElement : this.#ref
		if (!container) {
			return
		}
		const siblings = _findDirectChildItems(container)
		const idx = siblings.indexOf(item)
		const nextIdx = idx + dir
		if (nextIdx < 0 || nextIdx >= siblings.length) {
			return
		}
		const targetEl = siblings[nextIdx]!.liElement
		if (!targetEl) {
			return
		}
		if (dir === -1) {
			container.insertBefore(el, targetEl)
		}
		else {
			container.insertBefore(el, targetEl.nextSibling)
		}
		this.refresh()
		this.#grabState.focusTarget.focus()
		this.#announce(
			formatLocaleTemplate(
				this.#labels.moved ?? this.#localeDrag.moved,
				{ position: nextIdx + 1, total: siblings.length },
				nextIdx + 1,
				siblings.length
			)
		)
	}

	#moveKeyboardGrabDepth(dir: -1 | 1): void {
		if (!this.#grabState || !this.#ref) {
			return
		}
		const { item } = this.#grabState
		const el = item.liElement
		if (!el) {
			return
		}
		if (dir === 1) {
			const parent = item.getParentItem()
			const siblings = parent ? parent.getChildItems() : this.#getRootItems()
			const idx = siblings.indexOf(item)
			const prevSibling = idx > 0 ? siblings[idx - 1] : undefined
			if (!prevSibling) {
				return
			}
			const group = prevSibling.ensureGroupElement()
			group.appendChild(el)
			if (!prevSibling.expanded) {
				prevSibling.setExpandedInternal(true, true)
			}
		}
		else {
			const parent = item.getParentItem()
			const parentEl = parent?.liElement
			const grandParent = parent?.getParentItem()
			const grandContainer = grandParent ? grandParent.groupElement : this.#ref
			if (!parent || !parentEl || !grandContainer) {
				return
			}
			grandContainer.insertBefore(el, parentEl.nextSibling)
		}
		this.refresh()
		this.#grabState.focusTarget.focus()
		const newParent = item.getParentItem()
		const newSiblings = newParent ? newParent.getChildItems() : this.#getRootItems()
		const newIdx = newSiblings.indexOf(item)
		this.#announce(
			formatLocaleTemplate(
				this.#labels.moved ?? this.#localeDrag.moved,
				{ position: newIdx + 1, total: newSiblings.length },
				newIdx + 1,
				newSiblings.length
			)
		)
	}

	#commitKeyboardGrab(): void {
		if (!this.#grabState) {
			return
		}
		const { item, fromParent, fromIndex } = this.#grabState
		item.liElement?.removeAttribute('br:dragging')
		this.#ref?.removeAttribute('br:dragging')
		this.#grabState = undefined

		const toParent = item.getParentItem()
		const siblings = toParent ? toParent.getChildItems() : this.#getRootItems()
		const toIndex = siblings.indexOf(item)
		this.#announce(
			formatLocaleTemplate(
				this.#labels.dropped ?? this.#localeDrag.dropped,
				{ position: toIndex + 1, total: siblings.length },
				toIndex + 1,
				siblings.length
			)
		)
		if (toParent !== fromParent || toIndex !== fromIndex) {
			this.#resolvedOptions?.onReorder?.({
				item,
				fromParent,
				toParent,
				fromIndex,
				toIndex,
				position: toParent !== fromParent ? 'inside' : toIndex < fromIndex ? 'before' : 'after',
			})
		}
	}

	#cancelKeyboardGrab(): void {
		if (!this.#grabState || !this.#ref) {
			return
		}
		const { item, fromParent, fromIndex, focusTarget } = this.#grabState
		item.liElement?.removeAttribute('br:dragging')
		this.#ref.removeAttribute('br:dragging')
		this.#grabState = undefined

		const el = item.liElement
		const restoreContainer = fromParent ? fromParent.groupElement : this.#ref
		if (el && restoreContainer) {
			const siblings = _findDirectChildItems(restoreContainer).filter((s) => s !== item)
			const refNode = siblings[fromIndex]?.liElement ?? null
			restoreContainer.insertBefore(el, refNode)
		}
		this.refresh()
		focusTarget.focus()
		this.#announce(this.#labels.cancelled ?? this.#localeDrag.cancelled)
	}

	#announce(message: string): void {
		if (!this.#liveRegion) {
			return
		}
		this.#liveRegion.textContent = ''
		this.#liveRegion.textContent = message
	}

	#syncSelectionUI(): void {
		if (this.#selectionMode === 'none') {
			for (const item of this.getItems()) {
				item._syncSelection(false, false, false, false)
			}
			return
		}

		if (this.#selectionMode === 'single') {
			for (const item of this.getItems()) {
				item._syncSelection(this.#selectedIds.has(item.id), false, false, false)
			}
			return
		}

		const syncNode = (item: BrTreeItem): { checked: number; total: number } => {
			const showCheckbox = !this.#hideCheckboxes
			const children = item.getChildItems()
			if (!this.#cascadeSelection || children.length === 0) {
				const isChecked = this.#selectedIds.has(item.id)
				item._syncSelection(isChecked, showCheckbox, isChecked, false)
				return { checked: isChecked ? 1 : 0, total: item.disabled ? 0 : 1 }
			}

			let checkedCount = 0
			let totalCount = 0
			for (const child of children) {
				const res = syncNode(child)
				checkedCount += res.checked
				totalCount += res.total
			}

			if (totalCount === 0) {
				const isChecked = this.#selectedIds.has(item.id)
				item._syncSelection(isChecked, showCheckbox, isChecked, false)
				return { checked: isChecked ? 1 : 0, total: 0 }
			}

			const allChecked = checkedCount === totalCount
			const indeterminate = checkedCount > 0 && checkedCount < totalCount
			if (allChecked) {
				this.#selectedIds.add(item.id)
			}
			else if (!indeterminate) {
				this.#selectedIds.delete(item.id)
			}
			item._syncSelection(allChecked, showCheckbox, allChecked, indeterminate)
			return { checked: checkedCount, total: totalCount }
		}

		for (const root of this.#getRootItems()) {
			syncNode(root)
		}
	}

	#emitSelectedChange(): void {
		const next = Array.from(this.#selectedIds)
		const opt = this.#resolvedOptions?.selected
		if (opt instanceof State) {
			const prev = opt.value ?? []
			if (!_sameStringArray(prev, next)) {
				this.#syncingSelected = true
				try {
					opt.set(next)
				}
				finally {
					this.#syncingSelected = false
				}
			}
		}
	}

	#emitExpandedChange(): void {
		const next = Array.from(this.#expandedIds)
		const opt = this.#resolvedOptions?.expanded
		if (opt instanceof State) {
			const prev = opt.value ?? []
			if (!_sameStringArray(prev, next)) {
				this.#syncingExpanded = true
				try {
					opt.set(next)
				}
				finally {
					this.#syncingExpanded = false
				}
			}
		}
	}

	#renderChildren(): void {
		if (!this.#ref) {
			return
		}
		renderChildren(this.#ref, this.#childRefs)
		if (this.#liveRegion) {
			this.#ref.appendChild(this.#liveRegion)
		}
		this.refresh()
	}

	#onCreate(ref: HTMLUListElement): void {
		const options = _treeDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = options
		this.#ref = ref
		_treeInstanceMap.set(ref, this)

		ref.classList.add('br:tree')
		ref.setAttribute('role', 'tree')

		const applyVariant = (raw: BrTreeVariant | undefined): void => {
			if (raw && isValidEnumValue(raw, BrTree.Variant) && raw !== BrTree.Variant.Transparent) {
				ref.setAttribute('br:variant', raw)
			}
			else {
				ref.removeAttribute('br:variant')
			}
		}
		const variantOpt = options.variant
		if (isState(variantOpt)) {
			applyVariant(variantOpt.value)
			this.#subscribers.push(variantOpt.subscribe(applyVariant))
		}
		else {
			applyVariant(variantOpt)
		}

		const applySize = (raw: BrTreeSize | undefined): void => {
			if (raw && isValidEnumValue(raw, BrTree.Size) && raw !== BrTree.Size.Medium) {
				ref.setAttribute('br:size', raw)
			}
			else {
				ref.removeAttribute('br:size')
			}
		}
		const sizeOpt = options.size
		if (isState(sizeOpt)) {
			applySize(sizeOpt.value)
			this.#subscribers.push(sizeOpt.subscribe(applySize))
		}
		else {
			applySize(sizeOpt)
		}

		const applyLines = (raw: boolean | undefined): void => {
			if (raw) {
				ref.setAttribute('br:lines', '')
			}
			else {
				ref.removeAttribute('br:lines')
			}
		}
		const linesOpt = options.lines
		if (isState(linesOpt)) {
			applyLines(linesOpt.value)
			this.#subscribers.push(linesOpt.subscribe(applyLines))
		}
		else {
			applyLines(linesOpt)
		}

		const applyWrapText = (raw: boolean | undefined): void => {
			if (raw !== false) {
				ref.setAttribute('br:wrap-text', '')
			}
			else {
				ref.removeAttribute('br:wrap-text')
			}
		}
		const wrapTextOpt = options.wrapText
		if (isState(wrapTextOpt)) {
			applyWrapText(wrapTextOpt.value)
			this.#subscribers.push(wrapTextOpt.subscribe(applyWrapText))
		}
		else {
			applyWrapText(wrapTextOpt)
		}

		const applySelectionMode = (raw: BrTreeSelectionMode | undefined): void => {
			this.#selectionMode =
				raw && isValidEnumValue(raw, BrTree.SelectionMode)
					? raw
					: BrTree.SelectionMode.None
			if (this.#selectionMode === BrTree.SelectionMode.Multiple) {
				ref.setAttribute('aria-multiselectable', 'true')
			}
			else {
				ref.removeAttribute('aria-multiselectable')
			}
			if (this.#selectionMode === BrTree.SelectionMode.None) {
				this.#selectedIds.clear()
			}
			this.refresh()
		}
		const selModeOpt = options.selectionMode
		if (isState(selModeOpt)) {
			applySelectionMode(selModeOpt.value)
			this.#subscribers.push(selModeOpt.subscribe(applySelectionMode))
		}
		else {
			applySelectionMode(selModeOpt)
		}

		const applyCascade = (raw: boolean | undefined): void => {
			this.#cascadeSelection = raw !== false
			this.#syncSelectionUI()
		}
		const cascadeOpt = options.cascadeSelection
		if (isState(cascadeOpt)) {
			applyCascade(cascadeOpt.value)
			this.#subscribers.push(cascadeOpt.subscribe(applyCascade))
		}
		else {
			applyCascade(cascadeOpt)
		}

		const applyHideCheckboxes = (raw: boolean | undefined): void => {
			this.#hideCheckboxes = Boolean(raw)
			this.#syncSelectionUI()
		}
		const hideCheckboxesOpt = options.hideCheckboxes
		if (isState(hideCheckboxesOpt)) {
			applyHideCheckboxes(hideCheckboxesOpt.value)
			this.#subscribers.push(hideCheckboxesOpt.subscribe(applyHideCheckboxes))
		}
		else {
			applyHideCheckboxes(hideCheckboxesOpt)
		}

		const applyReorderable = (raw: boolean | undefined): void => {
			this.#reorderable = Boolean(raw)
			if (this.#reorderable) {
				ref.setAttribute('br:reorderable', '')
			}
			else {
				ref.removeAttribute('br:reorderable')
			}
			this.refresh()
		}
		const reorderOpt = options.reorderable
		if (isState(reorderOpt)) {
			applyReorderable(reorderOpt.value)
			this.#subscribers.push(reorderOpt.subscribe(applyReorderable))
		}
		else {
			applyReorderable(reorderOpt)
		}

		const applyReorderHandle = (raw: boolean | undefined): void => {
			this.#reorderHandle = raw !== false
			this.refresh()
		}
		const handleOpt = options.reorderHandle
		if (isState(handleOpt)) {
			applyReorderHandle(handleOpt.value)
			this.#subscribers.push(handleOpt.subscribe(applyReorderHandle))
		}
		else {
			applyReorderHandle(handleOpt)
		}

		const applyReorderTrigger = (raw: BrTreeReorderTrigger | undefined): void => {
			this.#reorderTrigger =
				raw && isValidEnumValue(raw, BrTree.ReorderTrigger)
					? raw
					: BrTree.ReorderTrigger.Handle
			if (this.#reorderTrigger === BrTree.ReorderTrigger.Item) {
				ref.setAttribute('br:reorder-trigger', 'item')
			}
			else {
				ref.removeAttribute('br:reorder-trigger')
			}
		}
		const triggerOpt = options.reorderTrigger
		if (isState(triggerOpt)) {
			applyReorderTrigger(triggerOpt.value)
			this.#subscribers.push(triggerOpt.subscribe(applyReorderTrigger))
		}
		else {
			applyReorderTrigger(triggerOpt)
		}

		const selectedOpt = options.selected
		const applySelected = (raw: readonly string[] | undefined): void => {
			if (this.#syncingSelected) {
				return
			}
			this.#selectedIds = new Set(raw ?? [])
			this.#syncSelectionUI()
		}
		if (isState(selectedOpt)) {
			applySelected(selectedOpt.value)
			this.#subscribers.push(selectedOpt.subscribe(applySelected))
		}
		else if (selectedOpt) {
			applySelected(selectedOpt)
		}

		const expandedOpt = options.expanded
		const applyExpanded = (raw: readonly string[] | undefined): void => {
			if (this.#syncingExpanded) {
				return
			}
			this.#expandedIds = new Set(raw ?? [])
			for (const item of this.getItems()) {
				item._syncExpandedFromTree(this.#expandedIds.has(item.id))
			}
		}
		if (isState(expandedOpt)) {
			applyExpanded(expandedOpt.value)
			this.#subscribers.push(expandedOpt.subscribe(applyExpanded))
		}
		else if (expandedOpt) {
			applyExpanded(expandedOpt)
		}

		const localeState = resolveLocaleState()
		this.#localeDrag = localeState.value.list
		this.#subscribers.push(
			localeState.subscribe((loc) => {
				this.#localeDrag = loc.list
				this.refresh()
			})
		)

		const applyLabels = (raw: BrTreeLabels | undefined): void => {
			this.#labels = raw ?? {}
			this.refresh()
		}
		const labelsOpt = options.labels
		if (isState(labelsOpt)) {
			applyLabels(labelsOpt.value)
			this.#subscribers.push(labelsOpt.subscribe(applyLabels))
		}
		else if (labelsOpt) {
			applyLabels(labelsOpt)
		}

		_syncStringAttr(ref, 'aria-label', options.ariaLabel, this.#subscribers)
		_syncStringAttr(ref, 'aria-labelledby', options.ariaLabelledBy, this.#subscribers)
		_syncStringAttr(ref, 'aria-describedby', options.ariaDescribedBy, this.#subscribers)

		const liveRegion = (ref.ownerDocument ?? document).createElement('div')
		liveRegion.setAttribute('aria-live', 'polite')
		liveRegion.setAttribute('aria-atomic', 'true')
		liveRegion.setAttribute('br:live-region', '')
		this.#liveRegion = liveRegion

		manageChildren(
			this.#children,
			this.#childRefs,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#renderChildren()
		)
		this.#renderChildren()

		this.#treeObserver = onChildrenChange(ref, () => this.refresh())
		this.refresh()
	}

	#onRemove(): void {
		this.#cancelPointerDrag()
		if (this.#typeaheadTimer) {
			clearTimeout(this.#typeaheadTimer)
			this.#typeaheadTimer = undefined
		}
		this.#treeObserver?.()
		this.#treeObserver = undefined
		for (const unsub of this.#subscribers) {
			unsub()
		}
		this.#subscribers = []
		for (const unsub of this.#childSubscribers.values()) {
			unsub()
		}
		this.#childSubscribers.clear()
		for (const child of this.#childRefs) {
			child.remove()
		}
		this.#childRefs = []
		if (this.#ref) {
			_treeInstanceMap.delete(this.#ref)
		}
		this.#ref = undefined
		this.#liveRegion = undefined
		this.#resolvedOptions = undefined
	}

	/** Visual style variant presets for `BrTree`. */
	static readonly Variant = {
		Transparent: 'transparent',
		Outlined   : 'outlined',
		Tonal      : 'tonal',
	} as const

	/** Size presets for `BrTree`. */
	static readonly Size = {
		Small : 'small',
		Medium: 'medium',
	} as const

	/** Selection mode presets for `BrTree`. */
	static readonly SelectionMode = {
		None    : 'none',
		Single  : 'single',
		Multiple: 'multiple',
	} as const

	/** Drag-and-drop reorder trigger presets for `BrTree`. */
	static readonly ReorderTrigger = {
		Handle: 'handle',
		Item  : 'item',
	} as const

	/** Scoped default provider overriding inherited `BrTree` options for descendants. */
	static readonly Default: BrDefaultProvider<BrTreeDefaultOptions> = _treeDefault.Default
}

/**
 * Individual node (`li[role="treeitem"]`) inside a `BrTree` or nested inside
 * another `BrTreeItem`. Supports `label`, `subtitle`, `leading`, `trailing` slots,
 * lazy/async child loading via `hasChildren` + `onLoad`, checkbox selection,
 * and drag-and-drop / keyboard reordering.
 */
export class BrTreeItem extends BrElement<'li'> {
	#ref               ?: HTMLLIElement
	#rowEl             ?: HTMLDivElement
	#dragHandleEl      ?: HTMLButtonElement
	#toggleEl          ?: HTMLSpanElement
	#chevronIcon       ?: BrIcon
	#spinner           ?: BrCircularProgressIndicator
	#checkbox          ?: BrCheckBox
	#leadingComp       ?: BrElement<'div'>
	#contentComp       ?: BrElement<'div'>
	#labelComp         ?: BrElement<'div'>
	#subtitleComp      ?: BrElement<'div'>
	#trailingComp      ?: BrElement<'div'>
	#childrenWrap      ?: HTMLDivElement
	#groupEl           ?: HTMLUListElement
	#options            : BrTreeItemOptions
	#resolvedOptions   ?: BrTreeItemOptions
	#children          ?: OptionalComponentChildren
	#childRefs          : BrComponent<any>[] = []
	#childSubs          = new Map<number, () => void>()
	#leadingRefs        : BrComponent<any>[] = []
	#leadingSubs        = new Map<number, () => void>()
	#labelRefs          : BrComponent<any>[] = []
	#labelSubs          = new Map<number, () => void>()
	#subtitleRefs       : BrComponent<any>[] = []
	#subtitleSubs       = new Map<number, () => void>()
	#trailingRefs       : BrComponent<any>[] = []
	#trailingSubs       = new Map<number, () => void>()
	#subscribers        : (() => void)[] = []
	#groupObserver     ?: () => void
	#id                 = ''
	#expanded           = false
	#disabled           = false
	#hasChildren        = false
	#loading            = false
	#loaded             = false
	#reorderableOpt    ?: boolean
	#tree              ?: BrTree
	#syncingExpanded    = false
	#syncingSelected    = false
	#checkboxSyncing    = false
	#pointerDownHandler?: (ev: PointerEvent) => void
	#handleDownHandler ?: (ev: PointerEvent) => void
	#rowClickHandler   ?: (ev: MouseEvent) => void
	#keyDownHandler    ?: (ev: KeyboardEvent) => void

	/** @internal Captured initial expanded flag before tree registration. */
	_initialExpanded = false
	/** @internal Captured initial selected flag before tree registration. */
	_initialSelected = false

	/** Creates a tree item node with `BrTreeItemOptions` and optional nested `BrTreeItem` children. */
	constructor(options: BrTreeItemOptions = {}, children?: OptionalComponentChildren) {
		const { id: _id, ...liOptions } = options
		super('li', liOptions, undefined, _treeItemDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Stable identifier for this tree item. */
	public get id(): string {
		if (!this.#id) {
			const raw = _readOption(this.#options.id)
			this.#id = raw && raw.length > 0 ? raw : `br-tree-item-${++_nextTreeItemId}`
		}
		return this.#id
	}

	/** Underlying `<li>` element when mounted. */
	public get liElement(): HTMLLIElement | undefined {
		return this.#ref
	}

	/** Focusable row container element (`.br:tree-item-row`) when mounted. */
	public get rowElement(): HTMLDivElement | undefined {
		return this.#rowEl
	}

	/** Nested `ul[role="group"]` element containing child `BrTreeItem` nodes, if created. */
	public get groupElement(): HTMLUListElement | undefined {
		return this.#groupEl
	}

	/** Whether this item is currently expanded. */
	public get expanded(): boolean {
		return this.#expanded
	}

	/** Whether this item is currently disabled. */
	public get disabled(): boolean {
		return this.#disabled
	}

	/** Whether this item is currently showing a loading spinner. */
	public get loading(): boolean {
		return this.#loading
	}

	/** Whether this item is eligible for drag-and-drop reordering. */
	public get isReorderable(): boolean {
		return !this.#disabled && this.#reorderableOpt !== false
	}

	/** Whether this item has child nodes or declares `hasChildren` for lazy loading. */
	public get isBranch(): boolean {
		return this.#hasChildren || this.getChildItems().length > 0
	}

	/** Plain text representation of this item's label for type-ahead search. */
	public get textLabel(): string {
		return this.#labelComp?.element().textContent ?? ''
	}

	/** Returns direct child `BrTreeItem` instances mounted inside this item. */
	public getChildItems(): BrTreeItem[] {
		return _findDirectChildItems(this.#groupEl)
	}

	/** Returns the parent `BrTreeItem`, or `undefined` if this is a root item. */
	public getParentItem(): BrTreeItem | undefined {
		return this.#ref ? _findParentTreeItem(this.#ref) : undefined
	}

	/** Ensures the nested `ul[role="group"]` container exists and returns it. */
	public ensureGroupElement(): HTMLUListElement {
		if (this.#groupEl) {
			return this.#groupEl
		}
		if (!this.#ref) {
			throw new Error('Cannot create group element before BrTreeItem is mounted.')
		}
		const doc = this.#ref.ownerDocument ?? document
		const wrap = doc.createElement('div')
		wrap.classList.add('br:tree-item-children')
		wrap.setAttribute('br:expanded', this.#expanded ? 'true' : 'false')
		if (!this.#expanded) {
			wrap.setAttribute('inert', '')
		}

		const group = doc.createElement('ul')
		group.classList.add('br:tree-group')
		group.setAttribute('role', 'group')

		wrap.appendChild(group)
		this.#ref.appendChild(wrap)
		this.#childrenWrap = wrap
		this.#groupEl = group

		this.#groupObserver = onChildrenChange(group, () => {
			this.#syncBranchUI()
			this.#tree?.refresh()
		})
		return group
	}

	/** Updates expanded state programmatically. */
	public setExpandedInternal(next: boolean, emit: boolean): void {
		if (this.#expanded === next) {
			return
		}
		this.#expanded = next
		this.#applyExpandedUI()

		const expOpt = this.#resolvedOptions?.expanded
		if (expOpt instanceof State && expOpt.value !== next) {
			this.#syncingExpanded = true
			try {
				expOpt.set(next)
			}
			finally {
				this.#syncingExpanded = false
			}
		}

		if (next && this.#shouldLazyLoad()) {
			void this.#triggerLazyLoad()
		}

		if (emit) {
			this.#resolvedOptions?.onToggle?.(next, this)
		}
		this.#tree?._handleItemExpanded(this, next, emit)
	}

	/** @internal Syncs expanded state pushed down from `BrTree.expanded`. */
	_syncExpandedFromTree(next: boolean): void {
		if (this.#expanded === next) {
			return
		}
		this.#expanded = next
		this.#applyExpandedUI()
		if (next && this.#shouldLazyLoad()) {
			void this.#triggerLazyLoad()
		}
	}

	/** @internal Emits item-level `onSelect` callback and syncs `selected` `State`. */
	_emitSelect(selected: boolean): void {
		const selOpt = this.#resolvedOptions?.selected
		if (selOpt instanceof State && selOpt.value !== selected) {
			this.#syncingSelected = true
			try {
				selOpt.set(selected)
			}
			finally {
				this.#syncingSelected = false
			}
		}
		this.#resolvedOptions?.onSelect?.(selected, this)
	}

	/** @internal Updates roving tabindex on this item's row element. */
	_setTabIndex(tabIndex: 0 | -1): void {
		this.#rowEl?.setAttribute('tabindex', String(tabIndex))
	}

	/** @internal Activates this item (click anywhere on row or Enter/Space). */
	_activateFromRow(): void {
		if (this.#disabled) {
			return
		}
		if (this.isBranch) {
			this.setExpandedInternal(!this.#expanded, true)
		}
		if (this.#tree) {
			if (this.#tree.selectionMode === BrTree.SelectionMode.Single) {
				this.#tree._handleItemSelection(this, true, true)
			}
			else if (this.#tree.selectionMode === BrTree.SelectionMode.Multiple) {
				const isCurrentlySelected = this.#tree._isSelected(this.id)
				this.#tree._handleItemSelection(this, !isCurrentlySelected, true)
			}
		}
	}

	/** @internal Syncs ARIA level/position/setsize and drag handle visibility from `BrTree`. */
	_syncHierarchy(tree: BrTree, level: number, posInSet: number, setSize: number): void {
		this.#tree = tree
		if (!this.#ref) {
			return
		}
		this.#ref.setAttribute('aria-level', String(level))
		this.#ref.setAttribute('aria-posinset', String(posInSet))
		this.#ref.setAttribute('aria-setsize', String(setSize))
		this.#syncBranchUI()
		this.#syncDragHandle(tree.showReorderHandle, tree.dragHandleLabel)
	}

	/** @internal Updates `aria-selected` and optional checkbox checked/indeterminate state. */
	_syncSelection(
		selected: boolean,
		showCheckbox: boolean,
		checked: boolean,
		indeterminate: boolean
	): void {
		if (!this.#ref) {
			return
		}
		if (this.#tree?.selectionMode === BrTree.SelectionMode.None) {
			this.#ref.removeAttribute('aria-selected')
		}
		else {
			this.#ref.setAttribute('aria-selected', selected ? 'true' : 'false')
		}

		if (showCheckbox && this.#rowEl) {
			if (!this.#checkbox) {
				const cb = new BrCheckBox({
					className: 'br:tree-item-checkbox',
					disabled : this.#disabled,
					checked,
					indeterminate,
					ariaLabel: this.textLabel || undefined,
					events   : {
						click: (ev: Event) => {
							ev.stopPropagation()
						},
						change: () => {
							if (this.#checkboxSyncing || this.#disabled) {
								return
							}
							const next = Boolean(cb.checked)
							this.#tree?._handleItemSelection(this, next, true)
						},
					},
				})
				const cbEl = cb.element()
				const leadingEl = this.#leadingComp?.element()
				const contentEl = this.#contentComp?.element()
				const insertBefore =
					leadingEl?.parentNode === this.#rowEl
						? leadingEl
						: contentEl?.parentNode === this.#rowEl
							? contentEl
							: null
				this.#rowEl.insertBefore(cbEl, insertBefore)
				this.#checkbox = cb
			}
			else {
				this.#checkboxSyncing = true
				try {
					this.#checkbox.checked = checked
					this.#checkbox.indeterminate = indeterminate
					if (this.#checkbox.input) {
						this.#checkbox.input.disabled = this.#disabled
					}
				}
				finally {
					this.#checkboxSyncing = false
				}
			}
		}
		else if (this.#checkbox) {
			this.#checkbox.remove()
			this.#checkbox = undefined
		}
	}

	#renderRow(): void {
		const rowEl = this.#rowEl
		if (!rowEl) {
			return
		}
		const contentEl = this.#contentComp?.element()
		if (contentEl) {
			const contentNodes: HTMLElement[] = []
			if (this.#labelRefs.length > 0 && this.#labelComp) {
				const el = this.#labelComp.element()
				renderChildren(el, this.#labelRefs)
				contentNodes.push(el)
			}
			if (this.#subtitleRefs.length > 0 && this.#subtitleComp) {
				const el = this.#subtitleComp.element()
				renderChildren(el, this.#subtitleRefs)
				contentNodes.push(el)
			}
			for (const node of contentNodes) {
				if (node.parentNode !== contentEl) {
					contentEl.appendChild(node)
				}
			}
			for (const old of [this.#labelComp?.element(), this.#subtitleComp?.element()]) {
				if (old && !contentNodes.includes(old) && old.parentNode === contentEl) {
					contentEl.removeChild(old)
				}
			}
		}

		if (this.#leadingRefs.length > 0 && this.#leadingComp) {
			const el = this.#leadingComp.element()
			renderChildren(el, this.#leadingRefs)
			if (el.parentNode !== rowEl) {
				rowEl.insertBefore(el, contentEl ?? null)
			}
		}
		else if (this.#leadingComp) {
			const el = this.#leadingComp.element()
			if (el.parentNode === rowEl) {
				rowEl.removeChild(el)
			}
		}

		if (this.#trailingRefs.length > 0 && this.#trailingComp) {
			const el = this.#trailingComp.element()
			renderChildren(el, this.#trailingRefs)
			if (el.parentNode !== rowEl) {
				rowEl.appendChild(el)
			}
		}
		else if (this.#trailingComp) {
			const el = this.#trailingComp.element()
			if (el.parentNode === rowEl) {
				rowEl.removeChild(el)
			}
		}
	}

	#shouldLazyLoad(): boolean {
		return Boolean(
			this.#hasChildren
			&& !this.#loaded
			&& !this.#loading
			&& this.getChildItems().length === 0
			&& this.#resolvedOptions?.onLoad
		)
	}

	async #triggerLazyLoad(): Promise<void> {
		const onLoad = this.#resolvedOptions?.onLoad
		if (!onLoad) {
			return
		}
		this.#setLoadingUI(true)
		try {
			await onLoad(this)
			this.#loaded = true
		}
		finally {
			this.#setLoadingUI(false)
			this.#syncBranchUI()
			this.#tree?.refresh()
		}
	}

	#setLoadingUI(next: boolean): void {
		this.#loading = next
		if (this.#ref) {
			if (next) {
				this.#ref.setAttribute('aria-busy', 'true')
			}
			else {
				this.#ref.removeAttribute('aria-busy')
			}
		}
		this.#syncToggleIndicator()
	}

	#syncDragHandle(show: boolean, label: string): void {
		if (!this.#rowEl) {
			return
		}
		const canShow = show && this.#reorderableOpt !== false
		if (canShow) {
			if (!this.#dragHandleEl) {
				const doc = this.#rowEl.ownerDocument ?? document
				const btn = doc.createElement('button')
				btn.type = 'button'
				btn.classList.add('br:tree-item-drag-handle')
				btn.setAttribute('aria-label', label)
				const icon = new BrIcon(DragIndicator)
				btn.appendChild(icon.element())
				this.#handleDownHandler = (ev: PointerEvent) => {
					ev.stopPropagation()
					this.#tree?._startPointerDrag(this, ev)
				}
				btn.addEventListener('pointerdown', this.#handleDownHandler)
				this.#rowEl.insertBefore(btn, this.#rowEl.firstChild)
				this.#dragHandleEl = btn
			}
			else {
				this.#dragHandleEl.setAttribute('aria-label', label)
				this.#dragHandleEl.disabled = this.#disabled
			}
		}
		else if (this.#dragHandleEl) {
			if (this.#handleDownHandler) {
				this.#dragHandleEl.removeEventListener('pointerdown', this.#handleDownHandler)
				this.#handleDownHandler = undefined
			}
			this.#dragHandleEl.remove()
			this.#dragHandleEl = undefined
		}
	}

	#syncBranchUI(): void {
		if (!this.#ref) {
			return
		}
		if (this.isBranch) {
			this.#ref.setAttribute('aria-expanded', this.#expanded ? 'true' : 'false')
		}
		else {
			this.#ref.removeAttribute('aria-expanded')
		}
		this.#syncToggleIndicator()
	}

	#syncToggleIndicator(): void {
		if (!this.#toggleEl) {
			return
		}
		if (this.#loading) {
			if (this.#chevronIcon) {
				this.#chevronIcon.remove()
				this.#chevronIcon = undefined
			}
			if (!this.#spinner) {
				const spinner = new BrCircularProgressIndicator({
					size: BrCircularProgressIndicator.Size.Small,
				})
				this.#toggleEl.appendChild(spinner.element())
				this.#spinner = spinner
			}
		}
		else {
			if (this.#spinner) {
				this.#spinner.remove()
				this.#spinner = undefined
			}
			if (this.isBranch) {
				if (!this.#chevronIcon) {
					const icon = new BrIcon(ChevronRight, { className: 'br:tree-item-chevron' })
					this.#toggleEl.appendChild(icon.element())
					this.#chevronIcon = icon
				}
			}
			else if (this.#chevronIcon) {
				this.#chevronIcon.remove()
				this.#chevronIcon = undefined
			}
		}
	}

	#applyExpandedUI(): void {
		if (this.#ref && this.isBranch) {
			this.#ref.setAttribute('aria-expanded', this.#expanded ? 'true' : 'false')
		}
		if (this.#childrenWrap) {
			this.#childrenWrap.setAttribute('br:expanded', this.#expanded ? 'true' : 'false')
			if (this.#expanded) {
				this.#childrenWrap.removeAttribute('inert')
			}
			else {
				this.#childrenWrap.setAttribute('inert', '')
			}
		}
	}

	#onCreate(ref: HTMLLIElement): void {
		const options = _treeItemDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = options
		this.#ref = ref
		_itemInstanceMap.set(ref, this)
		const parts = options.parts

		ref.classList.add('br:tree-item')
		ref.setAttribute('role', 'treeitem')
		ref.setAttribute('data-br-tree-id', this.id)

		const rowComp = new BrElement('div', {
			...parts?.row,
			className : _mergeClassName('br:tree-item-row', parts?.row?.className),
			attributes: {
				tabindex: '-1',
				...parts?.row?.attributes,
			},
		})
		const rowEl = rowComp.element()
		ref.appendChild(rowEl)
		this.#rowEl = rowEl

		const toggleComp = new BrElement('span', {
			...parts?.toggle,
			className : _mergeClassName('br:tree-item-toggle', parts?.toggle?.className),
			attributes: {
				'aria-hidden': 'true',
				...parts?.toggle?.attributes,
			},
		})
		const toggleEl = toggleComp.element()
		rowEl.appendChild(toggleEl)
		this.#toggleEl = toggleEl

		this.#leadingComp = new BrElement('div', {
			...parts?.leading,
			className: _mergeClassName('br:tree-item-leading', parts?.leading?.className),
		})

		this.#contentComp = new BrElement('div', {
			...parts?.content,
			className: _mergeClassName('br:tree-item-content', parts?.content?.className),
		})
		rowEl.appendChild(this.#contentComp.element())

		this.#labelComp = new BrElement('div', {
			...parts?.label,
			className: _mergeClassName('br:tree-item-label', parts?.label?.className),
		})

		this.#subtitleComp = new BrElement('div', {
			...parts?.subtitle,
			className: _mergeClassName('br:tree-item-subtitle', parts?.subtitle?.className),
		})

		this.#trailingComp = new BrElement('div', {
			...parts?.trailing,
			className: _mergeClassName('br:tree-item-trailing', parts?.trailing?.className),
		})

		manageSlot(
			options.leading,
			this.#leadingRefs,
			this.#subscribers,
			this.#leadingSubs,
			() => this.#renderRow()
		)
		manageSlot(
			options.label,
			this.#labelRefs,
			this.#subscribers,
			this.#labelSubs,
			() => this.#renderRow()
		)
		manageSlot(
			options.subtitle,
			this.#subtitleRefs,
			this.#subscribers,
			this.#subtitleSubs,
			() => this.#renderRow()
		)
		manageSlot(
			options.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingSubs,
			() => this.#renderRow()
		)
		this.#renderRow()

		const applyDisabled = (raw: boolean | undefined): void => {
			this.#disabled = Boolean(raw)
			if (this.#disabled) {
				ref.setAttribute('aria-disabled', 'true')
			}
			else {
				ref.removeAttribute('aria-disabled')
			}
			if (this.#checkbox?.input) {
				this.#checkbox.input.disabled = this.#disabled
			}
			if (this.#dragHandleEl) {
				this.#dragHandleEl.disabled = this.#disabled
			}
		}
		if (isState(options.disabled)) {
			applyDisabled(options.disabled.value)
			this.#subscribers.push(options.disabled.subscribe(applyDisabled))
		}
		else {
			applyDisabled(options.disabled)
		}

		const applyHasChildren = (raw: boolean | undefined): void => {
			this.#hasChildren = Boolean(raw)
			this.#syncBranchUI()
		}
		if (isState(options.hasChildren)) {
			applyHasChildren(options.hasChildren.value)
			this.#subscribers.push(options.hasChildren.subscribe(applyHasChildren))
		}
		else {
			applyHasChildren(options.hasChildren)
		}

		const applyLoading = (raw: boolean | undefined): void => {
			this.#setLoadingUI(Boolean(raw))
		}
		if (isState(options.loading)) {
			applyLoading(options.loading.value)
			this.#subscribers.push(options.loading.subscribe(applyLoading))
		}
		else {
			applyLoading(options.loading)
		}

		const applyReorderable = (raw: boolean | undefined): void => {
			this.#reorderableOpt = raw
			if (raw === false) {
				ref.setAttribute('br:reorderable', 'false')
			}
			else {
				ref.removeAttribute('br:reorderable')
			}
			if (this.#tree) {
				this.#syncDragHandle(this.#tree.showReorderHandle, this.#tree.dragHandleLabel)
			}
		}
		if (isState(options.reorderable)) {
			applyReorderable(options.reorderable.value)
			this.#subscribers.push(options.reorderable.subscribe(applyReorderable))
		}
		else {
			applyReorderable(options.reorderable)
		}

		const initExpanded = Boolean(_readOption(options.expanded))
		this.#expanded = initExpanded
		this._initialExpanded = initExpanded
		if (isState(options.expanded)) {
			this.#subscribers.push(
				options.expanded.subscribe((next) => {
					if (this.#syncingExpanded) {
						return
					}
					this.setExpandedInternal(Boolean(next), false)
				})
			)
		}

		const initSelected = Boolean(_readOption(options.selected))
		this._initialSelected = initSelected
		if (isState(options.selected)) {
			this.#subscribers.push(
				options.selected.subscribe((next) => {
					if (this.#syncingSelected || !this.#tree) {
						return
					}
					this.#tree._handleItemSelection(this, Boolean(next), false)
				})
			)
		}

		_syncStringAttr(ref, 'aria-label', options.ariaLabel, this.#subscribers)
		_syncStringAttr(ref, 'aria-describedby', options.ariaDescribedBy, this.#subscribers)

		if (this.#children !== undefined) {
			const groupEl = this.ensureGroupElement()
			manageChildren(
				this.#children,
				this.#childRefs,
				this.#subscribers,
				this.#childSubs,
				() => {
					renderChildren(groupEl, this.#childRefs)
					this.#syncBranchUI()
					this.#tree?.refresh()
				}
			)
			renderChildren(groupEl, this.#childRefs)
		}

		this.#rowClickHandler = (ev: MouseEvent) => {
			if (this.#disabled) {
				return
			}
			if (_isInteractiveDescendant(ev.target, rowEl)) {
				return
			}
			this._activateFromRow()
		}
		rowEl.addEventListener('click', this.#rowClickHandler)

		this.#pointerDownHandler = (ev: PointerEvent) => {
			if (!this.#tree || this.#tree.reorderTrigger !== BrTree.ReorderTrigger.Item) {
				return
			}
			if (_isInteractiveDescendant(ev.target, rowEl)) {
				return
			}
			this.#tree._startPointerDrag(this, ev)
		}
		rowEl.addEventListener('pointerdown', this.#pointerDownHandler)

		this.#keyDownHandler = (ev: KeyboardEvent) => {
			this.#tree?._handleKeyDown(this, ev)
		}
		rowEl.addEventListener('keydown', this.#keyDownHandler)

		this.#tree = _findParentTree(ref)
		this.#syncBranchUI()
		this.#applyExpandedUI()
		this.#tree?._registerItem(this)
	}

	#onRemove(): void {
		if (this.#rowEl) {
			if (this.#rowClickHandler) {
				this.#rowEl.removeEventListener('click', this.#rowClickHandler)
			}
			if (this.#pointerDownHandler) {
				this.#rowEl.removeEventListener('pointerdown', this.#pointerDownHandler)
			}
			if (this.#keyDownHandler) {
				this.#rowEl.removeEventListener('keydown', this.#keyDownHandler)
			}
		}
		if (this.#dragHandleEl && this.#handleDownHandler) {
			this.#dragHandleEl.removeEventListener('pointerdown', this.#handleDownHandler)
		}
		this.#groupObserver?.()
		this.#groupObserver = undefined

		for (const unsub of this.#subscribers) {
			unsub()
		}
		this.#subscribers = []
		for (const unsub of this.#childSubs.values()) {
			unsub()
		}
		this.#childSubs.clear()
		for (const child of this.#childRefs) {
			child.remove()
		}
		this.#childRefs = []

		this.#leadingSubs.forEach((fn) => fn())
		this.#leadingSubs.clear()
		this.#labelSubs.forEach((fn) => fn())
		this.#labelSubs.clear()
		this.#subtitleSubs.forEach((fn) => fn())
		this.#subtitleSubs.clear()
		this.#trailingSubs.forEach((fn) => fn())
		this.#trailingSubs.clear()

		this.#leadingRefs.forEach((v) => v.remove())
		this.#leadingRefs = []
		this.#labelRefs.forEach((v) => v.remove())
		this.#labelRefs = []
		this.#subtitleRefs.forEach((v) => v.remove())
		this.#subtitleRefs = []
		this.#trailingRefs.forEach((v) => v.remove())
		this.#trailingRefs = []

		this.#checkbox?.remove()
		this.#checkbox = undefined
		this.#chevronIcon?.remove()
		this.#chevronIcon = undefined
		this.#spinner?.remove()
		this.#spinner = undefined

		if (this.#ref) {
			_itemInstanceMap.delete(this.#ref)
		}
		this.#ref = undefined
		this.#rowEl = undefined
		this.#toggleEl = undefined
		this.#dragHandleEl = undefined
		this.#childrenWrap = undefined
		this.#groupEl = undefined
		this.#tree = undefined
		this.#resolvedOptions = undefined
	}

	/** Scoped default provider overriding inherited `BrTreeItem` options for descendants. */
	static readonly Default: BrDefaultProvider<BrTreeItemDefaultOptions> = _treeItemDefault.Default
}
