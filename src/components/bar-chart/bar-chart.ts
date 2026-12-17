import type { OptionalStateData } from '../../utils/state.ts'
import type { BrDefaultProvider, BrDefaultScope } from '../default/default.ts'
import type {
	ChartAxisOptions,
	ChartBaseOptions,
	ChartFrame,
	ChartLegendItem,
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
import './bar-chart.css.ts'

/** Orientation preset for `BrBarChart`. */
export type BrBarChartOrientation =
	(typeof BrBarChart.Orientation)[keyof typeof BrBarChart.Orientation]

/** Single data series rendered by `BrBarChart`. */
export type BrBarChartSeries = {
	id   ?: string
	name  : string
	data  : readonly number[]
	color?: string
}

/** Payload emitted by `BrBarChartOptions.onSelect` when a bar is activated. */
export type BrBarChartSelection = {
	seriesId     : string
	seriesName   : string
	seriesIndex  : number
	category     : string
	categoryIndex: number
	value        : number
}

/**
 * Configuration options for `BrBarChart`, supporting grouped and stacked
 * vertical or horizontal bar charts, interactive legend/tooltips, and selection.
 */
export type BrBarChartOptions = ChartBaseOptions & {
	categories   : OptionalStateData<readonly string[]>
	series       : OptionalStateData<readonly BrBarChartSeries[]>
	orientation ?: OptionalStateData<BrBarChartOrientation>
	stacked     ?: OptionalStateData<boolean>
	showValues  ?: OptionalStateData<boolean>
	barRadius   ?: OptionalStateData<number>
	valueAxis   ?: OptionalStateData<ChartAxisOptions>
	categoryAxis?: OptionalStateData<ChartAxisOptions>
	onSelect    ?: (selection: BrBarChartSelection) => void
}

/** Scoped default options inherited via `BrBarChart.Default`. */
export type BrBarChartDefaultOptions = Pick<
	BrBarChartOptions,
	| 'style'
	| 'height'
	| 'legend'
	| 'interactive'
	| 'showTooltip'
	| 'palette'
	| 'emptyText'
	| 'orientation'
	| 'stacked'
	| 'showValues'
	| 'barRadius'
>

const _barChartDefault: BrDefaultScope<BrBarChartDefaultOptions> = createDefaultScope(
	'br:bar-chart:default'
)

function _seriesId(series: BrBarChartSeries, index: number): string {
	return series.id ?? `series-${index}`
}

/**
 * Reactive SVG bar chart supporting vertical and horizontal orientations,
 * grouped and stacked layouts, interactive legend toggling, hover tooltips,
 * and click/keyboard selection.
 */
export class BrBarChart extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#frame          ?: ChartFrame
	#options         : BrBarChartOptions
	#resolvedOptions?: BrBarChartOptions
	#subscribers     : (() => void)[] = []

	/** Creates a bar chart with `BrBarChartOptions`. */
	constructor(options: BrBarChartOptions) {
		super('div', options, undefined, _barChartDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Toggles visibility of a series by `seriesId` (or generated `series-<index>`). */
	public toggleSeries(id: string): void {
		this.#frame?.toggleSeries(id)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _barChartDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref

		ref.classList.add(BrBarChart.Classes.BarChart)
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
				opt.categories,
				opt.series,
				opt.orientation,
				opt.stacked,
				opt.showValues,
				opt.barRadius,
				opt.valueAxis,
				opt.categoryAxis,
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

		const categories = readChartOption(opt.categories) ?? []
		const seriesList = readChartOption(opt.series) ?? []
		const rawOrientation = readChartOption(opt.orientation)
		const orientation: BrBarChartOrientation = isValidEnumValue(
			rawOrientation,
			BrBarChart.Orientation
		)
			? rawOrientation
			: BrBarChart.Orientation.Vertical
		const stacked = readChartOption(opt.stacked) === true
		const showValues = readChartOption(opt.showValues) === true
		const rawRadius = readChartOption(opt.barRadius)
		const barRadius = typeof rawRadius === 'number' && Number.isFinite(rawRadius)
			? Math.max(0, rawRadius)
			: 4
		const palette = readChartOption(opt.palette)
		const legendPos = readChartOption(opt.legend) ?? ChartLegendPosition.Bottom
		const valueAxis = readChartOption(opt.valueAxis) ?? {}
		const categoryAxis = readChartOption(opt.categoryAxis) ?? {}
		const title = readChartOption(opt.title)
		const subtitle = readChartOption(opt.subtitle)
		const emptyText = readChartOption(opt.emptyText) ?? 'No data available'
		const interactive = frame.isInteractive()
		const localeCode = frame.getLocaleCode()

		ref.setAttribute(BrBarChart.Attributes.Orientation, orientation)
		if (stacked) {
			ref.setAttribute(BrBarChart.Attributes.Stacked, '')
		}
		else {
			ref.removeAttribute(BrBarChart.Attributes.Stacked)
		}

		frame.syncHeader(title, subtitle)

		const legendItems: ChartLegendItem[] = seriesList.map((s, idx) => ({
			id   : _seriesId(s, idx),
			label: s.name,
			color: resolveChartColor(idx, s.color, palette),
		}))
		frame.syncLegend(legendItems, legendPos)

		const ariaLabel = readChartOption(opt.ariaLabel) ?? title ?? 'Bar chart'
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

		const isEmpty = categories.length === 0 || visibleSeries.length === 0
		frame.syncEmpty(isEmpty, emptyText)
		if (isEmpty) {
			frame.svgEl.replaceChildren()
			return
		}

		// Compute numeric domain
		let dataMin = 0
		let dataMax = 0
		if (stacked) {
			for (let ci = 0; ci < categories.length; ci++) {
				let posSum = 0
				let negSum = 0
				for (const entry of visibleSeries) {
					const val = entry.series.data[ci] ?? 0
					if (Number.isFinite(val)) {
						if (val >= 0) {
							posSum += val
						}
						else {
							negSum += val
						}
					}
				}
				if (posSum > dataMax) {
					dataMax = posSum
				}
				if (negSum < dataMin) {
					dataMin = negSum
				}
			}
		}
		else {
			for (const entry of visibleSeries) {
				for (let ci = 0; ci < categories.length; ci++) {
					const val = entry.series.data[ci] ?? 0
					if (Number.isFinite(val)) {
						if (val > dataMax) {
							dataMax = val
						}
						if (val < dataMin) {
							dataMin = val
						}
					}
				}
			}
		}

		const rawMin = valueAxis.min !== undefined ? valueAxis.min : Math.min(0, dataMin)
		const rawMax = valueAxis.max !== undefined ? valueAxis.max : Math.max(0, dataMax)
		const targetTicks = valueAxis.ticks ?? (width < 380 ? 4 : 5)
		const scale = computeNiceScale(rawMin, rawMax, targetTicks)
		const range = scale.max - scale.min || 1

		const isHorizontal = orientation === BrBarChart.Orientation.Horizontal
		const padTop = showValues && !isHorizontal ? 24 : 16
		const padRight = isHorizontal && showValues ? 48 : 16
		const padBottom = (categoryAxis.label || (isHorizontal && valueAxis.label)) ? 50 : 34
		const padLeft = isHorizontal
			? Math.min(132, Math.max(64, Math.round(width * 0.22)))
			: (valueAxis.label ? 64 : 48)

		const plotW = Math.max(40, width - padLeft - padRight)
		const plotH = Math.max(40, height - padTop - padBottom)
		const svgNodes: Element[] = []

		// Grid & value axis
		const gridGroup = createSvgEl('g', { 'data-chart': 'grid' })
		const axisGroup = createSvgEl('g', { 'data-chart': 'axes' })

		for (const tick of scale.ticks) {
			const ratio = (tick - scale.min) / range
			const formatted = formatChartNumber(tick, localeCode, valueAxis.format)
			if (isHorizontal) {
				const x = padLeft + ratio * plotW
				if (!valueAxis.hideGrid) {
					gridGroup.append(createSvgEl('line', {
						'data-chart': 'grid-line',
						x1          : x,
						y1          : padTop,
						x2          : x,
						y2          : padTop + plotH,
					}))
				}
				if (!valueAxis.hideAxis) {
					const label = createSvgEl('text', {
						'data-chart'       : 'axis-label',
						x,
						y                  : padTop + plotH + 20,
						'text-anchor'      : 'middle',
						'dominant-baseline': 'auto',
					})
					label.textContent = formatted
					axisGroup.append(label)
				}
			}
			else {
				const y = padTop + plotH - ratio * plotH
				if (!valueAxis.hideGrid) {
					gridGroup.append(createSvgEl('line', {
						'data-chart': 'grid-line',
						x1          : padLeft,
						y1          : y,
						x2          : padLeft + plotW,
						y2          : y,
					}))
				}
				if (!valueAxis.hideAxis) {
					const label = createSvgEl('text', {
						'data-chart'       : 'axis-label',
						x                  : padLeft - 8,
						y,
						'text-anchor'      : 'end',
						'dominant-baseline': 'middle',
					})
					label.textContent = formatted
					axisGroup.append(label)
				}
			}
		}

		// Baseline / axis line
		const zeroRatio = (0 - scale.min) / range
		const clampedZero = Math.min(1, Math.max(0, zeroRatio))
		if (!categoryAxis.hideAxis) {
			if (isHorizontal) {
				const zeroX = padLeft + clampedZero * plotW
				axisGroup.append(createSvgEl('line', {
					'data-chart': 'axis-line',
					x1          : zeroX,
					y1          : padTop,
					x2          : zeroX,
					y2          : padTop + plotH,
				}))
			}
			else {
				const zeroY = padTop + plotH - clampedZero * plotH
				axisGroup.append(createSvgEl('line', {
					'data-chart': 'axis-line',
					x1          : padLeft,
					y1          : zeroY,
					x2          : padLeft + plotW,
					y2          : zeroY,
				}))
			}
		}

		// Optional axis titles
		if (valueAxis.label) {
			if (isHorizontal) {
				const t = createSvgEl('text', {
					'data-chart' : 'axis-title',
					x            : padLeft + plotW / 2,
					y            : height - 8,
					'text-anchor': 'middle',
				})
				t.textContent = valueAxis.label
				axisGroup.append(t)
			}
			else {
				const t = createSvgEl('text', {
					'data-chart' : 'axis-title',
					x            : 14,
					y            : padTop + plotH / 2,
					'text-anchor': 'middle',
					transform    : `rotate(-90 14 ${padTop + plotH / 2})`,
				})
				t.textContent = valueAxis.label
				axisGroup.append(t)
			}
		}
		if (categoryAxis.label && !isHorizontal) {
			const t = createSvgEl('text', {
				'data-chart' : 'axis-title',
				x            : padLeft + plotW / 2,
				y            : height - 8,
				'text-anchor': 'middle',
			})
			t.textContent = categoryAxis.label
			axisGroup.append(t)
		}

		svgNodes.push(gridGroup, axisGroup)

		// Bars & category labels
		const barsGroup = createSvgEl('g', { 'data-chart': 'bars' })
		const bandStep = (isHorizontal ? plotH : plotW) / categories.length
		const bandPadding = Math.min(0.28, Math.max(0.14, 12 / Math.max(bandStep, 1)))
		const bandInner = bandStep * (1 - bandPadding)
		const innerGap = stacked || visibleSeries.length <= 1 ? 0 : Math.min(4, bandInner * 0.1)
		const barThickness = stacked
			? bandInner
			: Math.max(4, (bandInner - innerGap * (visibleSeries.length - 1)) / visibleSeries.length)

		const maxChars = isHorizontal
			? Math.max(6, Math.floor((padLeft - 14) / 8))
			: Math.max(4, Math.floor(bandStep / 8))

		const hoveredId = frame.getHoveredId()

		for (let ci = 0; ci < categories.length; ci++) {
			const category = categories[ci]!
			const bandStart = (isHorizontal ? padTop : padLeft) + ci * bandStep
			const bandCenter = bandStart + bandStep / 2
			const innerStart = bandStart + (bandStep - bandInner) / 2

			// Category tick label
			if (!categoryAxis.hideAxis) {
				const label = createSvgEl('text', {
					'data-chart'       : 'axis-label',
					x                  : isHorizontal ? padLeft - 8 : bandCenter,
					y                  : isHorizontal ? bandCenter : padTop + plotH + 20,
					'text-anchor'      : isHorizontal ? 'end' : 'middle',
					'dominant-baseline': isHorizontal ? 'middle' : 'auto',
				})
				label.textContent = truncateChartLabel(category, maxChars)
				axisGroup.append(label)
			}

			let posAcc = 0
			let negAcc = 0

			for (let vi = 0; vi < visibleSeries.length; vi++) {
				const entry = visibleSeries[vi]!
				const rawVal = entry.series.data[ci] ?? 0
				const val = Number.isFinite(rawVal) ? rawVal : 0

				let vStart = 0
				let vEnd = val
				if (stacked) {
					if (val >= 0) {
						vStart = posAcc
						vEnd = posAcc + val
						posAcc = vEnd
					}
					else {
						vStart = negAcc
						vEnd = negAcc + val
						negAcc = vEnd
					}
				}

				const startRatio = (vStart - scale.min) / range
				const endRatio = (vEnd - scale.min) / range

				let rectX = 0
				let rectY = 0
				let rectW = 0
				let rectH = 0
				let tipX = 0
				let tipY = 0

				if (isHorizontal) {
					const x0 = padLeft + startRatio * plotW
					const x1 = padLeft + endRatio * plotW
					rectX = Math.min(x0, x1)
					rectW = Math.max(1, Math.abs(x1 - x0))
					rectY = stacked ? innerStart : innerStart + vi * (barThickness + innerGap)
					rectH = barThickness
					tipX = rectX + rectW
					tipY = rectY + rectH / 2
				}
				else {
					const y0 = padTop + plotH - startRatio * plotH
					const y1 = padTop + plotH - endRatio * plotH
					rectY = Math.min(y0, y1)
					rectH = Math.max(1, Math.abs(y0 - y1))
					rectX = stacked ? innerStart : innerStart + vi * (barThickness + innerGap)
					rectW = barThickness
					tipX = rectX + rectW / 2
					tipY = rectY
				}

				const r = Math.min(barRadius, rectW / 2, rectH / 2)
				const formattedVal = formatChartNumber(val, localeCode, valueAxis.format)
				const rect = createSvgEl('rect', {
					'data-bar-rect'   : '',
					'data-series-id'  : entry.id,
					'data-category'   : category,
					'data-value'      : val,
					'data-interactive': interactive ? 'true' : undefined,
					'data-dimmed'     : hoveredId && hoveredId !== entry.id ? '' : undefined,
					role              : interactive ? 'button' : 'graphics-symbol',
					tabindex          : interactive ? 0 : undefined,
					'aria-label'      : `${category}, ${entry.series.name}: ${formattedVal}`,
					x                 : rectX,
					y                 : rectY,
					width             : rectW,
					height            : rectH,
					rx                : r,
					ry                : r,
					fill              : entry.color,
				})

				if (interactive) {
					const showTip = (): void => {
						frame.setHoveredId(entry.id)
						frame.showTooltip({
							title: category,
							items: [{
								label: entry.series.name,
								value: formattedVal,
								color: entry.color,
							}],
							x: tipX,
							y: tipY,
						})
					}
					const select = (): void => {
						opt.onSelect?.({
							seriesId     : entry.id,
							seriesName   : entry.series.name,
							seriesIndex  : entry.index,
							category,
							categoryIndex: ci,
							value        : val,
						})
					}

					rect.addEventListener('mouseenter', showTip)
					rect.addEventListener('focus', showTip)
					rect.addEventListener('mouseleave', () => {
						frame.hideTooltip()
						frame.setHoveredId(null)
					})
					rect.addEventListener('blur', () => {
						frame.hideTooltip()
						frame.setHoveredId(null)
					})
					rect.addEventListener('click', select)
					rect.addEventListener('keydown', (ev: Event) => {
						const key = (ev as KeyboardEvent).key
						if (key === 'Enter' || key === ' ') {
							ev.preventDefault()
							select()
						}
					})
				}

				barsGroup.append(rect)

				if (showValues && (!stacked || vi === visibleSeries.length - 1)) {
					const displayVal = stacked ? posAcc : val
					const label = createSvgEl('text', {
						'data-chart'       : 'value-label',
						x                  : isHorizontal ? rectX + rectW + 6 : rectX + rectW / 2,
						y                  : isHorizontal ? rectY + rectH / 2 : rectY - 6,
						'text-anchor'      : isHorizontal ? 'start' : 'middle',
						'dominant-baseline': isHorizontal ? 'middle' : 'auto',
					})
					label.textContent = formatChartNumber(displayVal, localeCode, valueAxis.format)
					barsGroup.append(label)
				}
			}
		}

		svgNodes.push(barsGroup)
		frame.svgEl.replaceChildren(...svgNodes)
	}

	/** CSS class names applied by `BrBarChart`. */
	public static readonly Classes = {
		BarChart: 'br:bar-chart',
	} as const

	/** Custom attributes applied by `BrBarChart`. */
	public static readonly Attributes = {
		Orientation: 'br:orientation',
		Stacked    : 'br:stacked',
		Legend     : 'br:legend',
	} as const

	/** Orientation presets for `BrBarChart`. */
	public static readonly Orientation = {
		Vertical  : 'vertical',
		Horizontal: 'horizontal',
	} as const

	/** Legend placement presets for `BrBarChart`. */
	public static readonly LegendPosition: typeof ChartLegendPosition = ChartLegendPosition

	/** Scoped defaults provider (`BrBarChart.Default`) for descendant `BrBarChart` instances. */
	public static readonly Default: BrDefaultProvider<BrBarChartDefaultOptions> =
		_barChartDefault.Default
}
