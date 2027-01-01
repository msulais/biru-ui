import type { OptionalStateData } from "../../utils/state.ts"
import type { DefaultsMap } from "../component/component.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import {
	BrComponent,
	currentDefaultsMap,
	withDefaultsMap,
} from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import {
	afterAnimations,
	clearRange,
	mountOverlayInConfig,
	notifyBeforeOverlayOpen,
	syncRange,
	type OptionalComponentChildren,
} from "../_utils.ts"
import './popover.css.ts'

/** Native Popover API mode from `BrPopover.Mode`. */
export type BrPopoverMode = (typeof BrPopover.Mode)[keyof typeof BrPopover.Mode]

/** WAI-ARIA role value from `BrPopover.Role` or a custom role string. */
export type BrPopoverRole = (typeof BrPopover.Role)[keyof typeof BrPopover.Role] | (string & {})

type _Rect = {
	left  : number
	right : number
	top   : number
	bottom: number
	width : number
	height: number
}

type _Size = {
	width : number
	height: number
}

type _PositionOptions = {
	position: BrPopoverPosition
	gap     : number
	padding : number
	margin  : number
}

/** Anchor target accepted by `BrPopover` positioning options. */
export type BrPopoverAnchor = Element | BrComponent<any>

/** Viewport coordinate pair (in px) used when positioning without an anchor element. */
export type BrPopoverPoint = {
	x: number
	y: number
}

/** Placement preset name from `BrPopover.Position`. */
export type BrPopoverPosition = (typeof BrPopover.Position)[keyof typeof BrPopover.Position]

/**
 * Options for `popover.open()`, extending native `ShowPopoverOptions`
 * with anchor, pointer, and placement overrides.
 */
export type BrPopoverOpenOptions = ShowPopoverOptions & {
	anchor          ?: BrPopoverAnchor
	pointer         ?: BrPopoverPoint
	position        ?: BrPopoverPosition
	gap             ?: number
	padding         ?: number
	margin          ?: number
	matchAnchorWidth?: boolean
}

/**
 * Options for `popover.toggle()`, combining `TogglePopoverOptions`
 * and placement overrides.
 */
export type BrPopoverToggleOptions = TogglePopoverOptions & BrPopoverOpenOptions

/**
 * Configuration options for `BrPopover`, supporting the native Popover API
 * `mode`, reactive `open` state, child content, placement options, and ARIA attributes.
 */
export type BrPopoverOptions = BrElementOptions<'div'> & {
	mode            ?: OptionalStateData<BrPopoverMode>
	open            ?: OptionalStateData<boolean>
	role            ?: OptionalStateData<BrPopoverRole>
	ariaLabel       ?: OptionalStateData<string>
	ariaLabelledBy  ?: OptionalStateData<string>
	ariaDescribedBy ?: OptionalStateData<string>
	anchor          ?: OptionalStateData<BrPopoverAnchor>
	pointer         ?: OptionalStateData<BrPopoverPoint>
	position        ?: OptionalStateData<BrPopoverPosition>
	gap             ?: OptionalStateData<number>
	padding         ?: OptionalStateData<number>
	margin          ?: OptionalStateData<number>
	matchAnchorWidth?: OptionalStateData<boolean>
}

/** Scoped default options inherited by descendant `BrPopover` instances via `BrPopover.Default`. */
export type BrPopoverDefaultOptions = Pick<
	BrPopoverOptions,
	'style' | 'mode' | 'role' | 'position' | 'gap' | 'padding' | 'margin' | 'matchAnchorWidth'
>

const _popoverDefault: BrDefaultScope<BrPopoverDefaultOptions> = createDefaultScope(
	'br:popover:default'
)

const DEFAULT_POPOVER_GAP = 8
const DEFAULT_POPOVER_PADDING = 0
const DEFAULT_POPOVER_MARGIN = 8
const DEFAULT_POPOVER_POSITION = 'center-bottom' as const
const DEFAULT_POPOVER_SCALE = 0.96
const MIN_POPOVER_SCALE = 0.92
const POPOVER_SCALE_TRAVEL = 16
const POPOVER_SIZE_EPSILON = 1
const POPOVER_READY_ATTR = 'br:ready'
const MAX_UNREADY_RETRIES = 2

let _pointerX = 0
let _pointerY = 0
let _pointerTrackingInitialized = false
let _viewportListenersActive = false
let _repositionFrameId: number | undefined

const _openedPopovers = new Map<BrPopover, (target: EventTarget) => boolean>()
const _pendingReposition = new Set<BrPopover>()

function _onPointerEvent(ev: PointerEvent): void {
	if (Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY)) {
		_pointerX = ev.clientX
		_pointerY = ev.clientY
	}
}

function _ensurePointerTracking(): void {
	if (_pointerTrackingInitialized) {
		return
	}

	if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
		return
	}

	const options = { capture: true, passive: true }
	document.addEventListener('pointermove', _onPointerEvent as EventListener, options)
	document.addEventListener('pointerdown', _onPointerEvent as EventListener, options)
	_pointerTrackingInitialized = true
}

function _flushReposition(): void {
	_repositionFrameId = undefined
	const items = [..._pendingReposition]
	_pendingReposition.clear()
	for (const popover of items) {
		popover.reposition()
	}
}

function _scheduleReposition(popover: BrPopover): void {
	_pendingReposition.add(popover)
	if (typeof requestAnimationFrame !== 'function') {
		_flushReposition()
		return
	}

	if (_repositionFrameId === undefined) {
		_repositionFrameId = requestAnimationFrame(_flushReposition)
	}
}

function _onWindowResize(): void {
	for (const popover of _openedPopovers.keys()) {
		_scheduleReposition(popover)
	}
}

function _onWindowScroll(ev: Event): void {
	const target = ev.target
	for (const [popover, shouldIgnoreTarget] of _openedPopovers) {
		if (target && shouldIgnoreTarget(target)) {
			continue
		}

		_scheduleReposition(popover)
	}
}

