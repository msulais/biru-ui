import type { OptionalStateData } from "../../utils/state.ts"
import type { DefaultsMap, StyleOption } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrFragmentOptions } from "../fragment/fragment.ts"
import type {
	BrPopoverAnchor,
	BrPopoverMode,
	BrPopoverOpenOptions,
	BrPopoverPoint,
	BrPopoverPosition,
} from "../popover/popover.ts"
import type {
	ComponentChild,
	ComponentChildValue,
	OptionalComponentChildren,
	ReadableState,
} from "../_utils.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import {
	BrComponent,
	currentDefaultsMap,
	mergeStyleOptions,
	setComponentDefaultsTransformer,
	withDefaultsMap,
	withoutDefaults,
} from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrFragment } from "../fragment/fragment.ts"
import {
	findConfigContainer,
	onBeforeOverlayOpen,
	resolveConfigContainer,
} from "../_utils.ts"
import { BrPopover } from "../popover/popover.ts"
import './tooltip.css.ts'

/** Placement preset accepted by `BrTooltip` (`BrPopover.Position`). */
export type BrTooltipPosition = BrPopoverPosition

/** Positioning target mode for pointer-triggered `BrTooltip` instances. */
export type BrTooltipTarget = (typeof BrTooltip.Target)[keyof typeof BrTooltip.Target]

/** WAI-ARIA relationship attribute used to link a trigger to its tooltip. */
export type BrTooltipAriaMode = (typeof BrTooltip.AriaMode)[keyof typeof BrTooltip.AriaMode]

/** Plain-text, rich component array, or reactive `State` content accepted by `BrTooltip`. */
export type BrTooltipContent =
	| ComponentChild
	| OptionalComponentChildren
	| ReadableState<ComponentChildValue | readonly ComponentChild[] | undefined>

/** Internal descendant element options accepted by `BrTooltipOptions.parts`. */
export type BrTooltipParts = {
	tooltip?: BrElementOptions<'div'>
}

/** Per-call positioning overrides accepted by `BrTooltip.show()`. */
export type BrTooltipShowOptions = {
	anchor ?: BrPopoverAnchor
	pointer?: BrPopoverPoint
}

/**
 * Configuration options for `BrTooltip`, supporting plain-text or rich `content`,
 * pointer/anchor `target` positioning, hover delays, touchscreen long-press,
 * interactive hover bridge, keyboard focus handling, and token-safe ARIA linking.
 */
export type BrTooltipOptions = BrFragmentOptions & {
	content      ?: BrTooltipContent
	open         ?: OptionalStateData<boolean>
	disabled     ?: OptionalStateData<boolean>
	target       ?: OptionalStateData<BrTooltipTarget>
	position     ?: OptionalStateData<BrTooltipPosition>
	gap          ?: OptionalStateData<number>
	padding      ?: OptionalStateData<number>
	margin       ?: OptionalStateData<number>
	openDelay    ?: OptionalStateData<number>
	closeDelay   ?: OptionalStateData<number>
	followPointer?: OptionalStateData<boolean>
	interactive  ?: OptionalStateData<boolean>
	closeOnClick ?: OptionalStateData<boolean>
	ariaMode     ?: OptionalStateData<BrTooltipAriaMode>
	container    ?: OptionalStateData<ParentNode>
	style        ?: StyleOption
	parts        ?: BrTooltipParts
}

/** Scoped default options inherited by descendant `BrTooltip` instances via `BrTooltip.Default`. */
export type BrTooltipDefaultOptions = Pick<
	BrTooltipOptions,
	| 'style'
	| 'disabled'
	| 'target'
	| 'position'
	| 'gap'
	| 'padding'
	| 'margin'
	| 'openDelay'
	| 'closeDelay'
	| 'followPointer'
	| 'interactive'
	| 'closeOnClick'
	| 'ariaMode'
	| 'container'
>

type _TriggerHandlers = {
	onPointerEnter: (ev: PointerEvent, el: Element) => void
	onPointerMove : (ev: PointerEvent, el: Element) => void
	onPointerLeave: (ev: PointerEvent, el: Element) => void
	onTouchStart  : (ev: PointerEvent, el: Element) => boolean
	onFocusIn     : (ev: FocusEvent, el: Element) => void
	onFocusOut    : (ev: FocusEvent, el: Element) => void
	onPress       : () => void
}

type _TouchHoldState = {
	tooltip  : BrTooltip
	el       : Element
	pointerId: number | undefined
	startX   : number
	startY   : number
	triggered: boolean
	timer    : ReturnType<typeof setTimeout> | undefined
	onRelease: () => void
}

type _TouchSuppressionState = {
	tooltip: BrTooltip
	el     : Element
	timer  : ReturnType<typeof setTimeout> | undefined
}

type _LinkedAria = {
	el  : Element
	attr: 'aria-describedby' | 'aria-labelledby'
	id  : string
}

const _tooltipDefault: BrDefaultScope<BrTooltipDefaultOptions> = createDefaultScope(
	'br:tooltip:default'
)

const DEFAULT_OPEN_DELAY_MS = 450
const DEFAULT_TOUCH_OPEN_DELAY_MS = 450
const DEFAULT_CLOSE_DELAY_MS = 0
const DEFAULT_TOUCH_CLOSE_DELAY_MS = 1500
const DEFAULT_INTERACTIVE_CLOSE_DELAY_MS = 100
const DEFAULT_POINTER_GAP = 16
const DEFAULT_ANCHOR_GAP = 8
const DEFAULT_POSITION = BrPopover.Position.CenterTop
const TOUCH_MOVE_THRESHOLD_PX = 10
const TOUCH_CLICK_SUPPRESS_MS = 400

let _tooltipIdCounter = 0
let _activeTooltip: BrTooltip | undefined
let _activeTouchDismiss: ((ev: Event, triggers: Element[]) => void) | undefined
let _escapeListenerAttached = false
let _hintModeSupported: boolean | undefined
let _delegatedListenersAttached = false
let _pointerMoveListenerAttached = false
let _touchHoldListenersAttached = false
let _touchContextMenuListenerAttached = false
let _touchClickSuppressListenerAttached = false
let _touchHold: _TouchHoldState | undefined
let _touchSuppression: _TouchSuppressionState | undefined

