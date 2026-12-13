import type { Locale } from "../../locales/types.ts"
import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import { DragIndicator } from "../../enums/icons.enum.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import { enUS } from "../../locales/en-US.ts"
import { formatLocaleTemplate } from "../../locales/types.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { State } from "../../utils/state.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { manageSlot } from "../_input.ts"
import { isEditableTarget, manageChildren, renderChildren, syncChildren } from "../_utils.ts"
import './list.css.ts'

/** Visual style variant preset for `BrList`. */
export type BrListVariant = (typeof BrList.Variant)[keyof typeof BrList.Variant]

/** Size preset for `BrList`. */
export type BrListSize = (typeof BrList.Size)[keyof typeof BrList.Size]

/** Pointer drag trigger target for reorderable `BrList` items. */
export type BrListReorderTrigger =
	(typeof BrList.ReorderTrigger)[keyof typeof BrList.ReorderTrigger]

/** Single child or child list accepted by `BrListItem` slots (`leading`, `subtitle`, `trailing`). */
export type BrListSlot = InputSlot

/** Customizable localized labels for `BrList` drag-and-drop and keyboard reordering. */
export type BrListLabels = Partial<Locale['list']>

/** Detail payload passed to `BrListOptions.onReorder` when an item is moved to a new index. */
export type BrListReorderDetail = {
	from: number
	to  : number
	item: HTMLLIElement
}

/**
 * Configuration options for `BrList`, supporting `variant`, `size`, `dividers`,
 * `interactive`, `reorderable`, `onReorder`, `labels`, and ARIA attributes
 * alongside `BrElementOptions<'ul'>`.
 */
export type BrListOptions = BrElementOptions<'ul'> & {
	variant        ?: OptionalStateData<BrListVariant>
	size           ?: OptionalStateData<BrListSize>
	dividers       ?: OptionalStateData<boolean>
	interactive    ?: OptionalStateData<boolean>
	reorderable    ?: OptionalStateData<boolean>
	reorderHandle  ?: OptionalStateData<boolean>
	reorderTrigger ?: OptionalStateData<BrListReorderTrigger>
	onReorder      ?: (detail: BrListReorderDetail) => void
	labels         ?: OptionalStateData<BrListLabels>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
}

/** Scoped default options inherited by descendant `BrList` instances via `BrList.Default`. */
export type BrListDefaultOptions = Pick<
	BrListOptions,
	| 'style'
	| 'variant'
	| 'size'
	| 'dividers'
	| 'interactive'
	| 'reorderable'
	| 'reorderHandle'
	| 'reorderTrigger'
>

