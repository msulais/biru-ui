import type { OptionalStateData } from "../../utils/state.ts"
import type { DefaultsMap } from "../component/component.ts"
import type { BrButtonOptions } from "../button/button.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import { Close } from "../../enums/icons.enum.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { isState, State } from "../../utils/state.ts"
import { BrButton } from "../button/button.ts"
import {
	BrComponent,
	currentDefaultsMap,
	withDefaultsMap,
} from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import {
	afterAnimations,
	manageChildren,
	mountOverlayInConfig,
	renderChildren,
	resolveConfigContainer,
	syncChildren,
} from "../_utils.ts"
import './snackbar.css.ts'

/** Viewport anchor preset for `BrSnackBar` host stacks. */
export type BrSnackBarPosition =
	(typeof BrSnackBar.Position)[keyof typeof BrSnackBar.Position]

/** Visual surface variant for `BrSnackBar`. */
export type BrSnackBarVariant =
	(typeof BrSnackBar.Variant)[keyof typeof BrSnackBar.Variant]

/** WAI-ARIA live-region role for `BrSnackBar`. */
export type BrSnackBarRole =
	(typeof BrSnackBar.Role)[keyof typeof BrSnackBar.Role]

/** Internal section and close button options accepted by `BrSnackBarOptions.parts`. */
export type BrSnackBarParts = {
	leading?: BrElementOptions<'div'>
	content?: BrElementOptions<'section'>
	actions?: BrElementOptions<'div'>
	footer ?: BrElementOptions<'footer'>
	close  ?: BrButtonOptions
}

/**
 * Configuration options for `BrSnackBar`, supporting auto-dismiss `duration`,
 * hover/focus pause, viewport `position`, `variant`, built-in close button
 * (`dismissible`), stack cap (`maxVisible`), ARIA live-region `role`,
 * optional `leading` and `actions` slots, and `parts`.
 */
export type BrSnackBarOptions = BrElementOptions<'div'> & {
	open        ?: OptionalStateData<boolean>
	duration    ?: OptionalStateData<number>
	pauseOnHover?: OptionalStateData<boolean>
	position    ?: OptionalStateData<BrSnackBarPosition>
	variant     ?: OptionalStateData<BrSnackBarVariant>
	dismissible ?: OptionalStateData<boolean>
	closeLabel  ?: OptionalStateData<string>
	maxVisible  ?: OptionalStateData<number>
	role        ?: OptionalStateData<BrSnackBarRole>
	ariaLabel   ?: OptionalStateData<string>
	leading     ?: OptionalComponentChildren
	actions     ?: OptionalComponentChildren
	parts       ?: BrSnackBarParts
}

/**
 * Scoped default options inherited by descendant `BrSnackBar` instances
 * via `BrSnackBar.Default`.
 */
export type BrSnackBarDefaultOptions = Pick<
	BrSnackBarOptions,
	| 'style'
	| 'duration'
	| 'pauseOnHover'
	| 'position'
	| 'variant'
	| 'dismissible'
	| 'closeLabel'
	| 'maxVisible'
	| 'role'
>

type _QueuedEntry = {
	snackbar: BrSnackBar
	token   : number
	onShow  : () => void
}

type _SnackBarHost = {
	container: ParentNode
	position : BrSnackBarPosition
	el       : HTMLDivElement
	visible  : BrSnackBar[]
	queue    : _QueuedEntry[]
}

const DEFAULT_DURATION_MS = 4000
const DEFAULT_MAX_VISIBLE = 3
const DEFAULT_CLOSE_LABEL = 'Dismiss'

const _snackbarDefault: BrDefaultScope<BrSnackBarDefaultOptions> = createDefaultScope(
	'br:snackbar:default'
)

const _hostsByContainer = new WeakMap<ParentNode, Map<BrSnackBarPosition, _SnackBarHost>>()
const _activeHosts = new Set<_SnackBarHost>()
const _openStack: BrSnackBar[] = []
let _escapeListenerAttached = false

function _readOption<T>(prop: OptionalStateData<T> | undefined): T | undefined {
	return isState(prop) ? prop.value : prop
}