function _attachViewportListeners(): void {
	if (_viewportListenersActive || typeof window === 'undefined') {
		return
	}

	if (typeof window.addEventListener !== 'function') {
		return
	}

	window.addEventListener('resize', _onWindowResize, { passive: true })
	window.addEventListener('scroll', _onWindowScroll, { capture: true, passive: true })
	_viewportListenersActive = true
}

function _detachViewportListeners(): void {
	if (!_viewportListenersActive || typeof window === 'undefined') {
		return
	}

	if (typeof window.removeEventListener === 'function') {
		window.removeEventListener('resize', _onWindowResize)
		window.removeEventListener('scroll', _onWindowScroll, true)
	}

	if (_repositionFrameId !== undefined && typeof cancelAnimationFrame === 'function') {
		cancelAnimationFrame(_repositionFrameId)
	}

	_repositionFrameId = undefined
	_pendingReposition.clear()
	_viewportListenersActive = false
}

function _measureRect(el: Element): _Rect {
	const rect = el.getBoundingClientRect()
	const width = rect.width ?? (rect.right - rect.left)
	const height = rect.height ?? (rect.bottom - rect.top)
	return {
		left: rect.left,
		right: rect.right,
		top: rect.top,
		bottom: rect.bottom,
		width,
		height,
	}
}

function _measurePopover(el: HTMLElement): _Size {
	const rect = el.getBoundingClientRect()
	// Prefer layout dimensions so transform animations like scale(0.96) do not skew alignment
	const width = el.offsetWidth || (rect.width ?? (rect.right - rect.left))
	const height = el.offsetHeight || (rect.height ?? (rect.bottom - rect.top))
	return { width, height }
}

function _getViewportSize(): _Size {
	const docWidth = typeof document !== 'undefined'
		? document.documentElement?.clientWidth
		: undefined
	const docHeight = typeof document !== 'undefined'
		? document.documentElement?.clientHeight
		: undefined
	const winWidth = typeof window !== 'undefined' ? window.innerWidth : undefined
	const winHeight = typeof window !== 'undefined' ? window.innerHeight : undefined
	return {
		width: docWidth || winWidth || 0,
		height: docHeight || winHeight || 0,
	}
}

function _resolveAnchor(anchor?: BrPopoverAnchor): Element | undefined {
	if (!anchor) {
		return undefined
	}

	const el = anchor instanceof BrComponent ? anchor.element() : anchor
	return el instanceof Element ? el : undefined
}

function _toNativeSource(el?: Element): HTMLElement | undefined {
	if (!el) {
		return undefined
	}

	if (typeof HTMLElement !== 'undefined') {
		return el instanceof HTMLElement ? el : undefined
	}

	return el as HTMLElement
}

function _isPopoverOpen(el: HTMLDivElement): boolean {
	if (typeof el.matches !== 'function') {
		return false
	}

	try {
		return el.matches(':popover-open')
	}
	catch {
		return false
	}
}

function _normalizeNumber(value: unknown, fallback: number): number {
	if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
		return fallback
	}

	return value
}

function _isHorizontalPosition(position: BrPopoverPosition): boolean {
	switch (position) {
	case BrPopover.Position.LeftTop:
	case BrPopover.Position.LeftCenterToBottom:
	case BrPopover.Position.LeftCenter:
	case BrPopover.Position.LeftCenterToTop:
	case BrPopover.Position.LeftBottom:
	case BrPopover.Position.RightTop:
	case BrPopover.Position.RightCenterToBottom:
	case BrPopover.Position.RightCenter:
	case BrPopover.Position.RightCenterToTop:
	case BrPopover.Position.RightBottom:
		return true
	default:
		return false
	}
}

function _matchesAnchorWidthPosition(position: BrPopoverPosition): boolean {
	switch (position) {
	case BrPopover.Position.CenterTopToRight:
	case BrPopover.Position.CenterTop:
	case BrPopover.Position.CenterTopToLeft:
	case BrPopover.Position.CenterCenterLeftTop:
	case BrPopover.Position.CenterCenterLeft:
	case BrPopover.Position.CenterCenterLeftBottom:
	case BrPopover.Position.CenterCenterTop:
	case BrPopover.Position.CenterCenter:
	case BrPopover.Position.CenterCenterBottom:
	case BrPopover.Position.CenterCenterRightTop:
	case BrPopover.Position.CenterCenterRight:
	case BrPopover.Position.CenterCenterRightBottom:
	case BrPopover.Position.CenterBottomToRight:
	case BrPopover.Position.CenterBottom:
	case BrPopover.Position.CenterBottomToLeft:
		return true
	default:
		return false
	}
}