const _triggerRegistry = new Map<Element, Set<_TriggerHandlers>>()
const _hoveredTriggers = new Set<Element>()

function _supportsPopoverHint(): boolean {
	if (_hintModeSupported !== undefined) {
		return _hintModeSupported
	}

	if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
		_hintModeSupported = false
		return false
	}

	try {
		const probe = document.createElement('div') as HTMLDivElement & { popover?: string }
		if (!('popover' in probe)) {
			_hintModeSupported = false
			return false
		}

		probe.popover = BrPopover.Mode.Hint
		_hintModeSupported = probe.popover === BrPopover.Mode.Hint
	}
	catch {
		_hintModeSupported = false
	}

	return _hintModeSupported
}

function _onDocumentKeyDown(ev: Event): void {
	if ((ev as KeyboardEvent).key !== 'Escape') {
		return
	}

	if (_activeTooltip && _activeTooltip.isOpen) {
		_activeTooltip.hide()
	}
}

function _syncEscapeListener(): void {
	if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
		return
	}

	if (_activeTooltip && !_escapeListenerAttached) {
		document.addEventListener('keydown', _onDocumentKeyDown)
		_escapeListenerAttached = true
	}
	else if (!_activeTooltip && _escapeListenerAttached) {
		document.removeEventListener('keydown', _onDocumentKeyDown)
		_escapeListenerAttached = false
	}
}

function _collectTriggerElements(ev: Event): Element[] {
	const matches: Element[] = []
	if (typeof ev.composedPath === 'function') {
		for (const node of ev.composedPath()) {
			if (node instanceof Element && _triggerRegistry.has(node)) {
				matches.push(node)
			}
		}

		return matches
	}

	let curr: Node | null = ev.target instanceof Element
		? ev.target
		: (ev.target && typeof ev.target === 'object' && 'parentNode' in ev.target
			? (ev.target as Node).parentNode
			: null)
	while (curr) {
		if (curr instanceof Element && _triggerRegistry.has(curr)) {
			matches.push(curr)
		}

		curr = curr.parentNode
	}

	return matches
}

function _onDelegatedPointerOver(rawEv: Event): void {
	const ev = rawEv as PointerEvent
	if (ev.pointerType === 'touch') {
		return
	}

	for (const el of _collectTriggerElements(ev)) {
		if (_containsNode(el, ev.relatedTarget)) {
			continue
		}

		_hoveredTriggers.add(el)
		const handlers = _triggerRegistry.get(el)
		if (handlers) {
			for (const handler of [...handlers]) {
				handler.onPointerEnter(ev, el)
			}
		}
	}

	_syncPointerMoveListener()
}

function _onDelegatedPointerOut(rawEv: Event): void {
	const ev = rawEv as PointerEvent
	if (ev.pointerType === 'touch') {
		return
	}

	for (const el of _collectTriggerElements(ev)) {
		if (_containsNode(el, ev.relatedTarget)) {
			continue
		}

		_hoveredTriggers.delete(el)
		const handlers = _triggerRegistry.get(el)
		if (handlers) {
			for (const handler of [...handlers]) {
				handler.onPointerLeave(ev, el)
			}
		}
	}

	_syncPointerMoveListener()
}

function _onDelegatedPointerMove(rawEv: Event): void {
	const ev = rawEv as PointerEvent
	if (ev.pointerType === 'touch') {
		_onTouchHoldMove(ev)
		return
	}

	for (const el of _collectTriggerElements(ev)) {
		const handlers = _triggerRegistry.get(el)
		if (handlers) {
			for (const handler of [...handlers]) {
				handler.onPointerMove(ev, el)
			}
		}
	}
}

function _onDelegatedFocusIn(rawEv: Event): void {
	const ev = rawEv as FocusEvent
	for (const el of _collectTriggerElements(ev)) {
		const handlers = _triggerRegistry.get(el)
		if (handlers) {
			for (const handler of [...handlers]) {
				handler.onFocusIn(ev, el)
			}
		}
	}
}

function _onDelegatedFocusOut(rawEv: Event): void {
	const ev = rawEv as FocusEvent
	for (const el of _collectTriggerElements(ev)) {
		const handlers = _triggerRegistry.get(el)
		if (handlers) {
			for (const handler of [...handlers]) {
				handler.onFocusOut(ev, el)
			}
		}
	}
}

function _eventHitsElement(ev: Event, el: Element): boolean {
	if (typeof ev.composedPath === 'function') {
		for (const node of ev.composedPath()) {
			if (node === el) {
				return true
			}
		}

		return false
	}

	return _containsNode(el, ev.target)
}

function _isSameTouchPointer(ev: PointerEvent, hold: _TouchHoldState): boolean {
	return hold.pointerId === undefined
		|| ev.pointerId === undefined
		|| ev.pointerId === hold.pointerId
}

function _clearTouchSuppression(): void {
	if (!_touchSuppression) {
		return
	}

	if (_touchSuppression.timer !== undefined) {
		clearTimeout(_touchSuppression.timer)
	}

	_touchSuppression = undefined
	_syncTouchListeners()
}

function _armTouchSuppression(tooltip: BrTooltip, el: Element): void {
	if (_touchSuppression?.timer !== undefined) {
		clearTimeout(_touchSuppression.timer)
	}

	_touchSuppression = {
		tooltip,
		el,
		timer: undefined,
	}
	_syncTouchListeners()
}

function _scheduleTouchSuppressionExpiry(): void {
	if (!_touchSuppression) {
		return
	}

	if (_touchSuppression.timer !== undefined) {
		clearTimeout(_touchSuppression.timer)
	}

	_touchSuppression.timer = setTimeout(() => {
		_clearTouchSuppression()
	}, TOUCH_CLICK_SUPPRESS_MS)
}

function _cancelTouchHold(): void {
	if (!_touchHold) {
		return
	}

	if (_touchHold.timer !== undefined) {
		clearTimeout(_touchHold.timer)
	}

	const hold = _touchHold
	_touchHold = undefined
	if (hold.triggered) {
		_scheduleTouchSuppressionExpiry()
		hold.onRelease()
	}

	_syncTouchListeners()
	_syncPointerMoveListener()
}

