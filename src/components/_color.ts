/** Supported string serialization formats for `BrColorPickerView` and `BrColorPicker`. */
export const ColorFormat = {
	Hex: 'hex',
	Rgb: 'rgb',
	Hsl: 'hsl',
} as const

/** Color format preset string (`'hex'`, `'rgb'`, or `'hsl'`). */
export type ColorFormat = (typeof ColorFormat)[keyof typeof ColorFormat]

/** RGBA color channels (`r`/`g`/`b` in `0..255`, `a` in `0..1`). */
export type RgbColor = {
	r: number
	g: number
	b: number
	a: number
}

/** HSVA color channels (`h` in `0..360`, `s`/`v` in `0..100`, `a` in `0..1`). */
export type HsvColor = {
	h: number
	s: number
	v: number
	a: number
}

/** HSLA color channels (`h` in `0..360`, `s`/`l` in `0..100`, `a` in `0..1`). */
export type HslColor = {
	h: number
	s: number
	l: number
	a: number
}

/** Auto-generated light/dark accent colors and legible foreground ink colors. */
export type AccentPalette = {
	light  : RgbColor
	onLight: RgbColor
	dark   : RgbColor
	onDark : RgbColor
}

function _clamp(n: number, min: number, max: number): number {
	if (!Number.isFinite(n)) {
		return min
	}

	return Math.min(max, Math.max(min, n))
}

function _roundAlpha(alpha: number): number {
	return Math.round(_clamp(alpha, 0, 1) * 100) / 100
}

function _parseAlphaToken(raw: string | undefined): number | undefined {
	if (raw === undefined) {
		return 1
	}

	const trimmed = raw.trim()
	if (trimmed === '') {
		return undefined
	}

	if (trimmed.endsWith('%')) {
		const pct = Number(trimmed.slice(0, -1))
		return Number.isFinite(pct) ? _clamp(pct / 100, 0, 1) : undefined
	}

	const val = Number(trimmed)
	return Number.isFinite(val) ? _clamp(val, 0, 1) : undefined
}

function _parseChannelToken(raw: string, max: number): number | undefined {
	const trimmed = raw.trim()
	if (trimmed === '') {
		return undefined
	}

	if (trimmed.endsWith('%')) {
		const pct = Number(trimmed.slice(0, -1))
		return Number.isFinite(pct) ? _clamp((pct / 100) * max, 0, max) : undefined
	}

	const val = Number(trimmed)
	return Number.isFinite(val) ? _clamp(val, 0, max) : undefined
}

function _parseHueToken(raw: string): number | undefined {
	const trimmed = raw.trim().toLowerCase()
	if (trimmed === '') {
		return undefined
	}

	let deg: number
	if (trimmed.endsWith('deg')) {
		deg = Number(trimmed.slice(0, -3))
	}
	else if (trimmed.endsWith('turn')) {
		deg = Number(trimmed.slice(0, -4)) * 360
	}
	else if (trimmed.endsWith('rad')) {
		deg = (Number(trimmed.slice(0, -3)) * 180) / Math.PI
	}
	else if (trimmed.endsWith('grad')) {
		deg = Number(trimmed.slice(0, -4)) * 0.9
	}
	else {
		deg = Number(trimmed)
	}

	if (!Number.isFinite(deg)) {
		return undefined
	}

	const wrapped = ((deg % 360) + 360) % 360
	return wrapped
}

function _parsePercentToken(raw: string): number | undefined {
	const trimmed = raw.trim()
	if (trimmed === '') {
		return undefined
	}

	const numStr = trimmed.endsWith('%') ? trimmed.slice(0, -1) : trimmed
	const val = Number(numStr)
	return Number.isFinite(val) ? _clamp(val, 0, 100) : undefined
}

