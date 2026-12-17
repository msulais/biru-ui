import type { OptionalStateData } from '../../utils/state.ts'
import type { BrDefaultProvider, BrDefaultScope } from '../default/default.ts'
import type {
	ChartAxisOptions,
	ChartBaseOptions,
	ChartFrame,
	ChartLegendItem,
	ChartTooltipItem,
} from '../_chart.ts'
import { isValidEnumValue } from '../../utils/enums.ts'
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
	truncateChartLabel,
} from '../_chart.ts'
import './line-chart.css.ts'

/** Curve interpolation mode for `BrLineChart`. */
export type BrLineChartCurve =
	(typeof BrLineChart.Curve)[keyof typeof BrLineChart.Curve]

/** Single data series rendered by `BrLineChart`. */
export type BrLineChartSeries = {
	id    ?: string
	name   : string
	data   : readonly (number | null)[]
	color ?: string
	dashed?: boolean
	area  ?: boolean
}

/** Payload emitted by `BrLineChartOptions.onSelect` when a point is activated. */
export type BrLineChartSelection = {
	seriesId   : string
	seriesName : string
	seriesIndex: number
	label      : string
	index      : number
	value      : number
}

/**
 * Configuration options for `BrLineChart`, supporting multi-series lines,
 * `linear` / `smooth` / `step` curves, optional area fills, null data gaps,
 * crosshair tooltips, interactive legend, and selection.
 */
export type BrLineChartOptions = ChartBaseOptions & {
	labels      : OptionalStateData<readonly string[]>
	series      : OptionalStateData<readonly BrLineChartSeries[]>
	curve      ?: OptionalStateData<BrLineChartCurve>
	area       ?: OptionalStateData<boolean>
	showPoints ?: OptionalStateData<boolean>
	strokeWidth?: OptionalStateData<number>
	yAxis      ?: OptionalStateData<ChartAxisOptions>
	xAxis      ?: OptionalStateData<ChartAxisOptions>
	onSelect   ?: (selection: BrLineChartSelection) => void
}

/** Scoped default options inherited via `BrLineChart.Default`. */
export type BrLineChartDefaultOptions = Pick<
	BrLineChartOptions,
	| 'style'
	| 'height'
	| 'legend'
	| 'interactive'
	| 'showTooltip'
	| 'palette'
	| 'emptyText'
	| 'curve'
	| 'area'
	| 'showPoints'
	| 'strokeWidth'
>

const _lineChartDefault: BrDefaultScope<BrLineChartDefaultOptions> = createDefaultScope(
	'br:line-chart:default'
)

type Point2D = { x: number, y: number, index: number, value: number }

function _seriesId(series: BrLineChartSeries, index: number): string {
	return series.id ?? `series-${index}`
}