function _dispatchClose(el: Element): void {
	if (typeof EventTarget !== 'undefined' && el instanceof EventTarget) {
		el.dispatchEvent(new Event('close'))
		return
	}

	el.dispatchEvent({ type: 'close' } as unknown as Event)
}

function _onDocumentKeyDown(ev: Event): void {
	if ((ev as KeyboardEvent).key !== 'Escape') {
		return
	}

	for (let i = _openStack.length - 1; i >= 0; i--) {
		const bar = _openStack[i]!
		if (bar.isOpen && bar.dismissible) {
			bar.close('escape')
			return
		}
	}
}

function _syncEscapeListener(): void {
	if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
		return
	}

	if (_openStack.length > 0 && !_escapeListenerAttached) {
		document.addEventListener('keydown', _onDocumentKeyDown)
		_escapeListenerAttached = true
	}
	else if (_openStack.length === 0 && _escapeListenerAttached) {
		document.removeEventListener('keydown', _onDocumentKeyDown)
		_escapeListenerAttached = false
	}
}

function _trackOpen(bar: BrSnackBar): void {
	const idx = _openStack.indexOf(bar)
	if (idx !== -1) {
		_openStack.splice(idx, 1)
	}
	_openStack.push(bar)
	_syncEscapeListener()
}

function _untrackOpen(bar: BrSnackBar): void {
	const idx = _openStack.indexOf(bar)
	if (idx !== -1) {
		_openStack.splice(idx, 1)
	}
	_syncEscapeListener()
}

function _showHostPopover(el: HTMLDivElement): void {
	try {
		if (typeof el.showPopover === 'function') {
			el.showPopover()
		}
	}
	catch {
		// Ignore environments without Popover API support or already-open popovers
	}
}

function _hideHostPopover(el: HTMLDivElement): void {
	try {
		if (typeof el.hidePopover === 'function') {
			el.hidePopover()
		}
	}
	catch {
		// Ignore environments without Popover API support or already-closed popovers
	}
}

function _getOrCreateHost(
	container: ParentNode,
	position: BrSnackBarPosition
): _SnackBarHost {
	let byPos = _hostsByContainer.get(container)
	if (!byPos) {
		byPos = new Map()
		_hostsByContainer.set(container, byPos)
	}

	let host = byPos.get(position)
	if (!host) {
		const el = document.createElement('div')
		el.classList.add(BrSnackBar.Classes.Host)
		el.setAttribute('popover', 'manual')
		el.setAttribute(BrSnackBar.Attributes.Position, position)
		host = {
			container,
			position,
			el,
			visible: [],
			queue: [],
		}
		byPos.set(position, host)
		_activeHosts.add(host)
	}

	if (!host.el.isConnected) {
		container.append(host.el)
	}

	return host
}

function _cleanupHostIfEmpty(host: _SnackBarHost): void {
	if (host.visible.length > 0 || host.queue.length > 0) {
		return
	}

	const childCount = host.el.childNodes?.length ?? host.el.children.length
	if (childCount > 0) {
		return
	}

	_hideHostPopover(host.el)
	host.el.remove()
	_hostsByContainer.get(host.container)?.delete(host.position)
	_activeHosts.delete(host)
}

function _drainHostQueue(host: _SnackBarHost): void {
	while (host.queue.length > 0) {
		const next = host.queue[0]!
		const limit = next.snackbar.maxVisible
		if (host.visible.length >= limit) {
			break
		}

		host.queue.shift()
		next.onShow()
	}
}

/**
 * Lazy, comment-anchored reactive transient feedback snackbar component supporting
 * stacked viewport hosts with `maxVisible` queueing, auto-dismiss timers with
 * hover/focus pause, built-in dismiss button, Escape handling, and ARIA live-region
 * announcements. Renders only comment markers while closed and mounts its snackbar
 * DOM into the viewport stack host on open, inheriting `DefaultsMap` and `BrContext`
 * from its position in the component tree.
 */