function _calculatePosition(
	popoverSize: _Size,
	viewport: _Size,
	anchorRect?: _Rect,
	pointer?: BrPopoverPoint,
	options?: Partial<_PositionOptions>
): [x: number, y: number] {
	let {
		position = BrPopover.Position.CenterBottom,
		gap = DEFAULT_POPOVER_GAP,
		padding = DEFAULT_POPOVER_PADDING,
		margin = DEFAULT_POPOVER_MARGIN,
	} = options ?? {}

	if (!anchorRect && !pointer) {
		return [margin, margin]
	}

	const screenWidth = viewport.width
	const screenHeight = viewport.height
	const targetRect: _Rect = pointer
		? {
			left: pointer.x,
			right: pointer.x,
			top: pointer.y,
			bottom: pointer.y,
			width: 0,
			height: 0,
		}
		: anchorRect!
	const midOffsetScreenTop = screenHeight / 2
	const midOffsetScreenLeft = screenWidth / 2
	const midOffsetElementTop = targetRect.top + (targetRect.height / 2)
	const midOffsetElementLeft = targetRect.left + (targetRect.width / 2)
	const maxWidth = Math.max(0, screenWidth - margin * 2)
	const maxHeight = Math.max(0, screenHeight - margin * 2)
	const edgeOffsetTop = margin
	const edgePositionLeft = margin
	const edgePositionBottom = screenHeight - margin
	const edgePositionRight = screenWidth - margin
	const popoverWidth = Math.min(popoverSize.width, maxWidth)
	const popoverHeight = Math.min(popoverSize.height, maxHeight)
	let top = 0
	let left = 0
	const right = () => left + popoverWidth
	const bottom = () => top + popoverHeight

	if (!isValidEnumValue(position, BrPopover.Position)) {
		position = BrPopover.Position.CenterBottom
	}

	switch (position) {
	case BrPopover.Position.LeftTop:
	case BrPopover.Position.LeftCenterToBottom:
	case BrPopover.Position.LeftCenter:
	case BrPopover.Position.LeftCenterToTop:
	case BrPopover.Position.LeftBottom:
		left = targetRect.left - popoverWidth - gap
		if (left < edgePositionLeft) {
			left = midOffsetElementLeft < midOffsetScreenLeft
				? targetRect.right + gap
				: edgePositionLeft
		}
		break
	case BrPopover.Position.CenterTopToRight:
	case BrPopover.Position.CenterCenterLeftTop:
	case BrPopover.Position.CenterCenterLeft:
	case BrPopover.Position.CenterCenterLeftBottom:
	case BrPopover.Position.CenterBottomToRight:
		left = targetRect.left - padding
		if (right() > edgePositionRight) {
			left = midOffsetElementLeft > midOffsetScreenLeft
				? targetRect.right - popoverWidth + padding
				: edgePositionRight - popoverWidth
		}
		break
	case BrPopover.Position.CenterTop:
	case BrPopover.Position.CenterCenterTop:
	case BrPopover.Position.CenterCenter:
	case BrPopover.Position.CenterCenterBottom:
	case BrPopover.Position.CenterBottom:
		left = targetRect.left + (targetRect.width / 2) - (popoverWidth / 2)
		break
	case BrPopover.Position.CenterTopToLeft:
	case BrPopover.Position.CenterCenterRightTop:
	case BrPopover.Position.CenterCenterRight:
	case BrPopover.Position.CenterCenterRightBottom:
	case BrPopover.Position.CenterBottomToLeft:
		left = targetRect.right - popoverWidth + padding
		if (left < edgePositionLeft) {
			left = midOffsetElementLeft < midOffsetScreenLeft
				? targetRect.left - padding
				: edgePositionLeft
		}
		break
	case BrPopover.Position.RightTop:
	case BrPopover.Position.RightCenterToBottom:
	case BrPopover.Position.RightCenter:
	case BrPopover.Position.RightCenterToTop:
	case BrPopover.Position.RightBottom:
		left = targetRect.right + gap
		if (right() > edgePositionRight) {
			left = midOffsetElementLeft > midOffsetScreenLeft
				? targetRect.left - popoverWidth - gap
				: edgePositionRight - popoverWidth
		}
		break
	}

	switch (position) {
	case BrPopover.Position.LeftTop:
	case BrPopover.Position.CenterTopToRight:
	case BrPopover.Position.CenterTop:
	case BrPopover.Position.CenterTopToLeft:
	case BrPopover.Position.RightTop:
		top = targetRect.top - popoverHeight - gap
		if (top < edgeOffsetTop) {
			top = midOffsetElementTop < midOffsetScreenTop
				? targetRect.bottom + gap
				: edgeOffsetTop
		}
		break
	case BrPopover.Position.LeftCenterToBottom:
	case BrPopover.Position.CenterCenterLeftTop:
	case BrPopover.Position.CenterCenterTop:
	case BrPopover.Position.CenterCenterRightTop:
	case BrPopover.Position.RightCenterToBottom:
		top = targetRect.top - padding
		if (bottom() > edgePositionBottom) {
			top = midOffsetElementTop > midOffsetScreenTop
				? targetRect.bottom - popoverHeight + padding
				: edgePositionBottom - popoverHeight
		}
		break
	case BrPopover.Position.LeftCenter:
	case BrPopover.Position.CenterCenterLeft:
	case BrPopover.Position.CenterCenter:
	case BrPopover.Position.CenterCenterRight:
	case BrPopover.Position.RightCenter:
		top = targetRect.top + (targetRect.height / 2) - (popoverHeight / 2)
		break
	case BrPopover.Position.LeftCenterToTop:
	case BrPopover.Position.CenterCenterLeftBottom:
	case BrPopover.Position.CenterCenterBottom:
	case BrPopover.Position.CenterCenterRightBottom:
	case BrPopover.Position.RightCenterToTop:
		top = targetRect.bottom - popoverHeight + padding
		if (top < edgeOffsetTop) {
			top = midOffsetElementTop < midOffsetScreenTop
				? targetRect.top - padding
				: edgeOffsetTop
		}
		break
	case BrPopover.Position.LeftBottom:
	case BrPopover.Position.CenterBottomToRight:
	case BrPopover.Position.CenterBottom:
	case BrPopover.Position.CenterBottomToLeft:
	case BrPopover.Position.RightBottom:
		top = targetRect.bottom + gap
		if (bottom() > edgePositionBottom) {
			top = midOffsetElementTop > midOffsetScreenTop
				? targetRect.top - popoverHeight - gap
				: edgePositionBottom - popoverHeight
		}
		break
	}

	if (top < edgeOffsetTop) {
		top = edgeOffsetTop
	}

	if (bottom() > edgePositionBottom) {
		top = edgePositionBottom - popoverHeight
	}

	if (left < edgePositionLeft) {
		left = edgePositionLeft
	}

	if (right() > edgePositionRight) {
		left = edgePositionRight - popoverWidth
	}

	return [left, top]
}

