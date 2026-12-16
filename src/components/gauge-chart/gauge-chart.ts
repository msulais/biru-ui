import type { OptionalStateData } from '../../utils/state.ts'
import type { BrDefaultProvider, BrDefaultScope } from '../default/default.ts'
import type { ChartBaseOptions, ChartFrame } from '../_chart.ts'
import { isValidEnumValue } from '../../utils/enums.ts'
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
} from '../_chart.ts'
import './gauge-chart.css.ts'

/** Arc layout preset for `BrGaugeChart`. */
export type BrGaugeChartVariant =
	(typeof BrGaugeChart.Variant)[keyof typeof BrGaugeChart.Variant]

/** Value threshold mapping a minimum value to an arc color. */
export type BrGaugeChartThreshold = {
	value: number
	color: string
}

/**
 * Configuration options for `BrGaugeChart`, supporting semi-circle (`semi`) and
 * 270-degree (`radial`) KPI gauges, dynamic color thresholds, target marker,
 * and min/max range labels.
 */
export type BrGaugeChartOptions = Omit<ChartBaseOptions, 'legend'> & {
	value     : OptionalStateData<number>
	min      ?: OptionalStateData<number>
	max      ?: OptionalStateData<number>
	target   ?: OptionalStateData<number>
	label    ?: OptionalStateData<string>
	variant  ?: OptionalStateData<BrGaugeChartVariant>
	thickness?: OptionalStateData<number>
	color    ?: OptionalStateData<string>
	thresholds?: OptionalStateData<readonly BrGaugeChartThreshold[]>
	showRange?: OptionalStateData<boolean>
	format   ?: (value: number, percentage: number) => string
}

/** Scoped default options inherited via `BrGaugeChart.Default`. */
export type BrGaugeChartDefaultOptions = Pick<
	BrGaugeChartOptions,
	| 'style'
	| 'height'
	| 'interactive'
	| 'showTooltip'
	| 'variant'
	| 'thickness'
	| 'color'
	| 'showRange'
>

const _gaugeChartDefault: BrDefaultScope<BrGaugeChartDefaultOptions> = createDefaultScope(
	'br:gauge-chart:default'
)

function _polar(cx: number, cy: number, r: number, angleRad: number): { x: number, y: number } {
	return {
		x: cx + r * Math.cos(angleRad),
		y: cy + r * Math.sin(angleRad),
	}
}