export class BrSnackBar extends BrComponent<DocumentFragment> {
	#start                   ?: Comment
	#end                     ?: Comment
	#capturedDefaults         : DefaultsMap = currentDefaultsMap()
	#hostSubscribers          : (() => void)[] = []
	#surfaceComp             ?: BrElement<'div'>
	#ref                     ?: HTMLDivElement
	#ref_leading_comp        ?: BrElement<'div'>
	#ref_content_comp        ?: BrElement<'section'>
	#ref_content_el          ?: HTMLElement
	#ref_footer_comp         ?: BrElement<'footer'>
	#ref_actions_comp        ?: BrElement<'div'>
	#ref_close_comp          ?: BrButton
	#options                  : BrSnackBarOptions
	#resolvedOptions         ?: BrSnackBarOptions
	#children                 : OptionalComponentChildren
	#ref_leading              : BrComponent<any>[] = []
	#ref_children             : BrComponent<any>[] = []
	#ref_actions              : BrComponent<any>[] = []
	#subscribers              : (() => void)[] = []
	#leadingChildSubscribers  = new Map<number, () => void>()
	#childSubscribers         = new Map<number, () => void>()
	#actionsChildSubscribers  = new Map<number, () => void>()
	#isOpen                   = false
	#wantOpen                 = false
	#returnValue              = ''
	#openToken                = 0
	#openPromise             ?: Promise<string>
	#resolveOpen             ?: (returnValue: string) => void
	#host                    ?: _SnackBarHost
	#timerId                 ?: ReturnType<typeof setTimeout>
	#timerStartedAt           = 0
	#remainingMs              = 0
	#isHovered                = false
	#isFocused                = false
	#isPaused                 = false
	#autoUnmountOverlay      ?: () => void