function _calculateTransform(
	popoverSize: _Size,
	viewport: _Size,
	x: number,
	y: number,
	margin: number,
	position: BrPopoverPosition,
	anchorRect?: _Rect,
	pointer?: BrPopoverPoint
): { originX: string, originY: string, scale: string } {
	const maxWidth = Math.max(0, viewport.width - margin * 2)
	const maxHeight = Math.max(0, viewport.height - margin * 2)
	const popoverWidth = Math.min(popoverSize.width, maxWidth)
	const popoverHeight = Math.min(popoverSize.height, maxHeight)
	const maxDim = Math.max(popoverWidth, popoverHeight)
	let scaleValue: number
	if (maxDim <= 0) {
		scaleValue = DEFAULT_POPOVER_SCALE
	}
	else {
		const scaleDelta = Math.min(
			1 - MIN_POPOVER_SCALE,
			POPOVER_SCALE_TRAVEL / maxDim
		)
		if (anchorRect && !pointer) {
			const horizontal = _isHorizontalPosition(position)
			const popoverAxisSize = horizontal ? popoverHeight : popoverWidth
			const anchorAxisSize = horizontal ? anchorRect.height : anchorRect.width
			const diff = popoverAxisSize - anchorAxisSize
			if (Math.abs(diff) <= POPOVER_SIZE_EPSILON) {
				scaleValue = 1
			}
			else if (diff < 0) {
				scaleValue = 1 + scaleDelta
			}
			else {
				scaleValue = 1 - scaleDelta
			}
		}
		else {
			scaleValue = 1 - scaleDelta
		}
	}

	const scale = `${Number(scaleValue.toFixed(4))}`

	if (!anchorRect && !pointer) {
		return { originX: '50%', originY: '50%', scale }
	}

	const targetX = pointer
		? pointer.x
		: anchorRect!.left + (anchorRect!.width / 2)
	const targetY = pointer
		? pointer.y
		: anchorRect!.top + (anchorRect!.height / 2)
	const originX = Math.max(0, Math.min(popoverWidth, targetX - x))
	const originY = Math.max(0, Math.min(popoverHeight, targetY - y))

	return {
		originX: `${originX}px`,
		originY: `${originY}px`,
		scale,
	}
}

class _PopoverSurface extends BrElement<'div'> {
	#onUpdate: () => void

	constructor(
		options: BrPopoverOptions,
		children: OptionalComponentChildren,
		defaultKey: symbol,
		onUpdate: () => void
	) {
		super('div', options, children, defaultKey)
		this.#onUpdate = onUpdate
	}

	protected override onChildrenUpdate(): void {
		this.#onUpdate()
	}
}

/**
 * Lazy, comment-anchored Popover API component (`<div popover>`) supporting
 * element anchoring, pointer-position fallback, customizable placement,
 * instance `open()`, `close()`, and `toggle()` methods, and two-way `open` state.
 * Renders only comment markers while closed and mounts its `<div popover>` subtree
 * on open, inheriting the enclosing `DefaultsMap` and `BrContext` from its tree position.
 */
export class BrPopover extends BrComponent<DocumentFragment> {
	#start            ?: Comment
	#end              ?: Comment
	#capturedDefaults  : DefaultsMap = currentDefaultsMap()
	#hostSubscribers   : (() => void)[] = []
	#surfaceComp      ?: _PopoverSurface
	#ref              ?: HTMLDivElement
	#options           : BrPopoverOptions
	#children          : OptionalComponentChildren
	#defaultKey        : symbol
	#resolvedOptions  ?: BrPopoverOptions
	#subscribers       : (() => void)[] = []
	#isOpen            = false
	#wantOpen          = false
	#openToken         = 0
	#openPromise      ?: Promise<void>
	#resolveOpen      ?: () => void
	#activeOpenOptions?: BrPopoverOpenOptions
	#nativeSource     ?: Element
	#snapshotPointer  ?: BrPopoverPoint
	#programmaticOpen  = false
	#deferHostOpen     = false
	#unreadyRetries    = 0
	#autoUnmountOverlay?: () => void

