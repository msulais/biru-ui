import type { OptionalStateData } from '../utils/state.ts'
import type { BrElementOptions } from './element/element.ts'
import { State } from '../utils/state.ts'
import { isValidEnumValue } from '../utils/enums.ts'
import { resolveLocaleState } from '../locales/context.ts'

/** SVG XML namespace URI used for creating chart SVG elements. */
export const CHART_SVG_NS = 'http://www.w3.org/2000/svg'

/** Default fallback SVG width (in CSS pixels) when container size is unavailable. */
export const CHART_DEFAULT_WIDTH = 560

/** Default SVG height (in CSS pixels) when no explicit `height` option is provided. */
export const CHART_DEFAULT_HEIGHT = 280

/** Legend placement presets shared across chart components. */
export const ChartLegendPosition = {
	Top   : 'top',
	Bottom: 'bottom',
	None  : 'none',
} as const

/** Legend placement union for chart components. */
export type ChartLegendPosition =
	(typeof ChartLegendPosition)[keyof typeof ChartLegendPosition]

/** Axis configuration options shared by Cartesian charts. */
export type ChartAxisOptions = {
	label   ?: string
	min     ?: number
	max     ?: number
	ticks   ?: number
	format  ?: (value: number) => string
	hideGrid?: boolean
	hideAxis?: boolean
}

/** Single row rendered inside a chart tooltip. */
export type ChartTooltipItem = {
	label : string
	value : string
	color?: string
}

/** Positioned tooltip payload rendered over a chart stage. */
export type ChartTooltipData = {
	title?: string
	items : ChartTooltipItem[]
	x     : number
	y     : number
}

/** Legend entry metadata synchronized with `createChartFrame`. */
export type ChartLegendItem = {
	id   : string
	label: string
	color: string
}

/** Computed numeric scale domain and human-readable ticks. */
export type ChartNiceScale = {
	min  : number
	max  : number
	step : number
	ticks: number[]
}

/** Shared descendant element options accepted by chart `parts`. */
export type ChartBaseParts = {
	header ?: BrElementOptions<'div'>
	stage  ?: BrElementOptions<'div'>
	legend ?: BrElementOptions<'div'>
	tooltip?: BrElementOptions<'div'>
	empty  ?: BrElementOptions<'div'>
}

/** Common configuration options shared by all Biru UI chart components. */
export type ChartBaseOptions = BrElementOptions<'div'> & {
	title          ?: OptionalStateData<string>
	subtitle       ?: OptionalStateData<string>
	width          ?: OptionalStateData<number>
	height         ?: OptionalStateData<number>
	legend         ?: OptionalStateData<ChartLegendPosition>
	interactive    ?: OptionalStateData<boolean>
	showTooltip    ?: OptionalStateData<boolean>
	palette        ?: OptionalStateData<readonly string[]>
	emptyText      ?: OptionalStateData<string>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	parts          ?: ChartBaseParts
}

/** Default 8-color categorical palette derived from CSS custom properties. */
export const DEFAULT_CHART_PALETTE: readonly string[] = [
	'var(--br-chart-color-1, rgb(var(--br-config-color-accent)))',
	'var(--br-chart-color-2, #0ea5e9)',
	'var(--br-chart-color-3, #10b981)',
	'var(--br-chart-color-4, #f59e0b)',
	'var(--br-chart-color-5, #ef4444)',
	'var(--br-chart-color-6, #8b5cf6)',
	'var(--br-chart-color-7, #ec4899)',
	'var(--br-chart-color-8, #14b8a6)',
] as const

type ResizeCallback = (width: number, height: number) => void

let _sharedResizeObserver: ResizeObserver | null = null
const _resizeListeners = new Map<Element, Set<ResizeCallback>>()

