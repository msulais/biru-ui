import type { OptionalStateData } from '../../utils/state.ts'
import type { BrDefaultProvider, BrDefaultScope } from '../default/default.ts'
import type { ChartBaseOptions, ChartFrame } from '../_chart.ts'
import { parseColor } from '../_color.ts'
import { createDefaultScope } from '../default/default.ts'
import { BrElement } from '../element/element.ts'
import {
	ChartLegendPosition,
	createChartFrame,
	createSvgEl,
	formatChartNumber,
	readChartOption,
	setSvgAttrs,
	subscribeChartOptions,
	truncateChartLabel,
} from '../_chart.ts'
import './heatmap-chart.css.ts'

/** Payload emitted by `BrHeatmapChartOptions.onSelect` when a cell is activated. */
export type BrHeatmapChartSelection = {
	xLabel: string
	yLabel: string
	xIndex: number
	yIndex: number
	value : number
}

/**
 * Configuration options for `BrHeatmapChart`, rendering a 2D numeric matrix
 * with continuous color scaling, optional cell value labels, hover tooltips,
 * and click/keyboard selection.
 */
export type BrHeatmapChartOptions = Omit<ChartBaseOptions, 'legend' | 'palette'> & {
	xLabels    : OptionalStateData<readonly string[]>
	yLabels    : OptionalStateData<readonly string[]>
	data       : OptionalStateData<readonly (readonly (number | null)[])[]>
	color     ?: OptionalStateData<string>
	minColor  ?: OptionalStateData<string>
	maxColor  ?: OptionalStateData<string>
	min       ?: OptionalStateData<number>
	max       ?: OptionalStateData<number>
	cellGap   ?: OptionalStateData<number>
	cellRadius?: OptionalStateData<number>
	showValues?: OptionalStateData<boolean>
	showScale ?: OptionalStateData<boolean>
	format    ?: (value: number) => string
	onSelect  ?: (selection: BrHeatmapChartSelection) => void
}

/** Scoped default options inherited via `BrHeatmapChart.Default`. */
export type BrHeatmapChartDefaultOptions = Pick<
	BrHeatmapChartOptions,
	| 'style'
	| 'height'
	| 'interactive'
	| 'showTooltip'
	| 'emptyText'
	| 'color'
	| 'minColor'
	| 'maxColor'
	| 'cellGap'
	| 'cellRadius'
	| 'showValues'
	| 'showScale'
>

const _heatmapChartDefault: BrDefaultScope<BrHeatmapChartDefaultOptions> = createDefaultScope(
	'br:heatmap-chart:default'
)

function _interpolateHex(c1: string, c2: string, t: number): string | null {
	const a = parseColor(c1)
	const b = parseColor(c2)
	if (!a || !b) {
		return null
	}

	const clamped = Math.min(1, Math.max(0, t))
	const r = Math.round(a.r + (b.r - a.r) * clamped)
	const g = Math.round(a.g + (b.g - a.g) * clamped)
	const bl = Math.round(a.b + (b.b - a.b) * clamped)
	return `rgb(${r}, ${g}, ${bl})`
}

/**
 * Reactive SVG 2D heatmap chart supporting custom color interpolation or
 * theme-accent opacity scaling, cell value labels, scale bar, hover tooltips,
 * and click/keyboard cell selection.
 */