function _parseHex(input: string): RgbColor | undefined {
	const hex = input.startsWith('#') ? input.slice(1) : input
	if (!/^[0-9a-fA-F]+$/.test(hex)) {
		return undefined
	}

	if (hex.length === 3 || hex.length === 4) {
		const r = Number.parseInt(hex[0]! + hex[0]!, 16)
		const g = Number.parseInt(hex[1]! + hex[1]!, 16)
		const b = Number.parseInt(hex[2]! + hex[2]!, 16)
		const a = hex.length === 4 ? _roundAlpha(Number.parseInt(hex[3]! + hex[3]!, 16) / 255) : 1
		return { r, g, b, a }
	}

	if (hex.length === 6 || hex.length === 8) {
		const r = Number.parseInt(hex.slice(0, 2), 16)
		const g = Number.parseInt(hex.slice(2, 4), 16)
		const b = Number.parseInt(hex.slice(4, 6), 16)
		const a = hex.length === 8 ? _roundAlpha(Number.parseInt(hex.slice(6, 8), 16) / 255) : 1
		return { r, g, b, a }
	}

	return undefined
}

function _splitFunctionalArgs(inner: string): { parts: string[], alpha?: string } | undefined {
	const trimmed = inner.trim()
	if (trimmed.includes(',')) {
		const commaParts = trimmed.split(',').map(p => p.trim())
		if (commaParts.length === 3) {
			return { parts: commaParts }
		}

		if (commaParts.length === 4) {
			return { parts: commaParts.slice(0, 3), alpha: commaParts[3] }
		}

		return undefined
	}

	const slashParts = trimmed.split('/')
	if (slashParts.length > 2) {
		return undefined
	}

	const spaceParts = slashParts[0]!.trim().split(/\s+/).filter(Boolean)
	if (spaceParts.length !== 3) {
		return undefined
	}

	return {
		parts: spaceParts,
		alpha: slashParts.length === 2 ? slashParts[1] : undefined,
	}
}

/**
 * Parses a `#hex`, `rgb(...)`, `rgba(...)`, `hsl(...)`, or `hsla(...)` color string
 * into normalized RGBA channels (`r/g/b: 0..255`, `a: 0..1`).
 */
export function parseColor(input: string | undefined): RgbColor | undefined {
	if (typeof input !== 'string') {
		return undefined
	}

	const trimmed = input.trim()
	if (trimmed === '') {
		return undefined
	}

	if (trimmed.startsWith('#') || /^[0-9a-fA-F]{3,8}$/.test(trimmed)) {
		return _parseHex(trimmed)
	}

	const rgbMatch = /^rgba?\((.+)\)$/i.exec(trimmed)
	if (rgbMatch) {
		const split = _splitFunctionalArgs(rgbMatch[1]!)
		if (!split) {
			return undefined
		}

		const r = _parseChannelToken(split.parts[0]!, 255)
		const g = _parseChannelToken(split.parts[1]!, 255)
		const b = _parseChannelToken(split.parts[2]!, 255)
		const a = _parseAlphaToken(split.alpha)
		if (r === undefined || g === undefined || b === undefined || a === undefined) {
			return undefined
		}

		return {
			r: Math.round(r),
			g: Math.round(g),
			b: Math.round(b),
			a,
		}
	}

	const hslMatch = /^hsla?\((.+)\)$/i.exec(trimmed)
	if (hslMatch) {
		const split = _splitFunctionalArgs(hslMatch[1]!)
		if (!split) {
			return undefined
		}

		const h = _parseHueToken(split.parts[0]!)
		const s = _parsePercentToken(split.parts[1]!)
		const l = _parsePercentToken(split.parts[2]!)
		const a = _parseAlphaToken(split.alpha)
		if (h === undefined || s === undefined || l === undefined || a === undefined) {
			return undefined
		}

		return hslToRgb({ h, s, l, a })
	}

	return undefined
}

/** Converts normalized `RgbColor` channels into `HsvColor`. */
export function rgbToHsv(rgb: RgbColor): HsvColor {
	const r = _clamp(rgb.r, 0, 255) / 255
	const g = _clamp(rgb.g, 0, 255) / 255
	const b = _clamp(rgb.b, 0, 255) / 255
	const max = Math.max(r, g, b)
	const min = Math.min(r, g, b)
	const delta = max - min

	let h = 0
	if (delta > 0) {
		if (max === r) {
			h = 60 * (((g - b) / delta) % 6)
		}
		else if (max === g) {
			h = 60 * ((b - r) / delta + 2)
		}
		else {
			h = 60 * ((r - g) / delta + 4)
		}
	}

	if (h < 0) {
		h += 360
	}

	const s = max === 0 ? 0 : (delta / max) * 100
	const v = max * 100
	return {
		h,
		s,
		v,
		a: _roundAlpha(rgb.a),
	}
}

