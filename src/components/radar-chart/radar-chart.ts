import type { OptionalStateData } from '../../utils/state.ts'
import type { BrDefaultProvider, BrDefaultScope } from '../default/default.ts'
import type {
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
} from '../_chart.ts'
import './radar-chart.css.ts'

/** Grid shape preset for `BrRadarChart`. */
export type BrRadarChartGridShape =
	(typeof BrRadarChart.GridShape)[keyof typeof BrRadarChart.GridShape]

/** Single data series rendered by `BrRadarChart`. */
export type BrRadarChartSeries = {
	id   ?: string
	name  : string
	data  : readonly number[]
	color?: string
}

/** Payload emitted by `BrRadarChartOptions.onSelect` when a vertex is activated. */
export type BrRadarChartSelection = {
	seriesId   : string
	seriesName : string
	seriesIndex: number
	axis       : string
	axisIndex  : number
	value      : number
}

/**
 * Configuration options for `BrRadarChart`, supporting multi-axis spider/web
 * comparisons, polygon or circular grid rings, interactive legend, hover
 * tooltips, and vertex selection.
 */
export type BrRadarChartOptions = ChartBaseOptions & {
	axes       : OptionalStateData<readonly string[]>
	series     : OptionalStateData<readonly BrRadarChartSeries[]>
	max       ?: OptionalStateData<number>
	levels    ?: OptionalStateData<number>
	gridShape ?: OptionalStateData<BrRadarChartGridShape>
	showPoints?: OptionalStateData<boolean>
	format    ?: (value: number) => string
	onSelect  ?: (selection: BrRadarChartSelection) => void
}

/** Scoped default options inherited via `BrRadarChart.Default`. */
export type BrRadarChartDefaultOptions = Pick<
	BrRadarChartOptions,
	| 'style'
	| 'height'
	| 'legend'
	| 'interactive'
	| 'showTooltip'
	| 'palette'
	| 'emptyText'
	| 'levels'
	| 'gridShape'
	| 'showPoints'
>

const _radarChartDefault: BrDefaultScope<BrRadarChartDefaultOptions> = createDefaultScope(
	'br:radar-chart:default'
)

function _seriesId(series: BrRadarChartSeries, index: number): string {
	return series.id ?? `series-${index}`
}

/**
 * Reactive SVG radar (spider/web) chart comparing multiple series across three
 * or more radial axes with interactive legend toggling, tooltips, and selection.
 */
