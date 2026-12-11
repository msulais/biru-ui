import type { OptionalStateData } from "../../utils/state.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrLocale } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import {
	ClosedCaption,
	ClosedCaptionFilled,
	Download,
	Fullscreen,
	FullscreenExit,
	PauseFilled,
	PictureInPictureAlt,
	PictureInPictureAltFilled,
	PlayArrowFilled,
	Replay,
	RestartAlt,
	Settings,
	SettingsFilled,
	Speed,
	Subtitles,
	VolumeDownFilled,
	VolumeOffFilled,
	VolumeUpFilled,
} from "../../enums/icons.enum.ts"
import { withoutDefaults, type BrComponent } from "../component/component.ts"
import { BrButton } from "../button/button.ts"
import { BrCircularProgressIndicator } from "../circular-progress-indicator/circular-progress-indicator.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import { BrLinearProgressIndicator } from "../linear-progress-indicator/linear-progress-indicator.ts"
import {
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrSubMenu,
} from "../menu/menu.ts"
import { BrPopover } from "../popover/popover.ts"
import { BrSlider } from "../slider/slider.ts"
import { BrTooltip, type BrTooltipContent } from "../tooltip/tooltip.ts"
import { manageChildren, renderChildren } from "../_utils.ts"
import './video.css.ts'

/** Media `<source>` descriptor accepted by `BrVideoOptions.sources`. */
export type BrVideoSource = {
	src   : string
	type ?: string
	media?: string
}

/** Text `<track>` descriptor accepted by `BrVideoOptions.tracks`. */
export type BrVideoTrack = {
	src     : string
	label   : string
	kind   ?: TextTrackKind
	srclang?: string
	default?: boolean
}

/** Playback lifecycle state values exposed via `BrVideo.State` and `br:state`. */
export type BrVideoState = (typeof BrVideo.State)[keyof typeof BrVideo.State]

/** Object-fit sizing preset values exposed via `BrVideo.Fit` and `br:fit`. */
export type BrVideoFit = (typeof BrVideo.Fit)[keyof typeof BrVideo.Fit]

/** Native media preload hint values exposed via `BrVideo.Preload`. */
export type BrVideoPreload = (typeof BrVideo.Preload)[keyof typeof BrVideo.Preload]

/** Control bar rendering mode values exposed via `BrVideo.Controls`. */
export type BrVideoControlsMode =
	(typeof BrVideo.Controls)[keyof typeof BrVideo.Controls]

/** CORS mode accepted by `BrVideoOptions.crossOrigin`. */
export type BrVideoCrossOrigin = 'anonymous' | 'use-credentials'

