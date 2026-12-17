import type { OptionalStateData } from '../../utils/state.ts'
import type { BrDefaultProvider, BrDefaultScope } from '../default/default.ts'
import type {
	ChartAxisOptions,
	ChartBaseOptions,
	ChartFrame,
	ChartLegendItem,
	ChartTooltipItem,
} from '../_chart.ts'
import { createDefaultScope } from '../default/default.ts'
import { BrElement } from '../element/element.ts'
import {
	ChartLegendPosition,
	computeNiceScale,
	createChartFrame,
	createSvgEl,
	formatChartNumber,
	readChartOption,
	resolveChartColor,
	setSvgAttrs,
	subscribeChartOptions,
} from '../_chart.ts'
import './scatter-chart.css.ts'

/** Single coordinate datum rendered by `BrScatterChart`. */
export type BrScatterChartPoint = {
	x     : number
	y     : number
	size ?: number
	label?: string
}

/** Single data series rendered by `BrScatterChart`. */
export type BrScatterChartSeries = {
	id   ?: string
	name  : string
	data  : readonly BrScatterChartPoint[]
	color?: string
}

/** Payload emitted by `BrScatterChartOptions.onSelect` when a point is activated. */
export type BrScatterChartSelection = {
	seriesId   : string
	seriesName : string
	seriesIndex: number
	point      : BrScatterChartPoint
	index      : number
}

/**
 * Configuration options for `BrScatterChart`, supporting multi-series X/Y
 * scatter plots, area-scaled bubble sizing via `point.size`, interactive
 * legend/tooltips, and selection.
 */
export type BrScatterChartOptions = ChartBaseOptions & {
	series          : OptionalStateData<readonly BrScatterChartSeries[]>
	pointRadius    ?: OptionalStateData<number>
	minBubbleRadius?: OptionalStateData<number>
	maxBubbleRadius?: OptionalStateData<number>
	xAxis          ?: OptionalStateData<ChartAxisOptions>
	yAxis          ?: OptionalStateData<ChartAxisOptions>
	onSelect       ?: (selection: BrScatterChartSelection) => void
}

/** Scoped default options inherited via `BrScatterChart.Default`. */
export type BrScatterChartDefaultOptions = Pick<
	BrScatterChartOptions,
	| 'style'
	| 'height'
	| 'legend'
	| 'interactive'
	| 'showTooltip'
	| 'palette'
	| 'emptyText'
	| 'pointRadius'
	| 'minBubbleRadius'
	| 'maxBubbleRadius'
>

const _scatterChartDefault: BrDefaultScope<BrScatterChartDefaultOptions> = createDefaultScope(
	'br:scatter-chart:default'
)

function _seriesId(series: BrScatterChartSeries, index: number): string {
	return series.id ?? `series-${index}`
}

/**
 * Reactive SVG scatter and bubble chart supporting multi-series numeric X/Y
 * plotting, automatic area-proportional bubble scaling, interactive legend
 * toggling, hover tooltips, and click/keyboard selection.
 */