function _onTouchHoldMove(ev: PointerEvent): void {
	if (!_touchHold || _touchHold.triggered || !_isSameTouchPointer(ev, _touchHold)) {
		return
	}

	if (
		!Number.isFinite(ev.clientX)
		|| !Number.isFinite(ev.clientY)
		|| !Number.isFinite(_touchHold.startX)
		|| !Number.isFinite(_touchHold.startY)
	) {
		return
	}

	const dx = ev.clientX - _touchHold.startX
	const dy = ev.clientY - _touchHold.startY
	if (dx * dx + dy * dy > TOUCH_MOVE_THRESHOLD_PX * TOUCH_MOVE_THRESHOLD_PX) {
		_cancelTouchHold()
	}
}

function _onDelegatedTouchPointerEnd(rawEv: Event): void {
	const ev = rawEv as PointerEvent
	if (!_touchHold || (ev.pointerType && ev.pointerType !== 'touch')) {
		return
	}

	if (!_isSameTouchPointer(ev, _touchHold)) {
		return
	}

	_cancelTouchHold()
}

function _onDelegatedTouchPointerCancel(rawEv: Event): void {
	const ev = rawEv as PointerEvent
	if (!_touchHold || !_isSameTouchPointer(ev, _touchHold)) {
		return
	}

	_cancelTouchHold()
}

function _onDelegatedTouchContextMenu(rawEv: Event): void {
	if (
		(_touchHold && _eventHitsElement(rawEv, _touchHold.el))
		|| (_touchSuppression && _eventHitsElement(rawEv, _touchSuppression.el))
	) {
		rawEv.preventDefault()
	}
}

function _suppressTouchClickEvent(rawEv: Event): boolean {
	if (!_touchSuppression || !_eventHitsElement(rawEv, _touchSuppression.el)) {
		return false
	}

	rawEv.preventDefault()
	rawEv.stopPropagation()
	if (typeof rawEv.stopImmediatePropagation === 'function') {
		rawEv.stopImmediatePropagation()
	}

	_clearTouchSuppression()
	return true
}

function _onDelegatedTouchClickSuppress(rawEv: Event): void {
	_suppressTouchClickEvent(rawEv)
}

function _onDelegatedPointerDown(rawEv: Event): void {
	_clearTouchSuppression()
	const ev = rawEv as PointerEvent
	const isTouch = ev.pointerType === 'touch'

	if (isTouch && ev.isPrimary === false) {
		_cancelTouchHold()
		_activeTouchDismiss?.(ev, [])
		return
	}

	const triggers = _collectTriggerElements(ev)
	_activeTouchDismiss?.(ev, triggers)

	for (const el of triggers) {
		const handlers = _triggerRegistry.get(el)
		if (handlers) {
			for (const handler of [...handlers]) {
				handler.onPress()
			}
		}
	}

	if (isTouch) {
		_cancelTouchHold()
		for (const el of triggers) {
			const handlers = _triggerRegistry.get(el)
			if (!handlers) {
				continue
			}

			let started = false
			for (const handler of [...handlers]) {
				if (handler.onTouchStart(ev, el)) {
					started = true
					break
				}
			}

			if (started) {
				break
			}
		}
	}
}

function _onDelegatedClick(rawEv: Event): void {
	if (_suppressTouchClickEvent(rawEv)) {
		return
	}

	for (const el of _collectTriggerElements(rawEv)) {
		const handlers = _triggerRegistry.get(el)
		if (handlers) {
			for (const handler of [...handlers]) {
				handler.onPress()
			}
		}
	}
}

function _syncTouchListeners(): void {
	if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
		return
	}

	const hasTriggers = _triggerRegistry.size > 0
	const wantHold = _touchHold !== undefined && hasTriggers
	if (wantHold && !_touchHoldListenersAttached) {
		document.addEventListener('pointerup', _onDelegatedTouchPointerEnd)
		document.addEventListener('pointercancel', _onDelegatedTouchPointerCancel)
		_touchHoldListenersAttached = true
	}
	else if (!wantHold && _touchHoldListenersAttached) {
		document.removeEventListener('pointerup', _onDelegatedTouchPointerEnd)
		document.removeEventListener('pointercancel', _onDelegatedTouchPointerCancel)
		_touchHoldListenersAttached = false
	}

	const wantContextMenu = (_touchHold !== undefined || _touchSuppression !== undefined)
		&& hasTriggers
	if (wantContextMenu && !_touchContextMenuListenerAttached) {
		document.addEventListener('contextmenu', _onDelegatedTouchContextMenu)
		_touchContextMenuListenerAttached = true
	}
	else if (!wantContextMenu && _touchContextMenuListenerAttached) {
		document.removeEventListener('contextmenu', _onDelegatedTouchContextMenu)
		_touchContextMenuListenerAttached = false
	}

	const wantClickSuppress = _touchSuppression !== undefined && hasTriggers
	if (wantClickSuppress && !_touchClickSuppressListenerAttached) {
		document.addEventListener('click', _onDelegatedTouchClickSuppress, true)
		_touchClickSuppressListenerAttached = true
	}
	else if (!wantClickSuppress && _touchClickSuppressListenerAttached) {
		document.removeEventListener('click', _onDelegatedTouchClickSuppress, true)
		_touchClickSuppressListenerAttached = false
	}
}

function _syncPointerMoveListener(): void {
	if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
		return
	}

	const want = (_hoveredTriggers.size > 0 || _touchHold !== undefined)
		&& _triggerRegistry.size > 0
	if (want && !_pointerMoveListenerAttached) {
		document.addEventListener('pointermove', _onDelegatedPointerMove)
		_pointerMoveListenerAttached = true
	}
	else if (!want && _pointerMoveListenerAttached) {
		document.removeEventListener('pointermove', _onDelegatedPointerMove)
		_pointerMoveListenerAttached = false
	}
}

function _syncDelegatedListeners(): void {
	if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
		return
	}

	const want = _triggerRegistry.size > 0
	if (want && !_delegatedListenersAttached) {
		document.addEventListener('pointerover', _onDelegatedPointerOver)
		document.addEventListener('pointerout', _onDelegatedPointerOut)
		document.addEventListener('focusin', _onDelegatedFocusIn)
		document.addEventListener('focusout', _onDelegatedFocusOut)
		document.addEventListener('pointerdown', _onDelegatedPointerDown)
		document.addEventListener('click', _onDelegatedClick)
		_delegatedListenersAttached = true
	}
	else if (!want && _delegatedListenersAttached) {
		document.removeEventListener('pointerover', _onDelegatedPointerOver)
		document.removeEventListener('pointerout', _onDelegatedPointerOut)
		document.removeEventListener('focusin', _onDelegatedFocusIn)
		document.removeEventListener('focusout', _onDelegatedFocusOut)
		document.removeEventListener('pointerdown', _onDelegatedPointerDown)
		document.removeEventListener('click', _onDelegatedClick)
		_delegatedListenersAttached = false
	}

	_syncTouchListeners()
	_syncPointerMoveListener()
}