function _ensureResizeObserver(): ResizeObserver | null {
	if (typeof ResizeObserver === 'undefined') {
		return null
	}

	if (!_sharedResizeObserver) {
		_sharedResizeObserver = new ResizeObserver((entries) => {
			for (const entry of entries) {
				const listeners = _resizeListeners.get(entry.target)
				if (!listeners) {
					continue
				}

				const { width, height } = entry.contentRect
				for (const cb of [...listeners]) {
					cb(width, height)
				}
			}
		})
	}

	return _sharedResizeObserver
}

/**
 * Observes `element` size changes using a single shared lazy `ResizeObserver`
 * across all charts and returns an unsubscribe cleanup function.
 */
export function observeChartResize(
	element: Element,
	callback: ResizeCallback
): () => void {
	const observer = _ensureResizeObserver()
	if (!observer) {
		return () => {}
	}

	let set = _resizeListeners.get(element)
	if (!set) {
		set = new Set()
		_resizeListeners.set(element, set)
		observer.observe(element)
	}
	set.add(callback)

	return () => {
		const current = _resizeListeners.get(element)
		if (!current) {
			return
		}

		current.delete(callback)
		if (current.size === 0) {
			_resizeListeners.delete(element)
			_sharedResizeObserver?.unobserve(element)
			if (_resizeListeners.size === 0) {
				_sharedResizeObserver?.disconnect()
				_sharedResizeObserver = null
			}
		}
	}
}

/** Reads either the current `.value` of a `State` / readable state or a plain value. */
export function readChartOption<T>(
	value: OptionalStateData<T> | { readonly value: T } | undefined
): T | undefined {
	if (value && typeof value === 'object' && 'value' in value && 'subscribe' in value) {
		return (value as { readonly value: T }).value
	}

	return value as T | undefined
}

/** Creates an SVG element with optional initial attributes. */
export function createSvgEl<K extends keyof SVGElementTagNameMap>(
	tag: K,
	attrs?: Record<string, string | number | undefined>
): SVGElementTagNameMap[K] {
	const el = document.createElementNS(CHART_SVG_NS, tag)
	if (attrs) {
		setSvgAttrs(el, attrs)
	}

	return el
}

/** Applies a map of attributes onto an SVG element, removing `undefined` entries. */
export function setSvgAttrs(
	el: Element,
	attrs: Record<string, string | number | undefined>
): void {
	for (const [key, value] of Object.entries(attrs)) {
		if (value === undefined) {
			el.removeAttribute(key)
		}
		else {
			el.setAttribute(key, String(value))
		}
	}
}

/** Resolves a series or slice color from explicit override, custom palette, or default tokens. */
export function resolveChartColor(
	index: number,
	explicitColor?: string,
	palette?: readonly string[]
): string {
	if (explicitColor) {
		return explicitColor
	}

	const list = palette && palette.length > 0 ? palette : DEFAULT_CHART_PALETTE
	return list[((index % list.length) + list.length) % list.length]!
}

const _numberFormatters = new Map<string, Intl.NumberFormat>()

/** Formats a numeric chart value using an explicit formatter or locale-aware `Intl.NumberFormat`. */
export function formatChartNumber(
	value: number,
	localeCode?: string,
	formatter?: (value: number) => string
): string {
	if (formatter) {
		return formatter(value)
	}

	if (!Number.isFinite(value)) {
		return ''
	}

	const key = localeCode || 'default'
	let nf = _numberFormatters.get(key)
	if (!nf) {
		try {
			nf = new Intl.NumberFormat(localeCode, { maximumFractionDigits: 2 })
		}
		catch {
			nf = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
		}
		_numberFormatters.set(key, nf)
	}

	return nf.format(value)
}