/** Converts `HsvColor` channels into normalized integer `RgbColor`. */
export function hsvToRgb(hsv: HsvColor): RgbColor {
	const h = ((hsv.h % 360) + 360) % 360
	const s = _clamp(hsv.s, 0, 100) / 100
	const v = _clamp(hsv.v, 0, 100) / 100
	const c = v * s
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
	const m = v - c

	let rPrime = 0
	let gPrime = 0
	let bPrime = 0
	if (h < 60) {
		rPrime = c
		gPrime = x
	}
	else if (h < 120) {
		rPrime = x
		gPrime = c
	}
	else if (h < 180) {
		gPrime = c
		bPrime = x
	}
	else if (h < 240) {
		gPrime = x
		bPrime = c
	}
	else if (h < 300) {
		rPrime = x
		bPrime = c
	}
	else {
		rPrime = c
		bPrime = x
	}

	return {
		r: Math.round((rPrime + m) * 255),
		g: Math.round((gPrime + m) * 255),
		b: Math.round((bPrime + m) * 255),
		a: _roundAlpha(hsv.a),
	}
}

/** Converts `RgbColor` channels into `HslColor`. */
export function rgbToHsl(rgb: RgbColor): HslColor {
	const r = _clamp(rgb.r, 0, 255) / 255
	const g = _clamp(rgb.g, 0, 255) / 255
	const b = _clamp(rgb.b, 0, 255) / 255
	const max = Math.max(r, g, b)
	const min = Math.min(r, g, b)
	const delta = max - min
	const l = (max + min) / 2

	let h = 0
	if (delta > 0) {
		if (max === r) {
			h = 60 * (((g - b) / delta) % 6)
		}
		else if (max === g) {
			h = 60 * ((b - r) / delta + 2)
		}
		else {
			h = 60 * ((r - g) / delta + 4)
		}
	}

	if (h < 0) {
		h += 360
	}

	const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1))
	return {
		h,
		s: s * 100,
		l: l * 100,
		a: _roundAlpha(rgb.a),
	}
}

/** Converts `HsvColor` channels into `HslColor` without losing `h` or `s` at `l = 0`/`100`. */
export function hsvToHsl(hsv: HsvColor): HslColor {
	const h = ((hsv.h % 360) + 360) % 360
	const s = _clamp(hsv.s, 0, 100) / 100
	const v = _clamp(hsv.v, 0, 100) / 100
	const l = v * (1 - s / 2)
	const denom = Math.min(l, 1 - l)
	const sHsl = denom === 0 ? 0 : (v - l) / denom
	return {
		h,
		s: _clamp(sHsl * 100, 0, 100),
		l: _clamp(l * 100, 0, 100),
		a: _roundAlpha(hsv.a),
	}
}

/** Converts `HslColor` channels into `HsvColor` without losing `h` at `v = 0`. */
export function hslToHsv(hsl: HslColor): HsvColor {
	const h = ((hsl.h % 360) + 360) % 360
	const s = _clamp(hsl.s, 0, 100) / 100
	const l = _clamp(hsl.l, 0, 100) / 100
	const v = l + s * Math.min(l, 1 - l)
	const sHsv = v === 0 ? 0 : 2 * (1 - l / v)
	return {
		h,
		s: _clamp(sHsv * 100, 0, 100),
		v: _clamp(v * 100, 0, 100),
		a: _roundAlpha(hsl.a),
	}
}

/** Converts `HslColor` channels into normalized integer `RgbColor`. */
export function hslToRgb(hsl: HslColor): RgbColor {
	const h = ((hsl.h % 360) + 360) % 360
	const s = _clamp(hsl.s, 0, 100) / 100
	const l = _clamp(hsl.l, 0, 100) / 100
	const c = (1 - Math.abs(2 * l - 1)) * s
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
	const m = l - c / 2

	let rPrime = 0
	let gPrime = 0
	let bPrime = 0
	if (h < 60) {
		rPrime = c
		gPrime = x
	}
	else if (h < 120) {
		rPrime = x
		gPrime = c
	}
	else if (h < 180) {
		gPrime = c
		bPrime = x
	}
	else if (h < 240) {
		gPrime = x
		bPrime = c
	}
	else if (h < 300) {
		rPrime = x
		bPrime = c
	}
	else {
		rPrime = c
		bPrime = x
	}

	return {
		r: Math.round((rPrime + m) * 255),
		g: Math.round((gPrime + m) * 255),
		b: Math.round((bPrime + m) * 255),
		a: _roundAlpha(hsl.a),
	}
}