function _buildLinePath(points: readonly Point2D[], curve: BrLineChartCurve): string {
	if (points.length === 0) {
		return ''
	}

	const first = points[0]!
	if (points.length === 1) {
		return `M ${first.x} ${first.y}`
	}

	if (curve === BrLineChart.Curve.Step) {
		let d = `M ${first.x} ${first.y}`
		for (let i = 1; i < points.length; i++) {
			const prev = points[i - 1]!
			const curr = points[i]!
			const midX = (prev.x + curr.x) / 2
			d += ` H ${midX} V ${curr.y} H ${curr.x}`
		}
		return d
	}

	if (curve === BrLineChart.Curve.Smooth) {
		let d = `M ${first.x} ${first.y}`
		for (let i = 0; i < points.length - 1; i++) {
			const p0 = points[Math.max(0, i - 1)]!
			const p1 = points[i]!
			const p2 = points[i + 1]!
			const p3 = points[Math.min(points.length - 1, i + 2)]!
			const cp1x = p1.x + (p2.x - p0.x) / 6
			const cp1y = p1.y + (p2.y - p0.y) / 6
			const cp2x = p2.x - (p3.x - p1.x) / 6
			const cp2y = p2.y - (p3.y - p1.y) / 6
			d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`
		}
		return d
	}

	let d = `M ${first.x} ${first.y}`
	for (let i = 1; i < points.length; i++) {
		const p = points[i]!
		d += ` L ${p.x} ${p.y}`
	}
	return d
}

/**
 * Reactive SVG line and area chart supporting multi-series plotting,
 * `linear` / `smooth` / `step` interpolation, null-value breaks, hover
 * crosshairs with multi-series tooltips, interactive legend, and selection.
 */
export class BrLineChart extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#frame          ?: ChartFrame
	#options         : BrLineChartOptions
	#resolvedOptions?: BrLineChartOptions
	#subscribers     : (() => void)[] = []

	/** Creates a line/area chart with `BrLineChartOptions`. */
	constructor(options: BrLineChartOptions) {
		super('div', options, undefined, _lineChartDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Toggles visibility of a series by `seriesId` (or generated `series-<index>`). */
	public toggleSeries(id: string): void {
		this.#frame?.toggleSeries(id)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _lineChartDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref

		ref.classList.add(BrLineChart.Classes.LineChart)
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
				opt.labels,
				opt.series,
				opt.curve,
				opt.area,
				opt.showPoints,
				opt.strokeWidth,
				opt.yAxis,
				opt.xAxis,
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

		const labels = readChartOption(opt.labels) ?? []
		const seriesList = readChartOption(opt.series) ?? []
		const rawCurve = readChartOption(opt.curve)
		const curve: BrLineChartCurve = isValidEnumValue(rawCurve, BrLineChart.Curve)
			? rawCurve
			: BrLineChart.Curve.Linear
		const chartArea = readChartOption(opt.area) === true
		const showPoints = readChartOption(opt.showPoints) !== false
		const rawStroke = readChartOption(opt.strokeWidth)
		const strokeWidth = typeof rawStroke === 'number' && Number.isFinite(rawStroke) && rawStroke > 0
			? rawStroke
			: 2.5
		const palette = readChartOption(opt.palette)
		const legendPos = readChartOption(opt.legend) ?? ChartLegendPosition.Bottom
		const yAxis = readChartOption(opt.yAxis) ?? {}
		const xAxis = readChartOption(opt.xAxis) ?? {}
		const title = readChartOption(opt.title)
		const subtitle = readChartOption(opt.subtitle)
		const emptyText = readChartOption(opt.emptyText) ?? 'No data available'
		const interactive = frame.isInteractive()
		const localeCode = frame.getLocaleCode()

		ref.setAttribute(BrLineChart.Attributes.Curve, curve)
		if (chartArea) {
			ref.setAttribute(BrLineChart.Attributes.Area, '')
		}
		else {
			ref.removeAttribute(BrLineChart.Attributes.Area)
		}

		frame.syncHeader(title, subtitle)

		const legendItems: ChartLegendItem[] = seriesList.map((s, idx) => ({
			id   : _seriesId(s, idx),
			label: s.name,
			color: resolveChartColor(idx, s.color, palette),
		}))
		frame.syncLegend(legendItems, legendPos)

		const ariaLabel = readChartOption(opt.ariaLabel) ?? title ?? 'Line chart'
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

		let dataMin = Number.POSITIVE_INFINITY
		let dataMax = Number.NEGATIVE_INFINITY
		for (const entry of visibleSeries) {
			for (let i = 0; i < labels.length; i++) {
				const v = entry.series.data[i]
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

		const isEmpty = labels.length === 0
			|| visibleSeries.length === 0
			|| !Number.isFinite(dataMin)
		frame.syncEmpty(isEmpty, emptyText)
		if (isEmpty) {
			frame.svgEl.replaceChildren()
			return
		}

		const rawMin = yAxis.min !== undefined ? yAxis.min : Math.min(0, dataMin)
		const rawMax = yAxis.max !== undefined ? yAxis.max : dataMax
		const targetTicks = yAxis.ticks ?? (width < 380 ? 4 : 5)
		const scale = computeNiceScale(rawMin, rawMax, targetTicks)
		const range = scale.max - scale.min || 1

		const padTop = 16
		const padRight = 18
		const padBottom = xAxis.label ? 50 : 34
		const padLeft = yAxis.label ? 64 : 48
		const plotW = Math.max(40, width - padLeft - padRight)
		const plotH = Math.max(40, height - padTop - padBottom)

		const xForIndex = (idx: number): number => {
			if (labels.length <= 1) {
				return padLeft + plotW / 2
			}

			return padLeft + (idx / (labels.length - 1)) * plotW
		}
		const yForValue = (val: number): number =>
			padTop + plotH - ((val - scale.min) / range) * plotH
		const baselineY = Math.min(padTop + plotH, Math.max(padTop, yForValue(0)))

		const gridGroup = createSvgEl('g', { 'data-chart': 'grid' })
		const axisGroup = createSvgEl('g', { 'data-chart': 'axes' })

		// Y ticks & horizontal gridlines
		for (const tick of scale.ticks) {
			const y = yForValue(tick)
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

			const maxLabels = Math.max(2, Math.floor(plotW / 64))
			const step = Math.max(1, Math.ceil(labels.length / maxLabels))
			const maxChars = Math.max(4, Math.floor((plotW / Math.min(labels.length, maxLabels)) / 8))

			for (let i = 0; i < labels.length; i += step) {
				const lbl = createSvgEl('text', {
					'data-chart' : 'axis-label',
					x            : xForIndex(i),
					y            : padTop + plotH + 20,
					'text-anchor': 'middle',
				})
				lbl.textContent = truncateChartLabel(labels[i]!, maxChars)
				axisGroup.append(lbl)
			}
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

		const crosshair = createSvgEl('line', {
			'data-chart': 'crosshair',
			x1          : padLeft,
			y1          : padTop,
			x2          : padLeft,
			y2          : padTop + plotH,
			opacity     : 0,
		})

		const seriesGroup = createSvgEl('g', { 'data-chart': 'series' })
		const pointsGroup = createSvgEl('g', { 'data-chart': 'points' })
		const hoveredId = frame.getHoveredId()

		const showCrosshairAt = (index: number, focusSeriesId?: string): void => {
			const cx = xForIndex(index)
			setSvgAttrs(crosshair, { x1: cx, x2: cx, opacity: 1 })
			const items: ChartTooltipItem[] = []
			let anchorY = padTop + plotH / 2
			let sumY = 0
			let countY = 0

			for (const entry of visibleSeries) {
				const v = entry.series.data[index]
				if (typeof v === 'number' && Number.isFinite(v)) {
					items.push({
						label: entry.series.name,
						value: formatChartNumber(v, localeCode, yAxis.format),
						color: entry.color,
					})
					sumY += yForValue(v)
					countY++
				}
			}

			if (countY > 0) {
				anchorY = sumY / countY
			}
			if (focusSeriesId) {
				frame.setHoveredId(focusSeriesId)
			}
			if (items.length > 0) {
				frame.showTooltip({
					title: labels[index]!,
					items,
					x    : cx,
					y    : anchorY,
				})
			}
		}

		const hideCrosshair = (): void => {
			setSvgAttrs(crosshair, { opacity: 0 })
			frame.hideTooltip()
			frame.setHoveredId(null)
		}

		for (const entry of visibleSeries) {
			// Split into contiguous segments separated by null/NaN
			const segments: Point2D[][] = []
			let current: Point2D[] = []
			for (let i = 0; i < labels.length; i++) {
				const raw = entry.series.data[i]
				if (typeof raw === 'number' && Number.isFinite(raw)) {
					current.push({ x: xForIndex(i), y: yForValue(raw), index: i, value: raw })
				}
				else if (current.length > 0) {
					segments.push(current)
					current = []
				}
			}
			if (current.length > 0) {
				segments.push(current)
			}

			const wantArea = entry.series.area ?? chartArea
			const dimmed = hoveredId && hoveredId !== entry.id ? '' : undefined

			for (const seg of segments) {
				const lineD = _buildLinePath(seg, curve)
				if (wantArea && seg.length > 1) {
					const first = seg[0]!
					const last = seg[seg.length - 1]!
					const areaD = `${lineD} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`
					seriesGroup.append(createSvgEl('path', {
						'data-area-path': '',
						'data-series-id': entry.id,
						'data-dimmed'   : dimmed,
						d               : areaD,
						fill            : entry.color,
						'fill-opacity'  : 0.16,
					}))
				}

				seriesGroup.append(createSvgEl('path', {
					'data-line-path'  : '',
					'data-series-id'  : entry.id,
					'data-dimmed'     : dimmed,
					d                 : lineD,
					stroke            : entry.color,
					'stroke-width'    : strokeWidth,
					'stroke-dasharray': entry.series.dashed ? '6 4' : undefined,
				}))

				if (showPoints) {
					for (const pt of seg) {
						const label = labels[pt.index]!
						const formattedVal = formatChartNumber(pt.value, localeCode, yAxis.format)
						const circle = createSvgEl('circle', {
							'data-line-point' : '',
							'data-series-id'  : entry.id,
							'data-index'      : pt.index,
							'data-value'      : pt.value,
							'data-interactive': interactive ? 'true' : undefined,
							'data-dimmed'     : dimmed,
							role              : interactive ? 'button' : 'graphics-symbol',
							tabindex          : interactive ? 0 : undefined,
							'aria-label'      : `${label}, ${entry.series.name}: ${formattedVal}`,
							cx                : pt.x,
							cy                : pt.y,
							r                 : Math.max(3.5, strokeWidth + 1.5),
							fill              : entry.color,
						})

						if (interactive) {
							const select = (): void => {
								opt.onSelect?.({
									seriesId   : entry.id,
									seriesName : entry.series.name,
									seriesIndex: entry.index,
									label,
									index      : pt.index,
									value      : pt.value,
								})
							}
							circle.addEventListener('mouseenter', () => showCrosshairAt(pt.index, entry.id))
							circle.addEventListener('focus', () => showCrosshairAt(pt.index, entry.id))
							circle.addEventListener('mouseleave', hideCrosshair)
							circle.addEventListener('blur', hideCrosshair)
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
			}
		}

		// Invisible column hover hit areas for smooth crosshair tracking even when showPoints=false
		const hitGroup = createSvgEl('g', { 'data-chart': 'hit-areas' })
		if (interactive && labels.length > 0) {
			const sliceW = labels.length > 1 ? plotW / (labels.length - 1) : plotW
			for (let i = 0; i < labels.length; i++) {
				const cx = xForIndex(i)
				const hx = Math.max(padLeft, cx - sliceW / 2)
				const hw = Math.min(padLeft + plotW - hx, sliceW)
				const hit = createSvgEl('rect', {
					x      : hx,
					y      : padTop,
					width  : Math.max(4, hw),
					height : plotH,
					fill   : 'transparent',
					'data-hit-index': i,
				})
				hit.addEventListener('mouseenter', () => showCrosshairAt(i))
				hit.addEventListener('mouseleave', hideCrosshair)
				hitGroup.append(hit)
			}
		}

		frame.svgEl.replaceChildren(
			gridGroup,
			axisGroup,
			crosshair,
			seriesGroup,
			hitGroup,
			pointsGroup
		)
	}

	/** CSS class names applied by `BrLineChart`. */
	public static readonly Classes = {
		LineChart: 'br:line-chart',
	} as const

	/** Custom attributes applied by `BrLineChart`. */
	public static readonly Attributes = {
		Curve : 'br:curve',
		Area  : 'br:area',
		Legend: 'br:legend',
	} as const

	/** Curve interpolation modes for `BrLineChart`. */
	public static readonly Curve = {
		Linear: 'linear',
		Smooth: 'smooth',
		Step  : 'step',
	} as const

	/** Legend placement presets for `BrLineChart`. */
	public static readonly LegendPosition: typeof ChartLegendPosition = ChartLegendPosition

	/** Scoped defaults provider (`BrLineChart.Default`) for descendant `BrLineChart` instances. */
	public static readonly Default: BrDefaultProvider<BrLineChartDefaultOptions> =
		_lineChartDefault.Default
}