/** Computes a clean human-readable numeric scale and tick list for `[rawMin, rawMax]`. */
export function computeNiceScale(
	rawMin: number,
	rawMax: number,
	targetTicks = 5
): ChartNiceScale {
	const count = Math.max(2, Math.round(targetTicks))
	let min = Number.isFinite(rawMin) ? rawMin : 0
	let max = Number.isFinite(rawMax) ? rawMax : 1

	if (min > max) {
		const tmp = min
		min = max
		max = tmp
	}

	if (min === max) {
		if (min === 0) {
			max = 1
		}
		else {
			const pad = Math.abs(min) * 0.2
			min = min > 0 ? 0 : min - pad
			max = max > 0 ? max + pad : 0
		}
	}

	const range = max - min
	const roughStep = range / (count - 1)
	const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)))
	const normalized = roughStep / magnitude

	let niceFactor = 1
	if (normalized <= 1) {
		niceFactor = 1
	}
	else if (normalized <= 2) {
		niceFactor = 2
	}
	else if (normalized <= 2.5) {
		niceFactor = 2.5
	}
	else if (normalized <= 5) {
		niceFactor = 5
	}
	else {
		niceFactor = 10
	}

	const step = niceFactor * magnitude
	const niceMin = Math.floor(min / step) * step
	const niceMax = Math.ceil(max / step) * step
	const ticks: number[] = []
	const decimals = Math.max(0, -Math.floor(Math.log10(step)) + 2)
	const factor = Math.pow(10, decimals)

	for (let v = niceMin; v <= niceMax + step * 0.5; v += step) {
		const rounded = Math.round(v * factor) / factor
		ticks.push(Object.is(rounded, -0) ? 0 : rounded)
		if (ticks.length > 64) {
			break
		}
	}

	return {
		min : ticks[0] ?? niceMin,
		max : ticks[ticks.length - 1] ?? niceMax,
		step,
		ticks,
	}
}

/** Truncates long axis labels cleanly with an ellipsis when space is tight. */
export function truncateChartLabel(label: string, maxChars: number): string {
	if (maxChars <= 1 || label.length <= maxChars) {
		return label
	}

	return `${label.slice(0, maxChars - 1)}…`
}

/** Applies optional `BrElementOptions<'div'>` metadata (id, className, style, attributes) to a part. */
export function applyChartPart(
	el: HTMLElement,
	part?: BrElementOptions<'div'>
): void {
	if (!part) {
		return
	}

	const id = readChartOption(part.id as OptionalStateData<string> | undefined)
	if (typeof id === 'string' && id) {
		el.setAttribute('id', id)
	}

	const className = readChartOption(
		part.className as OptionalStateData<string | readonly (string | false | null | undefined)[]> | undefined
	)
	if (typeof className === 'string' && className) {
		for (const token of className.split(/\s+/)) {
			if (token) {
				el.classList.add(token)
			}
		}
	}
	else if (Array.isArray(className)) {
		for (const token of className) {
			if (token) {
				el.classList.add(token)
			}
		}
	}

	const style = readChartOption(part.style as OptionalStateData<Record<string, unknown>> | undefined)
	if (style && typeof style === 'object') {
		for (const [prop, val] of Object.entries(style)) {
			if (val !== undefined && val !== null) {
				el.style.setProperty(prop, String(val))
			}
		}
	}

	const attrs = readChartOption(part.attributes as OptionalStateData<Record<string, unknown>> | undefined)
	if (attrs && typeof attrs === 'object') {
		for (const [k, v] of Object.entries(attrs)) {
			if (v !== undefined && v !== null) {
				el.setAttribute(k, String(v))
			}
		}
	}
}

/** Shared interactive frame controller returned by `createChartFrame`. */
export type ChartFrame = {
	headerEl       : HTMLDivElement
	titleEl        : HTMLDivElement
	subtitleEl     : HTMLDivElement
	stageEl        : HTMLDivElement
	svgEl          : SVGSVGElement
	emptyEl        : HTMLDivElement
	legendEl       : HTMLDivElement
	tooltipEl      : HTMLDivElement
	getSize        : () => { width: number, height: number }
	getLocaleCode  : () => string
	isInteractive  : () => boolean
	isSeriesHidden : (id: string) => boolean
	getHoveredId   : () => string | null
	setHoveredId   : (id: string | null) => void
	toggleSeries   : (id: string) => void
	syncHeader     : (title?: string, subtitle?: string) => void
	syncLegend     : (items: readonly ChartLegendItem[], position: ChartLegendPosition) => void
	syncEmpty      : (isEmpty: boolean, text: string) => void
	showTooltip    : (data: ChartTooltipData) => void
	hideTooltip    : () => void
	destroy        : () => void
}