/** Internal descendant element options accepted by `BrVideoOptions.parts`. */
export type BrVideoParts = {
	video   ?: BrElementOptions<'video'>
	controls?: BrElementOptions<'div'>
	overlay ?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrVideo`, supporting reactive media sources,
 * two-way playback `State` bindings, custom HUD controls, touch double-tap
 * seeking, keyboard shortcuts, and `parts` alongside `BrElementOptions<'div'>`.
 */
export type BrVideoOptions = BrElementOptions<'div'> & {
	src            ?: OptionalStateData<string>
	sources        ?: OptionalStateData<readonly BrVideoSource[]>
	tracks         ?: OptionalStateData<readonly BrVideoTrack[]>
	poster         ?: OptionalStateData<string>
	preload        ?: OptionalStateData<BrVideoPreload>
	fit            ?: OptionalStateData<BrVideoFit>
	aspectRatio    ?: OptionalStateData<string>
	autoplay       ?: OptionalStateData<boolean>
	loop           ?: OptionalStateData<boolean>
	playsInline    ?: OptionalStateData<boolean>
	crossOrigin    ?: OptionalStateData<BrVideoCrossOrigin>
	playing        ?: OptionalStateData<boolean>
	currentTime    ?: OptionalStateData<number>
	volume         ?: OptionalStateData<number>
	muted          ?: OptionalStateData<boolean>
	playbackRate   ?: OptionalStateData<number>
	fullscreen     ?: OptionalStateData<boolean>
	controls       ?: OptionalStateData<boolean | BrVideoControlsMode>
	autoHideDelay  ?: OptionalStateData<number>
	playbackRates  ?: OptionalStateData<readonly number[]>
	seekStep       ?: OptionalStateData<number>
	doubleTapSeek  ?: OptionalStateData<number>
	allowFullscreen?: OptionalStateData<boolean>
	allowPip       ?: OptionalStateData<boolean>
	allowSpeed     ?: OptionalStateData<boolean>
	allowDownload  ?: OptionalStateData<boolean>
	overlay        ?: OptionalComponentChildren
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	parts          ?: BrVideoParts
}

/** Scoped default options inherited by descendant `BrVideo` instances via `BrVideo.Default`. */
export type BrVideoDefaultOptions = Pick<
	BrVideoOptions,
	| 'style'
	| 'preload'
	| 'fit'
	| 'aspectRatio'
	| 'playsInline'
	| 'controls'
	| 'autoHideDelay'
	| 'playbackRates'
	| 'seekStep'
	| 'doubleTapSeek'
	| 'allowFullscreen'
	| 'allowPip'
	| 'allowSpeed'
	| 'allowDownload'
>

const _videoDefault: BrDefaultScope<BrVideoDefaultOptions> = createDefaultScope('br:video:default')

const DEFAULT_AUTO_HIDE_DELAY = 2500
const DEFAULT_SEEK_STEP = 5
const DEFAULT_DOUBLE_TAP_SEEK = 10
const DEFAULT_PLAYBACK_RATES: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2]
const TOUCH_DOUBLE_TAP_WINDOW_MS = 320
const TOUCH_STREAK_WINDOW_MS = 500
const TOUCH_SINGLE_TAP_DELAY_MS = 260
const TOUCH_BADGE_HIDE_DELAY_MS = 700

type _TouchZone = 'left' | 'center' | 'right'

function _readValue<T>(v: OptionalStateData<T>): T | undefined {
	return v instanceof State ? v.value : v
}

function _clampVolume(raw: unknown): number {
	if (typeof raw !== 'number' || !Number.isFinite(raw)) {
		return 1
	}

	return Math.min(1, Math.max(0, raw))
}

function _clampRate(raw: unknown): number {
	if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
		return 1
	}

	return Math.min(16, Math.max(0.1, raw))
}

function _normalizePositiveNumber(raw: unknown, fallback: number): number {
	if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
		return fallback
	}

	return raw
}

function _normalizeDelay(raw: unknown): number {
	if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
		return DEFAULT_AUTO_HIDE_DELAY
	}

	return raw
}

function _formatTime(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds < 0) {
		return '0:00'
	}

	const total = Math.floor(seconds)
	const hours = Math.floor(total / 3600)
	const minutes = Math.floor((total % 3600) / 60)
	const secs = total % 60
	const padSecs = String(secs).padStart(2, '0')
	if (hours > 0) {
		const padMins = String(minutes).padStart(2, '0')
		return `${hours}:${padMins}:${padSecs}`
	}

	return `${minutes}:${padSecs}`
}

function _isEditableTarget(target: EventTarget | null): boolean {
	if (!target || typeof target !== 'object') {
		return false
	}

	const el = target as Element & { isContentEditable?: boolean }
	if (el.isContentEditable) {
		return true
	}

	const tag = el.tagName?.toUpperCase()
	if (tag === 'TEXTAREA' || tag === 'SELECT') {
		return true
	}

	if (tag === 'INPUT') {
		const input = el as HTMLInputElement
		return input.type !== 'range'
	}

	return false
}

function _hasActiveTracks(tracks: readonly BrVideoTrack[]): boolean {
	return tracks.length > 0
}

function _normalizeControlsMode(raw: unknown): 'custom' | 'native' | 'none' {
	if (raw === false) {
		return 'none'
	}

	if (raw === BrVideo.Controls.Native) {
		return 'native'
	}

	return 'custom'
}

/**
 * Custom-controlled HTML5 `<video>` player component supporting reactive two-way
 * playback `State` bindings, custom floating HUD controls, touchscreen double-tap
 * seeking, keyboard shortcuts, captions, playback speed popover, PiP, and fullscreen.
 */
export class BrVideo extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#localeState    ?: State<BrLocale>
	#errorTextEl    ?: HTMLSpanElement
	#videoComp      ?: BrElement<'video'>
	#videoEl        ?: HTMLVideoElement
	#overlayComp    ?: BrElement<'div'>
	#overlayEl      ?: HTMLDivElement
	#stageEl        ?: HTMLDivElement
	#controlsComp   ?: BrElement<'div'>
	#controlsEl     ?: HTMLDivElement
	#bufferIndicator?: BrLinearProgressIndicator
	#bufferingSpin  ?: BrCircularProgressIndicator
	#tooltipEl      ?: HTMLSpanElement
	#seekBackEl     ?: HTMLSpanElement
	#seekFwdEl      ?: HTMLSpanElement
	#timeBtnComp    ?: BrElement<'button'>
	#timeBtnEl      ?: HTMLButtonElement
	#retryBtn       ?: BrButton
	#playBtn        ?: BrButton
	#volumeBtn      ?: BrButton
	#muteBtn        ?: BrButton
	#ccBtn          ?: BrButton
	#settingsBtn    ?: BrButton
	#pipBtn         ?: BrButton
	#fsBtn          ?: BrButton
	#scrubberSlider ?: BrSlider
	#volumeSlider   ?: BrSlider
	#volumePopover  ?: BrPopover
	#settingsMenu   ?: BrMenu
	#controlTooltips : BrTooltip[] = []

	#options            : BrVideoOptions
	#resolvedOptions   ?: BrVideoOptions
	#subscribers        : (() => void)[] = []
	#overlayRefs        : BrComponent<any>[] = []
	#overlaySubscribers = new Map<number, () => void>()
	#settingsMenuItems  = new State<BrComponent<any>[]>([])
	#bufferedEndState   = new State<number>(0)
	#downloadUrlState   = new State<string | undefined>(undefined)

	#playbackState      = new State<BrVideoState>('idle')
	#controlsVisible    = new State<boolean>(true)
	#controlsHidden     = State.computed(() => (
		!this.#controlsVisible.value && this.#playbackState.value === BrVideo.State.Playing
	))
	#bufferingState     = new State<boolean>(false)
	#durationState      = new State<number>(0)
	#currentTimeState   = new State<number>(0)
	#scrubberState      = new State<number>(0)
	#volumeState        = new State<number>(1)
	#mutedState         = new State<boolean>(false)
	#effectiveVolState  = new State<number>(1)
	#rateState          = new State<number>(1)
	#loopState          = new State<boolean>(false)
	#fullscreenState    = new State<boolean>(false)
	#pipState           = new State<boolean>(false)
	#volumeOpen         = new State<boolean>(false)
	#settingsOpen       = new State<boolean>(false)
	#showRemaining      = new State<boolean>(false)
	#activeTrackIndex   = new State<number>(-1)
	#hasPlayed          = false
	#hasError           = false
	#isScrubbing        = false
	#syncingFromMedia   = false
	#syncingScrubber    = false
	#syncingVolume      = false
	#sourceInitialized  = false

	#lastPointerX      ?: number
	#lastPointerY      ?: number
	#autoHideTimer     ?: ReturnType<typeof setTimeout>
	#touchTapTimer     ?: ReturnType<typeof setTimeout>
	#touchSeekHideTimer?: ReturnType<typeof setTimeout>
	#lastTapTime        = 0
	#lastTapZone       ?: _TouchZone
	#seekStreakZone    ?: _TouchZone
	#seekStreakTime     = 0
	#seekStreakDelta    = 0
	#suppressClickUntil = 0

	/** Creates a custom video player component with `BrVideoOptions`. */
	constructor(options: BrVideoOptions = {}) {
		super('div', options, undefined, _videoDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `<video>` DOM element when mounted, or `undefined` when removed. */
	public get videoElement(): HTMLVideoElement | undefined {
		return this.#videoEl
	}

	/** Whether media is currently playing. */
	public get isPlaying(): boolean {
		return this.#playbackState.value === BrVideo.State.Playing
	}

	/** Whether media is currently paused (or idle/ended). */
	public get isPaused(): boolean {
		return this.#videoEl?.paused ?? true
	}

	/** Whether playback has reached the end of the media. */
	public get isEnded(): boolean {
		return this.#playbackState.value === BrVideo.State.Ended
	}

	/** Whether media is currently stalled or waiting for data. */
	public get isBuffering(): boolean {
		return this.#bufferingState.value
	}

	/** Whether audio output is currently muted. */
	public get isMuted(): boolean {
		return this.#mutedState.value
	}

	/** Whether this video player container is currently in fullscreen mode. */
	public get isFullscreen(): boolean {
		return this.#fullscreenState.value
	}

	/** Total media duration in seconds (`0` while unknown or non-finite). */
	public get duration(): number {
		return this.#durationState.value
	}

	/** Current playback position in seconds. */
	public get currentTime(): number {
		return this.#currentTimeState.value
	}

	/** Current audio volume in `[0, 1]`. */
	public get volume(): number {
		return this.#volumeState.value
	}

	/** Current playback speed multiplier. */
	public get playbackRate(): number {
		return this.#rateState.value
	}

	/** Native `TimeRanges` of buffered media when mounted, or `undefined`. */
	public get buffered(): TimeRanges | undefined {
		return this.#videoEl?.buffered
	}

	/** Starts or resumes video playback, returning the media `play()` promise. */
	public play(): Promise<void> {
		const video = this.#videoEl
		if (!video) {
			return Promise.resolve()
		}

		this.#hasError = false
		try {
			const res = video.play()
			if (res && typeof res.catch === 'function') {
				return res.catch(() => {
					this.#syncPlaybackState()
				})
			}

			return Promise.resolve()
		}
		catch {
			this.#syncPlaybackState()
			return Promise.resolve()
		}
	}

	/** Pauses video playback. */
	public pause(): void {
		this.#videoEl?.pause()
	}

	/** Toggles between playing and paused (restarting from `0` when ended). */
	public togglePlay(): void {
		const video = this.#videoEl
		if (!video) {
			return
		}

		if (video.paused || video.ended) {
			if (video.ended) {
				this.seek(0)
			}

			void this.play()
		}
		else {
			this.pause()
		}
	}

	/** Seeks to `seconds` clamped within `[0, duration]` (or `[0, Infinity)` if unknown). */
	public seek(seconds: number): void {
		const video = this.#videoEl
		const raw = Number.isFinite(seconds) ? seconds : 0
		const dur = this.#durationState.value
		const target = dur > 0 ? Math.min(dur, Math.max(0, raw)) : Math.max(0, raw)
		if (video) {
			video.currentTime = target
		}

		this.#applyCurrentTime(target)
		if (this.#playbackState.value === BrVideo.State.Ended && target < dur) {
			this.#playbackState.set(BrVideo.State.Paused)
		}
	}

	/** Shifts playback position by `delta` seconds relative to `currentTime`. */
	public seekBy(delta: number): void {
		if (!Number.isFinite(delta)) {
			return
		}

		this.seek(this.#currentTimeState.value + delta)
	}

	/** Toggles audio mute state and syncs `muted` `State`. */
	public toggleMute(): void {
		const next = !this.#mutedState.value
		this.#setMuted(next)
	}

	/** Enters or exits fullscreen mode for the player container. */
	public toggleFullscreen(): Promise<void> {
		const ref = this.#ref
		if (!ref || !this.#isFeatureEnabled('allowFullscreen', true)) {
			return Promise.resolve()
		}

		if (typeof document === 'undefined') {
			return Promise.resolve()
		}

		if (document.fullscreenElement === ref) {
			if (typeof document.exitFullscreen === 'function') {
				return Promise.resolve(document.exitFullscreen()).catch(() => undefined)
			}

			return Promise.resolve()
		}

		if (typeof ref.requestFullscreen === 'function') {
			return Promise.resolve(ref.requestFullscreen()).catch(() => undefined)
		}

		return Promise.resolve()
	}

	/** Enters or exits Picture-in-Picture mode for the `<video>` element. */
	public togglePip(): Promise<void> {
		const video = this.#videoEl
		if (!video || !this.#isFeatureEnabled('allowPip', true)) {
			return Promise.resolve()
		}

		if (typeof document === 'undefined') {
			return Promise.resolve()
		}

		const doc = document as Document & {
			pictureInPictureElement?: Element | null
			exitPictureInPicture   ?: () => Promise<void>
		}
		if (doc.pictureInPictureElement === video) {
			if (typeof doc.exitPictureInPicture === 'function') {
				return Promise.resolve(doc.exitPictureInPicture()).catch(() => undefined)
			}

			return Promise.resolve()
		}

		const reqPip = (video as HTMLVideoElement & {
			requestPictureInPicture?: () => Promise<unknown>
		}).requestPictureInPicture
		if (typeof reqPip === 'function') {
			return Promise.resolve(reqPip.call(video)).then(() => undefined).catch(() => undefined)
		}

		return Promise.resolve()
	}

	#isFeatureEnabled(
		key: 'allowFullscreen' | 'allowPip' | 'allowSpeed' | 'allowDownload',
		fallback: boolean
	): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const val = _readValue(opt?.[key])
		return val ?? fallback
	}

	#resolvePlaybackRates(): readonly number[] {
		const opt = this.#resolvedOptions ?? this.#options
		const rates = _readValue(opt?.playbackRates)
		if (!rates || rates.length === 0) {
			return DEFAULT_PLAYBACK_RATES
		}

		const filtered = rates.filter(r => typeof r === 'number' && Number.isFinite(r) && r > 0)
		return filtered.length > 0 ? filtered : DEFAULT_PLAYBACK_RATES
	}

	#resolveSeekStep(): number {
		const opt = this.#resolvedOptions ?? this.#options
		return _normalizePositiveNumber(_readValue(opt?.seekStep), DEFAULT_SEEK_STEP)
	}

	#resolveDoubleTapSeek(): number {
		const opt = this.#resolvedOptions ?? this.#options
		return _normalizePositiveNumber(
			_readValue(opt?.doubleTapSeek),
			DEFAULT_DOUBLE_TAP_SEEK
		)
	}

	#resolveTracks(): readonly BrVideoTrack[] {
		const opt = this.#resolvedOptions ?? this.#options
		return _readValue(opt?.tracks) ?? []
	}

	#resolveDownloadUrl(): string | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		const direct = _readValue(opt?.src)
		if (direct) {
			return direct
		}

		const sources = _readValue(opt?.sources)
		return sources?.[0]?.src
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _videoDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#localeState = resolveLocaleState(ref)
		this.#ref = ref
		this.#hasPlayed = false
		this.#hasError = false
		this.#sourceInitialized = false
		this.#playbackState.set(BrVideo.State.Idle)
		this.#controlsVisible.set(true)
		this.#volumeOpen.set(false)
		this.#settingsOpen.set(false)
		this.#ref.classList.add(BrVideo.Classes.Video)
		if (this.#ref.getAttribute('role') === null) {
			this.#ref.setAttribute('role', 'region')
		}

		if (this.#ref.getAttribute('tabindex') === null) {
			this.#ref.setAttribute('tabindex', '0')
		}

		this.#buildDOM(opt)
		this.#bindMediaEvents()
		this.#bindRootEvents()
		this.#subscribeOptions(opt)
		this.#syncInitialState(opt)
		this.#updateRootAttributes()
		this.#updateTimeText()
		this.#updateBufferedBar()
		this.#rebuildSettingsMenu()
		this.#subscribers.push(this.#localeState.subscribe(() => {
			if (this.#errorTextEl) {
				this.#errorTextEl.textContent = this.#localeState?.value.video.error
					?? 'Unable to play video.'
			}
			this.#rebuildSettingsMenu()
		}))
		this.#sourceInitialized = true
		this.#scheduleAutoHide()
	}

	#buildDOM(opt: BrVideoOptions | undefined): void {
		const ref = this.#ref!
		const videoComp = new BrElement('video', opt?.parts?.video)
		this.#videoComp = videoComp
		const videoEl = videoComp.element()
		this.#videoEl = videoEl

		const overlayComp = new BrElement('div', opt?.parts?.overlay)
		this.#overlayComp = overlayComp
		const overlayEl = overlayComp.element()
		overlayEl.setAttribute('br:slot', 'overlay')
		this.#overlayEl = overlayEl

		manageChildren(
			opt?.overlay,
			this.#overlayRefs,
			this.#subscribers,
			this.#overlaySubscribers,
			() => this.#syncOverlaySlot()
		)

		withoutDefaults(() => {
			this.#buildStageLayer()
			this.#buildControlsLayer(opt)
			this.#buildVolumePopover()
			this.#buildSettingsPopover()
		})

		const children: Node[] = [videoEl]
		if (this.#overlayRefs.length > 0) {
			children.push(this.#overlayEl)
		}

		children.push(this.#stageEl!, this.#controlsEl!)
		ref.append(...children)
		this.#syncOverlaySlot()
	}

	#buildStageLayer(): void {
		const stage = document.createElement('div')
		stage.setAttribute('br:layer', 'stage')
		this.#stageEl = stage

		const seekBack = document.createElement('span')
		seekBack.setAttribute('br:seek', 'backward')
		seekBack.setAttribute('aria-hidden', 'true')
		this.#seekBackEl = seekBack

		const seekFwd = document.createElement('span')
		seekFwd.setAttribute('br:seek', 'forward')
		seekFwd.setAttribute('aria-hidden', 'true')
		this.#seekFwdEl = seekFwd

		const spinner = new BrCircularProgressIndicator({
			ariaLabel: 'Buffering',
		})
		this.#bufferingSpin = spinner

		const errorBox = document.createElement('div')
		errorBox.setAttribute('br:error', '')
		errorBox.setAttribute('role', 'alert')
		const errorText = document.createElement('span')
		errorText.textContent = this.#localeState?.value.video.error ?? 'Unable to play video.'
		this.#errorTextEl = errorText
		const retryText = State.computed(() => this.#localeState?.value.video.retry ?? 'Retry')
		const retryBtn = new BrButton({
			variant: [BrButton.Variant.Outlined],
			events: {
				click: (ev) => {
					ev.stopPropagation()
					this.#retryLoad()
				},
			},
		}, [new BrIcon(RestartAlt), retryText])
		this.#retryBtn = retryBtn
		errorBox.append(errorText, retryBtn.element())

		stage.append(
			seekBack,
			spinner.element(),
			errorBox,
			seekFwd
		)
	}

	#buildControlsLayer(opt: BrVideoOptions | undefined): void {
		const controlsComp = new BrElement('div', opt?.parts?.controls)
		this.#controlsComp = controlsComp
		const controlsEl = controlsComp.element()
		controlsEl.setAttribute('br:layer', 'controls')
		this.#controlsEl = controlsEl

		// Timeline row
		const timelineRow = document.createElement('div')
		timelineRow.setAttribute('br:row', 'timeline')

		const bufferIndicator = new BrLinearProgressIndicator({
			min: 0,
			max: State.computed(() => (
				this.#durationState.value > 0 ? this.#durationState.value : 100
			)),
			value: State.computed<number | undefined>(() => (
				this.#bufferingState.value ? undefined : 0
			)),
			buffer: this.#bufferedEndState,
			ariaLabel: 'Video buffering progress',
		})
		this.#bufferIndicator = bufferIndicator

		const tooltipEl = document.createElement('span')
		tooltipEl.setAttribute('br:tooltip', '')
		tooltipEl.setAttribute('aria-hidden', 'true')
		this.#tooltipEl = tooltipEl

		const scrubberMax = State.computed(() => (
			this.#durationState.value > 0 ? this.#durationState.value : 1
		))
		const scrubberDisabled = State.computed(() => this.#durationState.value <= 0)
		const scrubberValueText = State.computed(() => (
			`${_formatTime(this.#currentTimeState.value)} of ${_formatTime(this.#durationState.value)}`
		))

		const scrubber = new BrSlider({
			min: 0,
			max: scrubberMax,
			step: 'any',
			value: this.#scrubberState,
			disabled: scrubberDisabled,
			ariaLabel: 'Seek',
			ariaValueText: scrubberValueText,
			inputEvents: {
				pointerdown: () => {
					this.#isScrubbing = true
					this.#showControls()
				},
				pointerup: () => {
					this.#isScrubbing = false
					this.#scheduleAutoHide()
				},
				pointercancel: () => {
					this.#isScrubbing = false
					this.#scheduleAutoHide()
				},
				change: () => {
					this.#isScrubbing = false
					this.#scheduleAutoHide()
				},
			},
		})
		this.#scrubberSlider = scrubber

		const sbScrubber = this.#scrubberState.subscribe(val => {
			if (this.#syncingScrubber) {
				return
			}

			this.seek(val)
			this.#updatePreviewTooltip(val)
		})
		this.#subscribers.push(sbScrubber)

		timelineRow.addEventListener('pointermove', (ev) => this.#onTimelinePointerMove(ev))
		timelineRow.addEventListener('pointerleave', () => {
			timelineRow.removeAttribute('br:preview')
		})
		timelineRow.append(bufferIndicator.element(), tooltipEl, scrubber.element())

		// Bottom bar row
		const barRow = document.createElement('div')
		barRow.setAttribute('br:row', 'bar')

		const startGroup = document.createElement('div')
		startGroup.setAttribute('br:group', 'start')

		const playIcon = State.computed<string>(() => {
			const s = this.#playbackState.value
			if (s === BrVideo.State.Playing) {
				return PauseFilled
			}

			if (s === BrVideo.State.Ended) {
				return Replay
			}

			return PlayArrowFilled
		})
		const playLabel = State.computed(() => {
			const v = this.#localeState?.value.video
			const s = this.#playbackState.value
			if (s === BrVideo.State.Playing) {
				return v?.pause ?? 'Pause'
			}

			if (s === BrVideo.State.Ended) {
				return v?.replay ?? 'Replay'
			}

			return v?.play ?? 'Play'
		})
		const playBtn = new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: {
				'aria-label': playLabel,
				'br:action': 'play',
			},
			events: {
				click: () => this.togglePlay(),
			},
		}, [new BrIcon(playIcon)])
		this.#playBtn = playBtn

		// Volume trigger button (opens floating BrPopover)
		const volumeLabel = State.computed(() => this.#localeState?.value.video.volume ?? 'Volume')
		const volumeBtn = new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: {
				'aria-expanded': State.computed(() => String(this.#volumeOpen.value)),
				'aria-haspopup': 'dialog',
				'aria-label': volumeLabel,
				'br:action': 'volume',
			},
			events: {
				click: (ev) => {
					ev.stopPropagation()
					const popover = this.#volumePopover
					if (!popover) {
						return
					}

					if (popover.isOpen) {
						popover.hide()
					}
					else {
						withoutDefaults(() => {
							void BrPopover.open(popover, {
								anchor: volumeBtn,
								source: volumeBtn.element(),
								container: this.#ref,
							})
						})
					}
				},
			},
		}, [new BrIcon(this.#createVolumeIcon())])
		this.#volumeBtn = volumeBtn

		// Timecode toggle button
		const timeBtnComp = new BrElement('button', {
			attributes: {
				type: 'button',
				'br:time': '',
				'aria-label': 'Toggle remaining time',
			},
			events: {
				click: () => {
					this.#showRemaining.set(v => !v)
				},
			},
		})
		this.#timeBtnComp = timeBtnComp
		this.#timeBtnEl = timeBtnComp.element()

		const playTip = this.#wrapControlTooltip(
			State.computed(() => `${playLabel.value} (K)`),
			playBtn
		)
		const volumeTip = this.#wrapControlTooltip(
			volumeLabel,
			volumeBtn,
			State.computed(() => this.#controlsHidden.value || this.#volumeOpen.value)
		)
		const timeTip = this.#wrapControlTooltip(
			State.computed(() => {
				const v = this.#localeState?.value.video
				return this.#showRemaining.value
					? (v?.showElapsedTime ?? 'Show elapsed time')
					: (v?.showRemainingTime ?? 'Show remaining time')
			}),
			timeBtnComp
		)

		startGroup.append(...playTip.nodes(), ...volumeTip.nodes(), ...timeTip.nodes())

		// End group
		const endGroup = document.createElement('div')
		endGroup.setAttribute('br:group', 'end')

		const ccIcon = State.computed<string>(() => (
			this.#activeTrackIndex.value >= 0 ? ClosedCaptionFilled : ClosedCaption
		))
		const captionsLabel = State.computed(() => (
			this.#localeState?.value.video.captions ?? 'Captions'
		))
		const ccBtn = new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: {
				'aria-label': captionsLabel,
				'aria-pressed': State.computed(() => String(this.#activeTrackIndex.value >= 0)),
				'br:action': 'captions',
			},
			events: {
				click: () => this.#toggleCaptions(),
			},
		}, [new BrIcon(ccIcon)])
		this.#ccBtn = ccBtn

		const settingsIcon = State.computed<string>(() => (
			this.#settingsOpen.value ? SettingsFilled : Settings
		))
		const settingsLabel = State.computed(() => (
			this.#localeState?.value.video.settings ?? 'Settings'
		))
		const settingsBtn = new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: {
				'aria-expanded': State.computed(() => String(this.#settingsOpen.value)),
				'aria-haspopup': 'menu',
				'aria-label': settingsLabel,
				'br:action': 'settings',
			},
			events: {
				click: (ev) => {
					ev.stopPropagation()
					const menu = this.#settingsMenu
					if (!menu) {
						return
					}

					if (menu.isOpen) {
						menu.hide()
					}
					else {
						withoutDefaults(() => {
							void BrMenu.open(menu, {
								anchor: settingsBtn,
								source: settingsBtn.element(),
								container: this.#ref,
							})
						})
					}
				},
			},
		}, [new BrIcon(settingsIcon)])
		this.#settingsBtn = settingsBtn

		const pipIcon = State.computed<string>(() => (
			this.#pipState.value ? PictureInPictureAltFilled : PictureInPictureAlt
		))
		const pipLabel = State.computed(() => {
			const v = this.#localeState?.value.video
			return this.#pipState.value
				? (v?.exitPictureInPicture ?? 'Exit Picture-in-Picture')
				: (v?.pictureInPicture ?? 'Picture-in-Picture')
		})
		const pipBtn = new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: {
				'aria-label': pipLabel,
				'aria-pressed': State.computed(() => String(this.#pipState.value)),
				'br:action': 'pip',
			},
			events: {
				click: () => {
					void this.togglePip()
				},
			},
		}, [new BrIcon(pipIcon)])
		this.#pipBtn = pipBtn

		const fsIcon = State.computed<string>(() => (
			this.#fullscreenState.value ? FullscreenExit : Fullscreen
		))
		const fsLabel = State.computed(() => {
			const v = this.#localeState?.value.video
			return this.#fullscreenState.value
				? (v?.exitFullscreen ?? 'Exit fullscreen')
				: (v?.fullscreen ?? 'Fullscreen')
		})
		const fsBtn = new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: {
				'aria-label': fsLabel,
				'aria-pressed': State.computed(() => String(this.#fullscreenState.value)),
				'br:action': 'fullscreen',
			},
			events: {
				click: () => {
					void this.toggleFullscreen()
				},
			},
		}, [new BrIcon(fsIcon)])
		this.#fsBtn = fsBtn

		const ccTip = this.#wrapControlTooltip(
			State.computed(() => {
				const v = this.#localeState?.value.video
				const text = this.#activeTrackIndex.value >= 0
					? (v?.turnOffCaptions ?? 'Turn off captions')
					: (v?.captions ?? 'Captions')
				return `${text} (C)`
			}),
			ccBtn
		)
		const settingsTip = this.#wrapControlTooltip(
			settingsLabel,
			settingsBtn,
			State.computed(() => this.#controlsHidden.value || this.#settingsOpen.value)
		)
		const pipTip = this.#wrapControlTooltip(pipLabel, pipBtn)
		const fsTip = this.#wrapControlTooltip(
			State.computed(() => `${fsLabel.value} (F)`),
			fsBtn
		)

		endGroup.append(
			...ccTip.nodes(),
			...settingsTip.nodes(),
			...pipTip.nodes(),
			...fsTip.nodes()
		)

		barRow.append(startGroup, endGroup)
		controlsEl.append(timelineRow, barRow)
	}

	#wrapControlTooltip(
		content: BrTooltipContent,
		trigger: BrComponent<any>,
		disabledState?: State<boolean>
	): BrTooltip {
		const tip = new BrTooltip({
			content,
			target: BrTooltip.Target.Anchor,
			position: BrTooltip.Position.CenterTop,
			gap: 8,
			container: this.#ref,
			disabled: disabledState ?? this.#controlsHidden,
		}, [trigger])
		this.#controlTooltips.push(tip)
		return tip
	}

	#createVolumeIcon(): State<string> {
		return State.computed<string>(() => {
			if (this.#mutedState.value || this.#volumeState.value === 0) {
				return VolumeOffFilled
			}

			return this.#volumeState.value < 0.5 ? VolumeDownFilled : VolumeUpFilled
		})
	}

	#bindPopoverAutoHide(openState: State<boolean>): void {
		const sbOpen = openState.subscribe(open => {
			if (open) {
				this.#showControls()
				this.#clearAutoHide()
			}
			else {
				this.#scheduleAutoHide()
			}
		})
		this.#subscribers.push(sbOpen)
	}

	#buildVolumePopover(): void {
		const muteLabel = State.computed(() => {
			const v = this.#localeState?.value.video
			return this.#mutedState.value
				? (v?.unmute ?? 'Unmute')
				: (v?.mute ?? 'Mute')
		})
		const muteBtn = new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: {
				'aria-label': muteLabel,
				'aria-pressed': State.computed(() => String(this.#mutedState.value)),
				'br:action': 'mute',
			},
			events: {
				click: () => this.toggleMute(),
			},
		}, [new BrIcon(this.#createVolumeIcon())])
		this.#muteBtn = muteBtn

		const volumeSlider = new BrSlider({
			min: 0,
			max: 1,
			step: 0.05,
			value: this.#effectiveVolState,
			ariaLabel: 'Volume',
			ariaValueText: State.computed(() => (
				`${Math.round(this.#effectiveVolState.value * 100)}%`
			)),
		})
		this.#volumeSlider = volumeSlider

		const sbVolSlider = this.#effectiveVolState.subscribe(val => {
			if (this.#syncingVolume) {
				return
			}

			this.#applyVolumeFromUI(val)
		})
		this.#subscribers.push(sbVolSlider)

		const muteTip = this.#wrapControlTooltip(
			State.computed(() => `${muteLabel.value} (M)`),
			muteBtn,
			State.computed(() => !this.#volumeOpen.value)
		)

		const popover = new BrPopover({
			mode: BrPopover.Mode.Auto,
			role: BrPopover.Role.Dialog,
			ariaLabel: 'Volume controls',
			position: BrPopover.Position.CenterTop,
			gap: 8,
			open: this.#volumeOpen,
			attributes: {
				'br:popover': 'volume',
			},
		}, [muteTip, volumeSlider])
		this.#volumePopover = popover

		this.#bindPopoverAutoHide(this.#volumeOpen)
	}

	#buildSettingsPopover(): void {
		const menu = new BrMenu({
			mode: BrPopover.Mode.Auto,
			ariaLabel: 'Video settings',
			position: BrPopover.Position.CenterTopToLeft,
			gap: 8,
			open: this.#settingsOpen,
		}, this.#settingsMenuItems)
		this.#settingsMenu = menu

		this.#bindPopoverAutoHide(this.#settingsOpen)
	}

	#rebuildSettingsMenu(): void {
		if (!this.#settingsMenu) {
			return
		}

		const nextItems: BrComponent<any>[] = []
		this.#downloadUrlState.set(this.#resolveDownloadUrl())

		const vLocale = this.#localeState?.value.video
		withoutDefaults(() => {
			let hasSubMenus = false

			if (this.#isFeatureEnabled('allowSpeed', true)) {
				hasSubMenus = true
				const rates = this.#resolvePlaybackRates()
				const normalLabel = vLocale?.normal ?? 'Normal'
				const normalRateLabel = vLocale?.normalRate ?? '1x (Normal)'
				const speedItems: BrComponent<any>[] = [
					new BrMenuItemHeader({}, [vLocale?.playbackSpeed ?? 'Playback speed']),
					...rates.map(rate => new BrMenuItemRadio({
						name: 'br-video-speed',
						value: String(rate),
						checked: State.computed(() => Math.abs(this.#rateState.value - rate) < 0.001),
						onChange: (checked) => {
							if (checked) {
								this.#setPlaybackRate(rate)
							}
						},
					}, [rate === 1 ? normalRateLabel : `${rate}x`])),
				]
				nextItems.push(new BrSubMenu({
					label: vLocale?.speed ?? 'Speed',
					leading: new BrIcon(Speed),
					trailing: State.computed(() => (
						this.#rateState.value === 1 ? normalLabel : `${this.#rateState.value}x`
					)),
					position: BrPopover.Position.LeftCenterToTop,
				}, speedItems))
			}

			const tracks = this.#resolveTracks()
			if (_hasActiveTracks(tracks)) {
				hasSubMenus = true
				const offLabel = vLocale?.off ?? 'Off'
				const captionsLabel = vLocale?.captions ?? 'Captions'
				const captionLabel = State.computed(() => {
					const idx = this.#activeTrackIndex.value
					return idx >= 0 && tracks[idx] ? tracks[idx].label : offLabel
				})
				const captionItems: BrComponent<any>[] = [
					new BrMenuItemHeader({}, [captionsLabel]),
					new BrMenuItemRadio({
						name: 'br-video-captions',
						value: 'off',
						checked: State.computed(() => this.#activeTrackIndex.value < 0),
						onChange: (checked) => {
							if (checked) {
								this.#selectTrack(-1)
							}
						},
					}, [offLabel]),
					...tracks.map((track, idx) => new BrMenuItemRadio({
						name: 'br-video-captions',
						value: String(idx),
						checked: State.computed(() => this.#activeTrackIndex.value === idx),
						onChange: (checked) => {
							if (checked) {
								this.#selectTrack(idx)
							}
						},
					}, [track.label])),
				]
				nextItems.push(new BrSubMenu({
					label: captionsLabel,
					leading: new BrIcon(Subtitles),
					trailing: captionLabel,
					position: BrPopover.Position.LeftCenterToTop,
				}, captionItems))
			}

			if (hasSubMenus) {
				nextItems.push(new BrMenuItemDivider())
			}

			nextItems.push(new BrMenuItemCheckBox({
				checked: this.#loopState,
				onChange: (checked) => this.#setLoop(checked),
			}, [vLocale?.loop ?? 'Loop']))

			if (this.#isFeatureEnabled('allowDownload', false) && this.#downloadUrlState.value) {
				nextItems.push(new BrMenuItem({
					href: this.#downloadUrlState,
					download: '',
					target: '_blank',
					rel: 'noopener noreferrer',
					leading: new BrIcon(Download),
				}, [vLocale?.download ?? 'Download']))
			}
		})

		this.#settingsMenuItems.set(nextItems)
		this.#updateActionVisibility()
	}

	#bindMediaEvents(): void {
		const video = this.#videoEl
		if (!video) {
			return
		}

		const on = (event: string, fn: EventListener) => {
			video.addEventListener(event, fn)
			this.#subscribers.push(() => video.removeEventListener(event, fn))
		}

		on('play', () => {
			this.#hasPlayed = true
			this.#hasError = false
			this.#syncPlaybackState()
			this.#scheduleAutoHide()
		})

		on('playing', () => {
			this.#hasPlayed = true
			this.#hasError = false
			this.#bufferingState.set(false)
			this.#syncPlaybackState()
			this.#scheduleAutoHide()
		})

		on('pause', () => {
			this.#bufferingState.set(false)
			this.#syncPlaybackState()
			this.#showControls()
			this.#clearAutoHide()
		})

		on('ended', () => {
			this.#bufferingState.set(false)
			this.#syncPlaybackState()
			this.#showControls()
			this.#clearAutoHide()
		})

		on('waiting', () => {
			this.#bufferingState.set(true)
			this.#updateRootAttributes()
		})

		on('stalled', () => {
			if (!video.paused) {
				this.#bufferingState.set(true)
				this.#updateRootAttributes()
			}
		})

		on('canplay', () => {
			this.#bufferingState.set(false)
			this.#updateRootAttributes()
		})

		on('seeking', () => {
			this.#updateBufferedBar()
		})

		on('seeked', () => {
			this.#bufferingState.set(false)
			this.#applyCurrentTime(video.currentTime)
			this.#updateRootAttributes()
		})

		on('timeupdate', () => {
			if (!this.#isScrubbing) {
				this.#applyCurrentTime(video.currentTime)
			}

			this.#updateBufferedBar()
		})

		on('loadedmetadata', () => {
			this.#hasError = false
			this.#syncDuration()
			this.#updateBufferedBar()
			this.#syncTextTrackModes()
			this.#updateRootAttributes()
		})

		on('durationchange', () => {
			this.#syncDuration()
		})

		on('progress', () => {
			this.#updateBufferedBar()
		})

		on('volumechange', () => {
			this.#syncingFromMedia = true
			const nextVol = _clampVolume(video.volume)
			const nextMuted = Boolean(video.muted)
			State.batch(() => {
				this.#volumeState.set(nextVol)
				this.#mutedState.set(nextMuted)
				this.#syncEffectiveVolume(nextVol, nextMuted)
				if (this.#options.volume instanceof State) {
					this.#options.volume.set(nextVol)
				}

				if (this.#options.muted instanceof State) {
					this.#options.muted.set(nextMuted)
				}
			})
			this.#syncingFromMedia = false
		})

		on('ratechange', () => {
			this.#syncingFromMedia = true
			const nextRate = _clampRate(video.playbackRate)
			State.batch(() => {
				this.#rateState.set(nextRate)
				if (this.#options.playbackRate instanceof State) {
					this.#options.playbackRate.set(nextRate)
				}
			})
			this.#syncingFromMedia = false
		})

		on('error', () => {
			this.#hasError = true
			this.#bufferingState.set(false)
			this.#syncPlaybackState()
			this.#showControls()
			this.#clearAutoHide()
		})

		on('enterpictureinpicture', () => {
			this.#pipState.set(true)
		})

		on('leavepictureinpicture', () => {
			this.#pipState.set(false)
		})
	}

	#bindRootEvents(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const onPointerMove = (ev: PointerEvent) => {
			if (ev.pointerType === 'touch') {
				return
			}

			if (
				typeof ev.clientX === 'number'
				&& typeof ev.clientY === 'number'
				&& ev.clientX === this.#lastPointerX
				&& ev.clientY === this.#lastPointerY
			) {
				return
			}

			if (typeof ev.clientX === 'number' && typeof ev.clientY === 'number') {
				this.#lastPointerX = ev.clientX
				this.#lastPointerY = ev.clientY
			}

			this.#showControls()
			this.#scheduleAutoHide()
		}
		const onPointerLeave = (ev: PointerEvent) => {
			if (ev.pointerType === 'touch') {
				return
			}

			this.#lastPointerX = undefined
			this.#lastPointerY = undefined
			if (
				this.isPlaying
				&& !this.#settingsOpen.value
				&& !this.#volumeOpen.value
				&& !this.#isScrubbing
			) {
				this.#scheduleAutoHide(400)
			}
		}
		const onFocusIn = () => {
			this.#showControls()
			this.#scheduleAutoHide()
		}
		const onFocusOut = () => {
			this.#scheduleAutoHide()
		}
		const onCanvasClick = (ev: MouseEvent) => {
			if (Date.now() < this.#suppressClickUntil) {
				return
			}

			if (this.#isInsideChrome(ev.target)) {
				return
			}

			if (_normalizeControlsMode(_readValue(this.#resolvedOptions?.controls)) === 'native') {
				return
			}

			this.togglePlay()
		}
		const onCanvasDblClick = (ev: MouseEvent) => {
			if (this.#isInsideChrome(ev.target)) {
				return
			}

			if (!this.#isFeatureEnabled('allowFullscreen', true)) {
				return
			}

			void this.toggleFullscreen()
		}
		const onPointerUp = (ev: PointerEvent) => this.#onTouchPointerUp(ev)
		const onKeyDown = (ev: KeyboardEvent) => this.#onKeyDown(ev)

		ref.addEventListener('pointermove', onPointerMove as EventListener)
		ref.addEventListener('pointerleave', onPointerLeave as EventListener)
		ref.addEventListener('focusin', onFocusIn)
		ref.addEventListener('focusout', onFocusOut)
		ref.addEventListener('click', onCanvasClick)
		ref.addEventListener('dblclick', onCanvasDblClick)
		ref.addEventListener('pointerup', onPointerUp as EventListener)
		ref.addEventListener('keydown', onKeyDown)

		this.#subscribers.push(() => {
			ref.removeEventListener('pointermove', onPointerMove as EventListener)
			ref.removeEventListener('pointerleave', onPointerLeave as EventListener)
			ref.removeEventListener('focusin', onFocusIn)
			ref.removeEventListener('focusout', onFocusOut)
			ref.removeEventListener('click', onCanvasClick)
			ref.removeEventListener('dblclick', onCanvasDblClick)
			ref.removeEventListener('pointerup', onPointerUp as EventListener)
			ref.removeEventListener('keydown', onKeyDown)
		})

		if (typeof document !== 'undefined') {
			const onFsChange = () => {
				const isFs = document.fullscreenElement === this.#ref
				this.#fullscreenState.set(isFs)
				if (this.#options.fullscreen instanceof State && !this.#syncingFromMedia) {
					this.#options.fullscreen.set(isFs)
				}
			}
			document.addEventListener('fullscreenchange', onFsChange)
			this.#subscribers.push(() => (
				document.removeEventListener('fullscreenchange', onFsChange)
			))
		}
	}

	#isInsideChrome(target: EventTarget | null): boolean {
		if (!target || typeof target !== 'object') {
			return false
		}

		const el = target as Element
		return Boolean(
			this.#controlsEl?.contains(el)
			|| (this.#volumePopover?.isOpen && this.#volumePopover.element().contains(el))
			|| (this.#settingsMenu?.isOpen && this.#settingsMenu.element().contains(el))
			|| this.#retryBtn?.element().contains(el)
		)
	}

	#onTouchPointerUp(ev: PointerEvent): void {
		if (ev.pointerType !== 'touch') {
			return
		}

		if (this.#isInsideChrome(ev.target)) {
			return
		}

		if (_normalizeControlsMode(_readValue(this.#resolvedOptions?.controls)) === 'native') {
			return
		}

		const stage = this.#stageEl
		if (!stage) {
			return
		}

		const now = Date.now()
		this.#suppressClickUntil = now + 450

		const rect = stage.getBoundingClientRect()
		const width = rect.width > 0 ? rect.width : 1
		const ratio = (ev.clientX - rect.left) / width
		const zone: _TouchZone = ratio < 0.35 ? 'left' : ratio > 0.65 ? 'right' : 'center'

		const isStreak = this.#seekStreakZone === zone
			&& now - this.#seekStreakTime <= TOUCH_STREAK_WINDOW_MS
		const isDoubleTap = this.#lastTapZone === zone
			&& now - this.#lastTapTime <= TOUCH_DOUBLE_TAP_WINDOW_MS

		if (zone !== 'center' && (isDoubleTap || isStreak)) {
			if (this.#touchTapTimer !== undefined) {
				clearTimeout(this.#touchTapTimer)
				this.#touchTapTimer = undefined
			}

			this.#lastTapTime = 0
			this.#lastTapZone = undefined
			this.#seekStreakZone = zone
			this.#seekStreakTime = now

			const step = this.#resolveDoubleTapSeek()
			const delta = zone === 'left' ? -step : step
			this.#seekStreakDelta += delta
			this.seekBy(delta)
			this.#showTouchSeekFeedback(zone, this.#seekStreakDelta)
			return
		}

		if (zone === 'center') {
			if (this.#touchTapTimer !== undefined) {
				clearTimeout(this.#touchTapTimer)
				this.#touchTapTimer = undefined
			}

			this.#lastTapTime = 0
			this.#lastTapZone = undefined
			this.togglePlay()
			return
		}

		this.#lastTapTime = now
		this.#lastTapZone = zone
		if (this.#touchTapTimer !== undefined) {
			clearTimeout(this.#touchTapTimer)
		}

		this.#touchTapTimer = setTimeout(() => {
			this.#touchTapTimer = undefined
			this.#lastTapZone = undefined
			this.togglePlay()
		}, TOUCH_SINGLE_TAP_DELAY_MS)
	}

	#showTouchSeekFeedback(zone: 'left' | 'right', totalDelta: number): void {
		const stage = this.#stageEl
		if (!stage) {
			return
		}

		const badge = zone === 'left' ? this.#seekBackEl : this.#seekFwdEl
		if (badge) {
			badge.textContent = totalDelta > 0 ? `+${totalDelta}s` : `${totalDelta}s`
		}

		stage.setAttribute('br:seek-active', zone === 'left' ? 'backward' : 'forward')
		if (this.#touchSeekHideTimer !== undefined) {
			clearTimeout(this.#touchSeekHideTimer)
		}

		this.#touchSeekHideTimer = setTimeout(() => {
			this.#touchSeekHideTimer = undefined
			this.#seekStreakZone = undefined
			this.#seekStreakDelta = 0
			this.#stageEl?.removeAttribute('br:seek-active')
		}, TOUCH_BADGE_HIDE_DELAY_MS)
	}

	#onKeyDown(ev: KeyboardEvent): void {
		if (_isEditableTarget(ev.target)) {
			return
		}

		this.#showControls()
		this.#scheduleAutoHide()

		const targetTag = (ev.target as Element | null)?.tagName?.toUpperCase()
		const isButton = targetTag === 'BUTTON' || targetTag === 'A'
		const isRange = targetTag === 'INPUT'
		const key = ev.key

		if (key === ' ' && !isButton) {
			ev.preventDefault()
			this.togglePlay()
			return
		}

		if (key === 'k' || key === 'K') {
			ev.preventDefault()
			this.togglePlay()
			return
		}

		if (key === 'ArrowLeft' && !isRange) {
			ev.preventDefault()
			this.seekBy(-this.#resolveSeekStep())
			return
		}

		if (key === 'ArrowRight' && !isRange) {
			ev.preventDefault()
			this.seekBy(this.#resolveSeekStep())
			return
		}

		if (key === 'j' || key === 'J') {
			ev.preventDefault()
			this.seekBy(-this.#resolveDoubleTapSeek())
			return
		}

		if (key === 'l' || key === 'L') {
			ev.preventDefault()
			this.seekBy(this.#resolveDoubleTapSeek())
			return
		}

		if (key === 'ArrowUp' && !isRange) {
			ev.preventDefault()
			this.#setVolume(this.#volumeState.value + 0.05)
			return
		}

		if (key === 'ArrowDown' && !isRange) {
			ev.preventDefault()
			this.#setVolume(this.#volumeState.value - 0.05)
			return
		}

		if (key === 'm' || key === 'M') {
			ev.preventDefault()
			this.toggleMute()
			return
		}

		if ((key === 'f' || key === 'F') && this.#isFeatureEnabled('allowFullscreen', true)) {
			ev.preventDefault()
			void this.toggleFullscreen()
			return
		}

		if ((key === 'c' || key === 'C') && _hasActiveTracks(this.#resolveTracks())) {
			ev.preventDefault()
			this.#toggleCaptions()
			return
		}

		if (key === 'Home') {
			ev.preventDefault()
			this.seek(0)
			return
		}

		if (key === 'End') {
			ev.preventDefault()
			this.seek(this.#durationState.value)
			return
		}

		if (key >= '0' && key <= '9' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
			const dur = this.#durationState.value
			if (dur > 0) {
				ev.preventDefault()
				this.seek((Number(key) / 10) * dur)
			}
		}
	}

	#subscribeOptions(opt: BrVideoOptions | undefined): void {
		const sub = <T>(
			prop: OptionalStateData<T> | undefined,
			fn: (v: T | undefined) => void
		) => {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(fn))
			}
		}

		sub(opt?.src, () => this.#syncMediaSources())
		sub(opt?.sources, () => this.#syncMediaSources())
		sub(opt?.tracks, () => {
			this.#syncMediaTracks()
			this.#rebuildSettingsMenu()
		})
		sub(opt?.poster, () => this.#syncVideoAttributes())
		sub(opt?.preload, () => this.#syncVideoAttributes())
		sub(opt?.autoplay, () => this.#syncVideoAttributes())
		sub(opt?.playsInline, () => this.#syncVideoAttributes())
		sub(opt?.crossOrigin, () => this.#syncVideoAttributes())
		sub(opt?.controls, () => {
			this.#syncVideoAttributes()
			this.#updateRootAttributes()
		})
		sub(opt?.fit, () => this.#updateRootAttributes())
		sub(opt?.aspectRatio, () => this.#updateRootAttributes())
		sub(opt?.ariaLabel, () => this.#updateRootAttributes())
		sub(opt?.ariaLabelledBy, () => this.#updateRootAttributes())
		sub(opt?.ariaDescribedBy, () => this.#updateRootAttributes())

		sub(opt?.loop, v => {
			this.#setLoop(Boolean(v))
		})

		sub(opt?.playing, v => {
			if (this.#syncingFromMedia) {
				return
			}

			if (v) {
				void this.play()
			}
			else {
				this.pause()
			}
		})

		sub(opt?.currentTime, v => {
			if (this.#syncingFromMedia || v === undefined || !Number.isFinite(v)) {
				return
			}

			if (Math.abs(v - this.#currentTimeState.value) > 0.01) {
				this.seek(v)
			}
		})

		sub(opt?.volume, v => {
			if (this.#syncingFromMedia) {
				return
			}

			this.#setVolume(_clampVolume(v))
		})

		sub(opt?.muted, v => {
			if (this.#syncingFromMedia) {
				return
			}

			this.#setMuted(Boolean(v))
		})

		sub(opt?.playbackRate, v => {
			if (this.#syncingFromMedia) {
				return
			}

			this.#setPlaybackRate(_clampRate(v))
		})

		sub(opt?.fullscreen, v => {
			const target = Boolean(v)
			if (target !== this.#fullscreenState.value) {
				void this.toggleFullscreen()
			}
		})

		sub(opt?.playbackRates, () => this.#rebuildSettingsMenu())
		sub(opt?.allowSpeed, () => this.#rebuildSettingsMenu())
		sub(opt?.allowDownload, () => this.#rebuildSettingsMenu())
		sub(opt?.allowFullscreen, () => this.#updateActionVisibility())
		sub(opt?.allowPip, () => this.#updateActionVisibility())

		this.#subscribers.push(
			this.#playbackState.subscribe(() => this.#updateRootAttributes()),
			this.#controlsVisible.subscribe(() => this.#updateRootAttributes()),
			this.#showRemaining.subscribe(() => this.#updateTimeText())
		)
	}

	#syncInitialState(opt: BrVideoOptions | undefined): void {
		this.#syncVideoAttributes()
		this.#syncMediaSources()
		this.#syncMediaTracks()

		const initVol = _clampVolume(_readValue(opt?.volume))
		const initMuted = Boolean(_readValue(opt?.muted))
		const initRate = _clampRate(_readValue(opt?.playbackRate))
		const initLoop = Boolean(_readValue(opt?.loop))
		const initTime = _readValue(opt?.currentTime)

		this.#setVolume(initVol)
		this.#setMuted(initMuted)
		this.#setPlaybackRate(initRate)
		this.#setLoop(initLoop)
		if (typeof initTime === 'number' && Number.isFinite(initTime) && initTime > 0) {
			this.seek(initTime)
		}

		if (_readValue(opt?.playing)) {
			void this.play()
		}
	}

	#syncVideoAttributes(): void {
		const video = this.#videoEl
		if (!video) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const poster = _readValue(opt?.poster)
		if (poster) {
			video.setAttribute('poster', poster)
			video.poster = poster
		}
		else {
			video.removeAttribute('poster')
		}

		const rawPreload = _readValue(opt?.preload)
		const preload = isValidEnumValue(rawPreload, BrVideo.Preload)
			? rawPreload
			: BrVideo.Preload.Metadata
		video.setAttribute('preload', preload)
		video.preload = preload

		const playsInline = _readValue(opt?.playsInline) ?? true
		if (playsInline) {
			video.setAttribute('playsinline', '')
			video.playsInline = true
		}
		else {
			video.removeAttribute('playsinline')
			video.playsInline = false
		}

		const autoplay = Boolean(_readValue(opt?.autoplay))
		if (autoplay) {
			video.setAttribute('autoplay', '')
			video.autoplay = true
		}
		else {
			video.removeAttribute('autoplay')
			video.autoplay = false
		}

		const crossOrigin = _readValue(opt?.crossOrigin)
		if (crossOrigin) {
			video.setAttribute('crossorigin', crossOrigin)
			video.crossOrigin = crossOrigin
		}
		else {
			video.removeAttribute('crossorigin')
			video.crossOrigin = null
		}

		const controlsMode = _normalizeControlsMode(_readValue(opt?.controls))
		if (controlsMode === 'native') {
			video.setAttribute('controls', '')
			video.controls = true
		}
		else {
			video.removeAttribute('controls')
			video.controls = false
		}
	}

	#syncMediaSources(): void {
		const video = this.#videoEl
		if (!video) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const src = _readValue(opt?.src)
		const sources = _readValue(opt?.sources) ?? []

		if (src) {
			video.setAttribute('src', src)
			video.src = src
		}
		else {
			video.removeAttribute('src')
			video.src = ''
		}

		const sourceEls: HTMLSourceElement[] = []
		for (const item of sources) {
			const s = document.createElement('source')
			s.setAttribute('src', item.src)
			if (item.type) {
				s.setAttribute('type', item.type)
			}

			if (item.media) {
				s.setAttribute('media', item.media)
			}

			sourceEls.push(s)
		}

		const existingTracks = Array.from(video.children ?? []).filter(
			node => (node as Element).tagName?.toUpperCase() === 'TRACK'
		)
		video.replaceChildren(...sourceEls, ...existingTracks)

		this.#downloadUrlState.set(this.#resolveDownloadUrl())

		if (this.#sourceInitialized && typeof video.load === 'function') {
			this.#hasError = false
			this.#hasPlayed = false
			this.#playbackState.set(BrVideo.State.Idle)
			this.#showControls()
			this.#clearAutoHide()
			video.load()
		}
	}

	#syncMediaTracks(): void {
		const video = this.#videoEl
		if (!video) {
			return
		}

		const tracks = this.#resolveTracks()
		const existingSources = Array.from(video.children ?? []).filter(
			node => (node as Element).tagName?.toUpperCase() === 'SOURCE'
		)

		let defaultIdx = -1
		const trackEls: HTMLTrackElement[] = tracks.map((track, idx) => {
			const t = document.createElement('track')
			t.setAttribute('src', track.src)
			t.setAttribute('label', track.label)
			t.setAttribute('kind', track.kind ?? 'subtitles')
			if (track.srclang) {
				t.setAttribute('srclang', track.srclang)
			}

			if (track.default) {
				t.setAttribute('default', '')
				if (defaultIdx === -1) {
					defaultIdx = idx
				}
			}

			return t
		})

		video.replaceChildren(...existingSources, ...trackEls)
		this.#activeTrackIndex.set(defaultIdx)
		this.#syncTextTrackModes()
		this.#updateActionVisibility()
	}

	#syncTextTrackModes(): void {
		const list = this.#videoEl?.textTracks
		if (!list) {
			return
		}

		const active = this.#activeTrackIndex.value
		for (let i = 0; i < list.length; i++) {
			const track = list[i]
			if (track) {
				track.mode = i === active ? 'showing' : 'disabled'
			}
		}
	}

	#selectTrack(index: number): void {
		const tracks = this.#resolveTracks()
		if (index < 0 || index >= tracks.length) {
			this.#activeTrackIndex.set(-1)
		}
		else {
			this.#activeTrackIndex.set(index)
		}

		this.#syncTextTrackModes()
	}

	#toggleCaptions(): void {
		const tracks = this.#resolveTracks()
		if (!_hasActiveTracks(tracks)) {
			return
		}

		if (this.#activeTrackIndex.value >= 0) {
			this.#selectTrack(-1)
		}
		else {
			this.#selectTrack(0)
		}
	}

	#syncOverlaySlot(): void {
		if (!this.#ref || !this.#overlayEl || !this.#stageEl) {
			return
		}

		renderChildren(this.#overlayEl, this.#overlayRefs)
		if (this.#overlayRefs.length > 0) {
			if (!this.#overlayEl.parentNode) {
				this.#ref.insertBefore(this.#overlayEl, this.#stageEl)
			}
		}
		else if (this.#overlayEl.parentNode) {
			this.#overlayEl.remove()
		}
	}

	#syncPlaybackState(): void {
		const video = this.#videoEl
		let next: BrVideoState = BrVideo.State.Idle
		if (this.#hasError) {
			next = BrVideo.State.Error
		}
		else if (video?.ended) {
			next = BrVideo.State.Ended
		}
		else if (video && !video.paused) {
			next = BrVideo.State.Playing
		}
		else if (this.#hasPlayed) {
			next = BrVideo.State.Paused
		}

		this.#syncingFromMedia = true
		State.batch(() => {
			this.#playbackState.set(next)
			if (next !== BrVideo.State.Playing) {
				this.#clearAutoHide()
				this.#controlsVisible.set(true)
			}

			if (this.#options.playing instanceof State) {
				this.#options.playing.set(next === BrVideo.State.Playing)
			}
		})
		this.#syncingFromMedia = false
	}

	#syncDuration(): void {
		const raw = this.#videoEl?.duration
		const next = typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : 0
		this.#durationState.set(next)
		this.#updateTimeText()
	}

	#applyCurrentTime(seconds: number): void {
		const clean = Number.isFinite(seconds) && seconds >= 0 ? seconds : 0
		this.#currentTimeState.set(clean)

		this.#syncingScrubber = true
		this.#scrubberState.set(clean)
		this.#syncingScrubber = false

		this.#syncingFromMedia = true
		if (this.#options.currentTime instanceof State) {
			this.#options.currentTime.set(clean)
		}
		this.#syncingFromMedia = false

		this.#updateTimeText()
	}

	#setVolume(volume: number): void {
		const clamped = _clampVolume(volume)
		if (this.#videoEl) {
			this.#videoEl.volume = clamped
		}

		this.#volumeState.set(clamped)
		if (clamped > 0 && this.#mutedState.value) {
			this.#setMuted(false)
		}
		else {
			this.#syncEffectiveVolume(clamped, this.#mutedState.value)
		}

		if (this.#options.volume instanceof State && !this.#syncingFromMedia) {
			this.#options.volume.set(clamped)
		}
	}

	#setMuted(muted: boolean): void {
		if (this.#videoEl) {
			this.#videoEl.muted = muted
		}

		this.#mutedState.set(muted)
		this.#syncEffectiveVolume(this.#volumeState.value, muted)

		if (this.#options.muted instanceof State && !this.#syncingFromMedia) {
			this.#options.muted.set(muted)
		}
	}

	#applyVolumeFromUI(val: number): void {
		const clamped = _clampVolume(val)
		if (this.#videoEl) {
			this.#videoEl.volume = clamped
			this.#videoEl.muted = clamped === 0
		}

		this.#volumeState.set(clamped)
		const nextMuted = clamped === 0
		this.#mutedState.set(nextMuted)
		if (this.#options.volume instanceof State) {
			this.#options.volume.set(clamped)
		}

		if (this.#options.muted instanceof State) {
			this.#options.muted.set(nextMuted)
		}
	}

	#syncEffectiveVolume(volume: number, muted: boolean): void {
		this.#syncingVolume = true
		this.#effectiveVolState.set(muted ? 0 : volume)
		this.#syncingVolume = false
	}

	#setPlaybackRate(rate: number): void {
		const clean = _clampRate(rate)
		if (this.#videoEl) {
			this.#videoEl.playbackRate = clean
		}

		this.#rateState.set(clean)
		if (this.#options.playbackRate instanceof State && !this.#syncingFromMedia) {
			this.#options.playbackRate.set(clean)
		}
	}

	#setLoop(loop: boolean): void {
		if (this.#videoEl) {
			this.#videoEl.loop = loop
			if (loop) {
				this.#videoEl.setAttribute('loop', '')
			}
			else {
				this.#videoEl.removeAttribute('loop')
			}
		}

		this.#loopState.set(loop)
		if (this.#options.loop instanceof State && this.#options.loop.value !== loop) {
			this.#options.loop.set(loop)
		}
	}

	#retryLoad(): void {
		const video = this.#videoEl
		if (!video) {
			return
		}

		this.#hasError = false
		if (typeof video.load === 'function') {
			video.load()
		}

		void this.play()
	}

	#updateTimeText(): void {
		if (!this.#timeBtnEl) {
			return
		}

		const cur = this.#currentTimeState.value
		const dur = this.#durationState.value
		const left = this.#showRemaining.value && dur > 0
			? `-${_formatTime(Math.max(0, dur - cur))}`
			: _formatTime(cur)
		this.#timeBtnEl.textContent = `${left} / ${_formatTime(dur)}`
	}

	#updateBufferedBar(): void {
		const video = this.#videoEl
		if (!video) {
			return
		}

		const dur = this.#durationState.value
		if (dur <= 0 || !video.buffered || video.buffered.length === 0) {
			this.#bufferedEndState.set(0)
			return
		}

		const end = video.buffered.end(video.buffered.length - 1)
		this.#bufferedEndState.set(Math.min(dur, Math.max(0, end)))
	}

	#onTimelinePointerMove(ev: PointerEvent): void {
		const dur = this.#durationState.value
		const row = ev.currentTarget as HTMLElement | null
		if (!row || dur <= 0) {
			return
		}

		const rect = row.getBoundingClientRect()
		if (rect.width <= 0) {
			return
		}

		const ratio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width))
		row.setAttribute('br:preview', '')
		row.style.setProperty('--br-video-preview', `${(ratio * 100).toFixed(2)}%`)
		this.#updatePreviewTooltip(ratio * dur)
	}

	#updatePreviewTooltip(seconds: number): void {
		if (this.#tooltipEl) {
			this.#tooltipEl.textContent = _formatTime(seconds)
		}
	}

	#updateActionVisibility(): void {
		const tracks = this.#resolveTracks()
		const showCc = _hasActiveTracks(tracks)
		if (this.#ccBtn) {
			if (showCc) {
				this.#ccBtn.element().style.removeProperty('display')
			}
			else {
				this.#ccBtn.element().style.setProperty('display', 'none')
			}
		}

		const showFs = this.#isFeatureEnabled('allowFullscreen', true)
		if (this.#fsBtn) {
			if (showFs) {
				this.#fsBtn.element().style.removeProperty('display')
			}
			else {
				this.#fsBtn.element().style.setProperty('display', 'none')
			}
		}

		const pipSupported = typeof document !== 'undefined'
			&& Boolean(
				(document as Document & { pictureInPictureEnabled?: boolean })
					.pictureInPictureEnabled
				|| typeof (this.#videoEl as (HTMLVideoElement & {
					requestPictureInPicture?: unknown
				}) | undefined)?.requestPictureInPicture === 'function'
			)
		const showPip = this.#isFeatureEnabled('allowPip', true) && pipSupported
		if (this.#pipBtn) {
			if (showPip) {
				this.#pipBtn.element().style.removeProperty('display')
			}
			else {
				this.#pipBtn.element().style.setProperty('display', 'none')
			}
		}
	}

	#updateRootAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		ref.setAttribute(BrVideo.Attributes.State, this.#playbackState.value)

		const controlsMode = _normalizeControlsMode(_readValue(opt?.controls))
		if (controlsMode !== 'custom') {
			ref.setAttribute(BrVideo.Attributes.Controls, controlsMode)
		}
		else {
			ref.setAttribute(
				BrVideo.Attributes.Controls,
				this.#controlsVisible.value || !this.isPlaying ? 'visible' : 'hidden'
			)
		}

		const rawFit = _readValue(opt?.fit)
		const fit = isValidEnumValue(rawFit, BrVideo.Fit) ? rawFit : BrVideo.Fit.Contain
		ref.setAttribute(BrVideo.Attributes.Fit, fit)

		const aspect = _readValue(opt?.aspectRatio)
		if (aspect) {
			ref.style.setProperty('--br-video-aspect-ratio', aspect)
		}
		else {
			ref.style.removeProperty('--br-video-aspect-ratio')
		}

		if (this.#bufferingState.value) {
			ref.setAttribute('aria-busy', 'true')
		}
		else {
			ref.removeAttribute('aria-busy')
		}

		const ariaLabel = _readValue(opt?.ariaLabel)
		ref.setAttribute('aria-label', ariaLabel || 'Video player')

		const labelledBy = _readValue(opt?.ariaLabelledBy)
		if (labelledBy) {
			ref.setAttribute('aria-labelledby', labelledBy)
		}
		else {
			ref.removeAttribute('aria-labelledby')
		}

		const describedBy = _readValue(opt?.ariaDescribedBy)
		if (describedBy) {
			ref.setAttribute('aria-describedby', describedBy)
		}
		else {
			ref.removeAttribute('aria-describedby')
		}
	}

	#showControls(): void {
		if (!this.#controlsVisible.value) {
			this.#controlsVisible.set(true)
		}
	}

	#clearAutoHide(): void {
		if (this.#autoHideTimer !== undefined) {
			clearTimeout(this.#autoHideTimer)
			this.#autoHideTimer = undefined
		}
	}

	#scheduleAutoHide(overrideDelay?: number): void {
		this.#clearAutoHide()
		const opt = this.#resolvedOptions ?? this.#options
		const configuredDelay = _normalizeDelay(_readValue(opt?.autoHideDelay))
		if (
			configuredDelay === 0
			|| !this.isPlaying
			|| this.#isScrubbing
			|| this.#volumeOpen.value
			|| this.#settingsOpen.value
		) {
			return
		}

		const delay = overrideDelay ?? configuredDelay
		this.#autoHideTimer = setTimeout(() => {
			this.#autoHideTimer = undefined
			if (
				this.isPlaying
				&& !this.#isScrubbing
				&& !this.#volumeOpen.value
				&& !this.#settingsOpen.value
			) {
				this.#controlsVisible.set(false)
			}
		}, delay)
	}

	#onRemove(): void {
		this.#clearAutoHide()
		this.#lastPointerX = undefined
		this.#lastPointerY = undefined
		if (this.#touchTapTimer !== undefined) {
			clearTimeout(this.#touchTapTimer)
			this.#touchTapTimer = undefined
		}

		if (this.#touchSeekHideTimer !== undefined) {
			clearTimeout(this.#touchSeekHideTimer)
			this.#touchSeekHideTimer = undefined
		}

		for (const ref of this.#overlayRefs) {
			ref.remove()
		}
		this.#overlayRefs.length = 0
		this.#overlaySubscribers.forEach(fn => fn())
		this.#overlaySubscribers.clear()
		this.#settingsMenuItems.set([])

		for (const tip of this.#controlTooltips) {
			tip.remove()
		}
		this.#controlTooltips.length = 0

		this.#bufferingSpin?.remove()
		this.#retryBtn?.remove()
		this.#playBtn?.remove()
		this.#volumeBtn?.remove()
		this.#muteBtn?.remove()
		this.#timeBtnComp?.remove()
		this.#ccBtn?.remove()
		this.#settingsBtn?.remove()
		this.#pipBtn?.remove()
		this.#fsBtn?.remove()
		this.#bufferIndicator?.remove()
		this.#scrubberSlider?.remove()
		this.#volumeSlider?.remove()
		this.#volumePopover?.remove()
		this.#settingsMenu?.remove()
		this.#controlsComp?.remove()
		this.#overlayComp?.remove()
		this.#videoComp?.remove()

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		this.#ref = undefined
		this.#videoComp = undefined
		this.#videoEl = undefined
		this.#overlayComp = undefined
		this.#overlayEl = undefined
		this.#stageEl = undefined
		this.#controlsComp = undefined
		this.#controlsEl = undefined
		this.#bufferIndicator = undefined
		this.#bufferingSpin = undefined
		this.#tooltipEl = undefined
		this.#seekBackEl = undefined
		this.#seekFwdEl = undefined
		this.#timeBtnComp = undefined
		this.#timeBtnEl = undefined
		this.#retryBtn = undefined
		this.#playBtn = undefined
		this.#volumeBtn = undefined
		this.#muteBtn = undefined
		this.#ccBtn = undefined
		this.#settingsBtn = undefined
		this.#pipBtn = undefined
		this.#fsBtn = undefined
		this.#scrubberSlider = undefined
		this.#volumeSlider = undefined
		this.#volumePopover = undefined
		this.#settingsMenu = undefined
		this.#resolvedOptions = undefined
	}

	/** Scoped default provider propagating `BrVideoDefaultOptions` to descendant `BrVideo` components. */
	static Default: BrDefaultProvider<BrVideoDefaultOptions> = _videoDefault.Default

	/** CSS class names applied by `BrVideo`. */
	static Classes = {
		Video: 'br:video',
	} as const

	/** Custom `br:*` attributes written by `BrVideo` on its root element. */
	static Attributes = {
		State   : 'br:state',
		Controls: 'br:controls',
		Fit     : 'br:fit',
	} as const

	/** Playback lifecycle state constants for `br:state`. */
	static State = {
		Idle   : 'idle',
		Playing: 'playing',
		Paused : 'paused',
		Ended  : 'ended',
		Error  : 'error',
	} as const

	/** Object-fit sizing presets for `fit` and `br:fit`. */
	static Fit = {
		Contain: 'contain',
		Cover  : 'cover',
		Fill   : 'fill',
	} as const

	/** Native preload hint constants for `preload`. */
	static Preload = {
		None    : 'none',
		Metadata: 'metadata',
		Auto    : 'auto',
	} as const

	/** Control bar rendering mode constants for `controls`. */
	static Controls = {
		Custom: 'custom',
		Native: 'native',
	} as const
}
