import type { OptionalStateData } from '../../utils/state.ts'
import type { BrDefaultProvider, BrDefaultScope } from '../default/default.ts'
import type {
	ChartBaseOptions,
	ChartFrame,
	ChartLegendItem,
} from '../_chart.ts'
import { createDefaultScope } from '../default/default.ts'
import { BrElement } from '../element/element.ts'
import {
	ChartLegendPosition,
	createChartFrame,
	createSvgEl,
	formatChartNumber,
	readChartOption,
	resolveChartColor,
	setSvgAttrs,
	subscribeChartOptions,
} from '../_chart.ts'
import './pie-chart.css.ts'

/** Single slice datum rendered by `BrPieChart`. */
export type BrPieChartSlice = {
	id   ?: string
	label : string
	value : number
	color?: string
}

/** Payload emitted by `BrPieChartOptions.onSelect` when a slice is activated. */
export type BrPieChartSelection = {
	id        : string
	label     : string
	value     : number
	percentage: number
	index     : number
}

/**
 * Configuration options for `BrPieChart`, supporting pie and donut
 * (`innerRadius`) modes, center summary labels, interactive legend toggling,
 * hover tooltips, and slice selection.
 */
export type BrPieChartOptions = ChartBaseOptions & {
	data        : OptionalStateData<readonly BrPieChartSlice[]>
	innerRadius?: OptionalStateData<number>
	padAngle   ?: OptionalStateData<number>
	showLabels ?: OptionalStateData<boolean>
	centerLabel?: OptionalStateData<string>
	centerValue?: OptionalStateData<string>
	formatValue?: (value: number, percentage: number) => string
	onSelect   ?: (selection: BrPieChartSelection) => void
}

/** Scoped default options inherited via `BrPieChart.Default`. */
export type BrPieChartDefaultOptions = Pick<
	BrPieChartOptions,
	| 'style'
	| 'height'
	| 'legend'
	| 'interactive'
	| 'showTooltip'
	| 'palette'
	| 'emptyText'
	| 'innerRadius'
	| 'padAngle'
	| 'showLabels'
>

const _pieChartDefault: BrDefaultScope<BrPieChartDefaultOptions> = createDefaultScope(
	'br:pie-chart:default'
)

function _sliceId(slice: BrPieChartSlice, index: number): string {
	return slice.id ?? `slice-${index}`
}

function _polar(cx: number, cy: number, r: number, angleRad: number): { x: number, y: number } {
	return {
		x: cx + r * Math.cos(angleRad),
		y: cy + r * Math.sin(angleRad),
	}
}

function _buildArcPath(
	cx: number,
	cy: number,
	outerR: number,
	innerR: number,
	startAngle: number,
	endAngle: number
): string {
	const sweep = endAngle - startAngle
	// Handle full-circle single slice without degenerate start==end arc
	if (sweep >= Math.PI * 2 - 1e-4) {
		const mid = startAngle + Math.PI
		const o1 = _polar(cx, cy, outerR, startAngle)
		const o2 = _polar(cx, cy, outerR, mid)
		if (innerR <= 0) {
			return [
				`M ${o1.x} ${o1.y}`,
				`A ${outerR} ${outerR} 0 1 1 ${o2.x} ${o2.y}`,
				`A ${outerR} ${outerR} 0 1 1 ${o1.x} ${o1.y}`,
				'Z',
			].join(' ')
		}

		const i1 = _polar(cx, cy, innerR, startAngle)
		const i2 = _polar(cx, cy, innerR, mid)
		return [
			`M ${o1.x} ${o1.y}`,
			`A ${outerR} ${outerR} 0 1 1 ${o2.x} ${o2.y}`,
			`A ${outerR} ${outerR} 0 1 1 ${o1.x} ${o1.y}`,
			`M ${i1.x} ${i1.y}`,
			`A ${innerR} ${innerR} 0 1 0 ${i2.x} ${i2.y}`,
			`A ${innerR} ${innerR} 0 1 0 ${i1.x} ${i1.y}`,
			'Z',
		].join(' ')
	}

	const largeArc = sweep > Math.PI ? 1 : 0
	const oStart = _polar(cx, cy, outerR, startAngle)
	const oEnd = _polar(cx, cy, outerR, endAngle)

	if (innerR <= 0) {
		return [
			`M ${cx} ${cy}`,
			`L ${oStart.x} ${oStart.y}`,
			`A ${outerR} ${outerR} 0 ${largeArc} 1 ${oEnd.x} ${oEnd.y}`,
			'Z',
		].join(' ')
	}

	const iEnd = _polar(cx, cy, innerR, endAngle)
	const iStart = _polar(cx, cy, innerR, startAngle)
	return [
		`M ${oStart.x} ${oStart.y}`,
		`A ${outerR} ${outerR} 0 ${largeArc} 1 ${oEnd.x} ${oEnd.y}`,
		`L ${iEnd.x} ${iEnd.y}`,
		`A ${innerR} ${innerR} 0 ${largeArc} 0 ${iStart.x} ${iStart.y}`,
		'Z',
	].join(' ')
}