function _walkElements(root: Element, visit: (el: Element) => void): void {
	for (const child of Array.from(root.children)) {
		if (typeof (child as Element).getAttribute !== 'function') {
			continue
		}

		visit(child as Element)
		_walkElements(child as Element, visit)
	}
}

/**
 * Mounts the shared chart chrome (header, responsive SVG stage, empty state,
 * floating tooltip, interactive legend, and shared `ResizeObserver`) inside `host`.
 */
export function createChartFrame(
	host: HTMLDivElement,
	options: ChartBaseOptions,
	onRender: () => void
): ChartFrame {
	const headerEl = document.createElement('div')
	headerEl.setAttribute('data-chart', 'header')
	headerEl.setAttribute('hidden', '')

	const titleEl = document.createElement('div')
	titleEl.setAttribute('data-chart', 'title')

	const subtitleEl = document.createElement('div')
	subtitleEl.setAttribute('data-chart', 'subtitle')

	headerEl.append(titleEl, subtitleEl)

	const stageEl = document.createElement('div')
	stageEl.setAttribute('data-chart', 'stage')

	const svgEl = createSvgEl('svg', {
		'data-chart': 'svg',
		role        : 'img',
	})

	const emptyEl = document.createElement('div')
	emptyEl.setAttribute('data-chart', 'empty')
	emptyEl.setAttribute('hidden', '')

	const tooltipEl = document.createElement('div')
	tooltipEl.setAttribute('data-chart', 'tooltip')
	tooltipEl.setAttribute('role', 'tooltip')
	tooltipEl.setAttribute('aria-hidden', 'true')

	stageEl.append(svgEl, emptyEl, tooltipEl)

	const legendEl = document.createElement('div')
	legendEl.setAttribute('data-chart', 'legend')
	legendEl.setAttribute('role', 'list')
	legendEl.setAttribute('hidden', '')

	applyChartPart(headerEl, options.parts?.header)
	applyChartPart(stageEl, options.parts?.stage)
	applyChartPart(legendEl, options.parts?.legend)
	applyChartPart(tooltipEl, options.parts?.tooltip)
	applyChartPart(emptyEl, options.parts?.empty)

	host.replaceChildren(headerEl, stageEl, legendEl)

	const hiddenSeries = new Set<string>()
	let hoveredId: string | null = null
	let measuredWidth = 0
	let lastLegendKey = ''

	const localeState = resolveLocaleState()
	let localeUnsub: (() => void) | undefined
	if (localeState instanceof State) {
		localeUnsub = localeState.subscribe(() => onRender())
	}

	const getSize = (): { width: number, height: number } => {
		const explicitW = readChartOption(options.width)
		const explicitH = readChartOption(options.height)
		const width = typeof explicitW === 'number' && Number.isFinite(explicitW) && explicitW > 0
			? explicitW
			: measuredWidth > 0
				? measuredWidth
				: stageEl.clientWidth > 0
					? stageEl.clientWidth
					: CHART_DEFAULT_WIDTH
		const height = typeof explicitH === 'number' && Number.isFinite(explicitH) && explicitH > 0
			? explicitH
			: CHART_DEFAULT_HEIGHT
		return { width: Math.round(width), height: Math.round(height) }
	}

	const isInteractive = (): boolean => readChartOption(options.interactive) !== false

	const isTooltipEnabled = (): boolean =>
		isInteractive() && readChartOption(options.showTooltip) !== false

	const unobserveResize = observeChartResize(stageEl, (w) => {
		const rounded = Math.round(w)
		if (rounded > 0 && rounded !== measuredWidth) {
			measuredWidth = rounded
			if (readChartOption(options.width) === undefined) {
				onRender()
			}
		}
	})

	const hideTooltip = (): void => {
		tooltipEl.setAttribute('aria-hidden', 'true')
	}

	const showTooltip = (data: ChartTooltipData): void => {
		if (!isTooltipEnabled()) {
			hideTooltip()
			return
		}

		const children: HTMLElement[] = []
		if (data.title) {
			const heading = document.createElement('div')
			heading.setAttribute('data-chart', 'tooltip-title')
			heading.textContent = data.title
			children.push(heading)
		}

		for (const item of data.items) {
			const row = document.createElement('div')
			row.setAttribute('data-chart', 'tooltip-row')

			if (item.color) {
				const swatch = document.createElement('span')
				swatch.setAttribute('data-chart', 'tooltip-swatch')
				swatch.style.setProperty('background-color', item.color)
				row.append(swatch)
			}

			const labelEl = document.createElement('span')
			labelEl.setAttribute('data-chart', 'tooltip-label')
			labelEl.textContent = item.label

			const valueEl = document.createElement('span')
			valueEl.setAttribute('data-chart', 'tooltip-value')
			valueEl.textContent = item.value

			row.append(labelEl, valueEl)
			children.push(row)
		}

		tooltipEl.replaceChildren(...children)
		tooltipEl.setAttribute('aria-hidden', 'false')

		const { width, height } = getSize()
		const tipW = tooltipEl.offsetWidth || 156
		const tipH = tooltipEl.offsetHeight || 56
		const gap = 12
		let left = data.x + gap
		if (left + tipW > width - 4) {
			left = Math.max(4, data.x - tipW - gap)
		}

		let top = data.y - tipH / 2
		if (top < 4) {
			top = 4
		}
		else if (top + tipH > height - 4) {
			top = Math.max(4, height - tipH - 4)
		}

		tooltipEl.style.setProperty('left', `${Math.round(left)}px`)
		tooltipEl.style.setProperty('top', `${Math.round(top)}px`)
	}

	const syncHeader = (title?: string, subtitle?: string): void => {
		const hasTitle = Boolean(title)
		const hasSubtitle = Boolean(subtitle)
		titleEl.textContent = title ?? ''
		subtitleEl.textContent = subtitle ?? ''
		if (hasTitle) {
			titleEl.removeAttribute('hidden')
		}
		else {
			titleEl.setAttribute('hidden', '')
		}

		if (hasSubtitle) {
			subtitleEl.removeAttribute('hidden')
		}
		else {
			subtitleEl.setAttribute('hidden', '')
		}

		if (hasTitle || hasSubtitle) {
			headerEl.removeAttribute('hidden')
		}
		else {
			headerEl.setAttribute('hidden', '')
		}
	}

	const toggleSeries = (id: string): void => {
		if (hiddenSeries.has(id)) {
			hiddenSeries.delete(id)
		}
		else {
			hiddenSeries.add(id)
		}

		hideTooltip()
		onRender()
	}

	const setHoveredId = (id: string | null): void => {
		if (hoveredId === id) {
			return
		}

		hoveredId = id
		if (hoveredId) {
			host.setAttribute('data-chart-hover', hoveredId)
		}
		else {
			host.removeAttribute('data-chart-hover')
		}

		_walkElements(svgEl, (el) => {
			const sid = el.getAttribute('data-series-id')
			if (!sid) {
				return
			}

			if (hoveredId && sid !== hoveredId) {
				el.setAttribute('data-dimmed', '')
			}
			else {
				el.removeAttribute('data-dimmed')
			}
		})

		_walkElements(legendEl, (btn) => {
			const lid = btn.getAttribute('data-legend-id')
			if (!lid) {
				return
			}

			if (hoveredId && lid !== hoveredId) {
				btn.setAttribute('data-dimmed', '')
			}
			else {
				btn.removeAttribute('data-dimmed')
			}
		})
	}

	const syncLegend = (
		items: readonly ChartLegendItem[],
		position: ChartLegendPosition
	): void => {
		const resolvedPos = isValidEnumValue(position, ChartLegendPosition)
			? position
			: ChartLegendPosition.Bottom

		if (resolvedPos === ChartLegendPosition.None || items.length === 0) {
			legendEl.setAttribute('hidden', '')
			host.setAttribute('br:legend', ChartLegendPosition.None)
			return
		}

		legendEl.removeAttribute('hidden')
		host.setAttribute('br:legend', resolvedPos)

		const key = items
			.map((it) => `${it.id}:${it.label}:${it.color}:${hiddenSeries.has(it.id) ? 0 : 1}`)
			.join('|')
		if (key === lastLegendKey) {
			return
		}

		lastLegendKey = key
		const interactive = isInteractive()
		const buttons: HTMLElement[] = []

		for (const item of items) {
			const hidden = hiddenSeries.has(item.id)
			const btn = document.createElement('button')
			btn.type = 'button'
			btn.setAttribute('role', 'listitem')
			btn.setAttribute('data-chart', 'legend-item')
			btn.setAttribute('data-legend-id', item.id)
			btn.setAttribute('aria-pressed', hidden ? 'false' : 'true')
			if (hoveredId && hoveredId !== item.id) {
				btn.setAttribute('data-dimmed', '')
			}

			const swatch = document.createElement('span')
			swatch.setAttribute('data-chart', 'legend-swatch')
			swatch.style.setProperty('background-color', item.color)

			const label = document.createElement('span')
			label.textContent = item.label

			btn.append(swatch, label)

			if (interactive) {
				btn.addEventListener('click', () => toggleSeries(item.id))
				btn.addEventListener('mouseenter', () => setHoveredId(item.id))
				btn.addEventListener('mouseleave', () => setHoveredId(null))
				btn.addEventListener('focus', () => setHoveredId(item.id))
				btn.addEventListener('blur', () => setHoveredId(null))
			}
			else {
				btn.disabled = true
			}

			buttons.push(btn)
		}

		legendEl.replaceChildren(...buttons)
	}

	const syncEmpty = (isEmpty: boolean, text: string): void => {
		emptyEl.textContent = text
		if (isEmpty) {
			emptyEl.removeAttribute('hidden')
			svgEl.setAttribute('aria-hidden', 'true')
			hideTooltip()
		}
		else {
			emptyEl.setAttribute('hidden', '')
			svgEl.removeAttribute('aria-hidden')
		}
	}

	const onStageLeave = (): void => {
		hideTooltip()
		setHoveredId(null)
	}
	stageEl.addEventListener('mouseleave', onStageLeave)

	const destroy = (): void => {
		unobserveResize()
		localeUnsub?.()
		stageEl.removeEventListener('mouseleave', onStageLeave)
		hiddenSeries.clear()
		hoveredId = null
		lastLegendKey = ''
		host.replaceChildren()
	}

	return {
		headerEl,
		titleEl,
		subtitleEl,
		stageEl,
		svgEl,
		emptyEl,
		legendEl,
		tooltipEl,
		getSize,
		getLocaleCode: () => {
			const loc = localeState instanceof State ? localeState.value : localeState
			return loc?.code ?? 'en-US'
		},
		isInteractive,
		isSeriesHidden: (id: string) => hiddenSeries.has(id),
		getHoveredId  : () => hoveredId,
		setHoveredId,
		toggleSeries,
		syncHeader,
		syncLegend,
		syncEmpty,
		showTooltip,
		hideTooltip,
		destroy,
	}
}

/** Subscribes to any reactive `State` instances in `values` and returns a combined cleanup array. */
export function subscribeChartOptions(
	values: readonly unknown[],
	onChange: () => void
): (() => void)[] {
	const unsubs: (() => void)[] = []
	for (const val of values) {
		if (val instanceof State) {
			unsubs.push(val.subscribe(onChange))
		}
	}

	return unsubs
}