function _arcPath(
	cx: number,
	cy: number,
	r: number,
	startAngle: number,
	endAngle: number
): string {
	const sweep = endAngle - startAngle
	if (sweep <= 1e-4) {
		return ''
	}

	const start = _polar(cx, cy, r, startAngle)
	const end = _polar(cx, cy, r, endAngle)
	const largeArc = sweep > Math.PI ? 1 : 0
	return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`
}

/**
 * Reactive SVG gauge chart for KPI metrics supporting semi-circle and radial
 * arcs, threshold color ranges, target tick markers, and hover tooltips.
 */
export class BrGaugeChart extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#frame          ?: ChartFrame
	#options         : BrGaugeChartOptions
	#resolvedOptions?: BrGaugeChartOptions
	#subscribers     : (() => void)[] = []

	/** Creates a gauge chart with `BrGaugeChartOptions`. */
	constructor(options: BrGaugeChartOptions) {
		super('div', options, undefined, _gaugeChartDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _gaugeChartDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref

		ref.classList.add(BrGaugeChart.Classes.GaugeChart)
		this.#frame = createChartFrame(ref, { ...opt, legend: ChartLegendPosition.None }, () => this.#render())

		this.#subscribers = subscribeChartOptions(
			[
				opt.title,
				opt.subtitle,
				opt.width,
				opt.height,
				opt.interactive,
				opt.showTooltip,
				opt.ariaLabel,
				opt.ariaLabelledBy,
				opt.ariaDescribedBy,
				opt.value,
				opt.min,
				opt.max,
				opt.target,
				opt.label,
				opt.variant,
				opt.thickness,
				opt.color,
				opt.thresholds,
				opt.showRange,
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

		const rawMin = readChartOption(opt.min)
		const min = typeof rawMin === 'number' && Number.isFinite(rawMin) ? rawMin : 0
		const rawMax = readChartOption(opt.max)
		const max = typeof rawMax === 'number' && Number.isFinite(rawMax) && rawMax > min ? rawMax : 100
		const rawVal = readChartOption(opt.value)
		const val = typeof rawVal === 'number' && Number.isFinite(rawVal)
			? Math.min(max, Math.max(min, rawVal))
			: min
		const rawTarget = readChartOption(opt.target)
		const target = typeof rawTarget === 'number' && Number.isFinite(rawTarget)
			? Math.min(max, Math.max(min, rawTarget))
			: undefined
		const rawVariant = readChartOption(opt.variant)
		const variant: BrGaugeChartVariant = isValidEnumValue(rawVariant, BrGaugeChart.Variant)
			? rawVariant
			: BrGaugeChart.Variant.Semi
		const rawThick = readChartOption(opt.thickness)
		const thickness = typeof rawThick === 'number' && Number.isFinite(rawThick) && rawThick > 0
			? rawThick
			: 16
		const label = readChartOption(opt.label)
		const showRange = readChartOption(opt.showRange) !== false
		const thresholds = readChartOption(opt.thresholds)
		const explicitColor = readChartOption(opt.color)
		const title = readChartOption(opt.title)
		const subtitle = readChartOption(opt.subtitle)
		const interactive = frame.isInteractive()
		const localeCode = frame.getLocaleCode()

		const ratio = (val - min) / (max - min)
		const percentage = Math.round(ratio * 1000) / 10

		let activeColor = explicitColor ?? 'var(--br-chart-color-1, rgb(var(--br-config-color-accent)))'
		if (thresholds && thresholds.length > 0) {
			const sorted = [...thresholds].sort((a, b) => a.value - b.value)
			for (const th of sorted) {
				if (val >= th.value) {
					activeColor = th.color
				}
			}
		}

		ref.setAttribute(BrGaugeChart.Attributes.Variant, variant)
		frame.syncHeader(title, subtitle)
		frame.syncLegend([], ChartLegendPosition.None)
		frame.syncEmpty(false, '')

		const formattedVal = opt.format
			? opt.format(val, percentage)
			: formatChartNumber(val, localeCode)

		const ariaLabel = readChartOption(opt.ariaLabel)
			?? (label ? `${label}: ${formattedVal}` : title ? `${title}: ${formattedVal}` : `Gauge: ${formattedVal}`)
		const ariaLabelledBy = readChartOption(opt.ariaLabelledBy)
		const ariaDescribedBy = readChartOption(opt.ariaDescribedBy)
		setSvgAttrs(frame.svgEl, {
			'aria-label'      : ariaLabelledBy ? undefined : ariaLabel,
			'aria-labelledby' : ariaLabelledBy,
			'aria-describedby': ariaDescribedBy,
			'aria-valuemin'   : min,
			'aria-valuemax'   : max,
			'aria-valuenow'   : val,
		})

		const { width, height } = frame.getSize()
		setSvgAttrs(frame.svgEl, {
			width,
			height,
			viewBox: `0 0 ${width} ${height}`,
		})

		const isSemi = variant === BrGaugeChart.Variant.Semi
		const startAngle = isSemi ? Math.PI : Math.PI * 0.75
		const totalSweep = isSemi ? Math.PI : Math.PI * 1.5
		const endAngle = startAngle + totalSweep
		const valAngle = startAngle + totalSweep * ratio

		const cx = width / 2
		const maxR = isSemi
			? Math.min(width / 2 - thickness - 16, height - thickness - 44)
			: Math.min(width, height) / 2 - thickness - 12
		const radius = Math.max(36, maxR)
		const cy = isSemi ? height - 32 : height / 2 + 8

		const svgNodes: Element[] = []

		svgNodes.push(createSvgEl('path', {
			'data-gauge-track': '',
			d                 : _arcPath(cx, cy, radius, startAngle, endAngle),
			'stroke-width'    : thickness,
		}))

		if (ratio > 0) {
			const valPath = createSvgEl('path', {
				'data-gauge-value': '',
				'data-value'      : val,
				'data-percentage' : percentage,
				d                 : _arcPath(cx, cy, radius, startAngle, valAngle),
				stroke            : activeColor,
				'stroke-width'    : thickness,
			})
			if (interactive) {
				const tipPos = _polar(cx, cy, radius, valAngle)
				valPath.addEventListener('mouseenter', () => {
					frame.showTooltip({
						title: label ?? title ?? 'Value',
						items: [
							{ label: 'Current', value: `${formattedVal} (${percentage}%)`, color: activeColor },
							...(target !== undefined
								? [{ label: 'Target', value: formatChartNumber(target, localeCode) }]
								: []),
						],
						x: tipPos.x,
						y: tipPos.y,
					})
				})
				valPath.addEventListener('mouseleave', () => frame.hideTooltip())
			}
			svgNodes.push(valPath)
		}

		if (target !== undefined) {
			const tRatio = (target - min) / (max - min)
			const tAngle = startAngle + totalSweep * tRatio
			const innerP = _polar(cx, cy, radius - thickness / 2 - 4, tAngle)
			const outerP = _polar(cx, cy, radius + thickness / 2 + 4, tAngle)
			svgNodes.push(createSvgEl('line', {
				'data-gauge-target': '',
				x1                 : innerP.x,
				y1                 : innerP.y,
				x2                 : outerP.x,
				y2                 : outerP.y,
			}))
		}

		const metricEl = createSvgEl('text', {
			'data-gauge-metric': '',
			x                  : cx,
			y                  : isSemi ? cy - radius * 0.28 : cy - (label ? 6 : 0),
			'text-anchor'      : 'middle',
			'dominant-baseline': 'middle',
		})
		metricEl.textContent = formattedVal
		svgNodes.push(metricEl)

		if (label) {
			const lblEl = createSvgEl('text', {
				'data-gauge-label' : '',
				x                  : cx,
				y                  : isSemi ? cy - radius * 0.28 + 26 : cy + 20,
				'text-anchor'      : 'middle',
				'dominant-baseline': 'middle',
			})
			lblEl.textContent = label
			svgNodes.push(lblEl)
		}

		if (showRange) {
			const minPos = _polar(cx, cy, radius, startAngle)
			const maxPos = _polar(cx, cy, radius, endAngle)
			const minLbl = createSvgEl('text', {
				'data-chart'       : 'axis-label',
				x                  : minPos.x,
				y                  : minPos.y + 22,
				'text-anchor'      : 'middle',
				'dominant-baseline': 'middle',
			})
			minLbl.textContent = formatChartNumber(min, localeCode)

			const maxLbl = createSvgEl('text', {
				'data-chart'       : 'axis-label',
				x                  : maxPos.x,
				y                  : maxPos.y + 22,
				'text-anchor'      : 'middle',
				'dominant-baseline': 'middle',
			})
			maxLbl.textContent = formatChartNumber(max, localeCode)

			svgNodes.push(minLbl, maxLbl)
		}

		frame.svgEl.replaceChildren(...svgNodes)
	}

	/** CSS class names applied by `BrGaugeChart`. */
	public static readonly Classes = {
		GaugeChart: 'br:gauge-chart',
	} as const

	/** Custom attributes applied by `BrGaugeChart`. */
	public static readonly Attributes = {
		Variant: 'br:variant',
	} as const

	/** Arc layout variants for `BrGaugeChart`. */
	public static readonly Variant = {
		Semi  : 'semi',
		Radial: 'radial',
	} as const

	/** Scoped defaults provider (`BrGaugeChart.Default`) for descendant `BrGaugeChart` instances. */
	public static readonly Default: BrDefaultProvider<BrGaugeChartDefaultOptions> =
		_gaugeChartDefault.Default
}
