import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { BrComponent } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import {
	afterAnimations,
	resolveConfigContainer,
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
 * Options for `BrPopover.show()`, extending native `ShowPopoverOptions`
 * with anchor, pointer, and placement overrides.
 */
export type BrPopoverShowOptions = ShowPopoverOptions & {
	anchor  ?: BrPopoverAnchor
	pointer ?: BrPopoverPoint
	position?: BrPopoverPosition
	gap     ?: number
	padding ?: number
	margin  ?: number
}

/**
 * Options for `BrPopover.toggle()`, combining `TogglePopoverOptions`
 * and placement overrides.
 */
export type BrPopoverToggleOptions = TogglePopoverOptions & BrPopoverShowOptions

/** Options for `BrPopover.open()`, adding an optional mount `container`. */
export type BrPopoverOpenOptions = BrPopoverShowOptions & {
	container?: ParentNode
}

/**
 * Configuration options for `BrPopover`, supporting the native Popover API
 * `mode`, reactive `open` state, child content, placement options, and ARIA attributes.
 */
export type BrPopoverOptions = BrElementOptions<'div'> & {
	mode           ?: OptionalStateData<BrPopoverMode>
	open           ?: OptionalStateData<boolean>
	role           ?: OptionalStateData<BrPopoverRole>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	anchor         ?: OptionalStateData<BrPopoverAnchor>
	pointer        ?: OptionalStateData<BrPopoverPoint>
	position       ?: OptionalStateData<BrPopoverPosition>
	gap            ?: OptionalStateData<number>
	padding        ?: OptionalStateData<number>
	margin         ?: OptionalStateData<number>
}

/** Scoped default options inherited by descendant `BrPopover` instances via `BrPopover.Default`. */
export type BrPopoverDefaultOptions = Pick<
	BrPopoverOptions,
	'style' | 'mode' | 'role' | 'position' | 'gap' | 'padding' | 'margin'
>

const _popoverDefault: BrDefaultScope<BrPopoverDefaultOptions> = createDefaultScope(
	'br:popover:default'
)

const DEFAULT_POPOVER_GAP = 8
const DEFAULT_POPOVER_PADDING = 0
const DEFAULT_POPOVER_MARGIN = 8
const DEFAULT_POPOVER_POSITION = 'center-bottom' as const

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

function _extractShowOptions(options?: BrPopoverOpenOptions): BrPopoverShowOptions | undefined {
	if (!options) {
		return undefined
	}

	const showOptions: BrPopoverShowOptions = {}
	let hasField = false
	if (options.source !== undefined) {
		showOptions.source = options.source
		hasField = true
	}

	if (options.anchor !== undefined) {
		showOptions.anchor = options.anchor
		hasField = true
	}

	if (options.pointer !== undefined) {
		showOptions.pointer = options.pointer
		hasField = true
	}

	if (options.position !== undefined) {
		showOptions.position = options.position
		hasField = true
	}

	if (options.gap !== undefined) {
		showOptions.gap = options.gap
		hasField = true
	}

	if (options.padding !== undefined) {
		showOptions.padding = options.padding
		hasField = true
	}

	if (options.margin !== undefined) {
		showOptions.margin = options.margin
		hasField = true
	}

	return hasField ? showOptions : undefined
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

/**
 * Reactive Popover API component (`<div popover>`) supporting element anchoring,
 * pointer-position fallback, customizable placement, imperative `show()`, `hide()`,
 * and `toggle()` methods, and two-way `open` state.
 */
export class BrPopover extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#options          : BrPopoverOptions
	#resolvedOptions ?: BrPopoverOptions
	#subscribers      : (() => void)[] = []
	#isOpen             = false
	#wantOpen           = false
	#autoMounted        = false
	#openToken          = 0
	#openPromise       ?: Promise<void>
	#resolveOpen       ?: () => void
	#activeOpenOptions ?: BrPopoverShowOptions
	#nativeSource      ?: Element
	#snapshotPointer   ?: BrPopoverPoint
	#programmaticOpen   = false

	/** Creates a popover component with `BrPopoverOptions` and `children`. */
	constructor(
		options: BrPopoverOptions,
		children: OptionalComponentChildren,
		defaultKey?: symbol
	) {
		super('div', options, children, defaultKey ?? _popoverDefault.key)
		_ensurePointerTracking()
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Resolves scoped defaults for `BrPopover` (overridden by subclasses such as `BrMenu`). */
	protected resolvePopoverOptions(options: BrPopoverOptions): BrPopoverOptions | undefined {
		return _popoverDefault.resolve(options)
	}

	/** Whether the popover is currently open in the top layer. */
	public get isOpen(): boolean {
		return this.#isOpen
	}

	/**
	 * Opens the popover via `showPopover()`, optionally passing an anchor,
	 * pointer coordinate, or placement overrides.
	 */
	public show(options?: BrPopoverShowOptions): void {
		this.#wantOpen = true
		this.#applyOpen(true, options)
		if (this.#options?.open instanceof State) {
			this.#options.open.set(true)
		}
	}

	/** Closes the popover via `hidePopover()`. */
	public hide(): void {
		this.#wantOpen = false
		this.#applyOpen(false)
		if (this.#options?.open instanceof State) {
			this.#options.open.set(false)
		}
	}

	/**
	 * Toggles the popover open/closed via `togglePopover()`, or updates pending
	 * open state when detached, returning the resulting open boolean.
	 */
	public toggle(options?: BrPopoverToggleOptions | boolean): boolean {
		const force = typeof options === 'boolean' ? options : options?.force
		const nextOpen = force ?? !this.#isOpen
		const showOptions = typeof options === 'object' ? options : undefined

		if (this.#ref?.isConnected) {
			if (nextOpen) {
				this.#prepareOpen(showOptions)
			}

			const nativeOptions = this.#buildNativeToggleOptions(options)
			const result = this.#ref.togglePopover(nativeOptions)
			this.#isOpen = result
			this.#wantOpen = result
			if (result) {
				this.#registerOpen()
				this.reposition()
			}
			else {
				this.#clearOpenState()
			}

			if (this.#options?.open instanceof State) {
				this.#options.open.set(result)
			}

			return result
		}

		this.#wantOpen = nextOpen
		this.#applyOpen(nextOpen, showOptions)
		if (this.#options?.open instanceof State) {
			this.#options.open.set(nextOpen)
		}

		return nextOpen
	}

	/**
	 * Recomputes and applies `--br-popover-x`, `--br-popover-y`, and
	 * `--br-popover-margin` while the popover is open and connected.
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

		if (margin !== DEFAULT_POPOVER_MARGIN) {
			this.#ref.style.setProperty(BrPopover.CSSVars.Margin, `${margin}px`)
		}
		else {
			this.#ref.style.removeProperty(BrPopover.CSSVars.Margin)
		}

		// Reset to origin before measuring so near-edge text wrapping does not skew width
		this.#ref.style.setProperty(BrPopover.CSSVars.X, '0px')
		this.#ref.style.setProperty(BrPopover.CSSVars.Y, '0px')

		const [x, y] = _calculatePosition(
			_measurePopover(this.#ref),
			_getViewportSize(),
			target.anchor ? _measureRect(target.anchor) : undefined,
			target.pointer,
			{ position, gap, padding, margin }
		)

		this.#ref.style.setProperty(BrPopover.CSSVars.X, `${x}px`)
		this.#ref.style.setProperty(BrPopover.CSSVars.Y, `${y}px`)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = this.resolvePopoverOptions(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrPopover.Classes.Popover)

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
		]
		for (const prop of posStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.reposition())
				this.#subscribers.push(sb)
			}
		}

		if (opt?.open instanceof State) {
			const sb = opt.open.subscribe((v) => {
				this.#wantOpen = v ?? false
				this.#applyOpen(this.#wantOpen)
			})
			this.#subscribers.push(sb)
		}

		const onBeforeToggle = (ev: Event) => {
			const toggleEv = ev as ToggleEvent & { source?: Element | null }
			if (toggleEv.newState !== 'open') {
				return
			}

			const evSource = toggleEv.source ?? undefined
			if (!this.#programmaticOpen && evSource) {
				this.#nativeSource = evSource
			}

			if (!this.#snapshotPointer) {
				this.#snapshotPointer = { x: _pointerX, y: _pointerY }
			}

			if (!this.#isOpen) {
				// Position native invoker popovers right after top-layer entry, before first paint
				queueMicrotask(() => {
					if (this.#ref?.isConnected && !this.#isOpen && _isPopoverOpen(this.#ref)) {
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

		const openOpt = opt?.open
		const initialOpen = (openOpt instanceof State ? openOpt.value : openOpt) ?? false
		if (initialOpen || this.#wantOpen) {
			const preservePrepared = this.#wantOpen && this.#snapshotPointer !== undefined
			this.#wantOpen = true
			if (preservePrepared) {
				this.#openRef()
			}
			else {
				this.#applyOpen(true)
			}
		}
	}

	#onRemove(): void {
		const resolveOpen = this.#resolveOpen
		this.#clearOpenState()
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#isOpen = false
		this.#wantOpen = false
		this.#autoMounted = false
		this.#openPromise = undefined
		this.#resolveOpen = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		resolveOpen?.()
	}

	#unwrapOption<T>(prop: OptionalStateData<T> | undefined): T | undefined {
		return prop instanceof State ? prop.value : prop
	}

	#prepareOpen(options?: BrPopoverShowOptions): void {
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
		_openedPopovers.delete(this)
		_pendingReposition.delete(this)
		BrPopover.#pruneDisconnected()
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

	#buildNativeShowOptions(options?: BrPopoverShowOptions): ShowPopoverOptions | undefined {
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

	#buildNativeToggleOptions(
		options?: BrPopoverToggleOptions | boolean
	): TogglePopoverOptions | boolean | undefined {
		if (typeof options !== 'object' || options === null) {
			return options
		}

		const showOpts = this.#buildNativeShowOptions(options)
		if (options.force !== undefined && showOpts?.source) {
			return { force: options.force, source: showOpts.source }
		}

		if (options.force !== undefined) {
			return { force: options.force }
		}

		if (showOpts?.source) {
			return { source: showOpts.source }
		}

		return undefined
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

	#openRef(): void {
		if (!this.#ref) {
			return
		}

		// Defer showPopover until the caller appends the returned element to the DOM
		if (!this.#ref.isConnected) {
			queueMicrotask(() => {
				if (this.#ref?.isConnected && this.#wantOpen && !this.#isOpen) {
					const opts = this.#buildNativeShowOptions(this.#activeOpenOptions)
					this.#ref.showPopover(opts)
					if (!this.#isOpen) {
						this.#isOpen = true
						this.#registerOpen()
						this.reposition()
					}
				}
			})
			return
		}

		const nativeOptions = this.#buildNativeShowOptions(this.#activeOpenOptions)
		this.#ref.showPopover(nativeOptions)
		if (!this.#isOpen) {
			this.#isOpen = true
			this.#registerOpen()
			this.reposition()
		}
	}

	#applyOpen(nextOpen: boolean, options?: BrPopoverShowOptions): void {
		if (nextOpen) {
			if (this.#isOpen) {
				if (options !== undefined) {
					this.#prepareOpen(options)
					this.reposition()
				}
				return
			}

			this.#prepareOpen(options)
			if (!this.#ref) {
				return
			}

			this.#openRef()
		}
		else {
			if (!this.#ref) {
				this.#clearOpenState()
				return
			}

			if (!this.#isOpen) {
				this.#clearOpenState()
				return
			}

			this.#ref.hidePopover()
			this.#isOpen = false
			this.#clearOpenState()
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

	protected override onChildrenUpdate(): void {
		if (this.#isOpen) {
			this.reposition()
		}
	}

	/**
	 * Mounts an unconnected `popover` to `options.container` (or the nearest
	 * enclosing `BrConfig` / active `BrConfig`, falling back to `document.body`),
	 * opens it, waits for any closing transitions, and unmounts it via `.remove()`.
	 * Pre-mounted popovers remain in the DOM on close.
	 */
	static open(popover: BrPopover, options?: BrPopoverOpenOptions): Promise<void> {
		const showOptions = _extractShowOptions(options)
		const el = popover.element()
		if (popover.#openPromise && popover.isOpen) {
			if (showOptions) {
				popover.show(showOptions)
			}

			return popover.#openPromise
		}

		if (!el.isConnected) {
			const optAnchor = popover.#resolvedOptions?.anchor ?? popover.#options.anchor
			const resolvedOptAnchor = optAnchor instanceof State
				? optAnchor.value
				: optAnchor
			const hint = _resolveAnchor(options?.anchor)
				?? options?.source
				?? _resolveAnchor(resolvedOptAnchor)
			const container = resolveConfigContainer(options?.container, hint)
			if (container) {
				container.append(el)
				popover.#autoMounted = true
			}
		}

		const token = ++popover.#openToken
		const prevResolve = popover.#resolveOpen

		popover.#openPromise = new Promise<void>((resolve) => {
			popover.#resolveOpen = resolve
			const onClosed = (ev: Event) => {
				if ((ev as ToggleEvent).newState !== 'closed') {
					return
				}

				el.removeEventListener('toggle', onClosed)
				afterAnimations(el, () => {
					if (popover.#openToken !== token) {
						resolve()
						return
					}

					popover.#openPromise = undefined
					popover.#resolveOpen = undefined
					if (popover.#autoMounted && !popover.isOpen && popover.#ref === el) {
						popover.remove()
					}
					resolve()
				})
			}

			el.addEventListener('toggle', onClosed)
			popover.#subscribers.push(() => el.removeEventListener('toggle', onClosed))
		})

		prevResolve?.()
		popover.show(showOptions)
		return popover.#openPromise
	}

	/** Scoped default provider propagating `BrPopoverDefaultOptions` to descendant `BrPopover` components. */
	static Default: BrDefaultProvider<BrPopoverDefaultOptions> = _popoverDefault.Default

	/** CSS class names applied by `BrPopover`. */
	static Classes = {
		Popover: 'br:popover'
	} as const

	/** CSS custom properties updated on the popover element for positioning and viewport margin. */
	static CSSVars = {
		X     : '--br-popover-x',
		Y     : '--br-popover-y',
		Margin: '--br-popover-margin',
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