function _registerTrigger(el: Element, handlers: _TriggerHandlers): void {
	let set = _triggerRegistry.get(el)
	if (!set) {
		set = new Set()
		_triggerRegistry.set(el, set)
	}

	set.add(handlers)
	_syncDelegatedListeners()
}

function _unregisterTrigger(el: Element, handlers: _TriggerHandlers): void {
	const set = _triggerRegistry.get(el)
	if (!set) {
		return
	}

	set.delete(handlers)
	if (set.size === 0) {
		_triggerRegistry.delete(el)
		_hoveredTriggers.delete(el)
	}

	_syncDelegatedListeners()
}

function _readOption<T>(prop: OptionalStateData<T> | undefined): T | undefined {
	return isState(prop) ? prop.value : prop
}

function _readDelay(prop: OptionalStateData<number> | undefined, fallback: number): number {
	const raw = _readOption(prop)
	if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
		return fallback
	}

	return raw
}

function _readOptionalNumber(prop: OptionalStateData<number> | undefined): number | undefined {
	const raw = _readOption(prop)
	if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
		return undefined
	}

	return raw
}

function _isRichValue(value: unknown): boolean {
	if (value instanceof State) {
		return _isRichValue(value.value)
	}

	if (value instanceof BrComponent) {
		return true
	}

	if (Array.isArray(value)) {
		return value.some(item => _isRichValue(item))
	}

	return false
}

function _hasContentValue(value: unknown): boolean {
	if (value instanceof State) {
		return _hasContentValue(value.value)
	}

	if (value instanceof BrComponent) {
		return true
	}

	if (Array.isArray(value)) {
		return value.some(item => _hasContentValue(item))
	}

	if (value === undefined || value === null || value === '') {
		return false
	}

	return String(value).length > 0
}

function _normalizeContent(content: BrTooltipContent | undefined): OptionalComponentChildren {
	if (content === undefined) {
		return undefined
	}

	if (content instanceof State) {
		return State.computed<readonly ComponentChild[] | undefined>(() => {
			const val = content.value
			if (val === undefined || val === null || val === '') {
				return []
			}

			return Array.isArray(val) ? val : [val]
		})
	}

	if (Array.isArray(content)) {
		return content as OptionalComponentChildren
	}

	return [content as ComponentChild]
}

function _isFocusVisible(el: Element): boolean {
	if (typeof el.matches !== 'function') {
		return true
	}

	try {
		return el.matches(':focus-visible')
	}
	catch {
		return true
	}
}

function _containsNode(parent: Element, target: unknown): boolean {
	if (!target) {
		return false
	}

	if (target === parent) {
		return true
	}

	if (typeof Node !== 'undefined' && target instanceof Node) {
		return parent.contains(target)
	}

	return typeof parent.contains === 'function' ? parent.contains(target as Node) : false
}

function _resolveAnchorElement(anchor?: BrPopoverAnchor): Element | undefined {
	if (!anchor) {
		return undefined
	}

	const el = anchor instanceof BrComponent ? anchor.element() : anchor
	return el instanceof Element ? el : undefined
}

function _addAriaToken(
	el: Element,
	attr: 'aria-describedby' | 'aria-labelledby',
	id: string
): void {
	const existing = el.getAttribute(attr)
	const tokens = existing ? existing.split(/\s+/).filter(Boolean) : []
	if (!tokens.includes(id)) {
		tokens.push(id)
	}

	el.setAttribute(attr, tokens.join(' '))
}

function _removeAriaToken(
	el: Element,
	attr: 'aria-describedby' | 'aria-labelledby',
	id: string
): void {
	const existing = el.getAttribute(attr)
	if (!existing) {
		return
	}

	const tokens = existing.split(/\s+/).filter(token => token && token !== id)
	if (tokens.length === 0) {
		el.removeAttribute(attr)
	}
	else {
		el.setAttribute(attr, tokens.join(' '))
	}
}

class _TooltipContentFragment extends BrFragment {
	#capturedDefaults: DefaultsMap
	#onUpdate: () => void

	constructor(
		content: OptionalComponentChildren,
		capturedDefaults: DefaultsMap,
		onUpdate: () => void
	) {
		super({ label: 'br:tooltip:content' }, content)
		this.#capturedDefaults = capturedDefaults
		this.#onUpdate = onUpdate
		// Restore outer defaults for user-supplied rich content inside the isolated popover
		setComponentDefaultsTransformer(this, () => capturedDefaults)
	}

	public override nodes(): Node[] {
		return withDefaultsMap(this.#capturedDefaults, () => super.nodes())
	}

	protected override onChildrenUpdate(): void {
		this.#onUpdate()
	}
}

/**
 * Zero-wrapper `BrFragment` tooltip trigger backed by a lazily mounted `BrPopover`.
 * Supports plain-text or rich `content`, pointer-based default positioning with
 * opt-in anchor positioning, touchscreen long-press, keyboard `:focus-visible`,
 * interactive hover bridge, token-safe ARIA attributes, and `BrTooltip.Default`.
 */
export class BrTooltip extends BrFragment {
	#options          : BrTooltipOptions
	#resolvedOptions ?: BrTooltipOptions
	#capturedDefaults?: DefaultsMap
	#mounted          = false
	#lastNodes        : Node[] = []
	#triggers         = new Set<Element>()
	#triggerHandlers  : _TriggerHandlers
	#subscribers      : (() => void)[] = []
	#popover         ?: BrPopover
	#popoverMode     ?: State<BrPopoverMode>
	#popoverRef      ?: HTMLDivElement
	#tooltipId        : string
	#isOpen           = false
	#openedByPointer  = false
	#openedByTouch    = false
	#pointerX         = 0
	#pointerY         = 0
	#hoveredTrigger  ?: Element
	#focusedTrigger  ?: Element
	#ariaFocusTarget ?: Element
	#activeTrigger   ?: Element
	#openOverride    ?: BrTooltipShowOptions
	#pointerInsideTip = false
	#openTimer       ?: ReturnType<typeof setTimeout>
	#closeTimer      ?: ReturnType<typeof setTimeout>
	#linkedAria      ?: _LinkedAria
	#unsubOverlayOpen?: () => void