	/** Creates a lazy snackbar component with `BrSnackBarOptions` and `children`. */
	constructor(options: BrSnackBarOptions, children?: OptionalComponentChildren) {
		super(() => document.createDocumentFragment())
		this.#options = options
		this.#children = children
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

	/** Active `<div class="br:snackbar">` DOM element while open, or `undefined` when closed. */
	public get snackbarElement(): HTMLDivElement | undefined {
		return this.#ref
	}

	/** Whether the snackbar is currently open. */
	public get isOpen(): boolean {
		return this.#isOpen
	}

	/** Return value or dismiss reason passed to the most recent `close(returnValue)` call. */
	public get returnValue(): string {
		return this.#returnValue
	}

	/** Resolved viewport stack position. */
	public get position(): BrSnackBarPosition {
		const opt = this.#resolvedOptions
			?? withDefaultsMap(this.#capturedDefaults, () => _snackbarDefault.resolve(this.#options))
			?? this.#options
		const raw = _readOption(opt?.position)
		return isValidEnumValue(raw, BrSnackBar.Position)
			? raw
			: BrSnackBar.Position.BottomCenter
	}

	/** Resolved visual variant (`'default'`, `'accent'`, or `'error'`). */
	public get variant(): BrSnackBarVariant {
		const opt = this.#resolvedOptions
			?? withDefaultsMap(this.#capturedDefaults, () => _snackbarDefault.resolve(this.#options))
			?? this.#options
		const raw = _readOption(opt?.variant)
		return isValidEnumValue(raw, BrSnackBar.Variant)
			? raw
			: BrSnackBar.Variant.Default
	}

	/** Whether the snackbar can be dismissed via the close button or Escape key. */
	public get dismissible(): boolean {
		const opt = this.#resolvedOptions
			?? withDefaultsMap(this.#capturedDefaults, () => _snackbarDefault.resolve(this.#options))
			?? this.#options
		return _readOption(opt?.dismissible) ?? true
	}

	/** Resolved maximum number of concurrently visible snackbars in its stack host. */
	public get maxVisible(): number {
		const opt = this.#resolvedOptions
			?? withDefaultsMap(this.#capturedDefaults, () => _snackbarDefault.resolve(this.#options))
			?? this.#options
		const raw = _readOption(opt?.maxVisible)
		if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
			return Math.floor(raw)
		}

		const fallback = BrSnackBar.maxVisible
		if (typeof fallback === 'number' && Number.isFinite(fallback) && fallback >= 1) {
			return Math.floor(fallback)
		}

		return DEFAULT_MAX_VISIBLE
	}

	/**
	 * Opens the snackbar into the shared viewport stack host for its `position`,
	 * queueing when `maxVisible` is reached, starts its auto-dismiss timer when
	 * `duration > 0`, and resolves with `returnValue` after exit animations and teardown.
	 */
	public open(): Promise<string> {
		if (this.#openPromise && (this.#isOpen || this.#host || this.#wantOpen)) {
			return this.#openPromise
		}

		const token = ++this.#openToken
		const prevResolve = this.#resolveOpen
		this.#openPromise = new Promise<string>((resolve) => {
			this.#resolveOpen = resolve
		})
		prevResolve?.(this.#returnValue)

		this.#wantOpen = true
		if (this.#start && this.#end) {
			this.#enqueueAndShow(token)
		}
		else {
			const autoUnmount = mountOverlayInConfig(this, this.#capturedDefaults)
			if (autoUnmount) {
				this.#autoUnmountOverlay = autoUnmount
				if (this.#start?.isConnected && !this.#isOpen && !this.#host && this.#wantOpen) {
					this.#enqueueAndShow(token)
				}
			}
		}

		if (this.#options?.open instanceof State && !this.#options.open.value) {
			this.#options.open.set(true)
		}

		return this.#openPromise
	}

	/** Closes the snackbar with an optional `returnValue` (e.g. `'dismiss'`, `'timeout'`). */
	public close(returnValue?: string): void {
		const nextValue = returnValue ?? ''
		this.#wantOpen = false

		// Cancel if still waiting in a host queue
		if (this.#host) {
			const idx = this.#host.queue.findIndex(entry => entry.snackbar === this)
			if (idx !== -1) {
				this.#host.queue.splice(idx, 1)
				this.#returnValue = nextValue
				const resolveOpen = this.#resolveOpen
				const autoUnmount = this.#autoUnmountOverlay
				const host = this.#host
				this.#openPromise = undefined
				this.#resolveOpen = undefined
				this.#autoUnmountOverlay = undefined
				this.#host = undefined
				_cleanupHostIfEmpty(host)
				if (this.#options?.open instanceof State && this.#options.open.value) {
					this.#options.open.set(false)
				}

				autoUnmount?.()
				resolveOpen?.(nextValue)
				return
			}
		}

		this.#closeActive(nextValue)
		if (this.#options?.open instanceof State && this.#options.open.value) {
			this.#options.open.set(false)
		}
	}

	/**
	 * Toggles the snackbar open or closed (or sets it to `force`), returning the
	 * resulting open state.
	 */
	public toggle(force?: boolean): boolean {
		const next = force ?? !this.isOpen
		if (next) {
			void this.open()
		}
		else {
			this.close()
		}

		return next
	}

	/** Returns `[startMarker, endMarker]`. Active snackbar DOM mounts into the stack host on open. */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		return [this.#start, this.#end]
	}

	/** Pauses the active auto-dismiss timer, preserving the remaining time. */
	public pause(): void {
		if (!this.#isOpen || this.#isPaused || this.#timerId === undefined) {
			return
		}

		clearTimeout(this.#timerId)
		this.#timerId = undefined
		const elapsed = Date.now() - this.#timerStartedAt
		this.#remainingMs = Math.max(0, this.#remainingMs - elapsed)
		this.#isPaused = true
	}

	/** Resumes a previously paused auto-dismiss timer. */
	public resume(): void {
		if (!this.#isOpen || !this.#isPaused) {
			return
		}

		this.#isPaused = false
		if (this.#remainingMs <= 0) {
			this.close('timeout')
			return
		}

		this.#startTimer(this.#remainingMs)
	}

	#getDuration(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.duration)
		if (raw === undefined) {
			return DEFAULT_DURATION_MS
		}

		if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
			return 0
		}

		return raw
	}

	#shouldPauseOnHover(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return _readOption(opt?.pauseOnHover) ?? true
	}

	#getCloseLabel(): string {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.closeLabel)
		return raw && raw.length > 0 ? raw : DEFAULT_CLOSE_LABEL
	}

	#clearTimer(): void {
		if (this.#timerId !== undefined) {
			clearTimeout(this.#timerId)
			this.#timerId = undefined
		}

		this.#timerStartedAt = 0
		this.#remainingMs = 0
		this.#isPaused = false
	}

	#startTimer(ms: number): void {
		if (this.#timerId !== undefined) {
			clearTimeout(this.#timerId)
			this.#timerId = undefined
		}

		if (ms <= 0 || !Number.isFinite(ms)) {
			return
		}

		this.#remainingMs = ms
		this.#timerStartedAt = Date.now()
		this.#isPaused = false
		this.#timerId = setTimeout(() => {
			this.#timerId = undefined
			this.#remainingMs = 0
			this.close('timeout')
		}, ms)
	}

	#onHostCreate(ref: DocumentFragment): void {
		this.#capturedDefaults = currentDefaultsMap()
		this.#start = document.createComment('br:snackbar')
		this.#end = document.createComment('/br:snackbar')
		ref.append(this.#start, this.#end)

		if (this.#options?.open instanceof State) {
			const sb = this.#options.open.subscribe((v) => {
				const next = v ?? false
				if (next === this.#wantOpen && (next ? Boolean(this.#ref || this.#host) : !this.#ref && !this.#host)) {
					return
				}

				if (next) {
					this.#wantOpen = true
					this.#enqueueAndShow(++this.#openToken)
				}
				else {
					this.close()
				}
			})
			this.#hostSubscribers.push(sb)
		}

		const initialOpen = _readOption(this.#options?.open) ?? false
		if (initialOpen || this.#wantOpen) {
			this.#wantOpen = true
			const token = this.#openToken || ++this.#openToken
			this.#enqueueAndShow(token)
		}
	}

	#onHostRemove(): void {
		const resolveOpen = this.#resolveOpen
		const autoUnmount = this.#autoUnmountOverlay
		const returnValue = this.#returnValue
		this.#openToken += 1
		this.#wantOpen = false
		this.#openPromise = undefined
		this.#resolveOpen = undefined
		this.#autoUnmountOverlay = undefined

		this.#hostSubscribers.forEach(fn => fn())
		this.#hostSubscribers.length = 0

		this.#unmountSurface()
		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined

		autoUnmount?.()
		resolveOpen?.(returnValue)
	}

	#enqueueAndShow(token: number): void {
		if (!this.#start || !this.#end) {
			return
		}

		if (this.#ref && this.#isOpen) {
			return
		}

		if (this.#ref) {
			this.#unmountSurface()
		}

		const startOpen = () => {
			if (
				this.#openToken !== token
				|| !this.#wantOpen
				|| !this.#start
				|| this.#isOpen
				|| this.#host
			) {
				return
			}

			const container = resolveConfigContainer(undefined, this.#start)
			const host = container ? _getOrCreateHost(container, this.position) : undefined
			this.#host = host

			const showInHost = () => {
				if (this.#openToken !== token || !this.#wantOpen) {
					return
				}

				const el = withDefaultsMap(this.#capturedDefaults, () => this.#mountSurface(token))
				if (host) {
					if (!host.el.isConnected) {
						host.container.append(host.el)
					}

					host.el.append(el)
					if (!host.visible.includes(this)) {
						host.visible.push(this)
					}

					_showHostPopover(host.el)
				}

				this.#isOpen = true
				this.#returnValue = ''
				el.setAttribute(BrSnackBar.Attributes.Open, '')
				_trackOpen(this)

				const duration = this.#getDuration()
				if (duration > 0) {
					this.#startTimer(duration)
				}
			}

			if (host && host.visible.length >= this.maxVisible) {
				host.queue.push({ snackbar: this, token, onShow: showInHost })
			}
			else {
				showInHost()
			}
		}

		// Defer initial open if nodes have not been appended to DOM yet so config container resolves
		if (!this.#start.isConnected) {
			queueMicrotask(startOpen)
			return
		}

		startOpen()
	}

	#mountSurface(token: number): HTMLDivElement {
		const opt = _snackbarDefault.resolve(this.#options)
		this.#resolvedOptions = opt

		const surfaceComp = new BrElement('div', this.#options, undefined, _snackbarDefault.key)
		this.#surfaceComp = surfaceComp
		const ref = surfaceComp.element()
		this.#ref = ref

		const contentComp = new BrElement('section', opt?.parts?.content)
		this.#ref_content_comp = contentComp
		this.#ref_content_el = contentComp.element()
		ref.classList.add(BrSnackBar.Classes.SnackBar)
		ref.setAttribute('aria-atomic', 'true')

		const onUpdate = () => this.#updateHTMLStructure()
		manageChildren(
			opt?.leading,
			this.#ref_leading,
			this.#subscribers,
			this.#leadingChildSubscribers,
			onUpdate
		)
		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			onUpdate
		)
		manageChildren(
			opt?.actions,
			this.#ref_actions,
			this.#subscribers,
			this.#actionsChildSubscribers,
			onUpdate
		)

		const attrStates = [
			opt?.position,
			opt?.variant,
			opt?.role,
			opt?.ariaLabel,
			opt?.closeLabel,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		if (opt?.dismissible instanceof State) {
			const sb = opt.dismissible.subscribe(() => this.#updateHTMLStructure())
			this.#subscribers.push(sb)
		}

		const onPointerEnter = () => {
			this.#isHovered = true
			if (this.#shouldPauseOnHover()) {
				this.pause()
			}
		}
		const onPointerLeave = () => {
			this.#isHovered = false
			if (this.#shouldPauseOnHover() && !this.#isFocused) {
				this.resume()
			}
		}
		const onFocusIn = () => {
			this.#isFocused = true
			if (this.#shouldPauseOnHover()) {
				this.pause()
			}
		}
		const onFocusOut = (ev: Event) => {
			const related = (ev as FocusEvent).relatedTarget as Node | null
			if (related && this.#ref?.contains(related)) {
				return
			}

			this.#isFocused = false
			if (this.#shouldPauseOnHover() && !this.#isHovered) {
				this.resume()
			}
		}

		const onClosed = () => {
			const returnValue = this.#returnValue
			afterAnimations(ref, () => {
				if (this.#openToken !== token || this.#ref !== ref || this.#wantOpen) {
					return
				}

				const resolveOpen = this.#resolveOpen
				const autoUnmount = this.#autoUnmountOverlay
				this.#openPromise = undefined
				this.#resolveOpen = undefined
				this.#autoUnmountOverlay = undefined
				this.#unmountSurface()
				autoUnmount?.()
				resolveOpen?.(returnValue)
			})
		}

		ref.addEventListener('pointerenter', onPointerEnter)
		ref.addEventListener('pointerleave', onPointerLeave)
		ref.addEventListener('focusin', onFocusIn)
		ref.addEventListener('focusout', onFocusOut)
		ref.addEventListener('close', onClosed)
		this.#subscribers.push(() => ref.removeEventListener('pointerenter', onPointerEnter))
		this.#subscribers.push(() => ref.removeEventListener('pointerleave', onPointerLeave))
		this.#subscribers.push(() => ref.removeEventListener('focusin', onFocusIn))
		this.#subscribers.push(() => ref.removeEventListener('focusout', onFocusOut))
		this.#subscribers.push(() => ref.removeEventListener('close', onClosed))

		this.#updateAttributes()
		this.#updateHTMLStructure()
		return ref
	}

	#closeActive(returnValue: string): void {
		const ref = this.#ref
		if (!ref || !this.#isOpen) {
			this.#returnValue = returnValue
			const resolveOpen = this.#resolveOpen
			const autoUnmount = this.#autoUnmountOverlay
			this.#openPromise = undefined
			this.#resolveOpen = undefined
			this.#autoUnmountOverlay = undefined
			if (ref) {
				this.#unmountSurface()
			}

			autoUnmount?.()
			resolveOpen?.(returnValue)
			return
		}

		this.#isOpen = false
		this.#returnValue = returnValue
		this.#clearTimer()
		_untrackOpen(this)
		ref.removeAttribute(BrSnackBar.Attributes.Open)
		_dispatchClose(ref)
	}

	#unmountSurface(): void {
		const host = this.#host
		const surfaceComp = this.#surfaceComp
		const leadingComp = this.#ref_leading_comp
		const contentComp = this.#ref_content_comp
		const actionsComp = this.#ref_actions_comp
		const closeComp = this.#ref_close_comp
		const footerComp = this.#ref_footer_comp

		this.#clearTimer()
		_untrackOpen(this)

		if (host) {
			const vIdx = host.visible.indexOf(this)
			if (vIdx !== -1) {
				host.visible.splice(vIdx, 1)
			}

			const qIdx = host.queue.findIndex(entry => entry.snackbar === this)
			if (qIdx !== -1) {
				host.queue.splice(qIdx, 1)
			}
		}

		this.#ref = undefined
		this.#surfaceComp = undefined
		this.#resolvedOptions = undefined
		this.#ref_leading_comp = undefined
		this.#ref_content_comp = undefined
		this.#ref_content_el = undefined
		this.#ref_actions_comp = undefined
		this.#ref_close_comp = undefined
		this.#ref_footer_comp = undefined
		this.#isOpen = false
		this.#isHovered = false
		this.#isFocused = false
		this.#host = undefined

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		leadingComp?.remove()
		contentComp?.remove()
		actionsComp?.remove()
		closeComp?.remove()
		footerComp?.remove()

		for (const refs of [this.#ref_leading, this.#ref_children, this.#ref_actions]) {
			refs.forEach(v => v.remove())
			refs.length = 0
		}

		for (const subs of [
			this.#leadingChildSubscribers,
			this.#childSubscribers,
			this.#actionsChildSubscribers,
		]) {
			for (const fn of subs.values()) {
				fn()
			}
			subs.clear()
		}

		surfaceComp?.remove()

		if (host) {
			_drainHostQueue(host)
			_cleanupHostIfEmpty(host)
		}
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		const pos = this.position
		this.#ref.setAttribute(BrSnackBar.Attributes.Position, pos)

		const variant = this.variant
		if (variant === BrSnackBar.Variant.Default) {
			this.#ref.removeAttribute(BrSnackBar.Attributes.Variant)
		}
		else {
			this.#ref.setAttribute(BrSnackBar.Attributes.Variant, variant)
		}

		const rawRole = _readOption(opt?.role)
		const role = isValidEnumValue(rawRole, BrSnackBar.Role)
			? rawRole
			: BrSnackBar.Role.Status
		this.#ref.setAttribute('role', role)
		this.#ref.setAttribute(
			'aria-live',
			role === BrSnackBar.Role.Alert ? 'assertive' : 'polite'
		)

		if (opt?.ariaLabel !== undefined) {
			const ariaLabel = opt.ariaLabel
			const label = (ariaLabel instanceof State ? ariaLabel.value : ariaLabel) ?? ''
			if (label === '') {
				this.#ref.removeAttribute('aria-label')
			}
			else {
				this.#ref.setAttribute('aria-label', label)
			}
		}

		if (this.#ref_close_comp) {
			const closeEl = this.#ref_close_comp.element()
			closeEl.setAttribute('aria-label', this.#getCloseLabel())
		}
	}

	#ensureCloseButton(partOpts: BrButtonOptions | undefined): BrButton {
		if (this.#ref_close_comp) {
			return this.#ref_close_comp
		}

		const userClick = partOpts?.events?.click
		const mergedOpts: BrButtonOptions = {
			variant: [BrButton.Variant.Icon],
			...partOpts,
			events: {
				...partOpts?.events,
				click: (ev) => {
					if (typeof userClick === 'function') {
						userClick(ev)
					}
					if (!ev.defaultPrevented) {
						this.close('dismiss')
					}
				},
			},
		}

		const btn = new BrButton(mergedOpts, [new BrIcon(Close)])
		btn.element().setAttribute('aria-label', this.#getCloseLabel())
		this.#ref_close_comp = btn
		return btn
	}

	#updateHTMLStructure(): void {
		if (!this.#ref || !this.#ref_content_el) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const sections: Node[] = []

		if (this.#ref_leading.length === 0) {
			this.#ref_leading_comp?.remove()
			this.#ref_leading_comp = undefined
		}
		else {
			const comp = this.#ref_leading_comp ?? new BrElement('div', opt?.parts?.leading)
			const el = comp.element()
			el.setAttribute('br:slot', 'leading')
			renderChildren(el, this.#ref_leading)
			this.#ref_leading_comp = comp
			sections.push(el)
		}

		renderChildren(this.#ref_content_el, this.#ref_children)
		sections.push(this.#ref_content_el)

		const hasActions = this.#ref_actions.length > 0
		const hasClose = this.dismissible

		if (!hasActions) {
			this.#ref_actions_comp?.remove()
			this.#ref_actions_comp = undefined
		}

		if (!hasClose) {
			this.#ref_close_comp?.remove()
			this.#ref_close_comp = undefined
		}

		if (!hasActions && !hasClose) {
			this.#ref_footer_comp?.remove()
			this.#ref_footer_comp = undefined
		}
		else {
			const footerComp = this.#ref_footer_comp ?? new BrElement('footer', opt?.parts?.footer)
			const footerEl = footerComp.element()
			const footerNodes: Node[] = []

			if (hasActions) {
				const actionsComp = this.#ref_actions_comp
					?? new BrElement('div', opt?.parts?.actions)
				const actionsEl = actionsComp.element()
				actionsEl.setAttribute('br:slot', 'actions')
				renderChildren(actionsEl, this.#ref_actions)
				this.#ref_actions_comp = actionsComp
				footerNodes.push(actionsEl)
			}

			if (hasClose) {
				const closeBtn = this.#ensureCloseButton(opt?.parts?.close)
				footerNodes.push(closeBtn.element())
			}

			syncChildren(footerEl, footerNodes)
			this.#ref_footer_comp = footerComp
			sections.push(footerEl)
		}

		syncChildren(this.#ref, sections)
	}

	/** Closes all currently open and queued snackbars with `returnValue`. */
	static dismissAll(returnValue = 'dismiss'): void {
		for (const host of [..._activeHosts]) {
			for (const entry of [...host.queue]) {
				entry.snackbar.close(returnValue)
			}
			for (const bar of [...host.visible]) {
				bar.close(returnValue)
			}
		}

		for (const bar of [..._openStack]) {
			bar.close(returnValue)
		}
	}

	/** Default maximum visible snackbars per stack host when not overridden via options or `Default`. */
	static maxVisible: number = DEFAULT_MAX_VISIBLE

	/** Scoped default provider propagating `BrSnackBarDefaultOptions` to descendant `BrSnackBar` components. */
	static Default: BrDefaultProvider<BrSnackBarDefaultOptions> = _snackbarDefault.Default

	/** Attribute names managed by `BrSnackBar`. */
	static Attributes = {
		Open    : 'br:open',
		Position: 'br:position',
		Variant : 'br:variant',
	} as const

	/** CSS class names applied by `BrSnackBar`. */
	static Classes = {
		Host    : 'br:snackbar-host',
		SnackBar: 'br:snackbar',
	} as const

	/** Viewport position presets for `BrSnackBar`. */
	static Position = {
		TopLeft     : 'top-left',
		TopCenter   : 'top-center',
		TopRight    : 'top-right',
		BottomLeft  : 'bottom-left',
		BottomCenter: 'bottom-center',
		BottomRight : 'bottom-right',
	} as const

	/** Visual surface variants for `BrSnackBar`. */
	static Variant = {
		Default: 'default',
		Accent : 'accent',
		Error  : 'error',
	} as const

	/** Standard WAI-ARIA live-region roles for `BrSnackBar`. */
	static Role = {
		Status: 'status',
		Alert : 'alert',
	} as const
}