export class BrRadarChart extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#frame          ?: ChartFrame
	#options         : BrRadarChartOptions
	#resolvedOptions?: BrRadarChartOptions
	#subscribers     : (() => void)[] = []

	/** Creates a radar chart with `BrRadarChartOptions`. */
	constructor(options: BrRadarChartOptions) {
		super('div', options, undefined, _radarChartDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Toggles visibility of a series by `id` (or generated `series-<index>`). */
	public toggleSeries(id: string): void {
		this.#frame?.toggleSeries(id)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _radarChartDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref

		ref.classList.add(BrRadarChart.Classes.RadarChart)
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
				opt.axes,
				opt.series,
				opt.max,
				opt.levels,
				opt.gridShape,
				opt.showPoints,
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

		const axes = readChartOption(opt.axes) ?? []
		const seriesList = readChartOption(opt.series) ?? []
		const rawGrid = readChartOption(opt.gridShape)
		const gridShape: BrRadarChartGridShape = isValidEnumValue(rawGrid, BrRadarChart.GridShape)
			? rawGrid
			: BrRadarChart.GridShape.Polygon
		const rawLevels = readChartOption(opt.levels)
		const levels = typeof rawLevels === 'number' && Number.isFinite(rawLevels)
			? Math.min(8, Math.max(2, Math.round(rawLevels)))
			: 4
		const showPoints = readChartOption(opt.showPoints) !== false
		const palette = readChartOption(opt.palette)
		const legendPos = readChartOption(opt.legend) ?? ChartLegendPosition.Bottom
		const title = readChartOption(opt.title)
		const subtitle = readChartOption(opt.subtitle)
		const emptyText = readChartOption(opt.emptyText) ?? 'No data available'
		const interactive = frame.isInteractive()
		const localeCode = frame.getLocaleCode()

		ref.setAttribute(BrRadarChart.Attributes.GridShape, gridShape)
		frame.syncHeader(title, subtitle)

		const legendItems: ChartLegendItem[] = seriesList.map((s, idx) => ({
			id   : _seriesId(s, idx),
			label: s.name,
			color: resolveChartColor(idx, s.color, palette),
		}))
		frame.syncLegend(legendItems, legendPos)

		const ariaLabel = readChartOption(opt.ariaLabel) ?? title ?? 'Radar chart'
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

		const isEmpty = axes.length < 3 || visibleSeries.length === 0
		frame.syncEmpty(isEmpty, emptyText)
		if (isEmpty) {
			frame.svgEl.replaceChildren()
			return
		}

		let dataMax = 0
		for (const entry of visibleSeries) {
			for (let i = 0; i < axes.length; i++) {
				const v = entry.series.data[i] ?? 0
				if (Number.isFinite(v) && v > dataMax) {
					dataMax = v
				}
			}
		}

		const explicitMax = readChartOption(opt.max)
		const scaleMax = typeof explicitMax === 'number' && Number.isFinite(explicitMax) && explicitMax > 0
			? explicitMax
			: computeNiceScale(0, dataMax || 1, levels + 1).max

		const cx = width / 2
		const cy = height / 2
		const radius = Math.max(36, Math.min(width, height) / 2 - 44)
		const angleStep = (Math.PI * 2) / axes.length
		const startAngle = -Math.PI / 2

		const pointAt = (axisIdx: number, r: number): { x: number, y: number } => {
			const angle = startAngle + axisIdx * angleStep
			return {
				x: cx + r * Math.cos(angle),
				y: cy + r * Math.sin(angle),
			}
		}

		const gridGroup = createSvgEl('g', { 'data-chart': 'grid' })
		const axisGroup = createSvgEl('g', { 'data-chart': 'axes' })

		// Concentric grid rings
		for (let lv = 1; lv <= levels; lv++) {
			const r = (radius * lv) / levels
			if (gridShape === BrRadarChart.GridShape.Circle) {
				gridGroup.append(createSvgEl('circle', {
					'data-radar-grid': '',
					cx,
					cy,
					r,
				}))
			}
			else {
				const pts = axes.map((_, i) => {
					const p = pointAt(i, r)
					return `${p.x},${p.y}`
				}).join(' ')
				gridGroup.append(createSvgEl('polygon', {
					'data-radar-grid': '',
					points           : pts,
				}))
			}
		}

		// Radial spokes & axis labels
		for (let i = 0; i < axes.length; i++) {
			const outer = pointAt(i, radius)
			gridGroup.append(createSvgEl('line', {
				'data-radar-spoke': '',
				x1                : cx,
				y1                : cy,
				x2                : outer.x,
				y2                : outer.y,
			}))

			const lblPos = pointAt(i, radius + 18)
			const cos = Math.cos(startAngle + i * angleStep)
			const anchor = Math.abs(cos) < 0.15 ? 'middle' : cos > 0 ? 'start' : 'end'
			const lbl = createSvgEl('text', {
				'data-chart'       : 'axis-label',
				x                  : lblPos.x,
				y                  : lblPos.y,
				'text-anchor'      : anchor,
				'dominant-baseline': 'middle',
			})
			lbl.textContent = axes[i]!
			axisGroup.append(lbl)
		}

		const seriesGroup = createSvgEl('g', { 'data-chart': 'series' })
		const pointsGroup = createSvgEl('g', { 'data-chart': 'points' })
		const hoveredId = frame.getHoveredId()

		for (const entry of visibleSeries) {
			const dimmed = hoveredId && hoveredId !== entry.id ? '' : undefined
			const coords: { x: number, y: number, value: number, axisIdx: number }[] = []

			for (let ai = 0; ai < axes.length; ai++) {
				const raw = entry.series.data[ai] ?? 0
				const val = Number.isFinite(raw) ? Math.max(0, raw) : 0
				const ratio = Math.min(1, val / (scaleMax || 1))
				const p = pointAt(ai, ratio * radius)
				coords.push({ x: p.x, y: p.y, value: val, axisIdx: ai })
			}

			seriesGroup.append(createSvgEl('polygon', {
				'data-radar-polygon': '',
				'data-series-id'    : entry.id,
				'data-dimmed'       : dimmed,
				points              : coords.map((c) => `${c.x},${c.y}`).join(' '),
				fill                : entry.color,
				'fill-opacity'      : 0.2,
				stroke              : entry.color,
			}))

			if (showPoints) {
				for (const c of coords) {
					const axis = axes[c.axisIdx]!
					const formattedVal = formatChartNumber(c.value, localeCode, opt.format)
					const circle = createSvgEl('circle', {
						'data-radar-point': '',
						'data-series-id'  : entry.id,
						'data-axis-index' : c.axisIdx,
						'data-value'      : c.value,
						'data-interactive': interactive ? 'true' : undefined,
						'data-dimmed'     : dimmed,
						role              : interactive ? 'button' : 'graphics-symbol',
						tabindex          : interactive ? 0 : undefined,
						'aria-label'      : `${axis}, ${entry.series.name}: ${formattedVal}`,
						cx                : c.x,
						cy                : c.y,
						r                 : 4.5,
						fill              : entry.color,
					})

					if (interactive) {
						const showTip = (): void => {
							frame.setHoveredId(entry.id)
							const items: ChartTooltipItem[] = visibleSeries.map((vs) => ({
								label: vs.series.name,
								value: formatChartNumber(vs.series.data[c.axisIdx] ?? 0, localeCode, opt.format),
								color: vs.color,
							}))
							frame.showTooltip({
								title: axis,
								items,
								x    : c.x,
								y    : c.y,
							})
						}
						const select = (): void => {
							opt.onSelect?.({
								seriesId   : entry.id,
								seriesName : entry.series.name,
								seriesIndex: entry.index,
								axis,
								axisIndex  : c.axisIdx,
								value      : c.value,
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
		}

		frame.svgEl.replaceChildren(gridGroup, axisGroup, seriesGroup, pointsGroup)
	}

	/** CSS class names applied by `BrRadarChart`. */
	public static readonly Classes = {
		RadarChart: 'br:radar-chart',
	} as const

	/** Custom attributes applied by `BrRadarChart`. */
	public static readonly Attributes = {
		GridShape: 'br:grid-shape',
		Legend   : 'br:legend',
	} as const

	/** Grid ring shape presets for `BrRadarChart`. */
	public static readonly GridShape = {
		Polygon: 'polygon',
		Circle : 'circle',
	} as const

	/** Legend placement presets for `BrRadarChart`. */
	public static readonly LegendPosition: typeof ChartLegendPosition = ChartLegendPosition

	/** Scoped defaults provider (`BrRadarChart.Default`) for descendant `BrRadarChart` instances. */
	public static readonly Default: BrDefaultProvider<BrRadarChartDefaultOptions> =
		_radarChartDefault.Default
}