/** Internal descendant element options accepted by `BrListItemOptions.parts`. */
export type BrListItemParts = {
	dragHandle?: BrElementOptions<'button'>
	leading   ?: BrElementOptions<'div'>
	content   ?: BrElementOptions<'div'>
	title     ?: BrElementOptions<'div'>
	subtitle  ?: BrElementOptions<'div'>
	trailing  ?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrListItem`, supporting `leading`, `subtitle`, `trailing`,
 * `interactive`, `reorderable`, `role`, ARIA attributes, and `parts` alongside
 * `BrElementOptions<'li'>`.
 */
export type BrListItemOptions = BrElementOptions<'li'> & {
	leading        ?: BrListSlot
	subtitle       ?: BrListSlot
	trailing       ?: BrListSlot
	interactive    ?: OptionalStateData<boolean>
	reorderable    ?: OptionalStateData<boolean>
	role           ?: OptionalStateData<string>
	ariaLabel      ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	parts          ?: BrListItemParts
}

/** Scoped default options inherited by descendant `BrListItem` instances via `BrListItem.Default`. */
export type BrListItemDefaultOptions = Pick<
	BrListItemOptions,
	'style' | 'interactive' | 'reorderable' | 'role'
>

/** Configuration options for `BrListDivider`, extending `BrElementOptions<'li'>`. */
export type BrListDividerOptions = BrElementOptions<'li'>

type _PointerDragState = {
	pointerId     : number | undefined
	item          : HTMLLIElement
	ghost        ?: HTMLLIElement
	startY        : number
	lastY         : number
	isDraggingDown: boolean
	startIndex    : number
	currentIndex  : number
	offsetY       : number
	originTop     : number
	active        : boolean
	cleanup       : () => void
}

type _KeyboardGrabState = {
	item        : HTMLLIElement
	focusTarget : HTMLElement
	startIndex  : number
	currentIndex: number
}

const _listDefault: BrDefaultScope<BrListDefaultOptions> = createDefaultScope('br:list:default')
const _listItemDefault: BrDefaultScope<BrListItemDefaultOptions> = createDefaultScope(
	'br:list-item:default'
)

const _itemSyncMap = new WeakMap<
	Element,
	(showHandle: boolean, handleLabel: string) => void
>()

const _DRAG_THRESHOLD_PX = 4
const _FLIP_DURATION_MS = 180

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

function _isElementLike(node: unknown): node is Element {
	return Boolean(
		node
		&& typeof node === 'object'
		&& 'getAttribute' in node
		&& typeof (node as Element).getAttribute === 'function'
	)
}

function _findDragHandleTarget(
	target: EventTarget | null,
	listEl: HTMLUListElement
): { handle: HTMLButtonElement, item: HTMLLIElement } | null {
	let node: unknown = target
	if (!_isElementLike(node) && node && typeof node === 'object' && 'parentNode' in node) {
		node = (node as { parentNode: unknown }).parentNode
	}

	let handle: HTMLButtonElement | null = null
	let item: HTMLLIElement | null = null

	while (_isElementLike(node) && node !== listEl) {
		if (!handle && node.getAttribute(BrList.Attributes.DragHandle) !== null) {
			handle = node as HTMLButtonElement
		}
		if (
			node.classList?.contains(BrList.Classes.Item)
			&& node.parentNode === listEl
		) {
			item = node as HTMLLIElement
			break
		}
		node = node.parentNode
	}

	return handle && item ? { handle, item } : null
}

function _findListItemTarget(
	target: EventTarget | null,
	listEl: HTMLUListElement
): HTMLLIElement | null {
	let node: unknown = target
	if (!_isElementLike(node) && node && typeof node === 'object' && 'parentNode' in node) {
		node = (node as { parentNode: unknown }).parentNode
	}

	while (_isElementLike(node) && node !== listEl) {
		if (
			node.classList?.contains(BrList.Classes.Item)
			&& node.parentNode === listEl
		) {
			return node as HTMLLIElement
		}
		node = node.parentNode
	}

	return null
}

function _findGhostHost(el: Element): HTMLElement {
	let node: unknown = el.parentNode
	let configHost: HTMLElement | null = null

	while (_isElementLike(node)) {
		if (node.tagName === 'DIALOG') {
			return node as HTMLElement
		}
		if (!configHost && node.classList?.contains('br:config')) {
			configHost = node as HTMLElement
		}
		node = node.parentNode
	}

	return configHost ?? document.body
}

function _prefersReducedMotion(): boolean {
	if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
		return false
	}

	try {
		return window.matchMedia('(prefers-reduced-motion: reduce)').matches
	}
	catch {
		return false
	}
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
 * variants, density-aware `size` presets, optional row `dividers`, and opt-in
 * pointer and keyboard drag-and-drop reordering (`reorderable`).
 */
export class BrList extends BrElement<'ul'> {
	#ref          ?: HTMLUListElement
	#options       : BrListOptions
	#resolvedOpts ?: BrListOptions
	#subscribers   : (() => void)[] = []
	#interactive    = false
	#reorderable    = false
	#reorderHandle  = true
	#reorderTrigger : BrListReorderTrigger = 'handle'
	#managedItems   = new WeakMap<Element, { tabIndex: boolean, role: boolean }>()
	#suppressClick  = false
	#localeState  ?: State<Locale>
	#liveRegion   ?: HTMLLIElement
	#pointerDrag  ?: _PointerDragState
	#keyboardGrab ?: _KeyboardGrabState
	#flipAnims     = new WeakMap<Element, Animation>()
	#movingDom     = false
	#observer     ?: MutationObserver

	/** Creates a list container with `BrListOptions` and optional `children`. */
	constructor(options: BrListOptions = {}, children?: OptionalComponentChildren) {
		super('ul', options, children, _listDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#getLabels(): Locale['list'] {
		const base = this.#localeState?.value.list ?? enUS.list
		const opt = this.#resolvedOpts ?? this.#options
		const custom = opt.labels instanceof State ? opt.labels.value : opt.labels
		if (!custom) {
			return base
		}

		return {
			dragHandle: custom.dragHandle ?? base.dragHandle,
			grabbed   : custom.grabbed ?? base.grabbed,
			moved     : custom.moved ?? base.moved,
			dropped   : custom.dropped ?? base.dropped,
			cancelled : custom.cancelled ?? base.cancelled,
		}
	}

	#announce(message: string): void {
		if (!this.#liveRegion) {
			return
		}

		this.#liveRegion.textContent = ''
		this.#liveRegion.textContent = message
	}

	#syncLiveRegion(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		if (this.#reorderable) {
			if (!this.#liveRegion) {
				const region = document.createElement('li')
				region.setAttribute(BrList.Attributes.LiveRegion, '')
				region.setAttribute('role', 'status')
				region.setAttribute('aria-live', 'assertive')
				region.setAttribute('aria-atomic', 'true')
				this.#liveRegion = region
			}
			if (this.#liveRegion.parentNode !== ref) {
				this.#movingDom = true
				ref.appendChild(this.#liveRegion)
				this.#movingDom = false
			}
		}
		else if (this.#liveRegion) {
			this.#movingDom = true
			this.#liveRegion.remove()
			this.#movingDom = false
			this.#liveRegion = undefined
		}
	}

	#getReorderableItems(): HTMLLIElement[] {
		const ref = this.#ref
		if (!ref) {
			return []
		}

		const items: HTMLLIElement[] = []
		for (const node of Array.from(ref.children)) {
			if (!node.classList?.contains(BrList.Classes.Item)) {
				continue
			}

			const itemAttr = node.getAttribute(BrList.Attributes.Reorderable)
			if (itemAttr === 'false') {
				continue
			}

			if (this.#reorderable || itemAttr === '') {
				items.push(node as HTMLLIElement)
			}
		}

		return items
	}

	#moveItemToIndex(item: HTMLLIElement, targetIndex: number, animate: boolean): boolean {
		const ref = this.#ref
		if (!ref) {
			return false
		}

		const items = this.#getReorderableItems()
		const currentIndex = items.indexOf(item)
		if (
			currentIndex < 0
			|| targetIndex < 0
			|| targetIndex >= items.length
			|| currentIndex === targetIndex
		) {
			return false
		}

		const shouldAnimate = animate && !_prefersReducedMotion()
		const beforeTop = new Map<HTMLLIElement, number>()
		if (shouldAnimate) {
			for (const entry of items) {
				if (entry !== item) {
					this.#flipAnims.get(entry)?.cancel()
					this.#flipAnims.delete(entry)
					beforeTop.set(entry, entry.getBoundingClientRect().top)
				}
			}
		}

		const target = items[targetIndex]
		this.#movingDom = true
		if (targetIndex > currentIndex) {
			ref.insertBefore(item, target.nextSibling)
		}
		else {
			ref.insertBefore(item, target)
		}
		this.#movingDom = false

		if (shouldAnimate) {
			for (const [entry, prevTop] of beforeTop) {
				const nextTop = entry.getBoundingClientRect().top
				const deltaY = prevTop - nextTop
				if (Math.abs(deltaY) > 0.5 && typeof entry.animate === 'function') {
					const anim = entry.animate(
						[
							{ transform: `translateY(${deltaY}px)` },
							{ transform: 'translateY(0)' },
						],
						{
							duration: _FLIP_DURATION_MS,
							easing  : 'cubic-bezier(0.2, 0, 0, 1)',
						}
					)
					this.#flipAnims.set(entry, anim)
				}
			}
		}

		return true
	}

	#isItemDragTrigger(): boolean {
		return this.#reorderable
			&& (!this.#reorderHandle || this.#reorderTrigger === BrList.ReorderTrigger.Item)
	}

	#cancelKeyboardGrab(announce: boolean): void {
		const grab = this.#keyboardGrab
		if (!grab) {
			return
		}

		this.#keyboardGrab = undefined
		grab.item.removeAttribute(BrList.Attributes.Grabbed)
		if (grab.focusTarget.getAttribute(BrList.Attributes.DragHandle) !== null) {
			grab.focusTarget.setAttribute('aria-pressed', 'false')
		}

		if (grab.currentIndex !== grab.startIndex) {
			this.#moveItemToIndex(grab.item, grab.startIndex, false)
		}

		if (announce) {
			this.#announce(this.#getLabels().cancelled)
		}
	}

	#commitKeyboardGrab(): void {
		const grab = this.#keyboardGrab
		if (!grab) {
			return
		}

		this.#keyboardGrab = undefined
		grab.item.removeAttribute(BrList.Attributes.Grabbed)
		if (grab.focusTarget.getAttribute(BrList.Attributes.DragHandle) !== null) {
			grab.focusTarget.setAttribute('aria-pressed', 'false')
		}

		const items = this.#getReorderableItems()
		const labels = this.#getLabels()
		this.#announce(
			formatLocaleTemplate(
				labels.dropped,
				{ position: grab.currentIndex + 1, total: items.length },
				grab.currentIndex + 1,
				items.length
			)
		)

		if (grab.currentIndex !== grab.startIndex) {
			this.#options.onReorder?.({
				from: grab.startIndex,
				to  : grab.currentIndex,
				item: grab.item,
			})
		}
	}

	#finishPointerDrag(cancelled: boolean): void {
		const drag = this.#pointerDrag
		if (!drag) {
			return
		}

		this.#pointerDrag = undefined
		drag.cleanup()

		if (drag.active) {
			drag.ghost?.remove()
			this.#ref?.removeAttribute(BrList.Attributes.Dragging)
			drag.item.removeAttribute(BrList.Attributes.Dragging)

			for (const entry of this.#getReorderableItems()) {
				this.#flipAnims.get(entry)?.cancel()
				this.#flipAnims.delete(entry)
			}

			if (!cancelled) {
				this.#suppressClick = true
				setTimeout(() => {
					this.#suppressClick = false
				}, 0)
			}

			if (cancelled) {
				if (drag.currentIndex !== drag.startIndex) {
					this.#moveItemToIndex(drag.item, drag.startIndex, false)
				}
			}
			else if (drag.currentIndex !== drag.startIndex) {
				this.#options.onReorder?.({
					from: drag.startIndex,
					to  : drag.currentIndex,
					item: drag.item,
				})
			}
		}
	}

	#onPointerDown(ev: PointerEvent): void {
		const ref = this.#ref
		if (!ref || !this.#reorderable) {
			return
		}

		if (ev.pointerType === 'mouse' && ev.button !== 0) {
			return
		}

		const foundHandle = _findDragHandleTarget(ev.target, ref)
		let item: HTMLLIElement | null = foundHandle?.item ?? null
		const fromHandle = Boolean(foundHandle)

		if (!item && this.#isItemDragTrigger()) {
			const candidate = _findListItemTarget(ev.target, ref)
			if (candidate && !_isInteractiveTarget(ev.target, candidate)) {
				item = candidate
			}
		}

		if (!item) {
			return
		}

		const items = this.#getReorderableItems()
		const startIndex = items.indexOf(item)
		if (startIndex < 0 || items.length < 2) {
			return
		}

		this.#cancelKeyboardGrab(false)
		this.#finishPointerDrag(true)

		if (fromHandle) {
			ev.preventDefault()
		}

		const pointerId = ev.pointerId
		const startY = ev.clientY

		// Capture on the list container (`ref`) instead of `handle` because
		// `insertBefore` moves the item's `<li>` in the DOM, which immediately
		// releases pointer capture on descendants like `handle`.
		const capturePointer = (): void => {
			if (pointerId !== undefined && typeof ref.setPointerCapture === 'function') {
				try {
					ref.setPointerCapture(pointerId)
				}
				catch {
					// Ignore synthetic events without an active pointer ID
				}
			}
		}

		if (fromHandle) {
			capturePointer()
		}

		const createGhost = (
			clientY: number
		): { ghost?: HTMLLIElement, offsetY: number, originTop: number } => {
			const rect = item.getBoundingClientRect()
			const offsetY = startY - rect.top
			if (typeof item.cloneNode !== 'function') {
				return { offsetY, originTop: 0 }
			}

			const ghost = item.cloneNode(true) as HTMLLIElement
			ghost.removeAttribute('id')
			ghost.setAttribute('aria-hidden', 'true')
			ghost.setAttribute(BrList.Attributes.DragGhost, '')
			const listSize = ref.getAttribute(BrList.Attributes.Size)
			if (listSize) {
				ghost.setAttribute(BrList.Attributes.Size, listSize)
			}
			ghost.style.setProperty('position', 'fixed')
			ghost.style.setProperty('top', '0px')
			ghost.style.setProperty('left', '0px')
			ghost.style.setProperty('width', `${rect.width}px`)
			ghost.style.setProperty('height', `${rect.height}px`)
			ghost.style.setProperty('box-sizing', 'border-box')

			const host = _findGhostHost(ref)
			host.appendChild(ghost)

			// Measure where unscaled fixed (0, 0) lands so transformed ancestors like
			// `<dialog>` (`transform: scale(1)`) don't offset the ghost.
			ghost.style.setProperty('scale', '1')
			const origin = ghost.getBoundingClientRect()
			ghost.style.removeProperty('scale')
			const originLeft = origin.left
			const originTop = origin.top
			ghost.style.setProperty('left', `${rect.left - originLeft}px`)
			ghost.style.setProperty('top', `${clientY - offsetY - originTop}px`)

			if (!_prefersReducedMotion() && typeof ghost.animate === 'function') {
				ghost.animate(
					[{ scale: '1' }, { scale: '1.02' }],
					{
						duration: 150,
						easing  : 'cubic-bezier(0.2, 0, 0, 1)',
					}
				)
			}

			return { ghost, offsetY, originTop }
		}

		const onPointerMove = (moveEv: Event): void => {
			const pe = moveEv as PointerEvent
			const drag = this.#pointerDrag
			if (!drag) {
				return
			}

			if (
				drag.pointerId !== undefined
				&& pe.pointerId !== undefined
				&& pe.pointerId !== drag.pointerId
			) {
				return
			}

			if (!drag.active) {
				if (Math.abs(pe.clientY - drag.startY) < _DRAG_THRESHOLD_PX) {
					return
				}

				if (!fromHandle) {
					capturePointer()
				}
				const { ghost, offsetY, originTop } = createGhost(pe.clientY)
				drag.ghost = ghost
				drag.offsetY = offsetY
				drag.originTop = originTop
				drag.active = true
				ref.setAttribute(BrList.Attributes.Dragging, '')
				drag.item.setAttribute(BrList.Attributes.Dragging, '')
			}

			if (drag.ghost) {
				drag.ghost.style.setProperty(
					'top',
					`${pe.clientY - drag.offsetY - drag.originTop}px`
				)
			}

			if (pe.clientY !== drag.lastY) {
				drag.isDraggingDown = pe.clientY > drag.lastY
				drag.lastY = pe.clientY
			}

			const currentItems = this.#getReorderableItems()
			let targetIndex = drag.currentIndex

			if (drag.isDraggingDown) {
				for (let i = drag.currentIndex + 1; i < currentItems.length; i++) {
					const rect = currentItems[i].getBoundingClientRect()
					const mid = (rect.top + rect.bottom) / 2
					if (pe.clientY >= mid) {
						targetIndex = i
					}
				}
			}
			else {
				for (let i = drag.currentIndex - 1; i >= 0; i--) {
					const rect = currentItems[i].getBoundingClientRect()
					const mid = (rect.top + rect.bottom) / 2
					if (pe.clientY <= mid) {
						targetIndex = i
					}
				}
			}

			if (targetIndex !== drag.currentIndex) {
				if (this.#moveItemToIndex(drag.item, targetIndex, true)) {
					drag.currentIndex = targetIndex
				}
			}
		}

		const onPointerUp = (): void => {
			this.#finishPointerDrag(false)
		}

		const onPointerCancel = (): void => {
			this.#finishPointerDrag(true)
		}

		const onKeyDown = (keyEv: Event): void => {
			if ((keyEv as KeyboardEvent).key === 'Escape') {
				this.#finishPointerDrag(true)
			}
		}

		const onWindowBlur = (): void => {
			this.#finishPointerDrag(true)
		}

		const pointerTarget: EventTarget = typeof window !== 'undefined' ? window : ref
		pointerTarget.addEventListener('pointermove', onPointerMove)
		pointerTarget.addEventListener('pointerup', onPointerUp)
		pointerTarget.addEventListener('pointercancel', onPointerCancel)
		document.addEventListener('keydown', onKeyDown)
		if (typeof window !== 'undefined') {
			window.addEventListener('blur', onWindowBlur)
		}

		const cleanup = (): void => {
			pointerTarget.removeEventListener('pointermove', onPointerMove)
			pointerTarget.removeEventListener('pointerup', onPointerUp)
			pointerTarget.removeEventListener('pointercancel', onPointerCancel)
			document.removeEventListener('keydown', onKeyDown)
			if (typeof window !== 'undefined') {
				window.removeEventListener('blur', onWindowBlur)
			}
			if (pointerId !== undefined && typeof ref.releasePointerCapture === 'function') {
				try {
					ref.releasePointerCapture(pointerId)
				}
				catch {
					// Ignore if pointer capture was already released
				}
			}
		}

		this.#pointerDrag = {
			pointerId,
			item,
			startY,
			lastY         : startY,
			isDraggingDown: false,
			startIndex,
			currentIndex  : startIndex,
			offsetY       : 0,
			originTop     : 0,
			active        : false,
			cleanup,
		}
	}

	#onKeyDown(ev: KeyboardEvent): void {
		const ref = this.#ref
		if (!ref || !this.#reorderable || isEditableTarget(ev.target)) {
			return
		}

		const foundHandle = _findDragHandleTarget(ev.target, ref)
		let item: HTMLLIElement | null = foundHandle?.item ?? null
		let focusTarget: HTMLElement | null = foundHandle?.handle ?? null
		const fromHandle = Boolean(foundHandle)

		if (!item && !this.#reorderHandle) {
			const candidate = _findListItemTarget(ev.target, ref)
			if (candidate && !_isInteractiveTarget(ev.target, candidate)) {
				item = candidate
				focusTarget = candidate
			}
		}

		if (!item || !focusTarget) {
			return
		}

		const key = ev.key

		if (
			(key === ' ' || key === 'Spacebar' || key === 'Enter')
			&& (fromHandle || (!this.#interactive && item.getAttribute(BrList.Attributes.Interactive) !== ''))
		) {
			ev.preventDefault()
			ev.stopPropagation()

			if (this.#keyboardGrab && this.#keyboardGrab.item === item) {
				this.#commitKeyboardGrab()
				return
			}

			this.#cancelKeyboardGrab(false)

			const items = this.#getReorderableItems()
			const startIndex = items.indexOf(item)
			if (startIndex < 0 || items.length < 2) {
				return
			}

			this.#keyboardGrab = {
				item,
				focusTarget,
				startIndex,
				currentIndex: startIndex,
			}
			item.setAttribute(BrList.Attributes.Grabbed, '')
			if (fromHandle) {
				focusTarget.setAttribute('aria-pressed', 'true')
			}

			const labels = this.#getLabels()
			this.#announce(
				formatLocaleTemplate(
					labels.grabbed,
					{ position: startIndex + 1, total: items.length },
					startIndex + 1,
					items.length
				)
			)
			return
		}

		const grab = this.#keyboardGrab
		if (!grab || grab.item !== item) {
			return
		}

		if (key === 'Escape') {
			ev.preventDefault()
			ev.stopPropagation()
			this.#cancelKeyboardGrab(true)
			focusTarget.focus()
			return
		}

		const items = this.#getReorderableItems()
		let nextIndex = grab.currentIndex
		if (key === 'ArrowUp') {
			nextIndex = Math.max(0, grab.currentIndex - 1)
		}
		else if (key === 'ArrowDown') {
			nextIndex = Math.min(items.length - 1, grab.currentIndex + 1)
		}
		else if (key === 'Home') {
			nextIndex = 0
		}
		else if (key === 'End') {
			nextIndex = items.length - 1
		}
		else {
			return
		}

		ev.preventDefault()
		ev.stopPropagation()

		if (nextIndex !== grab.currentIndex && this.#moveItemToIndex(item, nextIndex, true)) {
			grab.currentIndex = nextIndex
			focusTarget.focus()
			const labels = this.#getLabels()
			this.#announce(
				formatLocaleTemplate(
					labels.moved,
					{ position: nextIndex + 1, total: items.length },
					nextIndex + 1,
					items.length
				)
			)
		}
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

	#syncReorderableItems(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const effectiveTrigger = this.#isItemDragTrigger()
			? BrList.ReorderTrigger.Item
			: BrList.ReorderTrigger.Handle
		if (this.#reorderable) {
			ref.setAttribute(BrList.Attributes.ReorderTrigger, effectiveTrigger)
		}
		else {
			ref.removeAttribute(BrList.Attributes.ReorderTrigger)
		}

		const showHandle = this.#reorderable && this.#reorderHandle
		const handleLabel = this.#getLabels().dragHandle
		for (const node of Array.from(ref.children)) {
			const sync = _itemSyncMap.get(node)
			if (sync) {
				sync(showHandle, handleLabel)
			}
		}

		this.#syncLiveRegion()
	}

	protected override onChildrenUpdate(): void {
		this.#syncInteractiveItems()
		this.#syncReorderableItems()
	}

	#onCreate(ref: HTMLUListElement): void {
		const opt = _listDefault.resolve(this.#options) ?? {}
		this.#resolvedOpts = opt
		this.#ref = ref
		ref.classList.add(BrList.Classes.List)

		const localeState = resolveLocaleState(ref)
		this.#localeState = localeState
		this.#subscribers.push(localeState.subscribe(() => this.#syncReorderableItems()))

		if (opt.labels instanceof State) {
			this.#subscribers.push(opt.labels.subscribe(() => this.#syncReorderableItems()))
		}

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

		const applyReorderable = (raw: boolean | undefined): void => {
			this.#reorderable = raw ?? false
			if (this.#reorderable) {
				ref.setAttribute(BrList.Attributes.Reorderable, '')
			}
			else {
				this.#finishPointerDrag(true)
				this.#cancelKeyboardGrab(false)
				ref.removeAttribute(BrList.Attributes.Reorderable)
			}
			this.#syncReorderableItems()
		}

		if (opt.reorderable instanceof State) {
			applyReorderable(opt.reorderable.value)
			this.#subscribers.push(opt.reorderable.subscribe(applyReorderable))
		}
		else {
			applyReorderable(opt.reorderable)
		}

		const applyReorderHandle = (raw: boolean | undefined): void => {
			this.#reorderHandle = raw ?? true
			this.#syncReorderableItems()
		}

		if (opt.reorderHandle instanceof State) {
			applyReorderHandle(opt.reorderHandle.value)
			this.#subscribers.push(opt.reorderHandle.subscribe(applyReorderHandle))
		}
		else {
			applyReorderHandle(opt.reorderHandle)
		}

		const applyReorderTrigger = (raw: BrListReorderTrigger | undefined): void => {
			this.#reorderTrigger = isValidEnumValue(raw, BrList.ReorderTrigger)
				? raw
				: BrList.ReorderTrigger.Handle
			this.#syncReorderableItems()
		}

		if (opt.reorderTrigger instanceof State) {
			applyReorderTrigger(opt.reorderTrigger.value)
			this.#subscribers.push(opt.reorderTrigger.subscribe(applyReorderTrigger))
		}
		else {
			applyReorderTrigger(opt.reorderTrigger)
		}

		const onPointerDown = (ev: Event): void => this.#onPointerDown(ev as PointerEvent)
		const onKeyDown = (ev: Event): void => this.#onKeyDown(ev as KeyboardEvent)
		const onClickCapture = (ev: Event): void => {
			if (this.#suppressClick) {
				ev.preventDefault()
				ev.stopPropagation()
				this.#suppressClick = false
			}
		}
		const onFocusOut = (ev: Event): void => {
			if (!this.#keyboardGrab || this.#movingDom) {
				return
			}

			const related = (ev as FocusEvent).relatedTarget
			if (related !== this.#keyboardGrab.focusTarget) {
				this.#cancelKeyboardGrab(false)
			}
		}

		ref.addEventListener('pointerdown', onPointerDown)
		ref.addEventListener('keydown', onKeyDown)
		ref.addEventListener('click', onClickCapture, true)
		ref.addEventListener('focusout', onFocusOut)
		this.#subscribers.push(() => {
			ref.removeEventListener('pointerdown', onPointerDown)
			ref.removeEventListener('keydown', onKeyDown)
			ref.removeEventListener('click', onClickCapture, true)
			ref.removeEventListener('focusout', onFocusOut)
		})

		if (typeof MutationObserver !== 'undefined') {
			const observer = new MutationObserver(() => {
				if (this.#movingDom) {
					return
				}

				this.#syncInteractiveItems()
				this.#syncReorderableItems()
			})
			observer.observe(ref, { childList: true })
			this.#observer = observer
		}

		_syncStringAttr(ref, 'aria-label', opt.ariaLabel, this.#subscribers)
		_syncStringAttr(ref, 'aria-labelledby', opt.ariaLabelledBy, this.#subscribers)
		_syncStringAttr(ref, 'aria-describedby', opt.ariaDescribedBy, this.#subscribers)
	}

	#onRemove(): void {
		this.#finishPointerDrag(true)
		this.#cancelKeyboardGrab(false)
		this.#observer?.disconnect()
		this.#observer = undefined
		this.#liveRegion?.remove()
		this.#liveRegion = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers = []
		this.#localeState = undefined
		this.#resolvedOpts = undefined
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
		Interactive   : 'br:interactive',
		Reorderable   : 'br:reorderable',
		ReorderTrigger: 'br:reorder-trigger',
		DragHandle    : 'br:drag-handle',
		DragGhost  : 'br:drag-ghost',
		Dragging   : 'br:dragging',
		Grabbed    : 'br:grabbed',
		LiveRegion : 'br:live-region',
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

	/** Pointer drag trigger target presets for reorderable `BrList` instances. */
	public static ReorderTrigger = {
		Handle: 'handle',
		Item  : 'item',
	} as const
}

/**
 * Simple list row (`<li>`) supporting `leading`, primary `children`, `subtitle`,
 * `trailing` slots, and optional drag handle when inside a reorderable `BrList`.
 */
export class BrListItem extends BrElement<'li'> {
	#ref               ?: HTMLLIElement
	#options            : BrListItemOptions
	#resolvedOptions   ?: BrListItemOptions
	#children          ?: OptionalComponentChildren
	#subscribers        : (() => void)[] = []
	#managedTabIndex    = false
	#managedRole        = false
	#listReorderable    = false
	#handleLabel        = enUS.list.dragHandle
	#leadingRefs        : BrComponent<any>[] = []
	#leadingChildSubs   = new Map<number, () => void>()
	#titleRefs          : BrComponent<any>[] = []
	#titleChildSubs     = new Map<number, () => void>()
	#subtitleRefs       : BrComponent<any>[] = []
	#subtitleChildSubs  = new Map<number, () => void>()
	#trailingRefs       : BrComponent<any>[] = []
	#trailingChildSubs  = new Map<number, () => void>()
	#dragHandleComp    ?: BrElement<'button'>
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

	#shouldRenderHandle(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const own = opt.reorderable instanceof State ? opt.reorderable.value : opt.reorderable
		if (own === false) {
			return false
		}

		if (own === true) {
			return true
		}

		return this.#listReorderable
	}

	#syncReorderableAttr(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const own = opt.reorderable instanceof State ? opt.reorderable.value : opt.reorderable
		if (own === true) {
			ref.setAttribute(BrList.Attributes.Reorderable, '')
		}
		else if (own === false) {
			ref.setAttribute(BrList.Attributes.Reorderable, 'false')
		}
		else {
			ref.removeAttribute(BrList.Attributes.Reorderable)
		}
	}

	#syncFromList(showHandle: boolean, handleLabel: string): void {
		const prevLabel = this.#handleLabel
		this.#listReorderable = showHandle
		this.#handleLabel = handleLabel

		const shouldRenderHandle = this.#shouldRenderHandle()
		if (Boolean(this.#dragHandleComp) !== shouldRenderHandle || prevLabel !== handleLabel) {
			this.#renderLayout()
		}
	}

	#renderLayout(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const parts = this.#options.parts
		const nodes: HTMLElement[] = []

		if (this.#shouldRenderHandle()) {
			const isNew = !this.#dragHandleComp
			const comp = this.#dragHandleComp ?? new BrElement(
				'button',
				parts?.dragHandle,
				[new BrIcon(DragIndicator)]
			)
			this.#dragHandleComp = comp
			const el = comp.element()
			if (isNew) {
				el.addEventListener('click', (ev) => ev.stopPropagation())
			}
			if (el.getAttribute('type') === null) {
				el.setAttribute('type', 'button')
			}
			el.setAttribute(BrList.Attributes.DragHandle, '')
			const partAttrs = parts?.dragHandle?.attributes
			const hasExplicitAriaLabel = Boolean(
				partAttrs
				&& !(partAttrs instanceof State)
				&& 'aria-label' in partAttrs
			)
			if (!hasExplicitAriaLabel) {
				el.setAttribute('aria-label', this.#handleLabel)
			}
			if (el.getAttribute('aria-pressed') === null) {
				el.setAttribute('aria-pressed', 'false')
			}
			nodes.push(el)
		}
		else {
			this.#dragHandleComp?.remove()
			this.#dragHandleComp = undefined
		}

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

		syncChildren(contentEl, contentNodes)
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

		syncChildren(ref, nodes)
	}

	#isInteractive(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const own = opt.interactive instanceof State ? opt.interactive.value : opt.interactive
		if (own !== undefined) {
			return own
		}

		const parent = this.#ref?.parentNode
		if (_isElementLike(parent)) {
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

		_itemSyncMap.set(ref, (listReorderable, handleLabel) => {
			this.#syncFromList(listReorderable, handleLabel)
		})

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

		if (opt.reorderable instanceof State) {
			this.#syncReorderableAttr()
			this.#subscribers.push(opt.reorderable.subscribe(() => {
				this.#syncReorderableAttr()
				this.#renderLayout()
			}))
		}
		else {
			this.#syncReorderableAttr()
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
		if (this.#ref) {
			_itemSyncMap.delete(this.#ref)
		}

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

		this.#dragHandleComp?.remove()
		this.#dragHandleComp = undefined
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
		this.#listReorderable = false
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
