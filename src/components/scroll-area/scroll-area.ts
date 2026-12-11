import type { OptionalStateData } from "../../utils/state.ts"
import type { BrButtonOptions } from "../button/button.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import {
	ArrowKeyboardDown,
	ArrowKeyboardUp,
	ChevronLeft,
	ChevronRight,
} from "../../enums/icons.enum.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { BrButton } from "../button/button.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { manageChildren, renderChildren } from "../_utils.ts"
import './scroll-area.css.ts'

/** Orientation preset for `BrScrollArea`. */
export type BrScrollAreaOrientation =
	(typeof BrScrollArea.Orientation)[keyof typeof BrScrollArea.Orientation]

/** Overflow arrow control visibility mode for `BrScrollArea`. */
export type BrScrollAreaControls =
	(typeof BrScrollArea.Controls)[keyof typeof BrScrollArea.Controls]

/** Placement preset for `BrScrollArea` scroll arrow buttons. */
export type BrScrollAreaControlsPlacement =
	(typeof BrScrollArea.ControlsPlacement)[keyof typeof BrScrollArea.ControlsPlacement]

/** Native scrollbar visibility preset for `BrScrollArea`. */
export type BrScrollAreaScrollbar =
	(typeof BrScrollArea.Scrollbar)[keyof typeof BrScrollArea.Scrollbar]

/** Overflow capability state emitted by `BrScrollAreaOptions.onOverflowChange`. */
export type BrScrollAreaOverflowState = {
	canScrollStart: boolean
	canScrollEnd  : boolean
}

/** Internal descendant element options accepted by `BrScrollAreaOptions.parts`. */
export type BrScrollAreaParts = {
	viewport    ?: BrElementOptions<'div'>
	content     ?: BrElementOptions<'div'>
	startControl?: BrButtonOptions
	endControl  ?: BrButtonOptions
}

/**
 * Configuration options for `BrScrollArea`, supporting `orientation`,
 * `controls`, `controlsPlacement`, `scrollbar`, `fade`, `step`, `wheelScroll`,
 * `smooth`, custom arrow labels/icons, ARIA attributes, callbacks, and `parts`
 * alongside `BrElementOptions<'div'>`.
 */
export type BrScrollAreaOptions = BrElementOptions<'div'> & {
	orientation      ?: OptionalStateData<BrScrollAreaOrientation>
	controls         ?: OptionalStateData<BrScrollAreaControls>
	controlsPlacement?: OptionalStateData<BrScrollAreaControlsPlacement>
	scrollbar        ?: OptionalStateData<BrScrollAreaScrollbar>
	fade             ?: OptionalStateData<boolean>
	step             ?: OptionalStateData<number>
	wheelScroll      ?: OptionalStateData<boolean>
	smooth           ?: OptionalStateData<boolean>
	startLabel       ?: OptionalStateData<string>
	endLabel         ?: OptionalStateData<string>
	startIcon        ?: OptionalStateData<string>
	endIcon          ?: OptionalStateData<string>
	role             ?: OptionalStateData<string>
	ariaLabel        ?: OptionalStateData<string>
	ariaLabelledBy   ?: OptionalStateData<string>
	ariaDescribedBy  ?: OptionalStateData<string>
	onScroll         ?: (ev: Event) => unknown
	onOverflowChange ?: (state: BrScrollAreaOverflowState) => unknown
	parts            ?: BrScrollAreaParts
}

/**
 * Scoped default options inherited by descendant `BrScrollArea` instances
 * via `BrScrollArea.Default`.
 */
export type BrScrollAreaDefaultOptions = Pick<
	BrScrollAreaOptions,
	| 'style'
	| 'orientation'
	| 'controls'
	| 'controlsPlacement'
	| 'scrollbar'
	| 'fade'
	| 'step'
	| 'wheelScroll'
	| 'smooth'
>