	/** Creates a lazy popover component with `BrPopoverOptions` and `children`. */
	constructor(
		options: BrPopoverOptions,
		children?: OptionalComponentChildren,
		defaultKey?: symbol
	) {
		super(() => document.createDocumentFragment())
		_ensurePointerTracking()
		this.#options = options
		this.#children = children
		this.#defaultKey = defaultKey ?? _popoverDefault.key
		super.onCreate((ref) => this.#onHostCreate(ref))
		super.onRemove(() => this.#onHostRemove())
	}

	/** Opening `Comment` boundary marker when mounted, or `undefined` when removed. */
	public get startMarker(): Comment | undefined {
		return this.#start
	}

	/** Closing `Comment` boundary marker when mounted, or `undefined` when removed. */
	public get endMarker(): Comment | undefined {
		return this.#end
	}

	/** Active `<div popover>` DOM element while open, or `undefined` when closed. */
	public get popoverElement(): HTMLDivElement | undefined {
		return this.#ref
	}

	/** Captured `DefaultsMap` from the tree position where this popover is mounted. */
	protected get capturedDefaults(): DefaultsMap {
		return this.#capturedDefaults
	}

	/** Resolves scoped defaults for `BrPopover` (overridden by subclasses such as `BrMenu`). */
	protected resolvePopoverOptions(options: BrPopoverOptions): BrPopoverOptions | undefined {
		return _popoverDefault.resolve(options)
	}

	/** Default value for `matchAnchorWidth` when omitted (overridden by subclasses such as `BrMenu`). */
	protected get defaultMatchAnchorWidth(): boolean {
		return false
	}

	/** Lifecycle hook invoked for subclasses when the inner `<div popover>` mounts on open. */
	protected onPopoverCreate(_ref: HTMLDivElement): void {}

	/** Lifecycle hook invoked for subclasses before the inner `<div popover>` tears down. */
	protected onPopoverRemove(): void {}

	/** Invoked after child nodes are rendered into the open popover element. */
	protected onChildrenUpdate(): void {
		if (this.#isOpen) {
			this.reposition()
		}
	}

	/** Whether the popover is currently open in the top layer. */
	public get isOpen(): boolean {
		return this.#isOpen
	}

	/**
	 * Opens the popover via `showPopover()`, mounting its `<div popover>` and children
	 * inside the tree's captured defaults scope, and resolves after exit animations
	 * finish and the popover unmounts.
	 */
	public open(options?: BrPopoverOpenOptions): Promise<void> {
		if (this.#openPromise && (this.#isOpen || this.#wantOpen)) {
			if (options !== undefined) {
				this.#prepareOpen(options)
				if (this.#isOpen) {
					this.reposition()
				}
			}

			return this.#openPromise
		}

		const token = ++this.#openToken
		const prevResolve = this.#resolveOpen
		this.#openPromise = new Promise<void>((resolve) => {
			this.#resolveOpen = resolve
		})
		prevResolve?.()

		this.#wantOpen = true
		this.#prepareOpen(options)
		if (this.#unwrapOption(this.#options.role) !== BrPopover.Role.Tooltip) {
			notifyBeforeOverlayOpen(_resolveAnchor(options?.anchor))
		}

		if (this.#start && this.#end) {
			this.#mountAndShow(token)
		}
		else {
			const anchorEl = _resolveAnchor(options?.anchor)
			let autoUnmount: (() => void) | undefined
			this.#deferHostOpen = true
			try {
				autoUnmount = mountOverlayInConfig(this, this.#capturedDefaults, anchorEl)
			}
			finally {
				this.#deferHostOpen = false
			}

			if (autoUnmount) {
				this.#autoUnmountOverlay = autoUnmount
				if (this.#start && this.#end && this.#wantOpen && !this.#isOpen) {
					this.#mountAndShow(token)
				}
			}
		}

		if (this.#options?.open instanceof State) {
			this.#options.open.set(true)
		}

		return this.#openPromise
	}

	/** Closes the popover via `hidePopover()` and tears down its DOM after exit animations. */
	public close(): void {
		this.#wantOpen = false
		this.#closeActive()
		if (this.#options?.open instanceof State) {
			this.#options.open.set(false)
		}
	}

	/**
	 * Toggles the popover open/closed, returning the resulting open boolean.
	 */
	public toggle(options?: BrPopoverToggleOptions | boolean): boolean {
		const force = typeof options === 'boolean' ? options : options?.force
		const nextOpen = force ?? !this.#isOpen
		const openOptions = typeof options === 'object' ? options : undefined

		if (nextOpen) {
			void this.open(openOptions)
			return true
		}

		this.close()
		return false
	}

	/**
	 * Returns `[startMarker, endMarker]` when closed, or `[startMarker, popoverEl, endMarker]`
	 * when open.
	 */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		return this.#ref
			? [this.#start, this.#ref, this.#end]
			: [this.#start, this.#end]
	}

	/**
	 * Recomputes and applies `--br-popover-x`, `--br-popover-y`, `--br-popover-margin`,
	 * `--br-popover-min-width`, `--br-popover-origin-x`, `--br-popover-origin-y`, and
	 * `--br-popover-scale` while the popover is open and connected.
	 */
	public reposition(): void {
		if (!this.#ref || !this.#isOpen) {
			return
		}

		if (!this.#ref.isConnected) {
			this.#isOpen = false
			this.#wantOpen = false
			this.#clearOpenState()
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const target = this.#resolvePlacementTarget()
		const position = this.#resolvePosition()
		const matchAnchorWidth = this.#resolveMatchAnchorWidth()
		const gap = this.#resolveNumericOption(
			this.#activeOpenOptions?.gap,
			opt?.gap,
			DEFAULT_POPOVER_GAP
		)
		const padding = this.#resolveNumericOption(
			this.#activeOpenOptions?.padding,
			opt?.padding,
			DEFAULT_POPOVER_PADDING
		)
		const margin = this.#resolveNumericOption(
			this.#activeOpenOptions?.margin,
			opt?.margin,
			DEFAULT_POPOVER_MARGIN
		)

		const anchorRect = target.anchor ? _measureRect(target.anchor) : undefined
		const anchorUnready = Boolean(
			anchorRect
			&& anchorRect.width === 0
			&& anchorRect.height === 0
			&& anchorRect.left === 0
			&& anchorRect.top === 0
		)

		if (anchorUnready) {
			this.#scheduleUnreadyReposition()
			return
		}

		if (margin !== DEFAULT_POPOVER_MARGIN) {
			this.#ref.style.setProperty(BrPopover.CSSVars.Margin, `${margin}px`)
		}
		else {
			this.#ref.style.removeProperty(BrPopover.CSSVars.Margin)
		}

		// Apply anchor min-width before measuring so horizontal alignment reflects stretched width
		const shouldMatchWidth = matchAnchorWidth
			&& Boolean(anchorRect && Number.isFinite(anchorRect.width) && anchorRect.width > 0)
			&& _matchesAnchorWidthPosition(position)
		if (shouldMatchWidth) {
			this.#ref.style.setProperty(BrPopover.CSSVars.MinWidth, `${anchorRect!.width}px`)
		}
		else {
			this.#ref.style.removeProperty(BrPopover.CSSVars.MinWidth)
		}

		// Reset to origin before measuring so near-edge text wrapping does not skew width
		this.#ref.style.setProperty(BrPopover.CSSVars.X, '0px')
		this.#ref.style.setProperty(BrPopover.CSSVars.Y, '0px')

		const popoverSize = _measurePopover(this.#ref)
		const viewport = _getViewportSize()
		const popoverUnready = popoverSize.width === 0 && popoverSize.height === 0

		const [x, y] = _calculatePosition(
			popoverSize,
			viewport,
			anchorRect,
			target.pointer,
			{ position, gap, padding, margin }
		)
		const transform = _calculateTransform(
			popoverSize,
			viewport,
			x,
			y,
			margin,
			position,
			anchorRect,
			target.pointer
		)

		this.#ref.style.setProperty(BrPopover.CSSVars.X, `${x}px`)
		this.#ref.style.setProperty(BrPopover.CSSVars.Y, `${y}px`)
		this.#ref.style.setProperty(BrPopover.CSSVars.OriginX, transform.originX)
		this.#ref.style.setProperty(BrPopover.CSSVars.OriginY, transform.originY)
		this.#ref.style.setProperty(BrPopover.CSSVars.Scale, transform.scale)

		if (this.#ref.getAttribute(POPOVER_READY_ATTR) === null) {
			// Commit computed origin and scale while transitions are disabled so
			// the opening animation starts from the exact measured values.
			void this.#ref.offsetWidth
			this.#ref.setAttribute(POPOVER_READY_ATTR, '')
		}

		if (popoverUnready) {
			this.#scheduleUnreadyReposition()
		}
		else {
			this.#unreadyRetries = 0
		}
	}

	#onHostCreate(ref: DocumentFragment): void {
		this.#capturedDefaults = currentDefaultsMap()
		this.#start = document.createComment('br:popover')
		this.#end = document.createComment('/br:popover')
		ref.append(this.#start, this.#end)

		if (this.#options?.open instanceof State) {
			const sb = this.#options.open.subscribe((v) => {
				const next = v ?? false
				if (next === this.#wantOpen && (next ? Boolean(this.#ref) : !this.#ref)) {
					return
				}

				if (next) {
					this.#wantOpen = true
					this.#prepareOpen()
					this.#mountAndShow(++this.#openToken)
				}
				else {
					this.#wantOpen = false
					this.#closeActive()
				}
			})
			this.#hostSubscribers.push(sb)
		}