/**
 * Reactive SVG pie and donut chart supporting interactive slice legend
 * toggling, dynamic percentage recalculation, center summary text, hover
 * tooltips, and click/keyboard selection.
 */
export class BrPieChart extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#frame          ?: ChartFrame
	#options         : BrPieChartOptions
	#resolvedOptions?: BrPieChartOptions
	#subscribers     : (() => void)[] = []

	/** Creates a pie or donut chart with `BrPieChartOptions`. */
	constructor(options: BrPieChartOptions) {
		super('div', options, undefined, _pieChartDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Toggles visibility of a slice by `id` (or generated `slice-<index>`). */
	public toggleSlice(id: string): void {
		this.#frame?.toggleSeries(id)
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _pieChartDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref

		ref.classList.add(BrPieChart.Classes.PieChart)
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
				opt.data,
				opt.innerRadius,
				opt.padAngle,
				opt.showLabels,
				opt.centerLabel,
				opt.centerValue,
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

		const slices = readChartOption(opt.data) ?? []
		const rawInner = readChartOption(opt.innerRadius)
		const innerRatio = typeof rawInner === 'number' && Number.isFinite(rawInner)
			? Math.min(0.88, Math.max(0, rawInner))
			: 0
		const rawPad = readChartOption(opt.padAngle)
		const padDeg = typeof rawPad === 'number' && Number.isFinite(rawPad)
			? Math.min(8, Math.max(0, rawPad))
			: 0.8
		const showLabels = readChartOption(opt.showLabels) === true
		const centerLabel = readChartOption(opt.centerLabel)
		const centerValue = readChartOption(opt.centerValue)
		const palette = readChartOption(opt.palette)
		const legendPos = readChartOption(opt.legend) ?? ChartLegendPosition.Bottom
		const title = readChartOption(opt.title)
		const subtitle = readChartOption(opt.subtitle)
		const emptyText = readChartOption(opt.emptyText) ?? 'No data available'
		const interactive = frame.isInteractive()
		const localeCode = frame.getLocaleCode()

		if (innerRatio > 0) {
			ref.setAttribute(BrPieChart.Attributes.Donut, '')
		}
		else {
			ref.removeAttribute(BrPieChart.Attributes.Donut)
		}

		frame.syncHeader(title, subtitle)

		const legendItems: ChartLegendItem[] = slices.map((s, idx) => ({
			id   : _sliceId(s, idx),
			label: s.label,
			color: resolveChartColor(idx, s.color, palette),
		}))
		frame.syncLegend(legendItems, legendPos)

		const ariaLabel = readChartOption(opt.ariaLabel)
			?? title
			?? (innerRatio > 0 ? 'Donut chart' : 'Pie chart')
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

		const visibleSlices = slices
			.map((slice, index) => ({
				slice,
				index,
				id   : _sliceId(slice, index),
				color: resolveChartColor(index, slice.color, palette),
				value: Number.isFinite(slice.value) && slice.value > 0 ? slice.value : 0,
			}))
			.filter((entry) => entry.value > 0 && !frame.isSeriesHidden(entry.id))

		const total = visibleSlices.reduce((acc, s) => acc + s.value, 0)
		const isEmpty = visibleSlices.length === 0 || total <= 0
		frame.syncEmpty(isEmpty, emptyText)
		if (isEmpty) {
			frame.svgEl.replaceChildren()
			return
		}

		const cx = width / 2
		const cy = height / 2
		const outerR = Math.max(24, Math.min(width, height) / 2 - 16)
		const innerR = outerR * innerRatio
		const padRad = visibleSlices.length > 1 ? (padDeg * Math.PI) / 180 : 0
		const hoveredId = frame.getHoveredId()

		const slicesGroup = createSvgEl('g', { 'data-chart': 'slices' })
		const labelsGroup = createSvgEl('g', { 'data-chart': 'labels' })
		let currentAngle = -Math.PI / 2

		for (const entry of visibleSlices) {
			const fraction = entry.value / total
			const percentage = Math.round(fraction * 1000) / 10
			const sweep = fraction * Math.PI * 2
			const halfPad = Math.min(padRad / 2, sweep * 0.25)
			const startAngle = currentAngle + halfPad
			const endAngle = currentAngle + sweep - halfPad
			const midAngle = currentAngle + sweep / 2
			currentAngle += sweep

			const d = _buildArcPath(cx, cy, outerR, innerR, startAngle, endAngle)
			const formattedVal = opt.formatValue
				? opt.formatValue(entry.value, percentage)
				: `${formatChartNumber(entry.value, localeCode)} (${percentage}%)`

			const path = createSvgEl('path', {
				'data-pie-slice'  : '',
				'data-series-id'  : entry.id,
				'data-label'      : entry.slice.label,
				'data-value'      : entry.value,
				'data-percentage' : percentage,
				'data-interactive': interactive ? 'true' : undefined,
				'data-dimmed'     : hoveredId && hoveredId !== entry.id ? '' : undefined,
				role              : interactive ? 'button' : 'graphics-symbol',
				tabindex          : interactive ? 0 : undefined,
				'aria-label'      : `${entry.slice.label}: ${formattedVal}`,
				d,
				fill              : entry.color,
			})

			if (interactive) {
				const tipR = innerR > 0 ? (innerR + outerR) / 2 : outerR * 0.65
				const tipPos = _polar(cx, cy, tipR, midAngle)
				const showTip = (): void => {
					frame.setHoveredId(entry.id)
					frame.showTooltip({
						title: entry.slice.label,
						items: [{
							label: 'Value',
							value: formattedVal,
							color: entry.color,
						}],
						x: tipPos.x,
						y: tipPos.y,
					})
				}
				const select = (): void => {
					opt.onSelect?.({
						id        : entry.id,
						label     : entry.slice.label,
						value     : entry.value,
						percentage,
						index     : entry.index,
					})
				}

				path.addEventListener('mouseenter', showTip)
				path.addEventListener('focus', showTip)
				path.addEventListener('mouseleave', () => {
					frame.hideTooltip()
					frame.setHoveredId(null)
				})
				path.addEventListener('blur', () => {
					frame.hideTooltip()
					frame.setHoveredId(null)
				})
				path.addEventListener('click', select)
				path.addEventListener('keydown', (ev: Event) => {
					const key = (ev as KeyboardEvent).key
					if (key === 'Enter' || key === ' ') {
						ev.preventDefault()
						select()
					}
				})
			}

			slicesGroup.append(path)

			if (showLabels && percentage >= 6) {
				const labelR = innerR > 0 ? (innerR + outerR) / 2 : outerR * 0.62
				const pt = _polar(cx, cy, labelR, midAngle)
				const text = createSvgEl('text', {
					'data-pie-label'   : '',
					x                  : pt.x,
					y                  : pt.y,
					'text-anchor'      : 'middle',
					'dominant-baseline': 'middle',
				})
				text.textContent = `${Math.round(percentage)}%`
				labelsGroup.append(text)
			}
		}

		const svgNodes: Element[] = [slicesGroup, labelsGroup]

		if (innerR > 0 && (centerLabel || centerValue)) {
			const centerGroup = createSvgEl('g', { 'data-chart': 'center' })
			const resolvedVal = centerValue ?? formatChartNumber(total, localeCode)
			const valEl = createSvgEl('text', {
				'data-pie-center-value': '',
				x                      : cx,
				y                      : centerLabel ? cy - 6 : cy,
				'text-anchor'          : 'middle',
				'dominant-baseline'    : 'middle',
			})
			valEl.textContent = resolvedVal
			centerGroup.append(valEl)

			if (centerLabel) {
				const lblEl = createSvgEl('text', {
					'data-pie-center-label': '',
					x                      : cx,
					y                      : cy + 16,
					'text-anchor'          : 'middle',
					'dominant-baseline'    : 'middle',
				})
				lblEl.textContent = centerLabel
				centerGroup.append(lblEl)
			}
			svgNodes.push(centerGroup)
		}

		frame.svgEl.replaceChildren(...svgNodes)
	}

	/** CSS class names applied by `BrPieChart`. */
	public static readonly Classes = {
		PieChart: 'br:pie-chart',
	} as const

	/** Custom attributes applied by `BrPieChart`. */
	public static readonly Attributes = {
		Donut : 'br:donut',
		Legend: 'br:legend',
	} as const

	/** Legend placement presets for `BrPieChart`. */
	public static readonly LegendPosition: typeof ChartLegendPosition = ChartLegendPosition

	/** Scoped defaults provider (`BrPieChart.Default`) for descendant `BrPieChart` instances. */
	public static readonly Default: BrDefaultProvider<BrPieChartDefaultOptions> =
		_pieChartDefault.Default
}