export class BrScatterChart extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#frame          ?: ChartFrame
	#options         : BrScatterChartOptions
	#resolvedOptions?: BrScatterChartOptions
	#subscribers     : (() => void)[] = []

	/** Creates a scatter or bubble chart with `BrScatterChartOptions`. */
	constructor(options: BrScatterChartOptions) {
		super('div', options, undefined, _scatterChartDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Toggles visibility of a series by `seriesId` (or generated `series-<index>`). */
	public toggleSeries(id: string): void {
		this.#frame?.toggleSeries(id)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _scatterChartDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref

		ref.classList.add(BrScatterChart.Classes.ScatterChart)
		this.#frame = createChartFrame(ref, opt, () => this.#render())

		this.#subscribers = subscribeChartOptions(
			[
				opt.title,
				opt.subtitle,
				opt.width,
				opt.height,
				opt.legend,
				opt.interactive,
				opt.showTooltip,
				opt.palette,
				opt.emptyText,
				opt.ariaLabel,
				opt.ariaLabelledBy,
				opt.ariaDescribedBy,
				opt.series,
				opt.pointRadius,
				opt.minBubbleRadius,
				opt.maxBubbleRadius,
				opt.xAxis,
				opt.yAxis,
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

		const seriesList = readChartOption(opt.series) ?? []
		const rawPointR = readChartOption(opt.pointRadius)
		const pointRadius = typeof rawPointR === 'number' && Number.isFinite(rawPointR) && rawPointR > 0
			? rawPointR
			: 5
		const rawMinR = readChartOption(opt.minBubbleRadius)
		const minBubbleR = typeof rawMinR === 'number' && Number.isFinite(rawMinR) && rawMinR > 0
			? rawMinR
			: 5
		const rawMaxR = readChartOption(opt.maxBubbleRadius)
		const maxBubbleR = typeof rawMaxR === 'number' && Number.isFinite(rawMaxR) && rawMaxR >= minBubbleR
			? rawMaxR
			: 20
		const palette = readChartOption(opt.palette)
		const legendPos = readChartOption(opt.legend) ?? ChartLegendPosition.Bottom
		const xAxis = readChartOption(opt.xAxis) ?? {}
		const yAxis = readChartOption(opt.yAxis) ?? {}
		const title = readChartOption(opt.title)
		const subtitle = readChartOption(opt.subtitle)
		const emptyText = readChartOption(opt.emptyText) ?? 'No data available'
		const interactive = frame.isInteractive()
		const localeCode = frame.getLocaleCode()

		frame.syncHeader(title, subtitle)

		const legendItems: ChartLegendItem[] = seriesList.map((s, idx) => ({
			id   : _seriesId(s, idx),
			label: s.name,
			color: resolveChartColor(idx, s.color, palette),
		}))
		frame.syncLegend(legendItems, legendPos)

		const ariaLabel = readChartOption(opt.ariaLabel) ?? title ?? 'Scatter chart'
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

		const visibleSeries = seriesList
			.map((s, index) => ({
				series: s,
				index,
				id    : _seriesId(s, index),
				color : resolveChartColor(index, s.color, palette),
			}))
			.filter((entry) => !frame.isSeriesHidden(entry.id))

		let xMin = Number.POSITIVE_INFINITY
		let xMax = Number.NEGATIVE_INFINITY
		let yMin = Number.POSITIVE_INFINITY
		let yMax = Number.NEGATIVE_INFINITY
		let sizeMin = Number.POSITIVE_INFINITY
		let sizeMax = Number.NEGATIVE_INFINITY
		let hasSize = false
		let totalPoints = 0

		for (const entry of visibleSeries) {
			for (const pt of entry.series.data) {
				if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
					continue
				}

				totalPoints++
				if (pt.x < xMin) {
					xMin = pt.x
				}
				if (pt.x > xMax) {
					xMax = pt.x
				}
				if (pt.y < yMin) {
					yMin = pt.y
				}
				if (pt.y > yMax) {
					yMax = pt.y
				}
				if (typeof pt.size === 'number' && Number.isFinite(pt.size) && pt.size >= 0) {
					hasSize = true
					if (pt.size < sizeMin) {
						sizeMin = pt.size
					}
					if (pt.size > sizeMax) {
						sizeMax = pt.size
					}
				}
			}
		}

		if (hasSize) {
			ref.setAttribute(BrScatterChart.Attributes.Bubble, '')
		}
		else {
			ref.removeAttribute(BrScatterChart.Attributes.Bubble)
		}

		const isEmpty = totalPoints === 0
		frame.syncEmpty(isEmpty, emptyText)
		if (isEmpty) {
			frame.svgEl.replaceChildren()
			return
		}

		const xScale = computeNiceScale(
			xAxis.min !== undefined ? xAxis.min : xMin,
			xAxis.max !== undefined ? xAxis.max : xMax,
			xAxis.ticks ?? (width < 380 ? 4 : 6)
		)
		const yScale = computeNiceScale(
			yAxis.min !== undefined ? yAxis.min : yMin,
			yAxis.max !== undefined ? yAxis.max : yMax,
			yAxis.ticks ?? (height < 220 ? 4 : 5)
		)
		const xRange = xScale.max - xScale.min || 1
		const yRange = yScale.max - yScale.min || 1

		const padTop = hasSize ? Math.max(20, maxBubbleR + 4) : 16
		const padRight = hasSize ? Math.max(20, maxBubbleR + 4) : 18
		const padBottom = xAxis.label ? 50 : 34
		const padLeft = yAxis.label ? 64 : 48
		const plotW = Math.max(40, width - padLeft - padRight)
		const plotH = Math.max(40, height - padTop - padBottom)

		const xFor = (v: number): number => padLeft + ((v - xScale.min) / xRange) * plotW
		const yFor = (v: number): number => padTop + plotH - ((v - yScale.min) / yRange) * plotH

		const radiusFor = (pt: BrScatterChartPoint): number => {
			if (!hasSize || typeof pt.size !== 'number' || !Number.isFinite(pt.size)) {
				return pointRadius
			}

			if (sizeMax <= sizeMin) {
				return (minBubbleR + maxBubbleR) / 2
			}

			const ratio = (Math.sqrt(pt.size) - Math.sqrt(sizeMin))
				/ (Math.sqrt(sizeMax) - Math.sqrt(sizeMin))
			return minBubbleR + ratio * (maxBubbleR - minBubbleR)
		}

		const gridGroup = createSvgEl('g', { 'data-chart': 'grid' })
		const axisGroup = createSvgEl('g', { 'data-chart': 'axes' })

		// X gridlines & ticks
		for (const tick of xScale.ticks) {
			const x = xFor(tick)
			if (!xAxis.hideGrid) {
				gridGroup.append(createSvgEl('line', {
					'data-chart': 'grid-line',
					x1          : x,
					y1          : padTop,
					x2          : x,
					y2          : padTop + plotH,
				}))
			}
			if (!xAxis.hideAxis) {
				const t = createSvgEl('text', {
					'data-chart' : 'axis-label',
					x,
					y            : padTop + plotH + 20,
					'text-anchor': 'middle',
				})
				t.textContent = formatChartNumber(tick, localeCode, xAxis.format)
				axisGroup.append(t)
			}
		}

		// Y gridlines & ticks
		for (const tick of yScale.ticks) {
			const y = yFor(tick)
			if (!yAxis.hideGrid) {
				gridGroup.append(createSvgEl('line', {
					'data-chart': 'grid-line',
					x1          : padLeft,
					y1          : y,
					x2          : padLeft + plotW,
					y2          : y,
				}))
			}
			if (!yAxis.hideAxis) {
				const t = createSvgEl('text', {
					'data-chart'       : 'axis-label',
					x                  : padLeft - 8,
					y,
					'text-anchor'      : 'end',
					'dominant-baseline': 'middle',
				})
				t.textContent = formatChartNumber(tick, localeCode, yAxis.format)
				axisGroup.append(t)
			}
		}

		if (!xAxis.hideAxis) {
			axisGroup.append(createSvgEl('line', {
				'data-chart': 'axis-line',
				x1          : padLeft,
				y1          : padTop + plotH,
				x2          : padLeft + plotW,
				y2          : padTop + plotH,
			}))
		}
		if (!yAxis.hideAxis) {
			axisGroup.append(createSvgEl('line', {
				'data-chart': 'axis-line',
				x1          : padLeft,
				y1          : padTop,
				x2          : padLeft,
				y2          : padTop + plotH,
			}))
		}

		if (xAxis.label) {
			const t = createSvgEl('text', {
				'data-chart' : 'axis-title',
				x            : padLeft + plotW / 2,
				y            : height - 8,
				'text-anchor': 'middle',
			})
			t.textContent = xAxis.label
			axisGroup.append(t)
		}
		if (yAxis.label) {
			const t = createSvgEl('text', {
				'data-chart' : 'axis-title',
				x            : 14,
				y            : padTop + plotH / 2,
				'text-anchor': 'middle',
				transform    : `rotate(-90 14 ${padTop + plotH / 2})`,
			})
			t.textContent = yAxis.label
			axisGroup.append(t)
		}

		const pointsGroup = createSvgEl('g', { 'data-chart': 'points' })
		const hoveredId = frame.getHoveredId()

		for (const entry of visibleSeries) {
			for (let pi = 0; pi < entry.series.data.length; pi++) {
				const pt = entry.series.data[pi]!
				if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
					continue
				}

				const cx = xFor(pt.x)
				const cy = yFor(pt.y)
				const r = radiusFor(pt)
				const fmtX = formatChartNumber(pt.x, localeCode, xAxis.format)
				const fmtY = formatChartNumber(pt.y, localeCode, yAxis.format)
				const summary = pt.label
					? `${pt.label} (${entry.series.name}): ${fmtX}, ${fmtY}`
					: `${entry.series.name}: ${fmtX}, ${fmtY}`

				const circle = createSvgEl('circle', {
					'data-scatter-point': '',
					'data-series-id'    : entry.id,
					'data-index'        : pi,
					'data-x'            : pt.x,
					'data-y'            : pt.y,
					'data-interactive'  : interactive ? 'true' : undefined,
					'data-dimmed'       : hoveredId && hoveredId !== entry.id ? '' : undefined,
					role                : interactive ? 'button' : 'graphics-symbol',
					tabindex            : interactive ? 0 : undefined,
					'aria-label'        : summary,
					cx,
					cy,
					r,
					fill                : entry.color,
					stroke              : entry.color,
				})

				if (interactive) {
					const showTip = (): void => {
						frame.setHoveredId(entry.id)
						const items: ChartTooltipItem[] = [
							{
								label: xAxis.label ?? 'X',
								value: fmtX,
								color: entry.color,
							},
							{
								label: yAxis.label ?? 'Y',
								value: fmtY,
							},
						]
						if (typeof pt.size === 'number' && Number.isFinite(pt.size)) {
							items.push({
								label: 'Size',
								value: formatChartNumber(pt.size, localeCode),
							})
						}
						frame.showTooltip({
							title: pt.label ?? entry.series.name,
							items,
							x    : cx,
							y    : cy,
						})
					}
					const select = (): void => {
						opt.onSelect?.({
							seriesId   : entry.id,
							seriesName : entry.series.name,
							seriesIndex: entry.index,
							point      : pt,
							index      : pi,
						})
					}

					circle.addEventListener('mouseenter', showTip)
					circle.addEventListener('focus', showTip)
					circle.addEventListener('mouseleave', () => {
						frame.hideTooltip()
						frame.setHoveredId(null)
					})
					circle.addEventListener('blur', () => {
						frame.hideTooltip()
						frame.setHoveredId(null)
					})
					circle.addEventListener('click', select)
					circle.addEventListener('keydown', (ev: Event) => {
						const key = (ev as KeyboardEvent).key
						if (key === 'Enter' || key === ' ') {
							ev.preventDefault()
							select()
						}
					})
				}

				pointsGroup.append(circle)
			}
		}

		frame.svgEl.replaceChildren(gridGroup, axisGroup, pointsGroup)
	}

	/** CSS class names applied by `BrScatterChart`. */
	public static readonly Classes = {
		ScatterChart: 'br:scatter-chart',
	} as const

	/** Custom attributes applied by `BrScatterChart`. */
	public static readonly Attributes = {
		Bubble: 'br:bubble',
		Legend: 'br:legend',
	} as const

	/** Legend placement presets for `BrScatterChart`. */
	public static readonly LegendPosition: typeof ChartLegendPosition = ChartLegendPosition

	/** Scoped defaults provider (`BrScatterChart.Default`) for descendant `BrScatterChart` instances. */
	public static readonly Default: BrDefaultProvider<BrScatterChartDefaultOptions> =
		_scatterChartDefault.Default
}
