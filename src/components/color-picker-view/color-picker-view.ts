import type { OptionalStateData } from "../../utils/state.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type {
	HslColor,
	HsvColor,
	RgbColor,
} from "../_color.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { Check, Colorize, ContentCopy, SwapVert } from "../../enums/icons.enum.ts"
import { BrButton } from "../button/button.ts"
import { withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrInput } from "../input/input.ts"
import {
	ColorFormat,
	formatColor,
	hslToHsv,
	hslToRgb,
	hsvToHsl,
	hsvToRgb,
	isLightColor,
	parseColor,
	rgbToHex,
	rgbToHsl,
	rgbToHsv,
} from "../_color.ts"
import './color-picker-view.css.ts'

export {
	ColorFormat,
	formatColor,
	hslToHsv,
	hslToRgb,
	hsvToHsl,
	hsvToRgb,
	isLightColor,
	parseColor,
	rgbToHex,
	rgbToHsl,
	rgbToHsv,
}
export type { HslColor, HsvColor, RgbColor }

/** Internal descendant element options accepted by `BrColorPickerViewOptions.parts`. */
export type BrColorPickerViewParts = {
	spectrum?: BrElementOptions<'div'>
	sliders ?: BrElementOptions<'div'>
	controls?: BrElementOptions<'div'>
	swatches?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrColorPickerView`, supporting reactive `value`,
 * `format`, optional `alpha` channel, `swatches`, `eyedropper`, `copyable`,
 * `disabled`/`readOnly` states, `onChange`, and `parts`.
 */
export type BrColorPickerViewOptions = BrElementOptions<'div'> & {
	value          ?: OptionalStateData<string>
	format         ?: OptionalStateData<ColorFormat>
	alpha          ?: OptionalStateData<boolean>
	swatches       ?: OptionalStateData<readonly string[]>
	eyedropper     ?: OptionalStateData<boolean>
	copyable       ?: OptionalStateData<boolean>
	disabled       ?: OptionalStateData<boolean>
	readOnly       ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	onChange       ?: (value: string, rgba: RgbColor) => unknown
	parts          ?: BrColorPickerViewParts
}

/** Scoped default options inherited by descendant `BrColorPickerView` instances. */
export type BrColorPickerViewDefaultOptions = Pick<
	BrColorPickerViewOptions,
	| 'style'
	| 'format'
	| 'alpha'
	| 'swatches'
	| 'eyedropper'
	| 'copyable'
	| 'disabled'
	| 'readOnly'
>

type _EyeDropperConstructor = new () => {
	open: (options?: { signal?: AbortSignal }) => Promise<{ sRGBHex: string }>
}

const DEFAULT_COLOR = '#01427f'
const COPY_RESET_MS = 1500
const FORMAT_ORDER: readonly ColorFormat[] = [
	ColorFormat.Hex,
	ColorFormat.Rgb,
	ColorFormat.Hsl,
]

const _colorPickerViewDefault: BrDefaultScope<BrColorPickerViewDefaultOptions> = createDefaultScope(
	'br:color-picker-view:default'
)

type _Readable<T> = { readonly value: T }

function _readOption<T>(raw: T | _Readable<T> | undefined): T | undefined {
	return raw instanceof State ? raw.value : raw as T | undefined
}

function _sameRgb(a: RgbColor, b: RgbColor): boolean {
	return a.r === b.r
		&& a.g === b.g
		&& a.b === b.b
		&& Math.abs(a.a - b.a) < 0.005
}

function _clamp(n: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, n))
}

function _supportsEyeDropper(): boolean {
	return typeof window !== 'undefined'
		&& typeof (window as unknown as { EyeDropper?: unknown }).EyeDropper === 'function'
}

function _parseHslInput(raw: string): HslColor | undefined {
	const trimmed = raw.trim()
	if (trimmed === '' || trimmed.startsWith('#') || /^rgba?\(/i.test(trimmed)) {
		return undefined
	}

	const match = /^hsla?\((.+)\)$/i.exec(trimmed)
	const inner = (match ? match[1]! : trimmed).trim()
	let parts: string[]
	let alphaRaw: string | undefined

	if (inner.includes(',')) {
		const commaParts = inner.split(',').map(p => p.trim())
		if (commaParts.length !== 3 && commaParts.length !== 4) {
			return undefined
		}

		parts = commaParts.slice(0, 3)
		alphaRaw = commaParts[3]
	}
	else {
		const slashParts = inner.split('/')
		if (slashParts.length > 2) {
			return undefined
		}

		const spaceParts = slashParts[0]!.trim().split(/\s+/).filter(Boolean)
		if (spaceParts.length !== 3) {
			return undefined
		}

		parts = spaceParts
		alphaRaw = slashParts[1]
	}

	const hStr = parts[0]!.replace(/(?:deg|°)$/i, '').trim()
	const sStr = parts[1]!.replace(/%$/, '').trim()
	const lStr = parts[2]!.replace(/%$/, '').trim()
	if (hStr === '' || sStr === '' || lStr === '') {
		return undefined
	}

	const h = Number(hStr)
	const s = Number(sStr)
	const l = Number(lStr)
	if (!Number.isFinite(h) || !Number.isFinite(s) || !Number.isFinite(l)) {
		return undefined
	}

	let a = 1
	if (alphaRaw !== undefined) {
		const aTrim = alphaRaw.trim()
		if (aTrim === '') {
			return undefined
		}

		const aNum = Number(aTrim.endsWith('%') ? aTrim.slice(0, -1) : aTrim)
		if (!Number.isFinite(aNum)) {
			return undefined
		}

		a = _clamp(aTrim.endsWith('%') ? aNum / 100 : aNum, 0, 1)
	}

	return {
		h: ((h % 360) + 360) % 360,
		s: _clamp(s, 0, 100),
		l: _clamp(l, 0, 100),
		a: Math.round(a * 100) / 100,
	}
}

/**
 * Inline color picker surface featuring a 2D saturation/brightness spectrum,
 * hue and optional alpha sliders, live preview with eyedropper/copy actions,
 * HEX/RGB/HSL channel inputs, and optional preset swatches.
 */
export class BrColorPickerView extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#ref_spectrum    ?: HTMLDivElement
	#ref_spectrum_el ?: BrElement<'div'>
	#ref_sliders_el  ?: BrElement<'div'>
	#ref_slider_stack?: HTMLDivElement
	#ref_hue_wrap    ?: HTMLDivElement
	#ref_hue_input   ?: HTMLInputElement
	#ref_alpha_wrap  ?: HTMLDivElement
	#ref_alpha_input ?: HTMLInputElement
	#ref_actions     ?: HTMLDivElement
	#ref_eye_btn     ?: BrButton
	#ref_copy_btn    ?: BrButton
	#copyIconState    = new State<string>(ContentCopy)
	#ref_controls_el ?: BrElement<'div'>
	#ref_format_btn  ?: BrButton
	#formatLabelState = new State<string>('HEX')
	#ref_color_input ?: BrInput
	#inputAriaState   = new State<string>('Hex color value')
	#inputPlaceState  = new State<string>('#rrggbb')
	#ref_swatches_el ?: BrElement<'div'>
	#ref_swatch_btns  : { btn: HTMLButtonElement, rgb?: RgbColor, icon: BrIcon }[] = []
	#options         ?: BrColorPickerViewOptions
	#resolvedOptions ?: BrColorPickerViewOptions
	#subscribers      : (() => void)[] = []
	#hsv              : HsvColor = rgbToHsv(parseColor(DEFAULT_COLOR)!)
	#hsl              : HslColor = rgbToHsl(parseColor(DEFAULT_COLOR)!)
	#rectX            = 0
	#rectY            = 0
	#dragRect        ?: DOMRect
	#pendingValue    ?: string
	#pendingFormat   ?: ColorFormat
	#copyTimer       ?: ReturnType<typeof setTimeout>
	#draggingSpectrum = false
	#syncingFromSelf  = false

	/** Creates an inline color picker view with optional `BrColorPickerViewOptions`. */
	constructor(options?: BrColorPickerViewOptions) {
		super('div', options, undefined, _colorPickerViewDefault.key)
		this.#options = options

		const initialRaw = _readOption(options?.value)
		const parsed = parseColor(initialRaw)
		if (parsed) {
			this.#loadFromRgb(parsed, false)
		}
		else {
			this.#syncRectFromModel()
		}

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Current formatted color string (`#rrggbb[aa]`, `rgb(...)`, or `hsl(...)`). */
	public get value(): string {
		const opt = this.#resolvedOptions ?? this.#options
		const optVal = opt?.value
		if (!this.#ref && optVal === undefined && this.#pendingValue !== undefined) {
			return this.#pendingValue
		}

		if (!this.#ref && optVal instanceof State && optVal.value !== undefined) {
			return optVal.value
		}

		return this.#formatActiveValue()
	}

	/** Parses `next` color string, updates internal HSVA/HSLA state, and syncs reactive `value`. */
	public set value(next: string) {
		const parsed = parseColor(next)
		if (!parsed) {
			return
		}

		this.#loadFromRgb(parsed, _sameRgb(this.rgba, parsed))
		const formatted = this.#formatActiveValue()
		this.#pendingValue = formatted
		this.#setValueState(formatted)

		if (this.#ref) {
			this.#syncDisplay()
		}
	}

	/** Current RGBA color channels (`r`/`g`/`b`: `0..255`, `a`: `0..1`). */
	public get rgba(): RgbColor {
		const rgb = this.format === ColorFormat.Hsl
			? hslToRgb(this.#hsl)
			: hsvToRgb(this.#hsv)
		if (!this.alpha) {
			rgb.a = 1
		}

		return rgb
	}

	/** Current HSVA color channels (`h`: `0..360`, `s`/`v`: `0..100`, `a`: `0..1`). */
	public get hsv(): HsvColor {
		return {
			...this.#hsv,
			a: this.alpha ? this.#hsv.a : 1,
		}
	}

	/** Current HSLA color channels (`h`: `0..360`, `s`/`l`: `0..100`, `a`: `0..1`). */
	public get hsl(): HslColor {
		return {
			...this.#hsl,
			a: this.alpha ? this.#hsl.a : 1,
		}
	}

	/** Active color string format (`'hex'`, `'rgb'`, or `'hsl'`). */
	public get format(): ColorFormat {
		if (this.#pendingFormat !== undefined) {
			return this.#pendingFormat
		}

		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.format)
		return isValidEnumValue(raw, ColorFormat) ? raw : ColorFormat.Hex
	}

	/** Sets the active color string format and updates channel inputs. */
	public set format(next: ColorFormat) {
		if (!isValidEnumValue(next, ColorFormat)) {
			return
		}

		if (this.#options?.format instanceof State) {
			this.#options.format.set(next)
		}
		else {
			this.#pendingFormat = next
		}

		if (this.#ref) {
			this.#syncRectFromModel()
			this.#syncDisplay()
		}
	}

	/** Whether the alpha opacity slider and alpha channel are enabled. */
	public get alpha(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.alpha))
	}

	/** Whether interaction is disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.disabled))
	}

	/** Whether selection editing is read-only. */
	public get readOnly(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.readOnly))
	}

	/** Opens the browser `EyeDropper` API when supported and applies the sampled color. */
	public async pickFromScreen(): Promise<string | undefined> {
		if (this.disabled || this.readOnly || !_supportsEyeDropper()) {
			return undefined
		}

		try {
			const Ctor = (window as unknown as { EyeDropper: _EyeDropperConstructor }).EyeDropper
			const dropper = new Ctor()
			const res = await dropper.open()
			const parsed = parseColor(res?.sRGBHex)
			if (!parsed) {
				return undefined
			}

			this.#loadFromRgb({ ...parsed, a: this.alpha ? this.#hsv.a : 1 }, false)
			this.#commitModel(true)
			return this.value
		}
		catch {
			return undefined
		}
	}

	#isInteractive(): boolean {
		return !this.disabled && !this.readOnly
	}

	#setValueState(formatted: string): void {
		const opt = this.#resolvedOptions ?? this.#options
		if (!(opt?.value instanceof State)) {
			return
		}

		this.#syncingFromSelf = true
		try {
			opt.value.set(formatted)
		}
		finally {
			this.#syncingFromSelf = false
		}
	}

	#formatActiveValue(): string {
		const rgb = this.rgba
		if (this.format === ColorFormat.Hsl) {
			const h = Math.round(this.#hsl.h) % 360
			const s = Math.round(this.#hsl.s)
			const l = Math.round(this.#hsl.l)
			const a = Math.round(rgb.a * 100) / 100
			return this.alpha && a < 1
				? `hsla(${h}, ${s}%, ${l}%, ${a})`
				: `hsl(${h}, ${s}%, ${l}%)`
		}

		return formatColor(rgb, this.format, this.alpha)
	}

	#syncRectFromModel(preserveX = false): void {
		if (this.format === ColorFormat.Hsl) {
			if (!preserveX) {
				this.#rectX = _clamp(this.#hsl.s, 0, 100)
			}

			this.#rectY = _clamp(100 - this.#hsl.l, 0, 100)
		}
		else {
			if (!preserveX) {
				this.#rectX = _clamp(this.#hsv.s, 0, 100)
			}

			this.#rectY = _clamp(100 - this.#hsv.v, 0, 100)
		}
	}

	#loadFromRgb(parsed: RgbColor, preserveSameRgbHue: boolean): void {
		const nextHsv = rgbToHsv(parsed)
		const nextHsl = rgbToHsl(parsed)
		const isAchromatic = parsed.r === parsed.g && parsed.g === parsed.b
		const isBlack = parsed.r === 0 && parsed.g === 0 && parsed.b === 0
		const wasBlack = this.#hsv.v === 0 || this.#hsl.l === 0

		if (isAchromatic || preserveSameRgbHue) {
			nextHsv.h = this.#hsv.h
			nextHsl.h = this.#hsl.h
		}

		if (isBlack && wasBlack) {
			nextHsv.s = this.#hsv.s
			nextHsl.s = this.#hsl.s
		}

		this.#hsv = nextHsv
		this.#hsl = nextHsl
		this.#syncRectFromModel(isBlack && wasBlack)
	}

	#commitModel(emitChange: boolean): void {
		const rgb = this.rgba
		const formatted = this.#formatActiveValue()
		this.#pendingValue = formatted
		this.#setValueState(formatted)
		this.#syncDisplay()
		if (emitChange) {
			const opt = this.#resolvedOptions ?? this.#options
			opt?.onChange?.(formatted, rgb)
		}
	}

	#applySpectrumPosition(rectX: number, rectY: number): void {
		const nextX = _clamp(rectX, 0, 100)
		const nextY = _clamp(rectY, 0, 100)
		const h = this.#hsv.h
		this.#rectX = nextX
		this.#rectY = nextY

		if (this.format === ColorFormat.Hsl) {
			this.#hsl = {
				h,
				s: nextX,
				l: 100 - nextY,
				a: this.alpha ? this.#hsl.a : 1,
			}
			this.#hsv = { ...hslToHsv(this.#hsl), h }
		}
		else {
			this.#hsv = {
				h,
				s: nextX,
				v: 100 - nextY,
				a: this.alpha ? this.#hsv.a : 1,
			}
			this.#hsl = { ...hsvToHsl(this.#hsv), h }
		}

		this.#commitModel(true)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _colorPickerViewDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrColorPickerView.Classes.ColorPickerView)

		const initialRaw = _readOption(opt?.value) ?? this.#pendingValue
		const initialParsed = parseColor(initialRaw)
		if (initialParsed) {
			this.#loadFromRgb(initialParsed, false)
		}
		else {
			this.#syncRectFromModel()
		}

		// 1. 2D Spectrum Area
		const spectrumEl = new BrElement('div', opt?.parts?.spectrum)
		const spectrum = spectrumEl.element()
		spectrum.setAttribute(BrColorPickerView.Attributes.Spectrum, '')
		spectrum.setAttribute('role', 'slider')
		spectrum.setAttribute('tabindex', '0')
		spectrum.setAttribute('aria-label', 'Color spectrum')

		const specThumb = document.createElement('span')
		specThumb.setAttribute(BrColorPickerView.Attributes.Thumb, '')
		specThumb.setAttribute('aria-hidden', 'true')
		spectrum.append(specThumb)

		this.#ref_spectrum_el = spectrumEl
		this.#ref_spectrum = spectrum

		// 2. Sliders + Preview + Actions Row
		const slidersEl = new BrElement('div', opt?.parts?.sliders)
		const sliders = slidersEl.element()
		sliders.setAttribute(BrColorPickerView.Attributes.Sliders, '')

		const preview = document.createElement('div')
		preview.setAttribute(BrColorPickerView.Attributes.Preview, '')
		preview.setAttribute('aria-hidden', 'true')

		const stack = document.createElement('div')
		this.#ref_slider_stack = stack

		const hueParts = this.#createRangeChannel('hue', 0, 360, 'Hue', (val) => {
			const h = _clamp(val, 0, 360)
			this.#hsv = { ...this.#hsv, h }
			this.#hsl = { ...this.#hsl, h }
			this.#commitModel(true)
		})
		this.#ref_hue_wrap = hueParts.wrap
		this.#ref_hue_input = hueParts.input
		stack.append(hueParts.wrap)

		const actions = document.createElement('div')
		actions.setAttribute(BrColorPickerView.Attributes.Actions, '')
		this.#ref_actions = actions

		sliders.append(preview, stack, actions)
		this.#ref_sliders_el = slidersEl

		// 3. Format & Channel Controls Row
		const controlsEl = new BrElement('div', opt?.parts?.controls)
		const controls = controlsEl.element()
		controls.setAttribute(BrColorPickerView.Attributes.Controls, '')

		const formatBtn = withoutDefaults(() => new BrButton({
			variant: [BrButton.Variant.Tonal],
			onCreate: (btn) => btn.setAttribute('aria-label', 'Switch color format'),
			events: {
				click: () => this.#cycleFormat(),
			},
		}, [
			new BrIcon(SwapVert),
			this.#formatLabelState,
		]))
		this.#ref_format_btn = formatBtn

		const colorInput: BrInput = withoutDefaults(() => new BrInput({
			type: BrInput.Type.Text,
			ariaLabel: this.#inputAriaState,
			placeholder: this.#inputPlaceState,
			inputEvents: {
				change: () => this.#commitColorInput(colorInput.value),
				keydown: (ev) => {
					if (ev.key === 'Enter') {
						this.#commitColorInput(colorInput.value)
					}
				},
				blur: () => this.#syncChannelInputValues(),
			},
		}))
		this.#ref_color_input = colorInput
		controls.append(
			withoutDefaults(() => formatBtn.element()),
			withoutDefaults(() => colorInput.element())
		)
		this.#ref_controls_el = controlsEl

		ref.replaceChildren(spectrum, sliders, controls)

		this.#bindSpectrumEvents(spectrum)
		this.#subscribeOptions(opt)
		this.#syncAttributes()
		this.#syncAlphaSlider()
		this.#syncActionButtons()
		this.#rebuildSwatches()
		this.#syncDisplay()
	}

	#createRangeChannel(
		channel: 'hue' | 'alpha',
		min: number,
		max: number,
		ariaLabel: string,
		onInputVal: (val: number) => void
	): { wrap: HTMLDivElement, input: HTMLInputElement } {
		const wrap = document.createElement('div')
		wrap.setAttribute(BrColorPickerView.Attributes.Channel, channel)

		const input = document.createElement('input')
		input.setAttribute('type', 'range')
		input.type = 'range'
		input.setAttribute('min', String(min))
		input.setAttribute('max', String(max))
		input.setAttribute('step', '1')
		input.setAttribute('aria-label', ariaLabel)

		const thumb = document.createElement('span')
		thumb.setAttribute(BrColorPickerView.Attributes.Thumb, '')
		thumb.setAttribute('aria-hidden', 'true')

		const onChange = () => {
			if (!this.#isInteractive()) {
				this.#syncDisplay()
				return
			}

			const parsed = Number(input.value)
			if (Number.isFinite(parsed)) {
				onInputVal(_clamp(parsed, min, max))
			}
		}
		input.addEventListener('input', onChange)
		input.addEventListener('change', onChange)
		this.#subscribers.push(() => {
			input.removeEventListener('input', onChange)
			input.removeEventListener('change', onChange)
		})

		wrap.append(input, thumb)
		return { wrap, input }
	}

	#bindSpectrumEvents(spectrum: HTMLDivElement): void {
		const updateFromPointer = (ev: PointerEvent) => {
			if (!this.#isInteractive()) {
				return
			}

			const rect = this.#dragRect ?? spectrum.getBoundingClientRect()
			const width = rect.width || 1
			const height = rect.height || 1
			const x = _clamp(((ev.clientX - rect.left) / width) * 100, 0, 100)
			const y = _clamp(((ev.clientY - rect.top) / height) * 100, 0, 100)
			this.#applySpectrumPosition(x, y)
		}

		const onPointerDown = (ev: Event) => {
			if (!this.#isInteractive()) {
				return
			}

			const pEv = ev as PointerEvent
			if (typeof pEv.button === 'number' && pEv.button !== 0) {
				return
			}

			this.#draggingSpectrum = true
			this.#dragRect = spectrum.getBoundingClientRect()
			spectrum.focus?.()
			;(spectrum as unknown as { setPointerCapture?: (id: number) => void })
				.setPointerCapture?.(pEv.pointerId)
			updateFromPointer(pEv)
		}

		const onPointerMove = (ev: Event) => {
			if (!this.#draggingSpectrum) {
				return
			}

			updateFromPointer(ev as PointerEvent)
		}

		const onPointerUp = (ev: Event) => {
			if (!this.#draggingSpectrum) {
				return
			}

			this.#draggingSpectrum = false
			this.#dragRect = undefined
			const pEv = ev as PointerEvent
			;(spectrum as unknown as { releasePointerCapture?: (id: number) => void })
				.releasePointerCapture?.(pEv.pointerId)
		}

		const onKeyDown = (ev: Event) => {
			if (!this.#isInteractive()) {
				return
			}

			const keyEv = ev as KeyboardEvent
			const step = keyEv.shiftKey ? 10 : 1
			let nextX = this.#rectX
			let nextY = this.#rectY
			let handled = true

			switch (keyEv.key) {
			case 'ArrowLeft':
				nextX = _clamp(nextX - step, 0, 100)
				break
			case 'ArrowRight':
				nextX = _clamp(nextX + step, 0, 100)
				break
			case 'ArrowUp':
				nextY = _clamp(nextY - step, 0, 100)
				break
			case 'ArrowDown':
				nextY = _clamp(nextY + step, 0, 100)
				break
			default:
				handled = false
			}

			if (handled) {
				keyEv.preventDefault?.()
				this.#applySpectrumPosition(nextX, nextY)
			}
		}

		spectrum.addEventListener('pointerdown', onPointerDown)
		spectrum.addEventListener('pointermove', onPointerMove)
		spectrum.addEventListener('pointerup', onPointerUp)
		spectrum.addEventListener('pointercancel', onPointerUp)
		spectrum.addEventListener('keydown', onKeyDown)
		this.#subscribers.push(() => {
			spectrum.removeEventListener('pointerdown', onPointerDown)
			spectrum.removeEventListener('pointermove', onPointerMove)
			spectrum.removeEventListener('pointerup', onPointerUp)
			spectrum.removeEventListener('pointercancel', onPointerUp)
			spectrum.removeEventListener('keydown', onKeyDown)
		})
	}

	#subscribeOptions(opt: BrColorPickerViewOptions | undefined): void {
		if (!opt) {
			return
		}

		if (opt.value instanceof State) {
			this.#subscribers.push(opt.value.subscribe((raw) => {
				if (this.#syncingFromSelf) {
					return
				}

				const parsed = parseColor(raw)
				if (!parsed) {
					return
				}

				if (_sameRgb(this.rgba, parsed)) {
					return
				}

				this.#loadFromRgb(parsed, false)
				this.#syncDisplay()
			}))
		}

		if (opt.format instanceof State) {
			this.#subscribers.push(opt.format.subscribe(() => {
				this.#pendingFormat = undefined
				this.#syncRectFromModel()
				this.#syncDisplay()
			}))
		}

		if (opt.alpha instanceof State) {
			this.#subscribers.push(opt.alpha.subscribe(() => {
				this.#syncAlphaSlider()
				this.#syncDisplay()
			}))
		}

		for (const prop of [opt.eyedropper, opt.copyable]) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#syncActionButtons()))
			}
		}

		if (opt.swatches instanceof State) {
			this.#subscribers.push(opt.swatches.subscribe(() => {
				this.#rebuildSwatches()
				this.#syncDisplay()
			}))
		}

		const attrStates = [
			opt.disabled,
			opt.readOnly,
			opt.ariaLabel,
			opt.ariaLabelledBy,
			opt.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#syncAttributes()))
			}
		}
	}

	#cycleFormat(): void {
		if (this.disabled) {
			return
		}

		const idx = FORMAT_ORDER.indexOf(this.format)
		const next = FORMAT_ORDER[(idx + 1) % FORMAT_ORDER.length]!
		this.format = next
		const formatted = this.#formatActiveValue()
		this.#pendingValue = formatted
		this.#setValueState(formatted)
	}

	#syncAlphaSlider(): void {
		const stack = this.#ref_slider_stack
		if (!stack) {
			return
		}

		if (this.alpha) {
			if (!this.#ref_alpha_wrap) {
				const alphaParts = this.#createRangeChannel('alpha', 0, 100, 'Alpha', (val) => {
					const a = Math.round(_clamp(val / 100, 0, 1) * 100) / 100
					this.#hsv = { ...this.#hsv, a }
					this.#hsl = { ...this.#hsl, a }
					this.#commitModel(true)
				})
				this.#ref_alpha_wrap = alphaParts.wrap
				this.#ref_alpha_input = alphaParts.input
				stack.append(alphaParts.wrap)
			}
		}
		else if (this.#ref_alpha_wrap) {
			this.#ref_alpha_wrap.remove()
			this.#ref_alpha_wrap = undefined
			this.#ref_alpha_input = undefined
		}
	}

	#syncActionButtons(): void {
		const actions = this.#ref_actions
		if (!actions) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const showEye = (_readOption(opt?.eyedropper) ?? true) && _supportsEyeDropper()
		const showCopy = _readOption(opt?.copyable) ?? true

		if (showEye && !this.#ref_eye_btn) {
			this.#ref_eye_btn = withoutDefaults(() => new BrButton({
				variant: [BrButton.Variant.Icon, BrButton.Variant.Tonal],
				onCreate: (btn) => btn.setAttribute('aria-label', 'Pick color from screen'),
				events: {
					click: () => {
						void this.pickFromScreen()
					},
				},
			}, [new BrIcon(Colorize)]))
		}
		else if (!showEye && this.#ref_eye_btn) {
			this.#ref_eye_btn.remove()
			this.#ref_eye_btn = undefined
		}

		if (showCopy && !this.#ref_copy_btn) {
			this.#ref_copy_btn = withoutDefaults(() => new BrButton({
				variant: [BrButton.Variant.Icon, BrButton.Variant.Tonal],
				onCreate: (btn) => btn.setAttribute('aria-label', 'Copy color value'),
				events: {
					click: () => {
						void this.#copyColorValue()
					},
				},
			}, [new BrIcon(this.#copyIconState)]))
		}
		else if (!showCopy && this.#ref_copy_btn) {
			this.#ref_copy_btn.remove()
			this.#ref_copy_btn = undefined
		}

		const children: Node[] = []
		if (this.#ref_eye_btn) {
			const eyeBtn = this.#ref_eye_btn
			children.push(withoutDefaults(() => eyeBtn.element()))
		}

		if (this.#ref_copy_btn) {
			const copyBtn = this.#ref_copy_btn
			children.push(withoutDefaults(() => copyBtn.element()))
		}

		actions.replaceChildren(...children)
		this.#syncAttributes()
	}

	async #copyColorValue(): Promise<void> {
		if (this.disabled) {
			return
		}

		const text = this.value
		try {
			await navigator?.clipboard?.writeText?.(text)
		}
		catch {
			// Ignore clipboard rejection in restricted contexts
		}

		this.#copyIconState.set(Check)
		if (this.#copyTimer !== undefined) {
			clearTimeout(this.#copyTimer)
		}

		this.#copyTimer = setTimeout(() => {
			this.#copyTimer = undefined
			this.#copyIconState.set(ContentCopy)
		}, COPY_RESET_MS)
	}

	#commitColorInput(raw: string): void {
		if (!this.#isInteractive()) {
			this.#syncChannelInputValues()
			return
		}

		const fmt = this.format
		const showAlpha = this.alpha

		if (fmt === ColorFormat.Hsl) {
			const parsedHsl = _parseHslInput(raw)
			if (parsedHsl) {
				const nextHsl: HslColor = {
					...parsedHsl,
					a: showAlpha ? parsedHsl.a : 1,
				}
				this.#hsl = nextHsl
				this.#hsv = hslToHsv(nextHsl)
				this.#syncRectFromModel()
				this.#commitModel(true)
				return
			}
		}

		let parsed = parseColor(raw)
		if (!parsed && fmt === ColorFormat.Rgb) {
			parsed = parseColor(`rgb(${raw})`)
		}

		if (parsed) {
			this.#loadFromRgb({ ...parsed, a: showAlpha ? parsed.a : 1 }, false)
			this.#commitModel(true)
		}
		else {
			this.#syncChannelInputValues()
		}
	}

	#syncChannelInputValues(): void {
		const inp = this.#ref_color_input
		if (!inp) {
			return
		}

		const rgb = this.rgba
		const fmt = this.format
		const showAlpha = this.alpha && rgb.a < 1
		this.#formatLabelState.set(fmt.toUpperCase())

		if (fmt === ColorFormat.Hex) {
			this.#inputAriaState.set('Hex color value')
			this.#inputPlaceState.set(this.alpha ? '#rrggbb[aa]' : '#rrggbb')
			inp.value = rgbToHex(rgb, this.alpha)
		}
		else if (fmt === ColorFormat.Rgb) {
			this.#inputAriaState.set('RGB color value')
			this.#inputPlaceState.set('0-255, 0-255, 0-255')
			const base = `${rgb.r}, ${rgb.g}, ${rgb.b}`
			inp.value = showAlpha ? `${base}, ${Math.round(rgb.a * 100) / 100}` : base
		}
		else {
			this.#inputAriaState.set('HSL color value')
			this.#inputPlaceState.set('0-360°, 0-100%, 0-100%')
			const h = Math.round(this.#hsl.h) % 360
			const s = Math.round(this.#hsl.s)
			const l = Math.round(this.#hsl.l)
			const base = `${h}°, ${s}%, ${l}%`
			inp.value = showAlpha ? `${base}, ${Math.round(rgb.a * 100) / 100}` : base
		}
	}

	#clearSwatches(): void {
		for (const item of this.#ref_swatch_btns) {
			item.icon.remove()
		}

		this.#ref_swatch_btns = []
		this.#ref_swatches_el?.remove()
		this.#ref_swatches_el = undefined
	}

	#rebuildSwatches(): void {
		this.#clearSwatches()
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const swatches = _readOption(opt?.swatches) ?? []
		if (swatches.length === 0) {
			return
		}

		const containerEl = new BrElement('div', opt?.parts?.swatches)
		const container = containerEl.element()
		container.setAttribute(BrColorPickerView.Attributes.Swatches, '')
		container.setAttribute('role', 'group')
		container.setAttribute('aria-label', 'Color presets')

		const isDisabled = this.disabled
		for (const swatch of swatches) {
			const rgb = parseColor(swatch)
			const btn = document.createElement('button')
			btn.type = 'button'
			btn.setAttribute('type', 'button')
			btn.setAttribute('aria-label', swatch)
			btn.setAttribute('aria-pressed', 'false')
			btn.disabled = isDisabled
			btn.style.setProperty('background-color', swatch)
			if (rgb && isLightColor(rgb)) {
				btn.setAttribute(BrColorPickerView.Attributes.Light, '')
			}

			const icon = new BrIcon(Check)
			const iconEl = withoutDefaults(() => icon.element())
			iconEl.setAttribute('aria-hidden', 'true')
			btn.append(iconEl)

			btn.addEventListener('click', () => {
				if (!this.#isInteractive() || !rgb) {
					return
				}

				const nextRgb = { ...rgb, a: this.alpha ? rgb.a : 1 }
				this.#loadFromRgb(nextRgb, false)
				this.#commitModel(true)
			})

			container.append(btn)
			this.#ref_swatch_btns.push({ btn, rgb, icon })
		}

		this.#ref_swatches_el = containerEl
		ref.append(container)
	}

	#syncAttributes(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const isDisabled = this.disabled
		const isReadOnly = this.readOnly

		if (isDisabled) {
			ref.setAttribute(BrColorPickerView.Attributes.Disabled, '')
		}
		else {
			ref.removeAttribute(BrColorPickerView.Attributes.Disabled)
		}

		if (isReadOnly) {
			ref.setAttribute(BrColorPickerView.Attributes.ReadOnly, '')
		}
		else {
			ref.removeAttribute(BrColorPickerView.Attributes.ReadOnly)
		}

		if (this.#ref_spectrum) {
			this.#ref_spectrum.setAttribute('tabindex', isDisabled ? '-1' : '0')
			if (isDisabled) {
				this.#ref_spectrum.setAttribute('aria-disabled', 'true')
			}
			else {
				this.#ref_spectrum.removeAttribute('aria-disabled')
			}

			if (isReadOnly) {
				this.#ref_spectrum.setAttribute('aria-readonly', 'true')
			}
			else {
				this.#ref_spectrum.removeAttribute('aria-readonly')
			}
		}

		if (this.#ref_hue_input) {
			this.#ref_hue_input.disabled = isDisabled || isReadOnly
		}

		if (this.#ref_alpha_input) {
			this.#ref_alpha_input.disabled = isDisabled || isReadOnly
		}

		for (const btn of [this.#ref_eye_btn, this.#ref_copy_btn]) {
			const el = btn?.element()
			if (el) {
				el.disabled = isDisabled || (btn === this.#ref_eye_btn && isReadOnly)
			}
		}

		if (this.#ref_format_btn) {
			this.#ref_format_btn.element().disabled = isDisabled
		}

		const colorInputEl = this.#ref_color_input?.input
		if (colorInputEl) {
			colorInputEl.disabled = isDisabled
			colorInputEl.readOnly = isReadOnly
		}

		for (const item of this.#ref_swatch_btns) {
			item.btn.disabled = isDisabled
		}

		const ariaAttrs: [string, OptionalStateData<string> | undefined][] = [
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [name, attr] of ariaAttrs) {
			const val = _readOption(attr) ?? ''
			if (val === '') {
				ref.removeAttribute(name)
			}
			else {
				ref.setAttribute(name, val)
			}
		}
	}

	#syncDisplay(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const fmt = this.format
		ref.setAttribute(BrColorPickerView.Attributes.Format, fmt)

		const rgb = this.rgba
		const solidHex = rgbToHex({ ...rgb, a: 1 }, false)
		const currentCss = formatColor(rgb, ColorFormat.Rgb, this.alpha)
		const hueSliderVal = _clamp(Math.round(this.#hsv.h), 0, 360)
		const hueCss = hueSliderVal % 360
		const hueRgb = hsvToRgb({ h: hueCss, s: 100, v: 100, a: 1 })

		ref.style.setProperty(BrColorPickerView.CSSVars.Hue, String(hueCss))
		ref.style.setProperty(BrColorPickerView.CSSVars.X, `${this.#rectX}%`)
		ref.style.setProperty(BrColorPickerView.CSSVars.Y, `${this.#rectY}%`)
		ref.style.setProperty(BrColorPickerView.CSSVars.Current, currentCss)
		ref.style.setProperty(BrColorPickerView.CSSVars.Solid, solidHex)
		ref.style.setProperty(
			BrColorPickerView.CSSVars.ThumbBorder,
			isLightColor({ ...rgb, a: 1 }) ? '#000' : '#fff'
		)
		ref.style.setProperty(
			BrColorPickerView.CSSVars.HueBorder,
			isLightColor(hueRgb) ? '#000' : '#fff'
		)

		if (this.#ref_spectrum) {
			const label = fmt === ColorFormat.Hsl
				? `Saturation ${Math.round(this.#hsl.s)}%, Lightness ${Math.round(this.#hsl.l)}%`
				: `Saturation ${Math.round(this.#hsv.s)}%, Brightness ${Math.round(this.#hsv.v)}%`
			this.#ref_spectrum.setAttribute('aria-valuetext', label)
		}

		if (this.#ref_hue_input && this.#ref_hue_wrap) {
			this.#ref_hue_input.value = String(hueSliderVal)
			this.#ref_hue_wrap.style.setProperty(
				BrColorPickerView.CSSVars.Progress,
				String(hueSliderVal / 360)
			)
		}

		if (this.#ref_alpha_input && this.#ref_alpha_wrap) {
			const alphaPct = Math.round(rgb.a * 100)
			this.#ref_alpha_input.value = String(alphaPct)
			this.#ref_alpha_wrap.style.setProperty(
				BrColorPickerView.CSSVars.Progress,
				String(alphaPct / 100)
			)
		}

		this.#syncChannelInputValues()

		for (const item of this.#ref_swatch_btns) {
			const pressed = item.rgb !== undefined && _sameRgb(
				{ ...item.rgb, a: this.alpha ? item.rgb.a : 1 },
				rgb
			)
			item.btn.setAttribute('aria-pressed', pressed ? 'true' : 'false')
		}
	}

	#onRemove(): void {
		if (this.#copyTimer !== undefined) {
			clearTimeout(this.#copyTimer)
			this.#copyTimer = undefined
		}

		this.#copyIconState.set(ContentCopy)
		this.#draggingSpectrum = false
		this.#dragRect = undefined

		const spectrumEl = this.#ref_spectrum_el
		const slidersEl = this.#ref_sliders_el
		const controlsEl = this.#ref_controls_el
		const eyeBtn = this.#ref_eye_btn
		const copyBtn = this.#ref_copy_btn
		const formatBtn = this.#ref_format_btn
		const colorInput = this.#ref_color_input

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		this.#clearSwatches()
		colorInput?.remove()
		eyeBtn?.remove()
		copyBtn?.remove()
		formatBtn?.remove()
		spectrumEl?.remove()
		slidersEl?.remove()
		controlsEl?.remove()

		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_spectrum = undefined
		this.#ref_spectrum_el = undefined
		this.#ref_sliders_el = undefined
		this.#ref_slider_stack = undefined
		this.#ref_hue_wrap = undefined
		this.#ref_hue_input = undefined
		this.#ref_alpha_wrap = undefined
		this.#ref_alpha_input = undefined
		this.#ref_actions = undefined
		this.#ref_eye_btn = undefined
		this.#ref_copy_btn = undefined
		this.#ref_controls_el = undefined
		this.#ref_format_btn = undefined
		this.#ref_color_input = undefined
	}

	/** Scoped default provider propagating `BrColorPickerViewDefaultOptions`. */
	static Default: BrDefaultProvider<BrColorPickerViewDefaultOptions> = _colorPickerViewDefault.Default

	/** CSS class names applied by `BrColorPickerView`. */
	static Classes = {
		ColorPickerView: 'br:color-picker-view',
	} as const

	/** Custom `br:*` attributes managed by `BrColorPickerView`. */
	static Attributes = {
		Format  : 'br:format',
		Spectrum: 'br:spectrum',
		Thumb   : 'br:thumb',
		Sliders : 'br:sliders',
		Preview : 'br:preview',
		Actions : 'br:actions',
		Channel : 'br:channel',
		Controls: 'br:controls',
		Swatches: 'br:swatches',
		Light   : 'br:light',
		Disabled: 'br:disabled',
		ReadOnly: 'br:readonly',
	} as const

	/** CSS custom properties updated on `BrColorPickerView`. */
	static CSSVars = {
		Hue        : '--br-color-hue',
		X          : '--br-color-x',
		Y          : '--br-color-y',
		Current    : '--br-color-current',
		Solid      : '--br-color-solid',
		Progress   : '--br-color-progress',
		ThumbBorder: '--br-color-thumb-border',
		HueBorder  : '--br-color-hue-border',
	} as const

	/** Supported color string formats. */
	static Format: typeof ColorFormat = ColorFormat
}