	/** Creates a tooltip fragment wrapping trigger `children` with `options`. */
	constructor(
		options: BrTooltipOptions,
		children?: OptionalComponentChildren
	) {
		super({
			ref: options.ref,
			effect: options.effect,
			onCreate: options.onCreate,
			onRemove: options.onRemove,
			label: options.label?.trim() || 'br:tooltip',
		}, children)
		this.#options = options
		this.#tooltipId = `br-tooltip-${++_tooltipIdCounter}`
		this.#triggerHandlers = {
			onPointerEnter: (ev, el) => this.#onTriggerPointerEnter(ev, el),
			onPointerMove : (ev, el) => this.#onTriggerPointerMove(ev, el),
			onPointerLeave: (ev, el) => this.#onTriggerPointerLeave(ev, el),
			onTouchStart  : (ev, el) => this.#onTriggerTouchStart(ev, el),
			onFocusIn     : (ev, el) => this.#onTriggerFocusIn(ev, el),
			onFocusOut    : (ev, el) => this.#onTriggerFocusOut(ev, el),
			onPress       : () => this.#onTriggerPress(),
		}
		super.onCreate(() => this.#onTooltipCreate())
		super.onRemove(() => this.#onTooltipRemove())
	}

	/** Whether the tooltip popover is currently open. */
	public get isOpen(): boolean {
		return this.#isOpen
	}

	/** Lazily created internal `BrPopover` instance once opened, or `undefined` while idle. */
	public get popover(): BrPopover | undefined {
		return this.#popover
	}

	/** Opens the tooltip immediately, optionally overriding `anchor` or `pointer`. */
	public show(options?: BrTooltipShowOptions): void {
		if (!this.#mounted || this.#isDisabled() || !this.#hasContent()) {
			return
		}

		this.#clearTimers()
		this.#openedByTouch = false
		this.#openOverride = options
		if (options?.pointer) {
			this.#openedByPointer = true
			this.#pointerX = options.pointer.x
			this.#pointerY = options.pointer.y
			this.#activeTrigger = _resolveAnchorElement(options.anchor) ?? this.#firstTrigger()
		}
		else if (options?.anchor) {
			this.#openedByPointer = false
			this.#activeTrigger = _resolveAnchorElement(options.anchor)
		}
		else if (this.#hoveredTrigger) {
			this.#openedByPointer = true
			this.#activeTrigger = this.#hoveredTrigger
		}
		else {
			this.#openedByPointer = false
			this.#activeTrigger = this.#focusedTrigger ?? this.#firstTrigger()
		}

		this.#openNow()
	}

	/** Closes the tooltip immediately and restores any linked trigger ARIA attributes. */
	public hide(): void {
		this.#clearTimers()
		this.#hideNow()
	}

	/** Recomputes tooltip placement while open. */
	public reposition(): void {
		if (!this.#isOpen || !this.#popover) {
			return
		}

		this.#popover.reposition()
	}

	protected override onChildrenUpdate(nodes: Node[]): void {
		this.#lastNodes = nodes
		if (this.#mounted) {
			this.#syncTriggers()
		}
	}

	#onTooltipCreate(): void {
		this.#capturedDefaults = currentDefaultsMap()
		this.#resolvedOptions = _tooltipDefault.resolve(this.#options)
		this.#mounted = true

		const opt = this.#resolvedOptions ?? this.#options
		if (opt.disabled instanceof State) {
			this.#subscribers.push(opt.disabled.subscribe((disabled) => {
				if (disabled) {
					this.hide()
				}
			}))
		}

		if (opt.content instanceof State) {
			this.#subscribers.push(opt.content.subscribe(() => this.#onContentChanged()))
		}

		const layoutStates = [
			opt.target,
			opt.position,
			opt.gap,
			opt.padding,
			opt.margin,
			opt.interactive,
			opt.ariaMode,
		]
		for (const prop of layoutStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#syncPopoverAttributes()
					if (this.#isOpen) {
						this.#syncAriaLink()
						void this.#popover?.open(this.#buildOpenOptions())
					}
				}))
			}
		}

		if (opt.open instanceof State) {
			this.#subscribers.push(opt.open.subscribe((nextOpen) => {
				const want = Boolean(nextOpen)
				if (want && !this.#isOpen) {
					this.show()
				}
				else if (!want && this.#isOpen) {
					this.hide()
				}
			}))
		}

		this.#syncTriggers()

		const initialOpen = _readOption(opt.open) ?? false
		if (initialOpen) {
			this.show()
		}
	}

	#onTooltipRemove(): void {
		this.#mounted = false
		if (_touchHold?.tooltip === this) {
			_cancelTouchHold()
		}

		if (_touchSuppression?.tooltip === this) {
			_clearTouchSuppression()
		}

		this.#clearTimers()
		this.#hideNow()

		for (const el of this.#triggers) {
			_unregisterTrigger(el, this.#triggerHandlers)
		}
		this.#triggers.clear()

		const popover = this.#popover
		this.#popover = undefined
		this.#popoverMode = undefined
		this.#popoverRef = undefined
		popover?.remove()

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		this.#lastNodes = []
		this.#capturedDefaults = undefined
		this.#resolvedOptions = undefined
		this.#hoveredTrigger = undefined
		this.#focusedTrigger = undefined
		this.#ariaFocusTarget = undefined
		this.#activeTrigger = undefined
		this.#openOverride = undefined
		this.#pointerInsideTip = false
	}

	#syncTriggers(): void {
		const nextTriggers = new Set<Element>()
		for (const node of this.#lastNodes) {
			if (node instanceof Element) {
				nextTriggers.add(node)
			}
		}

		for (const el of this.#triggers) {
			if (!nextTriggers.has(el)) {
				_unregisterTrigger(el, this.#triggerHandlers)
				this.#triggers.delete(el)
				if (_touchHold?.el === el) {
					_cancelTouchHold()
				}
				if (_touchSuppression?.el === el) {
					_clearTouchSuppression()
				}
				if (this.#hoveredTrigger === el) {
					this.#hoveredTrigger = undefined
				}
				if (this.#focusedTrigger === el) {
					this.#focusedTrigger = undefined
					this.#ariaFocusTarget = undefined
				}
				if (this.#activeTrigger === el) {
					this.hide()
					this.#activeTrigger = undefined
				}
			}
		}

		for (const el of nextTriggers) {
			if (!this.#triggers.has(el)) {
				this.#triggers.add(el)
				_registerTrigger(el, this.#triggerHandlers)
			}
		}
	}

	#onTriggerPointerEnter(ev: PointerEvent, el: Element): void {
		if (Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY)) {
			this.#pointerX = ev.clientX
			this.#pointerY = ev.clientY
		}

		this.#hoveredTrigger = el
		this.#clearCloseTimer()
		this.#schedulePointerOpen(el)
	}

	#onTriggerPointerMove(ev: PointerEvent, _el: Element): void {
		if (Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY)) {
			this.#pointerX = ev.clientX
			this.#pointerY = ev.clientY
		}

		if (
			this.#isOpen
			&& this.#openedByPointer
			&& this.#isFollowPointer()
			&& this.#readTarget() === BrTooltip.Target.Pointer
		) {
			void this.#popover?.open(this.#buildOpenOptions())
		}
	}

	#onTriggerPointerLeave(_ev: PointerEvent, el: Element): void {
		if (this.#hoveredTrigger === el) {
			this.#hoveredTrigger = undefined
		}

		this.#clearOpenTimer()
		if (this.#focusedTrigger === el) {
			return
		}

		this.#scheduleClose()
	}

	#onTriggerTouchStart(ev: PointerEvent, el: Element): boolean {
		if (!this.#mounted || this.#isDisabled() || !this.#hasContent()) {
			return false
		}

		if (this.#isOpen && this.#activeTrigger === el) {
			return false
		}

		this.#clearTimers()
		const delay = this.#readTouchOpenDelay()
		const hold: _TouchHoldState = {
			tooltip  : this,
			el,
			pointerId: ev.pointerId,
			startX   : ev.clientX,
			startY   : ev.clientY,
			triggered: false,
			timer    : undefined,
			onRelease: () => this.#onTouchHoldRelease(),
		}
		hold.timer = setTimeout(() => {
			hold.timer = undefined
			if (_touchHold !== hold || !this.#mounted || this.#isDisabled() || !this.#hasContent()) {
				return
			}

			hold.triggered = true
			_armTouchSuppression(this, el)
			this.#openedByPointer = false
			this.#openedByTouch = true
			this.#activeTrigger = el
			this.#openOverride = undefined
			this.#openNow()
		}, delay)

		_touchHold = hold
		_syncTouchListeners()
		_syncPointerMoveListener()
		return true
	}

	#onTouchHoldRelease(): void {
		if (!this.#isOpen || !this.#openedByTouch || this.#isInteractive()) {
			return
		}

		this.#scheduleClose(this.#readTouchCloseDelay())
	}

	#onDocumentPointerDownWhileTouchOpen(ev: Event, triggers: Element[]): void {
		if (!this.#isOpen || !this.#openedByTouch) {
			return
		}

		if (this.#isInteractive() && this.#popoverRef && _eventHitsElement(ev, this.#popoverRef)) {
			return
		}

		if (
			!this.#shouldCloseOnClick()
			&& this.#activeTrigger
			&& triggers.includes(this.#activeTrigger)
		) {
			return
		}

		this.hide()
	}

	#onTriggerFocusIn(ev: FocusEvent, el: Element): void {
		const focusTarget = ev.target instanceof Element ? ev.target : el
		if (!_isFocusVisible(focusTarget)) {
			return
		}

		this.#focusedTrigger = el
		this.#ariaFocusTarget = focusTarget
		this.#clearTimers()
		if (this.#isDisabled() || !this.#hasContent()) {
			return
		}

		this.#openedByPointer = false
		this.#openedByTouch = false
		this.#activeTrigger = el
		this.#openOverride = undefined
		this.#openNow()
	}

	#onTriggerFocusOut(ev: FocusEvent, el: Element): void {
		if (ev.relatedTarget && _containsNode(el, ev.relatedTarget)) {
			return
		}

		if (this.#focusedTrigger === el) {
			this.#focusedTrigger = undefined
			this.#ariaFocusTarget = undefined
		}

		if (this.#hoveredTrigger === el) {
			return
		}

		if (this.#isInteractive() && this.#pointerInsideTip) {
			return
		}

		this.hide()
	}

	#onTriggerPress(): void {
		if (!this.#shouldCloseOnClick()) {
			return
		}

		this.hide()
	}

	#schedulePointerOpen(el: Element): void {
		this.#clearOpenTimer()
		if (this.#isDisabled() || !this.#hasContent()) {
			return
		}

		const delay = this.#readOpenDelay()
		const triggerOpen = () => {
			this.#openTimer = undefined
			if (!this.#mounted || this.#hoveredTrigger !== el || this.#isDisabled()) {
				return
			}

			if (!this.#hasContent()) {
				return
			}

			this.#openedByPointer = true
			this.#openedByTouch = false
			this.#activeTrigger = el
			this.#openOverride = undefined
			this.#openNow()
		}

		if (delay === 0) {
			triggerOpen()
			return
		}

		this.#openTimer = setTimeout(triggerOpen, delay)
	}

	#scheduleClose(delayOverride?: number): void {
		this.#clearCloseTimer()
		if (!this.#isOpen) {
			return
		}

		const delay = delayOverride ?? this.#readCloseDelay()
		if (delay === 0) {
			if (!this.#pointerInsideTip) {
				this.#hideNow()
			}
			return
		}

		this.#closeTimer = setTimeout(() => {
			this.#closeTimer = undefined
			if (this.#hoveredTrigger || this.#focusedTrigger) {
				return
			}

			if (this.#isInteractive() && this.#pointerInsideTip) {
				return
			}

			this.#hideNow()
		}, delay)
	}

	#openNow(): void {
		if (!this.#mounted || this.#isDisabled() || !this.#hasContent()) {
			return
		}

		if (_activeTooltip && _activeTooltip !== this) {
			_activeTooltip.hide()
		}

		const popover = this.#ensurePopover()
		const nextMode = this.#resolvePopoverMode()
		if (!popover.isOpen && this.#popoverMode && this.#popoverMode.value !== nextMode) {
			this.#popoverMode.set(nextMode)
		}

		const openOptions = this.#buildOpenOptions(this.#openOverride)

		this.#isOpen = true
		_activeTooltip = this
		_activeTouchDismiss = this.#openedByTouch
			? (ev, triggers) => this.#onDocumentPointerDownWhileTouchOpen(ev, triggers)
			: undefined
		_syncEscapeListener()
		this.#unsubOverlayOpen?.()
		this.#unsubOverlayOpen = onBeforeOverlayOpen(() => {
			if (this.#isOpen) {
				this.hide()
			}
		})

		this.#syncPopoverAttributes()
		this.#syncAriaLink()
		this.#syncExternalOpenState(true)

		void withoutDefaults(() => popover.open(openOptions))
		this.#syncPopoverAttributes()
		this.#syncAriaLink()
	}

	#hideNow(): void {
		const wasOpen = this.#isOpen
		this.#isOpen = false
		this.#openedByTouch = false
		this.#pointerInsideTip = false
		this.#openOverride = undefined

		this.#unsubOverlayOpen?.()
		this.#unsubOverlayOpen = undefined

		if (_activeTooltip === this) {
			_activeTooltip = undefined
			_activeTouchDismiss = undefined
			_syncEscapeListener()
		}

		this.#clearAriaLink()

		if (wasOpen && this.#popover?.isOpen) {
			this.#popover.close()
		}

		if (wasOpen) {
			this.#syncExternalOpenState(false)
		}
	}

	#ensurePopover(): BrPopover {
		if (this.#popover) {
			return this.#popover
		}

		const opt = this.#resolvedOptions ?? this.#options
		const partTooltip = opt.parts?.tooltip
		const capturedDefaults = this.#capturedDefaults ?? currentDefaultsMap()
		const contentFragment = new _TooltipContentFragment(
			_normalizeContent(opt.content),
			capturedDefaults,
			() => this.#onContentChanged()
		)

		const userOnCreate = partTooltip?.onCreate
		const userOnRemove = partTooltip?.onRemove
		const userEvents = partTooltip?.events
		let cleanupToggle: (() => void) | undefined

		const popoverMode = new State<BrPopoverMode>(this.#resolvePopoverMode())
		this.#popoverMode = popoverMode

		const popover = withoutDefaults(() => new BrPopover({
			id: partTooltip?.id ?? this.#tooltipId,
			className: partTooltip?.className,
			attributes: partTooltip?.attributes,
			style: mergeStyleOptions(opt.style, partTooltip?.style),
			effect: partTooltip?.effect,
			mode: popoverMode,
			role: BrPopover.Role.Tooltip,
			events: {
				...userEvents,
				pointerenter: (ev) => {
					userEvents?.pointerenter?.(ev)
					if (ev.pointerType === 'touch' || !this.#isInteractive()) {
						return
					}

					this.#pointerInsideTip = true
					this.#clearCloseTimer()
				},
				pointerleave: (ev) => {
					userEvents?.pointerleave?.(ev)
					if (ev.pointerType === 'touch') {
						return
					}

					this.#pointerInsideTip = false
					if (this.#hoveredTrigger || this.#focusedTrigger || this.#openedByTouch) {
						return
					}

					this.#scheduleClose()
				},
			},
			onCreate: (ref) => {
				this.#popoverRef = ref
				ref.classList.add(BrTooltip.Classes.Tooltip)
				userOnCreate?.(ref)
				this.#syncPopoverAttributes()

				const onToggle = (ev: Event) => {
					if ((ev as ToggleEvent).newState !== 'closed') {
						return
					}

					if (this.#isOpen) {
						this.#isOpen = false
						this.#openedByTouch = false
						this.#pointerInsideTip = false
						this.#openOverride = undefined
						this.#unsubOverlayOpen?.()
		this.#unsubOverlayOpen = undefined

		if (_activeTooltip === this) {
							_activeTooltip = undefined
							_activeTouchDismiss = undefined
							_syncEscapeListener()
						}

						this.#clearAriaLink()
						this.#syncExternalOpenState(false)
					}
				}
				ref.addEventListener('toggle', onToggle)
				cleanupToggle = () => ref.removeEventListener('toggle', onToggle)
			},
			onRemove: (ref) => {
				cleanupToggle?.()
				cleanupToggle = undefined
				this.#popoverRef = undefined
				userOnRemove?.(ref)
			},
		}, contentFragment ? [contentFragment] : undefined))

		const container = _readOption(opt.container)
			?? this.endMarker?.parentNode
			?? findConfigContainer(this.#activeTrigger ?? this.#firstTrigger())
			?? resolveConfigContainer(undefined, this.startMarker)
		if (container) {
			container.append(...withoutDefaults(() => popover.nodes()))
		}

		this.#popover = popover
		return popover
	}

	#buildOpenOptions(override?: BrTooltipShowOptions): BrPopoverOpenOptions {
		const opt = this.#resolvedOptions ?? this.#options
		const usingPointer = this.#isUsingPointer(override)
		const openOptions: BrPopoverOpenOptions = {
			position: this.#readPosition(),
			gap: this.#readGap(usingPointer),
		}

		if (usingPointer) {
			openOptions.pointer = override?.pointer ?? { x: this.#pointerX, y: this.#pointerY }
		}
		else {
			const anchor = _resolveAnchorElement(override?.anchor)
				?? this.#activeTrigger
				?? this.#firstTrigger()
			if (anchor) {
				openOptions.anchor = anchor
			}
		}

		const padding = _readOptionalNumber(opt.padding)
		if (padding !== undefined) {
			openOptions.padding = padding
		}

		const margin = _readOptionalNumber(opt.margin)
		if (margin !== undefined) {
			openOptions.margin = margin
		}

		return openOptions
	}

	#onContentChanged(): void {
		if (!this.#mounted) {
			return
		}

		if (!this.#hasContent()) {
			this.hide()
			return
		}

		if (this.#isOpen) {
			this.#syncPopoverAttributes()
			void this.#popover?.open(this.#buildOpenOptions(this.#openOverride))
		}
	}

	#syncPopoverAttributes(): void {
		const ref = this.#popoverRef
		if (!ref) {
			return
		}

		if (this.#isRich()) {
			ref.setAttribute(BrTooltip.Attributes.Rich, '')
		}
		else {
			ref.removeAttribute(BrTooltip.Attributes.Rich)
		}

		if (this.#isInteractive()) {
			ref.setAttribute(BrTooltip.Attributes.Interactive, '')
		}
		else {
			ref.removeAttribute(BrTooltip.Attributes.Interactive)
		}

		const targetMode = this.#isUsingPointer(this.#openOverride)
			? BrTooltip.Target.Pointer
			: BrTooltip.Target.Anchor
		ref.setAttribute(BrTooltip.Attributes.Target, targetMode)
	}

	#syncAriaLink(): void {
		this.#clearAriaLink()
		if (!this.#isOpen) {
			return
		}

		const ariaMode = this.#readAriaMode()
		if (ariaMode === BrTooltip.AriaMode.None) {
			return
		}

		const target = this.#ariaFocusTarget ?? this.#activeTrigger ?? this.#firstTrigger()
		if (!target) {
			return
		}

		const id = this.#popoverRef?.getAttribute('id') || this.#tooltipId
		const attr = ariaMode === BrTooltip.AriaMode.LabelledBy
			? 'aria-labelledby'
			: 'aria-describedby'
		_addAriaToken(target, attr, id)
		this.#linkedAria = { el: target, attr, id }
	}

	#clearAriaLink(): void {
		const linked = this.#linkedAria
		if (!linked) {
			return
		}

		this.#linkedAria = undefined
		_removeAriaToken(linked.el, linked.attr, linked.id)
	}

	#syncExternalOpenState(nextOpen: boolean): void {
		const openState = this.#options.open
		if (openState instanceof State && openState.value !== nextOpen) {
			openState.set(nextOpen)
		}
	}

	#clearOpenTimer(): void {
		if (this.#openTimer !== undefined) {
			clearTimeout(this.#openTimer)
			this.#openTimer = undefined
		}

		if (_touchHold?.tooltip === this && !_touchHold.triggered) {
			_cancelTouchHold()
		}
	}

	#clearCloseTimer(): void {
		if (this.#closeTimer !== undefined) {
			clearTimeout(this.#closeTimer)
			this.#closeTimer = undefined
		}
	}

	#clearTimers(): void {
		this.#clearOpenTimer()
		this.#clearCloseTimer()
	}

	#firstTrigger(): Element | undefined {
		return this.#triggers.values().next().value
	}

	#isDisabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt.disabled))
	}

	#hasContent(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _hasContentValue(opt.content)
	}

	#isRich(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _isRichValue(opt.content)
	}

	#readTarget(): BrTooltipTarget {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt.target)
		return isValidEnumValue(raw, BrTooltip.Target)
			? raw
			: BrTooltip.Target.Pointer
	}

	#isUsingPointer(override?: BrTooltipShowOptions): boolean {
		if (override?.pointer) {
			return true
		}

		if (override?.anchor) {
			return false
		}

		return this.#openedByPointer && this.#readTarget() === BrTooltip.Target.Pointer
	}

	#readPosition(): BrTooltipPosition {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt.position)
		return isValidEnumValue(raw, BrPopover.Position)
			? raw
			: DEFAULT_POSITION
	}

	#readGap(usingPointer: boolean): number {
		const opt = this.#resolvedOptions ?? this.#options
		const fallback = usingPointer ? DEFAULT_POINTER_GAP : DEFAULT_ANCHOR_GAP
		return _readDelay(opt.gap, fallback)
	}

	#readOpenDelay(): number {
		const opt = this.#resolvedOptions ?? this.#options
		return _readDelay(opt.openDelay, DEFAULT_OPEN_DELAY_MS)
	}

	#readTouchOpenDelay(): number {
		return Math.max(DEFAULT_TOUCH_OPEN_DELAY_MS, this.#readOpenDelay())
	}

	#resolvePopoverMode(): BrPopoverMode {
		// Use manual mode on touch so browser pointerup light-dismiss does not close on release
		return !this.#openedByTouch && _supportsPopoverHint()
			? BrPopover.Mode.Hint
			: BrPopover.Mode.Manual
	}

	#readCloseDelay(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const fallback = this.#isInteractive()
			? DEFAULT_INTERACTIVE_CLOSE_DELAY_MS
			: DEFAULT_CLOSE_DELAY_MS
		return _readDelay(opt.closeDelay, fallback)
	}

	#readTouchCloseDelay(): number {
		return Math.max(DEFAULT_TOUCH_CLOSE_DELAY_MS, this.#readCloseDelay())
	}

	#isFollowPointer(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt.followPointer))
	}

	#isInteractive(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt.interactive))
	}

	#shouldCloseOnClick(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt.closeOnClick) ?? true
	}

	#readAriaMode(): BrTooltipAriaMode {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt.ariaMode)
		return isValidEnumValue(raw, BrTooltip.AriaMode)
			? raw
			: BrTooltip.AriaMode.DescribedBy
	}

	/** Scoped default provider propagating `BrTooltipDefaultOptions` to descendant tooltips. */
	static Default: BrDefaultProvider<BrTooltipDefaultOptions> = _tooltipDefault.Default

	/** CSS class names applied to the tooltip popover surface. */
	static Classes: {
		readonly Popover: typeof BrPopover.Classes.Popover
		readonly Tooltip: 'br:tooltip'
	} = {
		Popover: BrPopover.Classes.Popover,
		Tooltip: 'br:tooltip',
	} as const

	/** Custom `br:*` attributes written onto the tooltip element. */
	static Attributes = {
		Interactive: 'br:interactive',
		Rich       : 'br:rich',
		Target     : 'br:target',
	} as const

	/** Positioning target modes for pointer-triggered tooltips. */
	static Target = {
		Pointer: 'pointer',
		Anchor : 'anchor',
	} as const

	/** WAI-ARIA trigger-linking modes. */
	static AriaMode = {
		DescribedBy: 'describedby',
		LabelledBy : 'labelledby',
		None       : 'none',
	} as const

	/** Re-exported `BrPopover.Position` placement presets. */
	static Position: typeof BrPopover.Position = BrPopover.Position
}