		const openOpt = this.#options?.open
		const initialOpen = (openOpt instanceof State ? openOpt.value : openOpt) ?? false
		if (!this.#deferHostOpen && (initialOpen || this.#wantOpen)) {
			this.#wantOpen = true
			if (this.#snapshotPointer === undefined) {
				this.#prepareOpen()
			}

			const token = this.#openToken || ++this.#openToken
			this.#mountAndShow(token)
		}
	}

	#onHostRemove(): void {
		const resolveOpen = this.#resolveOpen
		const autoUnmount = this.#autoUnmountOverlay
		this.#openToken += 1
		this.#wantOpen = false
		this.#openPromise = undefined
		this.#resolveOpen = undefined
		this.#autoUnmountOverlay = undefined

		this.#hostSubscribers.forEach(fn => fn())
		this.#hostSubscribers.length = 0

		this.#unmountPopover()
		clearRange(this.#start, this.#end)
		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined

		autoUnmount?.()
		resolveOpen?.()
	}

	#mountAndShow(token: number): void {
		if (!this.#start || !this.#end) {
			return
		}

		if (this.#ref) {
			if (this.#isOpen) {
				this.reposition()
				return
			}

			this.#unmountPopover()
		}

		const ref = withDefaultsMap(this.#capturedDefaults, () => this.#mountPopover(token))
		if (!ref) {
			return
		}

		if (this.#start.parentNode) {
			syncRange(this.#start, this.#end, [ref])
		}

		this.#openRef(token)
	}

	#mountPopover(token: number): HTMLDivElement {
		const opt = this.resolvePopoverOptions(this.#options)
		this.#resolvedOptions = opt

		const surfaceComp = new _PopoverSurface(
			this.#options,
			this.#children,
			this.#defaultKey,
			() => this.onChildrenUpdate()
		)
		this.#surfaceComp = surfaceComp
		const ref = surfaceComp.element()
		this.#ref = ref
		ref.classList.add(BrPopover.Classes.Popover)

		const attrStates = [
			opt?.mode,
			opt?.role,
			opt?.ariaLabel,
			opt?.ariaLabelledBy,
			opt?.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		const posStates = [
			opt?.anchor,
			opt?.pointer,
			opt?.position,
			opt?.gap,
			opt?.padding,
			opt?.margin,
			opt?.matchAnchorWidth,
		]
		for (const prop of posStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.reposition())
				this.#subscribers.push(sb)
			}
		}

		const onBeforeToggle = (ev: Event) => {
			const toggleEv = ev as ToggleEvent & { source?: Element | null }
			if (toggleEv.newState !== 'open') {
				return
			}

			ref.removeAttribute(POPOVER_READY_ATTR)

			const evSource = toggleEv.source ?? undefined
			if (!this.#programmaticOpen && evSource) {
				this.#nativeSource = evSource
			}

			if (!this.#snapshotPointer) {
				this.#snapshotPointer = { x: _pointerX, y: _pointerY }
			}

			if (!this.#programmaticOpen && !this.#isOpen) {
				// Position native invoker popovers right after top-layer entry, before first paint
				queueMicrotask(() => {
					if (this.#ref === ref && ref.isConnected && !this.#isOpen && _isPopoverOpen(ref)) {
						this.#isOpen = true
						this.#wantOpen = true
						this.#registerOpen()
						this.reposition()
					}
				})
			}
		}

		const onToggle = (ev: Event) => {
			const toggleEv = ev as ToggleEvent & { source?: Element | null }
			const nextOpen = toggleEv.newState === 'open'
			const wasOpen = this.#isOpen
			const evSource = toggleEv.source ?? undefined
			this.#isOpen = nextOpen
			this.#wantOpen = nextOpen

			if (nextOpen) {
				if (!this.#snapshotPointer) {
					this.#snapshotPointer = { x: _pointerX, y: _pointerY }
				}

				let sourceChanged = false
				if (!this.#programmaticOpen && evSource && evSource !== this.#nativeSource) {
					this.#nativeSource = evSource
					sourceChanged = true
				}

				this.#registerOpen()
				if (!wasOpen || sourceChanged) {
					this.reposition()
				}
			}
			else {
				this.#clearOpenState()
				afterAnimations(ref, () => {
					if (this.#openToken !== token || this.#ref !== ref || this.#wantOpen) {
						return
					}

					const resolveOpen = this.#resolveOpen
					const autoUnmount = this.#autoUnmountOverlay
					this.#openPromise = undefined
					this.#resolveOpen = undefined
					this.#autoUnmountOverlay = undefined
					this.#unmountPopover()
					autoUnmount?.()
					resolveOpen?.()
				})
			}

			if (this.#options?.open instanceof State) {
				this.#options.open.set(nextOpen)
			}
		}

		ref.addEventListener('beforetoggle', onBeforeToggle)
		ref.addEventListener('toggle', onToggle)
		this.#subscribers.push(() => ref.removeEventListener('beforetoggle', onBeforeToggle))
		this.#subscribers.push(() => ref.removeEventListener('toggle', onToggle))

		this.#updateAttributes()
		this.onPopoverCreate(ref)
		return ref
	}

	#closeActive(): void {
		const ref = this.#ref
		if (!ref) {
			this.#clearOpenState()
			const resolveOpen = this.#resolveOpen
			this.#openPromise = undefined
			this.#resolveOpen = undefined
			resolveOpen?.()
			return
		}

		if (this.#isOpen) {
			ref.hidePopover()
			if (this.#isOpen) {
				// Real browsers fire toggle asynchronously; mock DOM fires synchronously
				this.#isOpen = false
				this.#clearOpenState()
			}

			return
		}

		const resolveOpen = this.#resolveOpen
		const autoUnmount = this.#autoUnmountOverlay
		this.#openPromise = undefined
		this.#resolveOpen = undefined
		this.#autoUnmountOverlay = undefined
		this.#unmountPopover()
		autoUnmount?.()
		resolveOpen?.()
	}

	#unmountPopover(): void {
		const ref = this.#ref
		const surfaceComp = this.#surfaceComp
		const wasOpen = this.#isOpen

		this.#clearOpenState()
		this.#isOpen = false

		// Detach listeners first so hiding on teardown does not trigger external open State
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		if (ref && wasOpen) {
			try {
				ref.hidePopover()
			}
			catch {
				// Ignore if already disconnected or closed
			}
		}

		if (ref) {
			this.onPopoverRemove()
		}

		this.#ref = undefined
		this.#surfaceComp = undefined
		this.#resolvedOptions = undefined

		surfaceComp?.remove()
		if (this.#start?.parentNode && this.#end?.parentNode) {
			clearRange(this.#start, this.#end)
		}
	}

	#unwrapOption<T>(prop: OptionalStateData<T> | undefined): T | undefined {
		return isState(prop) ? prop.value : prop
	}

	#prepareOpen(options?: BrPopoverOpenOptions): void {
		this.#activeOpenOptions = options ? { ...options } : undefined
		this.#nativeSource = undefined
		this.#snapshotPointer = { x: _pointerX, y: _pointerY }
		this.#programmaticOpen = true
	}

	#resetOpenFields(): void {
		this.#activeOpenOptions = undefined
		this.#nativeSource = undefined
		this.#snapshotPointer = undefined
		this.#programmaticOpen = false
	}

	#clearOpenState(): void {
		this.#resetOpenFields()
		this.#unreadyRetries = 0
		_openedPopovers.delete(this)
		_pendingReposition.delete(this)
		BrPopover.#pruneDisconnected()
	}

	#scheduleUnreadyReposition(): void {
		if (
			typeof requestAnimationFrame !== 'function'
			|| this.#unreadyRetries >= MAX_UNREADY_RETRIES
		) {
			return
		}

		this.#unreadyRetries += 1
		_scheduleReposition(this)
	}

	static #pruneDisconnected(): void {
		for (const popover of _openedPopovers.keys()) {
			if (!popover.#ref?.isConnected) {
				popover.#isOpen = false
				popover.#wantOpen = false
				popover.#resetOpenFields()
				_openedPopovers.delete(popover)
				_pendingReposition.delete(popover)
			}
		}

		if (_openedPopovers.size === 0) {
			_detachViewportListeners()
		}
	}

	#registerOpen(): void {
		BrPopover.#pruneDisconnected()
		_openedPopovers.set(this, (target) => {
			const ref = this.#ref
			if (!ref) {
				return true
			}

			if (target === ref) {
				return true
			}

			if (typeof Node !== 'undefined' && target instanceof Node) {
				return ref.contains(target)
			}

			return typeof ref.contains === 'function' ? ref.contains(target as Node) : false
		})
		_attachViewportListeners()
	}

	#buildNativeShowOptions(options?: BrPopoverOpenOptions): ShowPopoverOptions | undefined {
		if (options?.source) {
			return { source: options.source }
		}

		if (options?.anchor) {
			const source = _toNativeSource(_resolveAnchor(options.anchor))
			return source ? { source } : undefined
		}

		if (options?.pointer) {
			return undefined
		}

		const ctorAnchor = _toNativeSource(
			_resolveAnchor(this.#unwrapOption(this.#options?.anchor))
		)
		return ctorAnchor ? { source: ctorAnchor } : undefined
	}

	#resolvePlacementTarget(): { anchor?: Element, pointer?: BrPopoverPoint } {
		const active = this.#activeOpenOptions
		const activeAnchor = _resolveAnchor(active?.anchor) ?? active?.source
		if (activeAnchor) {
			return { anchor: activeAnchor }
		}

		if (active?.pointer) {
			return { pointer: active.pointer }
		}

		if (this.#nativeSource) {
			return { anchor: this.#nativeSource }
		}

		const ctorAnchor = _resolveAnchor(this.#unwrapOption(this.#options?.anchor))
		if (ctorAnchor) {
			return { anchor: ctorAnchor }
		}

		const ctorPointer = this.#unwrapOption(this.#options?.pointer)
		if (ctorPointer) {
			return { pointer: ctorPointer }
		}

		return { pointer: this.#snapshotPointer ?? { x: _pointerX, y: _pointerY } }
	}

	#resolvePosition(): BrPopoverPosition {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = this.#activeOpenOptions?.position
			?? this.#unwrapOption(opt?.position)
		return isValidEnumValue(raw, BrPopover.Position)
			? raw
			: DEFAULT_POPOVER_POSITION
	}

	#resolveMatchAnchorWidth(): boolean {
		if (this.#activeOpenOptions?.matchAnchorWidth !== undefined) {
			return this.#activeOpenOptions.matchAnchorWidth
		}

		const opt = this.#resolvedOptions ?? this.#options
		return this.#unwrapOption(opt?.matchAnchorWidth) ?? this.defaultMatchAnchorWidth
	}

	#resolveNumericOption(
		override: number | undefined,
		ctorOption: OptionalStateData<number> | undefined,
		fallback: number
	): number {
		if (override !== undefined) {
			return _normalizeNumber(override, fallback)
		}

		return _normalizeNumber(this.#unwrapOption(ctorOption), fallback)
	}

	#openRef(token: number): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		// Defer showPopover until the caller appends the returned nodes to the DOM
		if (!ref.isConnected) {
			queueMicrotask(() => {
				if (
					this.#ref === ref
					&& this.#openToken === token
					&& ref.isConnected
					&& this.#wantOpen
					&& !this.#isOpen
				) {
					this.#showAndPosition(ref)
				}
			})
			return
		}

		this.#showAndPosition(ref)
	}

	#showAndPosition(ref: HTMLDivElement): void {
		const nativeOptions = this.#buildNativeShowOptions(this.#activeOpenOptions)
		ref.showPopover(nativeOptions)
		if (!this.#isOpen) {
			this.#isOpen = true
			this.#registerOpen()
			this.reposition()
		}
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		{ // popover mode
			const mode = opt?.mode
			const raw = mode instanceof State ? mode.value : mode
			const value = isValidEnumValue(raw, BrPopover.Mode)
				? raw
				: BrPopover.Mode.Auto
			this.#ref.setAttribute('popover', value)
		}

		const attrs: [string, OptionalStateData<string> | undefined][] = [
			['role', opt?.role],
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [name, attr] of attrs) {
			const value = (attr instanceof State ? attr.value : attr) ?? ''
			if (value === '') {
				this.#ref.removeAttribute(name)
			}
			else {
				this.#ref.setAttribute(name, value)
			}
		}
	}

	/** Scoped default provider propagating `BrPopoverDefaultOptions` to descendant `BrPopover` components. */
	static Default: BrDefaultProvider<BrPopoverDefaultOptions> = _popoverDefault.Default

	/** CSS class names applied by `BrPopover`. */
	static Classes = {
		Popover: 'br:popover'
	} as const

	/** CSS custom properties updated on the popover element for positioning, sizing, and transform. */
	static CSSVars = {
		X       : '--br-popover-x',
		Y       : '--br-popover-y',
		Margin  : '--br-popover-margin',
		MinWidth: '--br-popover-min-width',
		OriginX : '--br-popover-origin-x',
		OriginY : '--br-popover-origin-y',
		Scale   : '--br-popover-scale',
	} as const

	/** Standard HTML Popover API modes. */
	static Mode = {
		Auto  : 'auto',
		Manual: 'manual',
		Hint  : 'hint',
	} as const

	/** Common WAI-ARIA roles for popover containers. */
	static Role = {
		Dialog : 'dialog',
		Menu   : 'menu',
		Listbox: 'listbox',
		Tooltip: 'tooltip',
		Region : 'region',
		Status : 'status',
	} as const

	/**
	 * Placement presets relative to the anchor element or pointer coordinate.
	 * ```txt
	 *        |            |                      |
	 *        |      LEFT  |        CENTER        |  RIGHT
	 * —————— + —————————— + ———————————————————— + ———————
	 *        |
	 *        |            ^                      ^
	 * TOP    |     [<^  ] | [^>  ] [<^> ] [<^  ] | [^>  ]
	 * —————— +    <—————— + ———————————————————— + ——————>
	 *        |     [<v  ] | [v>  ] [<v> ] [<v  ] | [v>  ]
	 * CENTER |     [<^v ] | [^v> ] [<^v>] [<^v ] | [^v> ]
	 *        |     [<^  ] | [^>  ] [<^> ] [<^  ] | [^>  ]
	 * —————— +    <—————— + ———————————————————— + ——————>
	 * BOTTOM |     [<v  ] | [v>  ] [<v> ] [<v  ] | [v>  ]
	 *        |            v                      v
	 * ```
	 */
	static Position = {
		LeftTop                : 'left-top',
		LeftCenterToBottom     : 'left-center-to-bottom',
		LeftCenter             : 'left-center',
		LeftCenterToTop        : 'left-center-to-top',
		LeftBottom             : 'left-bottom',
		RightTop               : 'right-top',
		RightCenterToBottom    : 'right-center-to-bottom',
		RightCenter            : 'right-center',
		RightCenterToTop       : 'right-center-to-top',
		RightBottom            : 'right-bottom',
		CenterTopToRight       : 'center-top-to-right',
		CenterTop              : 'center-top',
		CenterTopToLeft        : 'center-top-to-left',
		CenterBottomToRight    : 'center-bottom-to-right',
		CenterBottom           : 'center-bottom',
		CenterBottomToLeft     : 'center-bottom-to-left',
		CenterCenterLeftTop    : 'center-center-left-top',
		CenterCenterLeft       : 'center-center-left',
		CenterCenterLeftBottom : 'center-center-left-bottom',
		CenterCenterTop        : 'center-center-top',
		CenterCenter           : 'center-center',
		CenterCenterBottom     : 'center-center-bottom',
		CenterCenterRightTop   : 'center-center-right-top',
		CenterCenterRight      : 'center-center-right',
		CenterCenterRightBottom: 'center-center-right-bottom',
	} as const
}

_ensurePointerTracking()
