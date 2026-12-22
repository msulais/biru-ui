import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren, ReadableState } from "../_utils.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { Locale } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import {
	BrokenImage,
	Close,
	Download,
	RestartAlt,
	ZoomIn,
	ZoomOut,
} from "../../enums/icons.enum.ts"
import { withoutDefaults } from "../component/component.ts"
import { BrButton } from "../button/button.ts"
import { BrCircularProgressIndicator } from "../circular-progress-indicator/circular-progress-indicator.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrTooltip, type BrTooltipContent } from "../tooltip/tooltip.ts"
import {
	afterAnimations,
	isEditableTarget,
	manageChildren,
	renderChildren,
	resolveConfigContainer,
	trackOpenModal,
	untrackOpenModal,
} from "../_utils.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import './image.css.ts'

/** Responsive `<source>` descriptor accepted by `BrImageOptions.sources`. */
export type BrImageSource = {
	srcSet : string
	type  ?: string
	media ?: string
	sizes ?: string
	width ?: number
	height?: number
}

/** Image loading lifecycle state values exposed via `BrImage.State` and `br:state`. */
export type BrImageState = (typeof BrImage.State)[keyof typeof BrImage.State]

/** Object-fit sizing preset values exposed via `BrImage.Fit` and `br:fit`. */
export type BrImageFit = (typeof BrImage.Fit)[keyof typeof BrImage.Fit]

/** Native image loading hint values exposed via `BrImage.Loading`. */
export type BrImageLoading = (typeof BrImage.Loading)[keyof typeof BrImage.Loading]

/** Native image decoding hint values exposed via `BrImage.Decoding`. */
export type BrImageDecoding = (typeof BrImage.Decoding)[keyof typeof BrImage.Decoding]

/** Native image fetch priority values exposed via `BrImage.FetchPriority`. */
export type BrImageFetchPriority =
	(typeof BrImage.FetchPriority)[keyof typeof BrImage.FetchPriority]

/** CORS mode accepted by `BrImageOptions.crossOrigin`. */
export type BrImageCrossOrigin = 'anonymous' | 'use-credentials'

/** Internal descendant element options accepted by `BrImageOptions.parts`. */
export type BrImageParts = {
	frame  ?: BrElementOptions<'div'>
	img    ?: BrElementOptions<'img'>
	overlay?: BrElementOptions<'div'>
	caption?: BrElementOptions<'figcaption'>
}

/**
 * Configuration options for `BrImage`, supporting reactive `<picture>` sources,
 * loading/error fallbacks, LQIP placeholders, overlay and caption slots,
 * opt-in lightbox preview, and `parts` alongside `BrElementOptions<'figure'>`.
 */
export type BrImageOptions = BrElementOptions<'figure'> & {
	src            ?: OptionalStateData<string>
	srcSet         ?: OptionalStateData<string>
	sizes          ?: OptionalStateData<string>
	sources        ?: readonly BrImageSource[] | ReadableState<readonly BrImageSource[]> | undefined
	alt            ?: OptionalStateData<string>
	width          ?: OptionalStateData<number | string>
	height         ?: OptionalStateData<number | string>
	loading        ?: OptionalStateData<BrImageLoading>
	decoding       ?: OptionalStateData<BrImageDecoding>
	fetchPriority  ?: OptionalStateData<BrImageFetchPriority>
	crossOrigin    ?: OptionalStateData<BrImageCrossOrigin>
	referrerPolicy ?: OptionalStateData<ReferrerPolicy>
	draggable      ?: OptionalStateData<boolean>
	fit            ?: OptionalStateData<BrImageFit>
	position       ?: OptionalStateData<string>
	aspectRatio    ?: OptionalStateData<string>
	fade           ?: OptionalStateData<boolean>
	placeholderSrc ?: OptionalStateData<string>
	placeholder    ?: OptionalComponentChildren
	fallbackSrc    ?: OptionalStateData<string>
	fallback       ?: OptionalComponentChildren
	retryable      ?: OptionalStateData<boolean>
	overlay        ?: OptionalComponentChildren
	caption        ?: OptionalComponentChildren
	preview        ?: OptionalStateData<boolean>
	previewSrc     ?: OptionalStateData<string>
	previewOpen    ?: OptionalStateData<boolean>
	allowDownload  ?: OptionalStateData<boolean>
	minZoom        ?: OptionalStateData<number>
	maxZoom        ?: OptionalStateData<number>
	zoomStep       ?: OptionalStateData<number>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	parts          ?: BrImageParts
}

/** Scoped default options inherited by descendant `BrImage` instances via `BrImage.Default`. */
export type BrImageDefaultOptions = Pick<
	BrImageOptions,
	| 'style'
	| 'fit'
	| 'position'
	| 'aspectRatio'
	| 'loading'
	| 'decoding'
	| 'fetchPriority'
	| 'crossOrigin'
	| 'referrerPolicy'
	| 'fade'
	| 'fallbackSrc'
	| 'retryable'
	| 'preview'
	| 'allowDownload'
	| 'minZoom'
	| 'maxZoom'
	| 'zoomStep'
	| 'draggable'
>

const _imageDefault: BrDefaultScope<BrImageDefaultOptions> = createDefaultScope('br:image:default')

const DEFAULT_MIN_ZOOM = 1
const DEFAULT_MAX_ZOOM = 4
const DEFAULT_ZOOM_STEP = 0.5
const ZOOM_EPSILON = 0.001

function _readValue<T>(v: OptionalStateData<T> | ReadableState<T | undefined>): T | undefined {
	return v instanceof State ? (v as State<T | undefined>).value : v as T | undefined
}

function _normalizePositive(raw: unknown, fallback: number): number {
	if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
		return fallback
	}

	return raw
}

function _normalizeDimension(raw: number | string | undefined): string | undefined {
	if (typeof raw === 'number') {
		return Number.isFinite(raw) && raw >= 0 ? String(raw) : undefined
	}

	if (typeof raw === 'string') {
		const trimmed = raw.trim()
		return trimmed.length > 0 ? trimmed : undefined
	}

	return undefined
}