export class BrHeatmapChart extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#frame          ?: ChartFrame
	#options         : BrHeatmapChartOptions
	#resolvedOptions?: BrHeatmapChartOptions
	#subscribers     : (() => void)[] = []

	/** Creates a heatmap chart with `BrHeatmapChartOptions`. */
	constructor(options: BrHeatmapChartOptions) {
		super('div', options, undefined, _heatmapChartDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _heatmapChartDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref

		ref.classList.add(BrHeatmapChart.Classes.HeatmapChart)
		this.#frame = createChartFrame(ref, { ...opt, legend: ChartLegendPosition.None }, () => this.#render())

		this.#subscribers = subscribeChartOptions(
			[
				opt.title,
				opt.subtitle,
				opt.width,
				opt.height,
				opt.interactive,
				opt.showTooltip,
				opt.emptyText,
				opt.ariaLabel,
				opt.ariaLabelledBy,
				opt.ariaDescribedBy,
				opt.xLabels,
				opt.yLabels,
				opt.data,
				opt.color,
				opt.minColor,
				opt.maxColor,
				opt.min,
				opt.max,
				opt.cellGap,
				opt.cellRadius,
				opt.showValues,
				opt.showScale,
			],
			() => this.#render()
		)

		this.#render()
	}

	#onRemove(): void {
		for (const unsub of this.#subscribers) {
			unsub()
		}
		this.#subscribers = []
		this.#frame?.destroy()
		this.#frame = undefined
		this.#resolvedOptions = undefined
		this.#ref = undefined
	}

	#render(): void {
		const ref = this.#ref
		const frame = this.#frame
		const opt = this.#resolvedOptions
		if (!ref || !frame || !opt) {
			return
		}

		const xLabels = readChartOption(opt.xLabels) ?? []
		const yLabels = readChartOption(opt.yLabels) ?? []
		const matrix = readChartOption(opt.data) ?? []
		const baseColor = readChartOption(opt.color)
			?? 'var(--br-chart-color-1, rgb(var(--br-config-color-accent)))'
		const minColor = readChartOption(opt.minColor)
		const maxColor = readChartOption(opt.maxColor)
		const rawGap = readChartOption(opt.cellGap)
		const cellGap = typeof rawGap === 'number' && Number.isFinite(rawGap) ? Math.max(0, rawGap) : 3
		const rawRadius = readChartOption(opt.cellRadius)
		const cellRadius = typeof rawRadius === 'number' && Number.isFinite(rawRadius)
			? Math.max(0, rawRadius)
			: 4
		const showValues = readChartOption(opt.showValues) === true
		const showScale = readChartOption(opt.showScale) !== false
		const title = readChartOption(opt.title)
		const subtitle = readChartOption(opt.subtitle)
		const emptyText = readChartOption(opt.emptyText) ?? 'No data available'
		const interactive = frame.isInteractive()
		const localeCode = frame.getLocaleCode()

		frame.syncHeader(title, subtitle)
		frame.syncLegend([], ChartLegendPosition.None)

		const ariaLabel = readChartOption(opt.ariaLabel) ?? title ?? 'Heatmap chart'
		const ariaLabelledBy = readChartOption(opt.ariaLabelledBy)
		const ariaDescribedBy = readChartOption(opt.ariaDescribedBy)
		setSvgAttrs(frame.svgEl, {
			'aria-label'      : ariaLabelledBy ? undefined : ariaLabel,
			'aria-labelledby' : ariaLabelledBy,
			'aria-describedby': ariaDescribedBy,
		})

		const { width, height } = frame.getSize()
		setSvgAttrs(frame.svgEl, {
			width,
			height,
			viewBox: `0 0 ${width} ${height}`,
		})

		let dataMin = Number.POSITIVE_INFINITY
		let dataMax = Number.NEGATIVE_INFINITY
		for (let yi = 0; yi < yLabels.length; yi++) {
			const row = matrix[yi]
			if (!row) {
				continue
			}

			for (let xi = 0; xi < xLabels.length; xi++) {
				const v = row[xi]
				if (typeof v === 'number' && Number.isFinite(v)) {
					if (v < dataMin) {
						dataMin = v
					}
					if (v > dataMax) {
						dataMax = v
					}
				}
			}
		}

		const isEmpty = xLabels.length === 0 || yLabels.length === 0 || !Number.isFinite(dataMin)
		frame.syncEmpty(isEmpty, emptyText)
		if (isEmpty) {
			frame.svgEl.replaceChildren()
			return
		}

		const explicitMin = readChartOption(opt.min)
		const explicitMax = readChartOption(opt.max)
		const domainMin = typeof explicitMin === 'number' && Number.isFinite(explicitMin) ? explicitMin : dataMin
		const domainMax = typeof explicitMax === 'number' && Number.isFinite(explicitMax) ? explicitMax : dataMax
		const domainRange = domainMax - domainMin || 1

		const padTop = 28
		const padRight = 16
		const padBottom = showScale ? 42 : 12
		const padLeft = Math.min(116, Math.max(56, Math.round(width * 0.18)))
		const plotW = Math.max(40, width - padLeft - padRight)
		const plotH = Math.max(40, height - padTop - padBottom)

		const cellW = Math.max(4, (plotW - cellGap * (xLabels.length - 1)) / xLabels.length)
		const cellH = Math.max(4, (plotH - cellGap * (yLabels.length - 1)) / yLabels.length)

		const axisGroup = createSvgEl('g', { 'data-chart': 'axes' })
		const cellsGroup = createSvgEl('g', { 'data-chart': 'cells' })

		const maxXChars = Math.max(3, Math.floor(cellW / 8))
		const maxYChars = Math.max(4, Math.floor((padLeft - 12) / 8))

		for (let xi = 0; xi < xLabels.length; xi++) {
			const x = padLeft + xi * (cellW + cellGap) + cellW / 2
			const lbl = createSvgEl('text', {
				'data-chart' : 'axis-label',
				x,
				y            : padTop - 10,
				'text-anchor': 'middle',
			})
			lbl.textContent = truncateChartLabel(xLabels[xi]!, maxXChars)
			axisGroup.append(lbl)
		}

		for (let yi = 0; yi < yLabels.length; yi++) {
			const y = padTop + yi * (cellH + cellGap) + cellH / 2
			const lbl = createSvgEl('text', {
				'data-chart'       : 'axis-label',
				x                  : padLeft - 8,
				y,
				'text-anchor'      : 'end',
				'dominant-baseline': 'middle',
			})
			lbl.textContent = truncateChartLabel(yLabels[yi]!, maxYChars)
			axisGroup.append(lbl)
		}

		const useGradientColors = Boolean(minColor && maxColor)

		for (let yi = 0; yi < yLabels.length; yi++) {
			const row = matrix[yi] ?? []
			const yLabel = yLabels[yi]!
			const cy = padTop + yi * (cellH + cellGap)

			for (let xi = 0; xi < xLabels.length; xi++) {
				const xLabel = xLabels[xi]!
				const cx = padLeft + xi * (cellW + cellGap)
				const raw = row[xi]
				const r = Math.min(cellRadius, cellW / 2, cellH / 2)

				cellsGroup.append(createSvgEl('rect', {
					'data-heatmap-cell-bg': '',
					x                     : cx,
					y                     : cy,
					width                 : cellW,
					height                : cellH,
					rx                    : r,
					ry                    : r,
				}))

				if (typeof raw !== 'number' || !Number.isFinite(raw)) {
					continue
				}

				const t = Math.min(1, Math.max(0, (raw - domainMin) / domainRange))
				const interpolated = useGradientColors
					? _interpolateHex(minColor!, maxColor!, t)
					: null
				const fill = interpolated ?? baseColor
				const fillOpacity = interpolated ? 1 : 0.1 + t * 0.85
				const formattedVal = formatChartNumber(raw, localeCode, opt.format)

				const rect = createSvgEl('rect', {
					'data-heatmap-cell': '',
					'data-x-index'     : xi,
					'data-y-index'     : yi,
					'data-value'       : raw,
					'data-interactive' : interactive ? 'true' : undefined,
					role               : interactive ? 'button' : 'graphics-symbol',
					tabindex           : interactive ? 0 : undefined,
					'aria-label'       : `${yLabel}, ${xLabel}: ${formattedVal}`,
					x                  : cx,
					y                  : cy,
					width              : cellW,
					height             : cellH,
					rx                 : r,
					ry                 : r,
					fill,
					'fill-opacity'     : fillOpacity,
				})

				if (interactive) {
					const showTip = (): void => {
						frame.showTooltip({
							title: `${yLabel} · ${xLabel}`,
							items: [{
								label: 'Value',
								value: formattedVal,
								color: interpolated ?? baseColor,
							}],
							x: cx + cellW / 2,
							y: cy + cellH / 2,
						})
					}
					const select = (): void => {
						opt.onSelect?.({
							xLabel,
							yLabel,
							xIndex: xi,
							yIndex: yi,
							value : raw,
						})
					}

					rect.addEventListener('mouseenter', showTip)
					rect.addEventListener('focus', showTip)
					rect.addEventListener('mouseleave', () => frame.hideTooltip())
					rect.addEventListener('blur', () => frame.hideTooltip())
					rect.addEventListener('click', select)
					rect.addEventListener('keydown', (ev: Event) => {
						const key = (ev as KeyboardEvent).key
						if (key === 'Enter' || key === ' ') {
							ev.preventDefault()
							select()
						}
					})
				}

				cellsGroup.append(rect)

				if (showValues && cellW >= 24 && cellH >= 18) {
					const txt = createSvgEl('text', {
						'data-heatmap-value': '',
						x                   : cx + cellW / 2,
						y                   : cy + cellH / 2,
						'text-anchor'       : 'middle',
						'dominant-baseline' : 'middle',
						fill                : t > 0.55
							? 'rgb(var(--br-config-color-on-accent))'
							: 'rgb(var(--br-config-color-on-surface))',
					})
					txt.textContent = formattedVal
					cellsGroup.append(txt)
				}
			}
		}

		const svgNodes: Element[] = [axisGroup, cellsGroup]

		if (showScale) {
			const scaleGroup = createSvgEl('g', { 'data-chart': 'scale' })
			const steps = 6
			const barW = Math.min(144, plotW * 0.5)
			const stepW = barW / steps
			const sx = padLeft + plotW - barW - 36
			const sy = height - 20

			const minLbl = createSvgEl('text', {
				'data-chart'       : 'axis-label',
				x                  : sx - 6,
				y                  : sy + 5,
				'text-anchor'      : 'end',
				'dominant-baseline': 'middle',
			})
			minLbl.textContent = formatChartNumber(domainMin, localeCode, opt.format)
			scaleGroup.append(minLbl)

			for (let s = 0; s < steps; s++) {
				const t = s / (steps - 1)
				const interp = useGradientColors ? _interpolateHex(minColor!, maxColor!, t) : null
				scaleGroup.append(createSvgEl('rect', {
					x             : sx + s * stepW,
					y             : sy,
					width         : stepW + 0.5,
					height        : 10,
					fill          : interp ?? baseColor,
					'fill-opacity': interp ? 1 : 0.1 + t * 0.85,
				}))
			}

			const maxLbl = createSvgEl('text', {
				'data-chart'       : 'axis-label',
				x                  : sx + barW + 6,
				y                  : sy + 5,
				'text-anchor'      : 'start',
				'dominant-baseline': 'middle',
			})
			maxLbl.textContent = formatChartNumber(domainMax, localeCode, opt.format)
			scaleGroup.append(maxLbl)

			svgNodes.push(scaleGroup)
		}

		frame.svgEl.replaceChildren(...svgNodes)
	}

	/** CSS class names applied by `BrHeatmapChart`. */
	public static readonly Classes = {
		HeatmapChart: 'br:heatmap-chart',
	} as const

	/** Scoped defaults provider (`BrHeatmapChart.Default`) for descendant `BrHeatmapChart` instances. */
	public static readonly Default: BrDefaultProvider<BrHeatmapChartDefaultOptions> =
		_heatmapChartDefault.Default
}