function _toHexByte(n: number): string {
	return Math.round(_clamp(n, 0, 255)).toString(16).padStart(2, '0')
}

/** Formats a `RgbColor` as `#rrggbb` or `#rrggbbaa`. */
export function rgbToHex(
	rgb: RgbColor,
	includeAlpha = false,
	forceAlpha = false
): string {
	const base = `#${_toHexByte(rgb.r)}${_toHexByte(rgb.g)}${_toHexByte(rgb.b)}`
	const alpha = _roundAlpha(rgb.a)
	if (forceAlpha || (includeAlpha && alpha < 1)) {
		return `${base}${_toHexByte(alpha * 255)}`
	}

	return base
}

/** Formats a `RgbColor` into `'hex'`, `'rgb'`, or `'hsl'` CSS string notation. */
export function formatColor(
	rgb: RgbColor,
	format: ColorFormat,
	includeAlpha = false
): string {
	const alpha = _roundAlpha(rgb.a)
	const showAlpha = includeAlpha && alpha < 1

	if (format === ColorFormat.Rgb) {
		const r = Math.round(_clamp(rgb.r, 0, 255))
		const g = Math.round(_clamp(rgb.g, 0, 255))
		const b = Math.round(_clamp(rgb.b, 0, 255))
		return showAlpha ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`
	}

	if (format === ColorFormat.Hsl) {
		const hsl = rgbToHsl(rgb)
		const h = Math.round(hsl.h)
		const s = Math.round(hsl.s)
		const l = Math.round(hsl.l)
		return showAlpha
			? `hsla(${h}, ${s}%, ${l}%, ${alpha})`
			: `hsl(${h}, ${s}%, ${l}%)`
	}

	return rgbToHex(rgb, includeAlpha)
}

/** Returns whether `rgb` (composited over white) has high perceived luminance for dark-ink contrast. */
export function isLightColor(rgb: RgbColor): boolean {
	const alpha = _clamp(rgb.a, 0, 1)
	if (alpha < 0.4) {
		return true
	}

	const r = (rgb.r * alpha + 255 * (1 - alpha)) / 255
	const g = (rgb.g * alpha + 255 * (1 - alpha)) / 255
	const b = (rgb.b * alpha + 255 * (1 - alpha)) / 255
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
	return luminance > 0.55
}

function _linearizeChannel(channel: number): number {
	const c = _clamp(channel, 0, 255) / 255
	return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Returns WCAG relative luminance (`0..1`) for an `RgbColor` (`0..255` channels). */
export function colorLuminance(rgb: RgbColor): number {
	const r = _linearizeChannel(rgb.r)
	const g = _linearizeChannel(rgb.g)
	const b = _linearizeChannel(rgb.b)
	return r * 0.2126 + g * 0.7152 + b * 0.0722
}

/** Returns the WCAG 2.x contrast ratio (`1..21`) between two `RgbColor` values. */
export function colorContrastRatio(rgb1: RgbColor, rgb2: RgbColor): number {
	const l1 = colorLuminance(rgb1)
	const l2 = colorLuminance(rgb2)
	return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

function _luminanceToLStar(luminance: number): number {
	if (luminance <= 216 / 24389) {
		return luminance * (24389 / 27)
	}

	return Math.pow(luminance, 1 / 3) * 116 - 16
}

/** Returns perceptual lightness contrast difference (`0..100`) between two `RgbColor` values. */
export function colorContrastPercentage(rgb1: RgbColor, rgb2: RgbColor): number {
	const l1 = _luminanceToLStar(colorLuminance(rgb1))
	const l2 = _luminanceToLStar(colorLuminance(rgb2))
	return Math.max(l1, l2) - Math.min(l1, l2)
}

function _normalizeOpaqueRgb(rgb: RgbColor): RgbColor {
	return {
		r: Math.round(_clamp(rgb.r, 0, 255)),
		g: Math.round(_clamp(rgb.g, 0, 255)),
		b: Math.round(_clamp(rgb.b, 0, 255)),
		a: 1,
	}
}

/**
 * Adjusts `seed` saturation and lightness (preserving hue) to find the nearest
 * color in HSL space meeting `minContrast` against `background`.
 */
export function generateColorAccent(
	seed: RgbColor,
	background: RgbColor,
	minContrast = 10
): RgbColor {
	const normalizedSeed = _normalizeOpaqueRgb(seed)
	const normalizedBg = _normalizeOpaqueRgb(background)
	const targetContrast = Number.isFinite(minContrast) ? Math.max(1, minContrast) : 10

	if (colorContrastRatio(normalizedSeed, normalizedBg) >= targetContrast) {
		return normalizedSeed
	}

	const hslSeed = rgbToHsl(normalizedSeed)
	const h = hslSeed.h
	const sNorm = hslSeed.s / 100
	const lNorm = hslSeed.l / 100
	const bgLum = colorLuminance(normalizedBg)
	const maxDarkLum = (bgLum + 0.05) / targetContrast - 0.05
	const minLightLum = targetContrast * (bgLum + 0.05) - 0.05

	let best: RgbColor | undefined
	let bestDist = Number.POSITIVE_INFINITY
	const sSteps = hslSeed.s === 0 ? 0 : 200

	for (let i = 0; i <= sSteps; i++) {
		const s = sSteps === 0 ? 0 : i / sSteps

		if (maxDarkLum >= 0) {
			let lo = 0
			let hi = 1
			for (let iter = 0; iter < 14; iter++) {
				const mid = (lo + hi) / 2
				const rgb = hslToRgb({ h, s: s * 100, l: mid * 100, a: 1 })
				if (colorLuminance(rgb) <= maxDarkLum) {
					lo = mid
				}
				else {
					hi = mid
				}
			}

			const candL = Math.min(lNorm, lo)
			const candRgb = hslToRgb({ h, s: s * 100, l: candL * 100, a: 1 })
			if (colorContrastRatio(candRgb, normalizedBg) >= targetContrast) {
				const dist = (s - sNorm) ** 2 + (candL - lNorm) ** 2
				if (dist < bestDist) {
					bestDist = dist
					best = candRgb
				}
			}
		}

		if (minLightLum <= 1) {
			let lo = 0
			let hi = 1
			for (let iter = 0; iter < 14; iter++) {
				const mid = (lo + hi) / 2
				const rgb = hslToRgb({ h, s: s * 100, l: mid * 100, a: 1 })
				if (colorLuminance(rgb) >= minLightLum) {
					hi = mid
				}
				else {
					lo = mid
				}
			}

			const candL = Math.max(lNorm, hi)
			const candRgb = hslToRgb({ h, s: s * 100, l: candL * 100, a: 1 })
			if (colorContrastRatio(candRgb, normalizedBg) >= targetContrast) {
				const dist = (s - sNorm) ** 2 + (candL - lNorm) ** 2
				if (dist < bestDist) {
					bestDist = dist
					best = candRgb
				}
			}
		}
	}

	return best ?? normalizedSeed
}

const _WHITE: RgbColor = { r: 255, g: 255, b: 255, a: 1 }
const _BLACK: RgbColor = { r: 0, g: 0, b: 0, a: 1 }

/**
 * Generates adaptive light and dark accent tokens plus contrasting foreground ink
 * colors (`onLight`, `onDark`) from a single `seed` color.
 */
export function generateAccentPalette(seed: RgbColor, minContrast = 10): AccentPalette {
	const light = generateColorAccent(seed, _WHITE, minContrast)
	const dark = generateColorAccent(seed, _BLACK, minContrast)
	const onLight = colorContrastRatio(light, _WHITE) >= colorContrastRatio(light, _BLACK)
		? { ..._WHITE }
		: { ..._BLACK }
	const onDark = colorContrastRatio(dark, _WHITE) >= colorContrastRatio(dark, _BLACK)
		? { ..._WHITE }
		: { ..._BLACK }

	return {
		light,
		onLight,
		dark,
		onDark,
	}
}