function _clampZoom(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

function _isFromInteractiveSlot(target: EventTarget | null, root: HTMLElement): boolean {
	if (!target || typeof target !== 'object') {
		return false
	}

	let curr: (Node & { getAttribute?: (name: string) => string | null }) | null =
		target as Node & { getAttribute?: (name: string) => string | null }
	while (curr && curr !== root) {
		if (typeof curr.getAttribute === 'function') {
			const slot = curr.getAttribute('br:slot')
			const layer = curr.getAttribute('br:layer')
			if (slot === 'overlay' || layer === 'fallback') {
				return true
			}
		}

		curr = curr.parentNode
	}

	return false
}

/**
 * Responsive `<figure>` image component supporting `<picture>` sources, loading
 * shimmer and LQIP placeholders, fallback source & retry UI, overlay/caption
 * slots, opt-in lightbox preview with zoom/pan, and `BrImage.Default`.
 */
export class BrImage extends BrElement<'figure'> {
	#ref             ?: HTMLElement
	#localeState     ?: State<Locale>
	#frameComp       ?: BrElement<'div'>
	#frameEl         ?: HTMLDivElement
	#pictureEl       ?: HTMLPictureElement
	#imgComp         ?: BrElement<'img'>
	#imgEl           ?: HTMLImageElement
	#placeholderEl   ?: HTMLDivElement
	#lqipImgEl       ?: HTMLImageElement
	#skeletonEl      ?: HTMLDivElement
	#fallbackEl      ?: HTMLDivElement
	#defaultFallback ?: HTMLDivElement
	#brokenIcon      ?: BrIcon
	#retryBtn        ?: BrButton
	#overlayComp     ?: BrElement<'div'>
	#overlayEl       ?: HTMLDivElement
	#captionComp     ?: BrElement<'figcaption'>
	#captionEl       ?: HTMLElement

	#previewDialog     ?: HTMLDialogElement
	#previewStageEl    ?: HTMLDivElement
	#previewImgEl      ?: HTMLImageElement
	#previewSpinner    ?: BrCircularProgressIndicator
	#previewCaptionEl  ?: HTMLDivElement
	#previewZoomBtn    ?: BrElement<'button'>
	#previewZoomOutBtn ?: BrButton
	#previewZoomInBtn  ?: BrButton
	#previewDownloadBtn?: BrButton
	#previewCloseBtn   ?: BrButton
	#previewTooltips    : BrTooltip[] = []
	#previewCleanups    : (() => void)[] = []

	#options              : BrImageOptions
	#resolvedOptions     ?: BrImageOptions
	#subscribers          : (() => void)[] = []
	#placeholderRefs      : BrComponent<any>[] = []
	#fallbackRefs         : BrComponent<any>[] = []
	#overlayRefs          : BrComponent<any>[] = []
	#captionRefs          : BrComponent<any>[] = []
	#placeholderSubs      = new Map<number, () => void>()
	#fallbackSubs         = new Map<number, () => void>()
	#overlaySubs          = new Map<number, () => void>()
	#captionSubs          = new Map<number, () => void>()

	#state            = new State<BrImageState>('idle')
	#previewOpenState = new State<boolean>(false)
	#zoomState        = new State<number>(1)
	#previewLoading   = new State<boolean>(false)
	#usingFallbackSrc = false
	#instantLoaded    = false
	#previewToken     = 0
	#panX             = 0
	#panY             = 0
	#isDragging       = false
	#dragMoved        = false
	#dragStartX       = 0
	#dragStartY       = 0
	#dragBasePanX     = 0
	#dragBasePanY     = 0
	#sourceEpoch      = 0

	/** Creates an image component with `BrImageOptions`. */
	constructor(options: BrImageOptions = {}) {
		super('figure', options, undefined, _imageDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<img>` DOM element when mounted, or `undefined` when removed. */
	public get imageElement(): HTMLImageElement | undefined {
		return this.#imgEl
	}

	/** Current image lifecycle state (`'idle' | 'loading' | 'loaded' | 'error'`). */
	public get state(): BrImageState {
		return this.#state.value
	}

	/** Whether the image is currently loading. */
	public get isLoading(): boolean {
		return this.#state.value === BrImage.State.Loading
	}

	/** Whether the image finished loading successfully. */
	public get isLoaded(): boolean {
		return this.#state.value === BrImage.State.Loaded
	}

	/** Whether loading failed (including any `fallbackSrc` attempt). */
	public get isError(): boolean {
		return this.#state.value === BrImage.State.Error
	}

	/** Intrinsic pixel width reported by the underlying `<img>` element. */
	public get naturalWidth(): number {
		return this.#imgEl?.naturalWidth ?? 0
	}

	/** Intrinsic pixel height reported by the underlying `<img>` element. */
	public get naturalHeight(): number {
		return this.#imgEl?.naturalHeight ?? 0
	}

	/** Effective URL resolved by the browser, falling back to the `src` attribute. */
	public get currentSrc(): string {
		if (!this.#imgEl) {
			return ''
		}

		return this.#imgEl.currentSrc || this.#imgEl.getAttribute('src') || ''
	}

	/** Whether the lightbox preview modal is currently open. */
	public get isPreviewOpen(): boolean {
		return this.#previewOpenState.value
	}

	/** Current lightbox zoom multiplier (`1` when closed or unzoomed). */
	public get zoom(): number {
		return this.#zoomState.value
	}

	/** Resets fallback state and reloads the primary image source. */
	public reload(): void {
		if (!this.#imgEl || !this.#pictureEl) {
			return
		}

		this.#usingFallbackSrc = false
		this.#instantLoaded = false
		this.#applySources(true)
	}

	/** Opens the lightbox preview modal when a source is available. */
	public openPreview(): void {
		if (!this.#ref || !this.#hasAnySource()) {
			return
		}

		if (this.#previewOpenState.value && this.#previewDialog?.open) {
			return
		}

		this.#openPreviewDialog()
	}

	/** Closes the lightbox preview modal if currently open. */
	public closePreview(): void {
		if (!this.#previewDialog) {
			this.#syncPreviewOpenState(false)
			return
		}

		if (this.#previewDialog.open) {
			this.#previewDialog.close()
		}
		else {
			this.#syncPreviewOpenState(false)
			this.#teardownPreviewDialog()
		}
	}

	/** Toggles the lightbox preview modal open or closed. */
	public togglePreview(): void {
		if (this.isPreviewOpen) {
			this.closePreview()
		}
		else {
			this.openPreview()
		}
	}

	/** Increases lightbox zoom by `zoomStep` up to `maxZoom`. */
	public zoomIn(): void {
		const { min, max, step } = this.#resolveZoomBounds()
		this.#setZoom(_clampZoom(this.#zoomState.value + step, min, max))
	}

	/** Decreases lightbox zoom by `zoomStep` down to `minZoom`. */
	public zoomOut(): void {
		const { min, max, step } = this.#resolveZoomBounds()
		this.#setZoom(_clampZoom(this.#zoomState.value - step, min, max))
	}

	/** Resets lightbox zoom to `minZoom` (default `1`) and clears pan offsets. */
	public resetZoom(): void {
		const { min } = this.#resolveZoomBounds()
		this.#panX = 0
		this.#panY = 0
		this.#setZoom(min)
	}

	#resolveZoomBounds(): { min: number; max: number; step: number } {
		const opt = this.#resolvedOptions ?? this.#options
		const min = _normalizePositive(_readValue(opt?.minZoom), DEFAULT_MIN_ZOOM)
		const rawMax = _normalizePositive(_readValue(opt?.maxZoom), DEFAULT_MAX_ZOOM)
		const max = Math.max(min, rawMax)
		const step = _normalizePositive(_readValue(opt?.zoomStep), DEFAULT_ZOOM_STEP)
		return { min, max, step }
	}

	#setZoom(next: number): void {
		const rounded = Math.round(next * 1000) / 1000
		this.#zoomState.set(rounded)
		if (rounded <= 1 + ZOOM_EPSILON) {
			this.#panX = 0
			this.#panY = 0
		}

		this.#applyPreviewTransform()
	}

	#hasAnySource(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const src = _readValue(opt?.src)
		const srcSet = _readValue(opt?.srcSet)
		const sources = _readValue(opt?.sources) ?? []
		const previewSrc = _readValue(opt?.previewSrc)
		return Boolean(src || srcSet || sources.length > 0 || previewSrc)
	}

	#onCreate(ref: HTMLElement): void {
		const opt = _imageDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#usingFallbackSrc = false
		this.#instantLoaded = false
		this.#previewOpenState.set(false)
		this.#zoomState.set(1)
		this.#panX = 0
		this.#panY = 0
		this.#ref.classList.add(BrImage.Classes.Image)
		this.#localeState = resolveLocaleState(this.#ref)

		this.#buildDOM(opt)
		this.#bindImageEvents()
		this.#bindFrameEvents()
		this.#subscribeOptions(opt)
		this.#updateRootAttributes()
		this.#updateImageAttributes()
		this.#updatePlaceholderContent()
		this.#updateFallbackContent()
		this.#syncOverlaySlot()
		this.#syncCaptionSlot()
		this.#applySources(false)

		const initialOpen = _readValue(opt?.previewOpen)
		if (initialOpen && this.#hasAnySource()) {
			this.openPreview()
		}
	}

	#buildDOM(opt: BrImageOptions | undefined): void {
		const ref = this.#ref!
		const frameComp = new BrElement('div', opt?.parts?.frame)
		this.#frameComp = frameComp
		const frameEl = frameComp.element()
		frameEl.setAttribute('br:frame', '')
		this.#frameEl = frameEl

		const pictureEl = document.createElement('picture')
		this.#pictureEl = pictureEl

		const imgComp = new BrElement('img', opt?.parts?.img)
		this.#imgComp = imgComp
		const imgEl = imgComp.element()
		this.#imgEl = imgEl
		pictureEl.append(imgEl)

		const placeholderEl = document.createElement('div')
		placeholderEl.setAttribute('br:layer', 'placeholder')
		placeholderEl.setAttribute('aria-hidden', 'true')
		this.#placeholderEl = placeholderEl

		const skeletonEl = document.createElement('div')
		skeletonEl.setAttribute('br:skeleton', '')
		this.#skeletonEl = skeletonEl

		const fallbackEl = document.createElement('div')
		fallbackEl.setAttribute('br:layer', 'fallback')
		this.#fallbackEl = fallbackEl

		const overlayComp = new BrElement('div', opt?.parts?.overlay)
		this.#overlayComp = overlayComp
		const overlayEl = overlayComp.element()
		overlayEl.setAttribute('br:slot', 'overlay')
		this.#overlayEl = overlayEl

		const captionComp = new BrElement('figcaption', opt?.parts?.caption)
		this.#captionComp = captionComp
		this.#captionEl = captionComp.element()

		manageChildren(
			opt?.placeholder,
			this.#placeholderRefs,
			this.#subscribers,
			this.#placeholderSubs,
			() => this.#updatePlaceholderContent()
		)
		manageChildren(
			opt?.fallback,
			this.#fallbackRefs,
			this.#subscribers,
			this.#fallbackSubs,
			() => this.#updateFallbackContent()
		)
		manageChildren(
			opt?.overlay,
			this.#overlayRefs,
			this.#subscribers,
			this.#overlaySubs,
			() => this.#syncOverlaySlot()
		)
		manageChildren(
			opt?.caption,
			this.#captionRefs,
			this.#subscribers,
			this.#captionSubs,
			() => this.#syncCaptionSlot()
		)

		frameEl.append(pictureEl, placeholderEl, fallbackEl)
		ref.append(frameEl)
	}

	#ensureDefaultFallback(): HTMLDivElement {
		if (this.#defaultFallback) {
			return this.#defaultFallback
		}

		const wrapper = document.createElement('div')
		wrapper.setAttribute('br:fallback-default', '')
		withoutDefaults(() => {
			const icon = new BrIcon(BrokenImage)
			this.#brokenIcon = icon

			const retryText = State.computed(() => this.#localeState?.value.image.retry ?? 'Retry')
			const retryBtn = new BrButton({
				variant: [BrButton.Variant.Outlined],
				size: BrButton.Size.Small,
				attributes: {
					'br:action': 'retry',
				},
				events: {
					click: (ev) => {
						ev.stopPropagation()
						this.reload()
					},
				},
			}, [new BrIcon(RestartAlt), retryText])
			this.#retryBtn = retryBtn

			wrapper.append(icon.element(), retryBtn.element())
		})

		this.#defaultFallback = wrapper
		this.#syncRetryVisibility()
		return wrapper
	}

	#syncRetryVisibility(): void {
		if (!this.#retryBtn) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const retryable = _readValue(opt?.retryable) ?? true
		const btnEl = this.#retryBtn.element()
		if (retryable) {
			btnEl.style.removeProperty('display')
			btnEl.removeAttribute('aria-hidden')
		}
		else {
			btnEl.style.setProperty('display', 'none')
			btnEl.setAttribute('aria-hidden', 'true')
		}
	}

	#updatePlaceholderContent(): void {
		const el = this.#placeholderEl
		if (!el) {
			return
		}

		if (this.#placeholderRefs.length > 0) {
			renderChildren(el, this.#placeholderRefs)
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const lqipSrc = _readValue(opt?.placeholderSrc)
		if (lqipSrc && lqipSrc.trim().length > 0) {
			if (!this.#lqipImgEl) {
				const lqip = document.createElement('img')
				lqip.setAttribute('br:lqip', '')
				lqip.setAttribute('alt', '')
				lqip.setAttribute('aria-hidden', 'true')
				this.#lqipImgEl = lqip
			}

			this.#lqipImgEl.setAttribute('src', lqipSrc)
			el.replaceChildren(this.#lqipImgEl)
			return
		}

		if (this.#skeletonEl) {
			el.replaceChildren(this.#skeletonEl)
		}
	}

	#updateFallbackContent(): void {
		const el = this.#fallbackEl
		if (!el) {
			return
		}

		if (this.#fallbackRefs.length > 0) {
			renderChildren(el, this.#fallbackRefs)
			return
		}

		const defaultBox = this.#ensureDefaultFallback()
		el.replaceChildren(defaultBox)
		this.#syncRetryVisibility()
	}

	#syncOverlaySlot(): void {
		const frame = this.#frameEl
		const overlay = this.#overlayEl
		if (!frame || !overlay) {
			return
		}

		if (this.#overlayRefs.length > 0) {
			renderChildren(overlay, this.#overlayRefs)
			if (overlay.parentNode !== frame) {
				frame.append(overlay)
			}
		}
		else {
			overlay.replaceChildren()
			if (overlay.parentNode === frame) {
				overlay.remove()
			}
		}
	}

	#syncCaptionSlot(): void {
		const ref = this.#ref
		const captionEl = this.#captionEl
		if (!ref || !captionEl) {
			return
		}

		if (this.#captionRefs.length > 0) {
			renderChildren(captionEl, this.#captionRefs)
			if (captionEl.parentNode !== ref) {
				ref.append(captionEl)
			}
		}
		else {
			captionEl.replaceChildren()
			if (captionEl.parentNode === ref) {
				captionEl.remove()
			}
		}

		this.#updatePreviewCaption()
	}

	#bindImageEvents(): void {
		const img = this.#imgEl
		if (!img) {
			return
		}

		const onLoad = () => {
			this.#setState(BrImage.State.Loaded)
			this.#updateFadeAttribute()
		}

		const onError = () => {
			const opt = this.#resolvedOptions ?? this.#options
			const fallbackSrc = _readValue(opt?.fallbackSrc)
			const current = img.getAttribute('src') ?? ''
			if (
				!this.#usingFallbackSrc
				&& fallbackSrc
				&& fallbackSrc.trim().length > 0
				&& fallbackSrc !== current
			) {
				this.#usingFallbackSrc = true
				this.#clearPictureSources()
				img.removeAttribute('srcset')
				img.removeAttribute('sizes')
				img.setAttribute('src', fallbackSrc)
				this.#setState(BrImage.State.Loading)
				this.#checkCompleteLoaded()
				return
			}

			this.#setState(BrImage.State.Error)
		}

		img.addEventListener('load', onLoad)
		img.addEventListener('error', onError)
		this.#subscribers.push(() => {
			img.removeEventListener('load', onLoad)
			img.removeEventListener('error', onError)
		})
	}

	#bindFrameEvents(): void {
		const frame = this.#frameEl
		if (!frame) {
			return
		}

		const onClick = (ev: Event) => {
			if (!this.#isPreviewInteractive()) {
				return
			}

			if (isEditableTarget(ev.target) || _isFromInteractiveSlot(ev.target, frame)) {
				return
			}

			this.openPreview()
		}

		const onKeyDown = (ev: Event) => {
			if (!this.#isPreviewInteractive()) {
				return
			}

			if (isEditableTarget(ev.target) || _isFromInteractiveSlot(ev.target, frame)) {
				return
			}

			const keyEv = ev as KeyboardEvent
			if (keyEv.key === 'Enter' || keyEv.key === ' ') {
				keyEv.preventDefault()
				this.openPreview()
			}
		}

		frame.addEventListener('click', onClick)
		frame.addEventListener('keydown', onKeyDown)
		this.#subscribers.push(() => {
			frame.removeEventListener('click', onClick)
			frame.removeEventListener('keydown', onKeyDown)
		})
	}

	#subscribeOptions(opt: BrImageOptions | undefined): void {
		if (!opt) {
			return
		}

		const sourceProps: (OptionalStateData<unknown> | ReadableState<unknown>)[] = [
			opt.src,
			opt.srcSet,
			opt.sizes,
			opt.sources,
		]
		for (const prop of sourceProps) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					this.#usingFallbackSrc = false
					this.#instantLoaded = false
					this.#applySources(false)
				}))
			}
		}

		const imgAttrProps: OptionalStateData<unknown>[] = [
			opt.alt,
			opt.width,
			opt.height,
			opt.loading,
			opt.decoding,
			opt.fetchPriority,
			opt.crossOrigin,
			opt.referrerPolicy,
			opt.draggable,
		]
		for (const prop of imgAttrProps) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#updateImageAttributes()))
			}
		}

		const rootAttrProps: OptionalStateData<unknown>[] = [
			opt.fit,
			opt.position,
			opt.aspectRatio,
			opt.fade,
			opt.preview,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
		]
		for (const prop of rootAttrProps) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#updateRootAttributes()))
			}
		}

		if (opt.placeholderSrc instanceof State) {
			this.#subscribers.push(opt.placeholderSrc.subscribe(() => {
				this.#updatePlaceholderContent()
			}))
		}

		if (opt.retryable instanceof State) {
			this.#subscribers.push(opt.retryable.subscribe(() => {
				this.#syncRetryVisibility()
			}))
		}

		if (opt.previewSrc instanceof State) {
			this.#subscribers.push(opt.previewSrc.subscribe(() => {
				this.#updatePreviewImageSource()
			}))
		}

		if (opt.allowDownload instanceof State) {
			this.#subscribers.push(opt.allowDownload.subscribe(() => {
				this.#syncPreviewDownloadButton()
			}))
		}

		if (opt.previewOpen instanceof State) {
			this.#subscribers.push(opt.previewOpen.subscribe((next) => {
				if (next) {
					if (!this.#previewOpenState.value && this.#hasAnySource()) {
						this.#openPreviewDialog()
					}
				}
				else if (this.#previewOpenState.value) {
					this.closePreview()
				}
			}))
		}
	}

	#setState(next: BrImageState): void {
		this.#state.set(next)
		if (!this.#ref) {
			return
		}

		this.#ref.setAttribute(BrImage.Attributes.State, next)
		if (next === BrImage.State.Loading) {
			this.#ref.setAttribute('aria-busy', 'true')
		}
		else {
			this.#ref.removeAttribute('aria-busy')
		}

		this.#updatePreviewTriggerState()
	}

	#isPreviewInteractive(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const preview = _readValue(opt?.preview) ?? false
		return preview && this.#state.value === BrImage.State.Loaded
	}

	#updatePreviewTriggerState(): void {
		const ref = this.#ref
		const frame = this.#frameEl
		if (!ref || !frame) {
			return
		}

		if (this.#isPreviewInteractive()) {
			ref.setAttribute(BrImage.Attributes.Preview, 'ready')
			frame.setAttribute('role', 'button')
			frame.setAttribute('tabindex', '0')
			const opt = this.#resolvedOptions ?? this.#options
			const alt = _readValue(opt?.alt)?.trim()
			frame.setAttribute('aria-label', alt ? `Preview ${alt}` : 'Preview image')
		}
		else {
			ref.removeAttribute(BrImage.Attributes.Preview)
			frame.removeAttribute('role')
			frame.removeAttribute('tabindex')
			frame.removeAttribute('aria-label')
		}
	}

	#updateFadeAttribute(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const fade = _readValue(opt?.fade) ?? true
		if (!fade || this.#instantLoaded) {
			this.#ref.setAttribute(BrImage.Attributes.Fade, 'off')
		}
		else {
			this.#ref.removeAttribute(BrImage.Attributes.Fade)
		}
	}

	#updateRootAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		const rawFit = _readValue(opt?.fit)
		const fit = isValidEnumValue(rawFit, BrImage.Fit)
			? rawFit
			: BrImage.Fit.Contain
		ref.setAttribute(BrImage.Attributes.Fit, fit)

		const ratio = _readValue(opt?.aspectRatio)?.trim()
		if (ratio) {
			ref.style.setProperty(BrImage.CSSVars.AspectRatio, ratio)
		}
		else {
			ref.style.removeProperty(BrImage.CSSVars.AspectRatio)
		}

		const position = _readValue(opt?.position)?.trim()
		if (position) {
			ref.style.setProperty(BrImage.CSSVars.Position, position)
		}
		else {
			ref.style.removeProperty(BrImage.CSSVars.Position)
		}

		const ariaMap: [string, OptionalStateData<string> | undefined][] = [
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [name, attr] of ariaMap) {
			const val = _readValue(attr)?.trim()
			if (val) {
				ref.setAttribute(name, val)
			}
			else {
				ref.removeAttribute(name)
			}
		}

		this.#updateFadeAttribute()
		this.#updatePreviewTriggerState()
	}

	#updateImageAttributes(): void {
		const img = this.#imgEl
		if (!img) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const alt = _readValue(opt?.alt) ?? ''
		img.setAttribute('alt', alt)

		const rawLoading = _readValue(opt?.loading)
		const loading = isValidEnumValue(rawLoading, BrImage.Loading)
			? rawLoading
			: BrImage.Loading.Eager
		img.setAttribute('loading', loading)

		const rawDecoding = _readValue(opt?.decoding)
		const decoding = isValidEnumValue(rawDecoding, BrImage.Decoding)
			? rawDecoding
			: BrImage.Decoding.Async
		img.setAttribute('decoding', decoding)

		const rawPriority = _readValue(opt?.fetchPriority)
		if (isValidEnumValue(rawPriority, BrImage.FetchPriority)) {
			img.setAttribute('fetchpriority', rawPriority)
		}
		else {
			img.removeAttribute('fetchpriority')
		}

		const crossOrigin = _readValue(opt?.crossOrigin)
		if (crossOrigin === 'anonymous' || crossOrigin === 'use-credentials') {
			img.setAttribute('crossorigin', crossOrigin)
		}
		else {
			img.removeAttribute('crossorigin')
		}

		const referrerPolicy = _readValue(opt?.referrerPolicy)
		if (referrerPolicy) {
			img.setAttribute('referrerpolicy', referrerPolicy)
		}
		else {
			img.removeAttribute('referrerpolicy')
		}

		const draggable = _readValue(opt?.draggable)
		if (draggable === undefined) {
			img.removeAttribute('draggable')
		}
		else {
			img.setAttribute('draggable', String(draggable))
		}

		const width = _normalizeDimension(_readValue(opt?.width))
		if (width !== undefined) {
			img.setAttribute('width', width)
		}
		else {
			img.removeAttribute('width')
		}

		const height = _normalizeDimension(_readValue(opt?.height))
		if (height !== undefined) {
			img.setAttribute('height', height)
		}
		else {
			img.removeAttribute('height')
		}

		this.#updatePreviewTriggerState()
		this.#updatePreviewImageAttributes()
		this.#updatePreviewCaption()
	}

	#clearPictureSources(): void {
		const picture = this.#pictureEl
		const img = this.#imgEl
		if (!picture || !img) {
			return
		}

		picture.replaceChildren(img)
	}

	#applySources(forceReload: boolean): void {
		const picture = this.#pictureEl
		const img = this.#imgEl
		if (!picture || !img) {
			return
		}

		const epoch = ++this.#sourceEpoch
		const opt = this.#resolvedOptions ?? this.#options
		const sources = _readValue(opt?.sources) ?? []
		const srcSet = _readValue(opt?.srcSet)?.trim()
		const sizes = _readValue(opt?.sizes)?.trim()
		const src = _readValue(opt?.src)?.trim()

		if (!src && !srcSet && sources.length === 0) {
			this.#clearPictureSources()
			img.removeAttribute('src')
			img.removeAttribute('srcset')
			img.removeAttribute('sizes')
			this.#setState(BrImage.State.Idle)
			return
		}

		if (forceReload) {
			img.removeAttribute('src')
			img.removeAttribute('srcset')
		}

		const sourceEls: HTMLSourceElement[] = []
		for (const item of sources) {
			if (!item.srcSet) {
				continue
			}

			const el = document.createElement('source')
			el.setAttribute('srcset', item.srcSet)
			if (item.type) {
				el.setAttribute('type', item.type)
			}

			if (item.media) {
				el.setAttribute('media', item.media)
			}

			if (item.sizes) {
				el.setAttribute('sizes', item.sizes)
			}

			if (item.width !== undefined) {
				el.setAttribute('width', String(item.width))
			}

			if (item.height !== undefined) {
				el.setAttribute('height', String(item.height))
			}

			sourceEls.push(el)
		}

		picture.replaceChildren(...sourceEls, img)

		if (sizes) {
			img.setAttribute('sizes', sizes)
		}
		else {
			img.removeAttribute('sizes')
		}

		if (srcSet) {
			img.setAttribute('srcset', srcSet)
		}
		else {
			img.removeAttribute('srcset')
		}

		if (src) {
			img.setAttribute('src', src)
		}
		else {
			img.removeAttribute('src')
		}

		this.#setState(BrImage.State.Loading)
		this.#updateFadeAttribute()

		if (epoch === this.#sourceEpoch) {
			this.#checkCompleteLoaded()
		}
	}

	#checkCompleteLoaded(): void {
		const img = this.#imgEl
		if (!img) {
			return
		}

		if (img.complete && img.naturalWidth > 0) {
			this.#instantLoaded = true
			this.#setState(BrImage.State.Loaded)
			this.#updateFadeAttribute()
		}
	}

	#syncPreviewOpenState(open: boolean): void {
		this.#previewOpenState.set(open)
		const opt = this.#resolvedOptions ?? this.#options
		if (opt?.previewOpen instanceof State && opt.previewOpen.value !== open) {
			opt.previewOpen.set(open)
		}
	}

	#resolvePreviewImageUrl(): string | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		const explicit = _readValue(opt?.previewSrc)?.trim()
		if (explicit) {
			return explicit
		}

		if (this.#imgEl?.currentSrc) {
			return this.#imgEl.currentSrc
		}

		const attrSrc = this.#imgEl?.getAttribute('src')?.trim()
		if (attrSrc) {
			return attrSrc
		}

		return _readValue(opt?.src)?.trim() || _readValue(opt?.fallbackSrc)?.trim()
	}

	#openPreviewDialog(): void {
		if (!this.#ref) {
			return
		}

		this.#previewToken++
		if (!this.#previewDialog) {
			this.#buildPreviewDialog()
		}

		const dialog = this.#previewDialog
		if (!dialog) {
			return
		}

		this.resetZoom()
		this.#updatePreviewImageAttributes()
		this.#updatePreviewImageSource()
		this.#updatePreviewCaption()
		this.#syncPreviewDownloadButton()

		const host = resolveConfigContainer(undefined, this.#ref)
		if (!dialog.isConnected && host) {
			host.append(dialog)
		}

		this.#syncPreviewOpenState(true)
		if (!dialog.open) {
			if (dialog.isConnected) {
				dialog.showModal()
				trackOpenModal(dialog)
			}
			else {
				queueMicrotask(() => {
					if (dialog.isConnected && this.#previewOpenState.value && !dialog.open) {
						dialog.showModal()
						trackOpenModal(dialog)
					}
				})
			}
		}
	}

	#buildPreviewDialog(): void {
		const dialog = document.createElement('dialog')
		dialog.classList.add(BrImage.Classes.Preview)
		dialog.setAttribute('aria-modal', 'true')
		dialog.setAttribute('aria-label', 'Image preview')
		this.#previewDialog = dialog

		const stage = document.createElement('div')
		stage.setAttribute('br:stage', '')
		this.#previewStageEl = stage

		const img = document.createElement('img')
		img.setAttribute('br:preview-img', '')
		img.setAttribute('draggable', 'false')
		this.#previewImgEl = img

		const toolbar = document.createElement('div')
		toolbar.setAttribute('br:toolbar', '')

		const caption = document.createElement('div')
		caption.setAttribute('br:caption', '')
		this.#previewCaptionEl = caption

		const zoomOutDisabled = State.computed(() => {
			const { min } = this.#resolveZoomBounds()
			return this.#zoomState.value <= min + ZOOM_EPSILON
		})
		const zoomInDisabled = State.computed(() => {
			const { max } = this.#resolveZoomBounds()
			return this.#zoomState.value >= max - ZOOM_EPSILON
		})
		const zoomLabelText = State.computed(() => `${Math.round(this.#zoomState.value * 100)}%`)

		withoutDefaults(() => {
			const spinner = new BrCircularProgressIndicator({
				ariaLabel: 'Loading preview image',
			})
			this.#previewSpinner = spinner

			const zoomOutLabel = State.computed(() => (
				this.#localeState?.value.image.zoomOut ?? 'Zoom out'
			))
			const resetZoomLabel = State.computed(() => (
				this.#localeState?.value.image.resetZoom ?? 'Reset zoom'
			))
			const zoomInLabel = State.computed(() => (
				this.#localeState?.value.image.zoomIn ?? 'Zoom in'
			))
			const downloadLabel = State.computed(() => (
				this.#localeState?.value.image.download ?? 'Download'
			))
			const closeLabel = State.computed(() => (
				this.#localeState?.value.image.close ?? 'Close'
			))

			const zoomOutBtn = new BrButton({
				variant: [BrButton.Variant.Icon],
				disabled: zoomOutDisabled,
				attributes: {
					'aria-label': zoomOutLabel,
					'br:action': 'zoom-out',
				},
				events: {
					click: () => this.zoomOut(),
				},
			}, [new BrIcon(ZoomOut)])
			this.#previewZoomOutBtn = zoomOutBtn

			const zoomBtn = new BrElement('button', {
				attributes: {
					type: 'button',
					'br:zoom-label': '',
					'aria-label': resetZoomLabel,
				},
				events: {
					click: () => this.resetZoom(),
				},
			}, [zoomLabelText])
			this.#previewZoomBtn = zoomBtn

			const zoomInBtn = new BrButton({
				variant: [BrButton.Variant.Icon],
				disabled: zoomInDisabled,
				attributes: {
					'aria-label': zoomInLabel,
					'br:action': 'zoom-in',
				},
				events: {
					click: () => this.zoomIn(),
				},
			}, [new BrIcon(ZoomIn)])
			this.#previewZoomInBtn = zoomInBtn

			const downloadBtn = new BrButton({
				variant: [BrButton.Variant.Icon],
				attributes: {
					'aria-label': downloadLabel,
					'br:action': 'download',
				},
				events: {
					click: () => this.#triggerDownload(),
				},
			}, [new BrIcon(Download)])
			this.#previewDownloadBtn = downloadBtn

			const closeBtn = new BrButton({
				variant: [BrButton.Variant.Icon],
				attributes: {
					'aria-label': closeLabel,
					'br:action': 'close',
				},
				events: {
					click: () => this.closePreview(),
				},
			}, [new BrIcon(Close)])
			this.#previewCloseBtn = closeBtn

			const zoomOutTip = this.#wrapPreviewTooltip(
				State.computed(() => `${zoomOutLabel.value} (-)`),
				zoomOutBtn,
				dialog
			)
			const resetTip = this.#wrapPreviewTooltip(
				State.computed(() => `${resetZoomLabel.value} (0)`),
				zoomBtn,
				dialog
			)
			const zoomInTip = this.#wrapPreviewTooltip(
				State.computed(() => `${zoomInLabel.value} (+)`),
				zoomInBtn,
				dialog
			)
			const downloadTip = this.#wrapPreviewTooltip(downloadLabel, downloadBtn, dialog)
			const closeTip = this.#wrapPreviewTooltip(
				State.computed(() => `${closeLabel.value} (Esc)`),
				closeBtn,
				dialog
			)

			toolbar.append(
				...zoomOutTip.nodes(),
				...resetTip.nodes(),
				...zoomInTip.nodes(),
				...downloadTip.nodes(),
				...closeTip.nodes()
			)
			stage.append(spinner.element(), img)
		})

		dialog.append(stage, caption, toolbar)
		this.#bindPreviewEvents(dialog, stage, img)

		const sbLoading = this.#previewLoading.subscribe((loading) => {
			if (loading) {
				dialog.setAttribute('aria-busy', 'true')
			}
			else {
				dialog.removeAttribute('aria-busy')
			}
		}, true)
		this.#previewCleanups.push(sbLoading)
	}

	#wrapPreviewTooltip(
		content: BrTooltipContent,
		trigger: BrComponent<any>,
		container: HTMLDialogElement
	): BrTooltip {
		const tip = new BrTooltip({
			content,
			target: BrTooltip.Target.Anchor,
			position: BrTooltip.Position.CenterTop,
			gap: 8,
			container,
		}, [trigger])
		this.#previewTooltips.push(tip)
		return tip
	}

	#bindPreviewEvents(
		dialog: HTMLDialogElement,
		stage: HTMLDivElement,
		img: HTMLImageElement
	): void {
		const onImgLoad = () => {
			this.#previewLoading.set(false)
		}

		const onImgError = () => {
			this.#previewLoading.set(false)
		}

		const onClose = () => {
			untrackOpenModal(dialog)
			const token = this.#previewToken
			this.#syncPreviewOpenState(false)
			afterAnimations(dialog, () => {
				if (token !== this.#previewToken) {
					return
				}

				this.#teardownPreviewDialog()
			})
		}

		const onKeyDown = (ev: Event) => {
			if (isEditableTarget(ev.target)) {
				return
			}

			const keyEv = ev as KeyboardEvent
			if (keyEv.key === '+' || keyEv.key === '=') {
				keyEv.preventDefault()
				this.zoomIn()
			}
			else if (keyEv.key === '-' || keyEv.key === '_') {
				keyEv.preventDefault()
				this.zoomOut()
			}
			else if (keyEv.key === '0') {
				keyEv.preventDefault()
				this.resetZoom()
			}
		}

		const onWheel = (ev: Event) => {
			const wheelEv = ev as WheelEvent
			wheelEv.preventDefault()
			if (wheelEv.deltaY < 0) {
				this.zoomIn()
			}
			else if (wheelEv.deltaY > 0) {
				this.zoomOut()
			}
		}

		const onDblClick = (ev: Event) => {
			ev.stopPropagation()
			const { min, max } = this.#resolveZoomBounds()
			if (this.#zoomState.value > min + ZOOM_EPSILON) {
				this.resetZoom()
			}
			else {
				this.#setZoom(_clampZoom(2, min, max))
			}
		}

		const onPointerDown = (ev: Event) => {
			const ptr = ev as PointerEvent
			if (ptr.button !== undefined && ptr.button !== 0) {
				return
			}

			if (this.#zoomState.value <= 1 + ZOOM_EPSILON) {
				return
			}

			this.#isDragging = true
			this.#dragMoved = false
			this.#dragStartX = ptr.clientX
			this.#dragStartY = ptr.clientY
			this.#dragBasePanX = this.#panX
			this.#dragBasePanY = this.#panY
			stage.setAttribute('br:dragging', '')
		}

		const onPointerMove = (ev: Event) => {
			if (!this.#isDragging) {
				return
			}

			const ptr = ev as PointerEvent
			const dx = ptr.clientX - this.#dragStartX
			const dy = ptr.clientY - this.#dragStartY
			if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
				this.#dragMoved = true
			}

			this.#panX = this.#dragBasePanX + dx
			this.#panY = this.#dragBasePanY + dy
			this.#applyPreviewTransform()
		}

		const onPointerEnd = () => {
			if (!this.#isDragging) {
				return
			}

			this.#isDragging = false
			stage.removeAttribute('br:dragging')
		}

		const onBackdropClick = (ev: Event) => {
			if (this.#dragMoved) {
				this.#dragMoved = false
				return
			}

			if (ev.target === dialog || ev.target === stage) {
				this.closePreview()
			}
		}

		img.addEventListener('load', onImgLoad)
		img.addEventListener('error', onImgError)
		img.addEventListener('dblclick', onDblClick)
		img.addEventListener('pointerdown', onPointerDown)
		stage.addEventListener('wheel', onWheel, { passive: false })
		dialog.addEventListener('close', onClose)
		dialog.addEventListener('keydown', onKeyDown)
		dialog.addEventListener('click', onBackdropClick)

		if (typeof window !== 'undefined') {
			window.addEventListener('pointermove', onPointerMove)
			window.addEventListener('pointerup', onPointerEnd)
			window.addEventListener('pointercancel', onPointerEnd)
		}

		this.#previewCleanups.push(() => {
			img.removeEventListener('load', onImgLoad)
			img.removeEventListener('error', onImgError)
			img.removeEventListener('dblclick', onDblClick)
			img.removeEventListener('pointerdown', onPointerDown)
			stage.removeEventListener('wheel', onWheel)
			dialog.removeEventListener('close', onClose)
			dialog.removeEventListener('keydown', onKeyDown)
			dialog.removeEventListener('click', onBackdropClick)
			if (typeof window !== 'undefined') {
				window.removeEventListener('pointermove', onPointerMove)
				window.removeEventListener('pointerup', onPointerEnd)
				window.removeEventListener('pointercancel', onPointerEnd)
			}
		})
	}

	#applyPreviewTransform(): void {
		const stage = this.#previewStageEl
		const img = this.#previewImgEl
		if (!stage || !img) {
			return
		}

		const zoom = this.#zoomState.value
		img.style.setProperty('--br-image-zoom', String(zoom))
		img.style.setProperty('--br-image-pan-x', `${this.#panX}px`)
		img.style.setProperty('--br-image-pan-y', `${this.#panY}px`)
		if (zoom > 1 + ZOOM_EPSILON) {
			stage.setAttribute('br:zoomed', '')
		}
		else {
			stage.removeAttribute('br:zoomed')
		}
	}

	#updatePreviewImageAttributes(): void {
		const img = this.#previewImgEl
		if (!img) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const alt = _readValue(opt?.alt) ?? ''
		img.setAttribute('alt', alt)

		const crossOrigin = _readValue(opt?.crossOrigin)
		if (crossOrigin === 'anonymous' || crossOrigin === 'use-credentials') {
			img.setAttribute('crossorigin', crossOrigin)
		}
		else {
			img.removeAttribute('crossorigin')
		}

		const referrerPolicy = _readValue(opt?.referrerPolicy)
		if (referrerPolicy) {
			img.setAttribute('referrerpolicy', referrerPolicy)
		}
		else {
			img.removeAttribute('referrerpolicy')
		}
	}

	#updatePreviewImageSource(): void {
		const img = this.#previewImgEl
		if (!img) {
			return
		}

		const url = this.#resolvePreviewImageUrl()
		if (!url) {
			img.removeAttribute('src')
			this.#previewLoading.set(false)
			return
		}

		this.#previewLoading.set(true)
		img.setAttribute('src', url)
		if (img.complete && img.naturalWidth > 0) {
			this.#previewLoading.set(false)
		}
	}

	#updatePreviewCaption(): void {
		const captionEl = this.#previewCaptionEl
		if (!captionEl) {
			return
		}

		const captionText = this.#captionEl?.textContent?.trim()
		const opt = this.#resolvedOptions ?? this.#options
		const altText = _readValue(opt?.alt)?.trim()
		const text = captionText || altText || ''
		captionEl.textContent = text
		if (text) {
			captionEl.style.removeProperty('display')
		}
		else {
			captionEl.style.setProperty('display', 'none')
		}
	}

	#syncPreviewDownloadButton(): void {
		const btn = this.#previewDownloadBtn
		if (!btn) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const allowDownload = _readValue(opt?.allowDownload) ?? false
		const el = btn.element()
		if (allowDownload) {
			el.style.removeProperty('display')
		}
		else {
			el.style.setProperty('display', 'none')
		}
	}

	#triggerDownload(): void {
		const url = this.#resolvePreviewImageUrl()
		if (!url || typeof document === 'undefined') {
			return
		}

		const a = document.createElement('a')
		a.setAttribute('href', url)
		a.setAttribute('download', '')
		a.setAttribute('rel', 'noopener')
		a.click()
	}

	#teardownPreviewDialog(): void {
		const dialog = this.#previewDialog
		if (!dialog) {
			return
		}

		this.#previewCleanups.forEach(fn => fn())
		this.#previewCleanups.length = 0

		for (const tip of this.#previewTooltips) {
			tip.remove()
		}

		this.#previewTooltips.length = 0
		this.#previewSpinner?.remove()
		this.#previewZoomOutBtn?.remove()
		this.#previewZoomBtn?.remove()
		this.#previewZoomInBtn?.remove()
		this.#previewDownloadBtn?.remove()
		this.#previewCloseBtn?.remove()

		untrackOpenModal(dialog)
		if (dialog.open) {
			dialog.close()
		}

		dialog.remove()
		this.#previewDialog = undefined
		this.#previewStageEl = undefined
		this.#previewImgEl = undefined
		this.#previewSpinner = undefined
		this.#previewCaptionEl = undefined
		this.#previewZoomBtn = undefined
		this.#previewZoomOutBtn = undefined
		this.#previewZoomInBtn = undefined
		this.#previewDownloadBtn = undefined
		this.#previewCloseBtn = undefined
		this.#isDragging = false
		this.#dragMoved = false
		this.#previewLoading.set(false)
	}

	#onRemove(): void {
		this.#previewToken++
		this.#teardownPreviewDialog()
		this.#previewOpenState.set(false)

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		const slotGroups: [BrComponent<any>[], Map<number, () => void>][] = [
			[this.#placeholderRefs, this.#placeholderSubs],
			[this.#fallbackRefs, this.#fallbackSubs],
			[this.#overlayRefs, this.#overlaySubs],
			[this.#captionRefs, this.#captionSubs],
		]
		for (const [refs, subs] of slotGroups) {
			refs.forEach(ref => ref.remove())
			refs.length = 0
			for (const fn of subs.values()) {
				fn()
			}

			subs.clear()
		}

		this.#brokenIcon?.remove()
		this.#retryBtn?.remove()
		this.#imgComp?.remove()
		this.#overlayComp?.remove()
		this.#captionComp?.remove()
		this.#frameComp?.remove()

		this.#ref = undefined
		this.#frameComp = undefined
		this.#frameEl = undefined
		this.#pictureEl = undefined
		this.#imgComp = undefined
		this.#imgEl = undefined
		this.#placeholderEl = undefined
		this.#lqipImgEl = undefined
		this.#skeletonEl = undefined
		this.#fallbackEl = undefined
		this.#defaultFallback = undefined
		this.#brokenIcon = undefined
		this.#retryBtn = undefined
		this.#overlayComp = undefined
		this.#overlayEl = undefined
		this.#captionComp = undefined
		this.#captionEl = undefined
		this.#resolvedOptions = undefined
		this.#localeState = undefined
	}

	/** Scoped default provider propagating `BrImageDefaultOptions` to descendant `BrImage` components. */
	static Default: BrDefaultProvider<BrImageDefaultOptions> = _imageDefault.Default

	/** CSS class names applied by `BrImage`. */
	static Classes = {
		Image  : 'br:image',
		Preview: 'br:image-preview',
	} as const

	/** Custom `br:*` attributes written by `BrImage` on its root element. */
	static Attributes = {
		State  : 'br:state',
		Fit    : 'br:fit',
		Preview: 'br:preview',
		Fade   : 'br:fade',
	} as const

	/** CSS custom properties written by `BrImage` for layout and framing. */
	static CSSVars = {
		AspectRatio: '--br-image-aspect-ratio',
		Position   : '--br-image-position',
	} as const

	/** Loading lifecycle state constants for `br:state`. */
	static State = {
		Idle   : 'idle',
		Loading: 'loading',
		Loaded : 'loaded',
		Error  : 'error',
	} as const

	/** Object-fit sizing presets for `fit` and `br:fit`. */
	static Fit = {
		Contain  : 'contain',
		Cover    : 'cover',
		Fill     : 'fill',
		None     : 'none',
		ScaleDown: 'scale-down',
	} as const

	/** Native image loading hint constants for `loading`. */
	static Loading = {
		Eager: 'eager',
		Lazy : 'lazy',
	} as const

	/** Native image decoding hint constants for `decoding`. */
	static Decoding = {
		Async: 'async',
		Sync : 'sync',
		Auto : 'auto',
	} as const

	/** Native image fetch priority constants for `fetchPriority`. */
	static FetchPriority = {
		High: 'high',
		Low : 'low',
		Auto: 'auto',
	} as const
}