const _scrollAreaDefault: BrDefaultScope<BrScrollAreaDefaultOptions> = createDefaultScope(
	'br:scroll-area:default'
)

const _OVERFLOW_TOLERANCE = 1
const _DEFAULT_STEP_RATIO = 0.75

function _readOption<T>(v: OptionalStateData<T> | undefined): T | undefined {
	return v instanceof State ? v.value : v
}

function _isRtlElement(el: Element): boolean {
	if (typeof getComputedStyle === 'function') {
		try {
			const dir = getComputedStyle(el).direction
			if (dir === 'rtl' || dir === 'ltr') {
				return dir === 'rtl'
			}
		}
		catch {
			// Fall back to DOM dir attribute lookup in non-browser test environments
		}
	}

	let curr: Element | null = el
	while (curr) {
		const dir = curr.getAttribute('dir')?.toLowerCase()
		if (dir === 'rtl') {
			return true
		}
		if (dir === 'ltr') {
			return false
		}

		curr = curr.parentElement ?? null
	}

	return false
}

/**
 * Horizontal or vertical scroll wrapper (`<div>`) that displays overflow arrow
 * buttons when content exceeds its viewport, with optional edge fades,
 * overlay or inline control placement, and RTL support.
 */
export class BrScrollArea extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#viewportComp    ?: BrElement<'div'>
	#viewportEl      ?: HTMLDivElement
	#contentComp     ?: BrElement<'div'>
	#contentEl       ?: HTMLDivElement
	#startControlWrap  ?: BrElement<'div'>
	#startControlWrapEl?: HTMLDivElement
	#startControlEl    ?: HTMLButtonElement
	#endControlWrap    ?: BrElement<'div'>
	#endControlWrapEl  ?: HTMLDivElement
	#endControlEl      ?: HTMLButtonElement
	#startIconState   = new State<string>(ChevronLeft)
	#endIconState     = new State<string>(ChevronRight)
	#options          : BrScrollAreaOptions
	#resolvedOptions ?: BrScrollAreaOptions
	#children         : OptionalComponentChildren
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers = new Map<number, () => void>()
	#resizeObserver  ?: ResizeObserver
	#mutationObserver?: MutationObserver
	#canScrollStart   = false
	#canScrollEnd     = false
	#onScrollListener?: (ev: Event) => void
	#onWheelListener ?: (ev: WheelEvent) => void
	#onStartClick    ?: () => void
	#onEndClick      ?: () => void

	/** Creates a scroll area with optional `BrScrollAreaOptions` and scrollable `children`. */
	constructor(options: BrScrollAreaOptions = {}, children?: OptionalComponentChildren) {
		super('div', options, undefined, _scrollAreaDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Resolved scroll orientation (`'horizontal'` or `'vertical'`). */
	public get orientation(): BrScrollAreaOrientation {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.orientation)
		return isValidEnumValue(value, BrScrollArea.Orientation)
			? value
			: BrScrollArea.Orientation.Horizontal
	}

	/** Resolved arrow control visibility mode (`'auto'`, `'always'`, or `'never'`). */
	public get controls(): BrScrollAreaControls {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.controls)
		return isValidEnumValue(value, BrScrollArea.Controls)
			? value
			: BrScrollArea.Controls.Auto
	}

	/** Resolved arrow control placement (`'overlay'` or `'inline'`). */
	public get controlsPlacement(): BrScrollAreaControlsPlacement {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.controlsPlacement)
		return isValidEnumValue(value, BrScrollArea.ControlsPlacement)
			? value
			: BrScrollArea.ControlsPlacement.Overlay
	}

	/** Resolved scrollbar visibility mode (`'hidden'`, `'auto'`, or `'thin'`). */
	public get scrollbar(): BrScrollAreaScrollbar {
		const opt = this.#resolvedOptions ?? this.#options
		const value = _readOption(opt?.scrollbar)
		return isValidEnumValue(value, BrScrollArea.Scrollbar)
			? value
			: BrScrollArea.Scrollbar.Hidden
	}

	/** Underlying scrollable viewport `<div>` element, or `undefined` when unmounted. */
	public get viewportElement(): HTMLDivElement | undefined {
		return this.#viewportEl
	}

	/** Whether the viewport can currently scroll toward the start edge (left/top). */
	public get canScrollStart(): boolean {
		return this.#canScrollStart
	}

	/** Whether the viewport can currently scroll toward the end edge (right/bottom). */
	public get canScrollEnd(): boolean {
		return this.#canScrollEnd
	}

	/** Scrolls the viewport by a logical pixel `delta` along the active axis. */
	public scrollBy(delta: number, smooth?: boolean): void {
		const viewport = this.#viewportEl
		if (!viewport || !Number.isFinite(delta) || delta === 0) {
			return
		}

		const vertical = this.orientation === BrScrollArea.Orientation.Vertical
		const rtl = !vertical && _isRtlElement(viewport)
		const behavior: ScrollBehavior = this.#shouldUseSmooth(smooth) ? 'smooth' : 'auto'
		const signedDelta = rtl ? -delta : delta

		if (typeof viewport.scrollBy === 'function') {
			if (vertical) {
				viewport.scrollBy({ top: signedDelta, behavior })
			}
			else {
				viewport.scrollBy({ left: signedDelta, behavior })
			}
		}
		else if (vertical) {
			viewport.scrollTop = Math.max(0, (viewport.scrollTop ?? 0) + signedDelta)
		}
		else if (rtl) {
			viewport.scrollLeft = Math.min(0, (viewport.scrollLeft ?? 0) + signedDelta)
		}
		else {
			viewport.scrollLeft = Math.max(0, (viewport.scrollLeft ?? 0) + signedDelta)
		}

		this.refresh()
	}

	/** Scrolls the viewport to a logical pixel `offset` from the start edge. */
	public scrollTo(offset: number, smooth?: boolean): void {
		const viewport = this.#viewportEl
		if (!viewport || !Number.isFinite(offset)) {
			return
		}

		const vertical = this.orientation === BrScrollArea.Orientation.Vertical
		const rtl = !vertical && _isRtlElement(viewport)
		const behavior: ScrollBehavior = this.#shouldUseSmooth(smooth) ? 'smooth' : 'auto'
		const clamped = Math.max(0, offset)
		const target = rtl ? -clamped : clamped

		if (typeof viewport.scrollTo === 'function') {
			if (vertical) {
				viewport.scrollTo({ top: target, behavior })
			}
			else {
				viewport.scrollTo({ left: target, behavior })
			}
		}
		else if (vertical) {
			viewport.scrollTop = target
		}
		else {
			viewport.scrollLeft = target
		}

		this.refresh()
	}

	/** Scrolls the viewport all the way to the start edge (left/top). */
	public scrollToStart(smooth?: boolean): void {
		this.scrollTo(0, smooth)
	}

	/** Scrolls the viewport all the way to the end edge (right/bottom). */
	public scrollToEnd(smooth?: boolean): void {
		const viewport = this.#viewportEl
		if (!viewport) {
			return
		}

		const vertical = this.orientation === BrScrollArea.Orientation.Vertical
		const maxScroll = vertical
			? Math.max(0, (viewport.scrollHeight ?? 0) - (viewport.clientHeight ?? 0))
			: Math.max(0, (viewport.scrollWidth ?? 0) - (viewport.clientWidth ?? 0))
		this.scrollTo(maxScroll, smooth)
	}

	/** Scrolls one step toward the start edge (left/top). */
	public scrollPrevious(smooth?: boolean): void {
		this.scrollBy(-this.#resolveStep(), smooth)
	}

	/** Scrolls one step toward the end edge (right/bottom). */
	public scrollNext(smooth?: boolean): void {
		this.scrollBy(this.#resolveStep(), smooth)
	}

	/** Recalculates overflow metrics and updates root/control attributes. */
	public refresh(): void {
		const viewport = this.#viewportEl
		if (!this.#ref || !viewport) {
			return
		}

		const vertical = this.orientation === BrScrollArea.Orientation.Vertical
		const maxScroll = vertical
			? Math.max(0, (viewport.scrollHeight ?? 0) - (viewport.clientHeight ?? 0))
			: Math.max(0, (viewport.scrollWidth ?? 0) - (viewport.clientWidth ?? 0))

		let offset: number
		if (vertical) {
			offset = viewport.scrollTop ?? 0
		}
		else {
			const rawLeft = viewport.scrollLeft ?? 0
			offset = _isRtlElement(viewport) ? Math.abs(rawLeft) : rawLeft
		}

		const nextStart = maxScroll > _OVERFLOW_TOLERANCE && offset > _OVERFLOW_TOLERANCE
		const nextEnd = maxScroll > _OVERFLOW_TOLERANCE && offset < maxScroll - _OVERFLOW_TOLERANCE
		const changed = nextStart !== this.#canScrollStart || nextEnd !== this.#canScrollEnd

		this.#canScrollStart = nextStart
		this.#canScrollEnd = nextEnd
		this.#syncOverflowAttributes()

		if (changed) {
			const opt = this.#resolvedOptions ?? this.#options
			opt?.onOverflowChange?.({
				canScrollStart: nextStart,
				canScrollEnd: nextEnd,
			})
		}
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _scrollAreaDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrScrollArea.Classes.ScrollArea)

		const viewportComp = new BrElement('div', opt.parts?.viewport)
		const viewportEl = viewportComp.element()
		viewportEl.setAttribute(BrScrollArea.Attributes.Viewport, '')
		this.#viewportComp = viewportComp
		this.#viewportEl = viewportEl

		const contentComp = new BrElement('div', opt.parts?.content)
		const contentEl = contentComp.element()
		contentEl.setAttribute(BrScrollArea.Attributes.Content, '')
		this.#contentComp = contentComp
		this.#contentEl = contentEl
		viewportEl.append(contentEl)

		this.#onScrollListener = (ev: Event) => {
			this.refresh()
			const currentOpt = this.#resolvedOptions ?? this.#options
			currentOpt?.onScroll?.(ev)
		}
		viewportEl.addEventListener('scroll', this.#onScrollListener, { passive: true })

		this.#onWheelListener = (ev: WheelEvent) => this.#handleWheel(ev)
		viewportEl.addEventListener('wheel', this.#onWheelListener, { passive: false })

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => {
				if (this.#contentEl) {
					renderChildren(this.#contentEl, this.#ref_children)
					this.refresh()
				}
			}
		)
		renderChildren(contentEl, this.#ref_children)

		const attrStates = [
			opt.orientation,
			opt.controls,
			opt.controlsPlacement,
			opt.scrollbar,
			opt.fade,
			opt.startLabel,
			opt.endLabel,
			opt.startIcon,
			opt.endIcon,
			opt.role,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => {
					this.#syncStructure()
					this.#updateAttributes()
					this.refresh()
				})
				this.#subscribers.push(sb)
			}
		}

		this.#syncStructure()
		this.#updateAttributes()
		this.#attachObservers()
		this.refresh()
	}

	#onRemove(): void {
		this.#resizeObserver?.disconnect()
		this.#resizeObserver = undefined
		this.#mutationObserver?.disconnect()
		this.#mutationObserver = undefined

		if (this.#viewportEl && this.#onScrollListener) {
			this.#viewportEl.removeEventListener('scroll', this.#onScrollListener)
		}
		if (this.#viewportEl && this.#onWheelListener) {
			this.#viewportEl.removeEventListener('wheel', this.#onWheelListener)
		}
		this.#onScrollListener = undefined
		this.#onWheelListener = undefined

		this.#teardownControls()

		const contentComp = this.#contentComp
		const viewportComp = this.#viewportComp
		this.#contentComp = undefined
		this.#contentEl = undefined
		this.#viewportComp = undefined
		this.#viewportEl = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#canScrollStart = false
		this.#canScrollEnd = false

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}
		this.#childSubscribers.clear()

		this.#ref_children.forEach(v => v.remove())
		this.#ref_children.length = 0

		contentComp?.remove()
		viewportComp?.remove()
	}

	#attachObservers(): void {
		const viewport = this.#viewportEl
		const content = this.#contentEl
		if (!viewport || !content) {
			return
		}

		if (typeof ResizeObserver !== 'undefined') {
			const ro = new ResizeObserver(() => this.refresh())
			ro.observe(viewport)
			ro.observe(content)
			this.#resizeObserver = ro
		}

		if (typeof MutationObserver !== 'undefined') {
			const mo = new MutationObserver(() => this.refresh())
			mo.observe(content, { childList: true, subtree: true })
			this.#mutationObserver = mo
		}
	}

	#createControl(
		direction: 'start' | 'end',
		partOptions: BrButtonOptions | undefined,
		iconState: State<string>
	): {
		wrapComp: BrElement<'div'>
		wrapEl  : HTMLDivElement
		comp    : BrButton
		el      : HTMLButtonElement
		onClick : () => void
	} {
		const buttonOptions: BrButtonOptions = {
			variant: [
				BrButton.Variant.Tonal,
				BrButton.Variant.Outlined,
				BrButton.Variant.Icon,
			],
			...partOptions,
		}
		const comp = new BrButton(buttonOptions, [new BrIcon(iconState)])
		const el = comp.element()
		const wrapComp = new BrElement('div', {}, [comp])
		const wrapEl = wrapComp.element()
		wrapEl.setAttribute(BrScrollArea.Attributes.Control, direction)
		const onClick = () => {
			if (direction === 'start') {
				this.scrollPrevious()
			}
			else {
				this.scrollNext()
			}
		}
		el.addEventListener('click', onClick)
		return { wrapComp, wrapEl, comp, el, onClick }
	}

	#teardownControls(): void {
		if (this.#startControlEl && this.#onStartClick) {
			this.#startControlEl.removeEventListener('click', this.#onStartClick)
		}
		if (this.#endControlEl && this.#onEndClick) {
			this.#endControlEl.removeEventListener('click', this.#onEndClick)
		}
		this.#onStartClick = undefined
		this.#onEndClick = undefined

		const startWrap = this.#startControlWrap
		const endWrap = this.#endControlWrap
		this.#startControlWrap = undefined
		this.#startControlWrapEl = undefined
		this.#startControlEl = undefined
		this.#endControlWrap = undefined
		this.#endControlWrapEl = undefined
		this.#endControlEl = undefined

		startWrap?.remove()
		endWrap?.remove()
	}

	#syncStructure(): void {
		if (!this.#ref || !this.#viewportEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const showControls = this.controls !== BrScrollArea.Controls.Never
		const sections: Node[] = []

		if (showControls) {
			if (!this.#startControlWrap) {
				const created = this.#createControl(
					'start',
					opt?.parts?.startControl,
					this.#startIconState
				)
				this.#startControlWrap = created.wrapComp
				this.#startControlWrapEl = created.wrapEl
				this.#startControlEl = created.el
				this.#onStartClick = created.onClick
			}
			if (!this.#endControlWrap) {
				const created = this.#createControl(
					'end',
					opt?.parts?.endControl,
					this.#endIconState
				)
				this.#endControlWrap = created.wrapComp
				this.#endControlWrapEl = created.wrapEl
				this.#endControlEl = created.el
				this.#onEndClick = created.onClick
			}
			sections.push(this.#startControlWrapEl!, this.#viewportEl, this.#endControlWrapEl!)
		}
		else {
			this.#teardownControls()
			sections.push(this.#viewportEl)
		}

		// Reconcile children in place so viewport scroll position and focus are preserved
		let cursor: Node | null = this.#ref.firstChild
		for (const section of sections) {
			if (cursor === section) {
				cursor = cursor.nextSibling
				continue
			}

			this.#ref.insertBefore(section, cursor)
		}

		while (cursor) {
			const next = cursor.nextSibling
			this.#ref.removeChild(cursor)
			cursor = next
		}
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const orientation = this.orientation
		const vertical = orientation === BrScrollArea.Orientation.Vertical
		const fade = _readOption(opt?.fade) ?? true

		this.#ref.setAttribute('aria-orientation', orientation)
		this.#ref.setAttribute(BrScrollArea.Attributes.Controls, this.controls)
		this.#ref.setAttribute(BrScrollArea.Attributes.ControlsPlacement, this.controlsPlacement)
		this.#ref.setAttribute(BrScrollArea.Attributes.Scrollbar, this.scrollbar)
		this.#ref.setAttribute(BrScrollArea.Attributes.Fade, String(Boolean(fade)))

		const defaultStartIcon = vertical ? ArrowKeyboardUp : ChevronLeft
		const defaultEndIcon = vertical ? ArrowKeyboardDown : ChevronRight
		const startIcon = _readOption(opt?.startIcon)?.trim() || defaultStartIcon
		const endIcon = _readOption(opt?.endIcon)?.trim() || defaultEndIcon
		this.#startIconState.set(startIcon)
		this.#endIconState.set(endIcon)

		const defaultStartLabel = vertical ? 'Scroll up' : 'Scroll left'
		const defaultEndLabel = vertical ? 'Scroll down' : 'Scroll right'
		const startLabel = _readOption(opt?.startLabel)?.trim() || defaultStartLabel
		const endLabel = _readOption(opt?.endLabel)?.trim() || defaultEndLabel
		this.#startControlEl?.setAttribute('aria-label', startLabel)
		this.#endControlEl?.setAttribute('aria-label', endLabel)

		const attrs: [string, OptionalStateData<string> | undefined][] = [
			['role', opt?.role],
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [name, attr] of attrs) {
			if (attr === undefined) {
				continue
			}

			const value = ((attr instanceof State ? attr.value : attr) ?? '').trim()
			if (value === '') {
				this.#ref.removeAttribute(name)
			}
			else {
				this.#ref.setAttribute(name, value)
			}
		}

		this.#syncOverflowAttributes()
	}

	#syncOverflowAttributes(): void {
		if (!this.#ref) {
			return
		}

		this.#ref.setAttribute(BrScrollArea.Attributes.CanScrollStart, String(this.#canScrollStart))
		this.#ref.setAttribute(BrScrollArea.Attributes.CanScrollEnd, String(this.#canScrollEnd))

		const mode = this.controls
		this.#syncControlState(
			this.#startControlWrapEl,
			this.#startControlEl,
			this.#canScrollStart,
			mode
		)
		this.#syncControlState(
			this.#endControlWrapEl,
			this.#endControlEl,
			this.#canScrollEnd,
			mode
		)
	}

	#syncControlState(
		wrap: HTMLDivElement | undefined,
		btn: HTMLButtonElement | undefined,
		canScroll: boolean,
		mode: BrScrollAreaControls
	): void {
		if (!wrap || !btn) {
			return
		}

		if (mode === BrScrollArea.Controls.Always) {
			wrap.removeAttribute('aria-hidden')
			btn.removeAttribute('tabindex')
			btn.disabled = !canScroll
			return
		}

		btn.disabled = false
		if (canScroll) {
			wrap.removeAttribute('aria-hidden')
			btn.removeAttribute('tabindex')
		}
		else {
			if (typeof document !== 'undefined' && document.activeElement === btn) {
				btn.blur()
			}
			wrap.setAttribute('aria-hidden', 'true')
			btn.setAttribute('tabindex', '-1')
		}
	}

	#resolveStep(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const customStep = _readOption(opt?.step)
		if (typeof customStep === 'number' && Number.isFinite(customStep) && customStep > 0) {
			return customStep
		}

		const viewport = this.#viewportEl
		if (!viewport) {
			return 200
		}

		const vertical = this.orientation === BrScrollArea.Orientation.Vertical
		const size = vertical ? (viewport.clientHeight ?? 0) : (viewport.clientWidth ?? 0)
		return size > 0 ? Math.round(size * _DEFAULT_STEP_RATIO) : 200
	}

	#shouldUseSmooth(override?: boolean): boolean {
		if (override !== undefined) {
			return override
		}

		const opt = this.#resolvedOptions ?? this.#options
		const smoothOpt = _readOption(opt?.smooth) ?? true
		if (!smoothOpt) {
			return false
		}

		const configEl = typeof this.#ref?.closest === 'function'
			? this.#ref.closest('.br\\:config')
			: null
		const animationAttr = configEl?.getAttribute('br:animation')
		if (animationAttr === 'off') {
			return false
		}

		if (
			animationAttr !== 'on'
			&& typeof matchMedia === 'function'
			&& matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			return false
		}

		return true
	}

	#handleWheel(ev: WheelEvent): void {
		const opt = this.#resolvedOptions ?? this.#options
		const wheelScroll = Boolean(_readOption(opt?.wheelScroll))
		if (
			!wheelScroll
			|| this.orientation !== BrScrollArea.Orientation.Horizontal
			|| ev.deltaY === 0
			|| ev.shiftKey
			|| ev.ctrlKey
		) {
			return
		}

		const scrollingStart = ev.deltaY < 0
		const scrollingEnd = ev.deltaY > 0
		if ((scrollingStart && this.#canScrollStart) || (scrollingEnd && this.#canScrollEnd)) {
			ev.preventDefault()
			this.scrollBy(ev.deltaY, false)
		}
	}

	/**
	 * Scoped default provider propagating `BrScrollAreaDefaultOptions` to
	 * descendant `BrScrollArea` instances.
	 */
	static Default: BrDefaultProvider<BrScrollAreaDefaultOptions> = _scrollAreaDefault.Default

	/** CSS class names applied by `BrScrollArea`. */
	static Classes = {
		ScrollArea: 'br:scroll-area',
	} as const

	/** Attribute names managed by `BrScrollArea`. */
	static Attributes = {
		Viewport         : 'br:viewport',
		Content          : 'br:content',
		Control          : 'br:control',
		Controls         : 'br:controls',
		ControlsPlacement: 'br:controls-placement',
		Scrollbar        : 'br:scrollbar',
		Fade             : 'br:fade',
		CanScrollStart   : 'br:can-scroll-start',
		CanScrollEnd     : 'br:can-scroll-end',
	} as const

	/** CSS custom property names controlled by `BrScrollArea`. */
	static CSSVars = {
		Gap          : '--br-scroll-area-gap',
		ControlSize  : '--br-scroll-area-control-size',
		ControlOffset: '--br-scroll-area-control-offset',
		FadeSize     : '--br-scroll-area-fade-size',
	} as const

	/** Available scroll area orientations. */
	static Orientation = {
		Horizontal: 'horizontal',
		Vertical  : 'vertical',
	} as const

	/** Available overflow arrow control visibility modes. */
	static Controls = {
		Auto  : 'auto',
		Always: 'always',
		Never : 'never',
	} as const

	/** Available arrow control placement presets. */
	static ControlsPlacement = {
		Overlay: 'overlay',
		Inline : 'inline',
	} as const

	/** Available native scrollbar visibility presets. */
	static Scrollbar = {
		Hidden: 'hidden',
		Auto  : 'auto',
		Thin  : 'thin',
	} as const
}
