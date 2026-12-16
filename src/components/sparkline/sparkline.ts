import type { OptionalStateData } from '../../utils/state.ts'
import type { BrDefaultProvider, BrDefaultScope } from '../default/default.ts'
import type { BrElementOptions } from '../element/element.ts'
import { isValidEnumValue } from '../../utils/enums.ts'
import { createDefaultScope } from '../default/default.ts'
import { resolveLocaleState } from '../../locales/context.ts'
import { State } from '../../utils/state.ts'
import { BrElement } from '../element/element.ts'
import {
	createSvgEl,
	formatChartNumber,
	readChartOption,
	setSvgAttrs,
	subscribeChartOptions,
} from '../_chart.ts'
import './sparkline.css.ts'

/** Visual variant preset for `BrSparkline`. */
export type BrSparklineVariant =
	(typeof BrSparkline.Variant)[keyof typeof BrSparkline.Variant]

/** Curve interpolation preset for `BrSparkline`. */
export type BrSparklineCurve =
	(typeof BrSparkline.Curve)[keyof typeof BrSparkline.Curve]

/** Payload emitted by `BrSparklineOptions.onSelect` when a point/bar is activated. */
export type BrSparklineSelection = {
	index : number
	value : number
	label?: string
}

/**
 * Configuration options for `BrSparkline`, a compact inline trend graphic
 * suitable for `BrTable` cells, `BrCard` headers, and KPI summaries.
 */
export type BrSparklineOptions = BrElementOptions<'div'> & {
	data           : OptionalStateData<readonly number[]>
	labels        ?: OptionalStateData<readonly string[]>
	variant       ?: OptionalStateData<BrSparklineVariant>
	curve         ?: OptionalStateData<BrSparklineCurve>
	width         ?: OptionalStateData<number>
	height        ?: OptionalStateData<number>
	color         ?: OptionalStateData<string>
	strokeWidth   ?: OptionalStateData<number>
	showEndPoint  ?: OptionalStateData<boolean>
	interactive   ?: OptionalStateData<boolean>
	format        ?: (value: number) => string
	ariaLabel     ?: OptionalStateData<string>
	ariaLabelledBy?: OptionalStateData<string>
	onSelect      ?: (selection: BrSparklineSelection) => void
}

/** Scoped default options inherited via `BrSparkline.Default`. */
export type BrSparklineDefaultOptions = Pick<
	BrSparklineOptions,
	| 'style'
	| 'variant'
	| 'curve'
	| 'width'
	| 'height'
	| 'color'
	| 'strokeWidth'
	| 'showEndPoint'
	| 'interactive'
>

const _sparklineDefault: BrDefaultScope<BrSparklineDefaultOptions> = createDefaultScope(
	'br:sparkline:default'
)

function _sparkPath(points: readonly { x: number, y: number }[], smooth: boolean): string {
	if (points.length === 0) {
		return ''
	}

	const first = points[0]!
	if (points.length === 1) {
		return `M ${first.x} ${first.y}`
	}

	if (smooth) {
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
		d += ` L ${points[i]!.x} ${points[i]!.y}`
	}
	return d
}

/**
 * Lightweight inline SVG sparkline supporting `line`, `area`, and `bar`
 * variants with optional hover tooltip and click selection.
 */
export class BrSparkline extends BrElement<'div'> {
	#ref            ?: HTMLDivElement
	#svgEl          ?: SVGSVGElement
	#tooltipEl      ?: HTMLDivElement
	#options         : BrSparklineOptions
	#resolvedOptions?: BrSparklineOptions
	#subscribers     : (() => void)[] = []

	/** Creates a compact inline sparkline with `BrSparklineOptions`. */
	constructor(options: BrSparklineOptions) {
		super('div', options, undefined, _sparklineDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _sparklineDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref

		ref.classList.add(BrSparkline.Classes.Sparkline)

		const svgEl = createSvgEl('svg', {
			'data-sparkline': 'svg',
			role            : 'img',
		})
		const tooltipEl = document.createElement('div')
		tooltipEl.setAttribute('data-sparkline', 'tooltip')
		tooltipEl.setAttribute('role', 'tooltip')
		tooltipEl.setAttribute('aria-hidden', 'true')

		this.#svgEl = svgEl
		this.#tooltipEl = tooltipEl
		ref.replaceChildren(svgEl, tooltipEl)

		const localeState = resolveLocaleState()
		this.#subscribers = subscribeChartOptions(
			[
				localeState,
				opt.data,
				opt.labels,
				opt.variant,
				opt.curve,
				opt.width,
				opt.height,
				opt.color,
				opt.strokeWidth,
				opt.showEndPoint,
				opt.interactive,
				opt.ariaLabel,
				opt.ariaLabelledBy,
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
		this.#ref?.replaceChildren()
		this.#svgEl = undefined
		this.#tooltipEl = undefined
		this.#resolvedOptions = undefined
		this.#ref = undefined
	}

	#render(): void {
		const ref = this.#ref
		const svgEl = this.#svgEl
		const tooltipEl = this.#tooltipEl
		const opt = this.#resolvedOptions
		if (!ref || !svgEl || !tooltipEl || !opt) {
			return
		}

		const data = (readChartOption(opt.data) ?? []).filter((v) => Number.isFinite(v))
		const labels = readChartOption(opt.labels) ?? []
		const rawVariant = readChartOption(opt.variant)
		const variant: BrSparklineVariant = isValidEnumValue(rawVariant, BrSparkline.Variant)
			? rawVariant
			: BrSparkline.Variant.Line
		const rawCurve = readChartOption(opt.curve)
		const curve: BrSparklineCurve = isValidEnumValue(rawCurve, BrSparkline.Curve)
			? rawCurve
			: BrSparkline.Curve.Smooth
		const rawW = readChartOption(opt.width)
		const width = typeof rawW === 'number' && Number.isFinite(rawW) && rawW > 0 ? rawW : 120
		const rawH = readChartOption(opt.height)
		const height = typeof rawH === 'number' && Number.isFinite(rawH) && rawH > 0 ? rawH : 32
		const color = readChartOption(opt.color) ?? 'rgb(var(--br-config-color-accent))'
		const rawStroke = readChartOption(opt.strokeWidth)
		const strokeWidth = typeof rawStroke === 'number' && Number.isFinite(rawStroke) && rawStroke > 0
			? rawStroke
			: 2
		const showEndPoint = readChartOption(opt.showEndPoint) !== false
		const interactive = readChartOption(opt.interactive) !== false
		const localeState = resolveLocaleState()
		const localeCode = (localeState instanceof State ? localeState.value : localeState)?.code ?? 'en-US'

		ref.setAttribute(BrSparkline.Attributes.Variant, variant)

		const ariaLabel = readChartOption(opt.ariaLabel) ?? 'Sparkline'
		const ariaLabelledBy = readChartOption(opt.ariaLabelledBy)
		setSvgAttrs(svgEl, {
			width,
			height,
			viewBox          : `0 0 ${width} ${height}`,
			'aria-label'     : ariaLabelledBy ? undefined : ariaLabel,
			'aria-labelledby': ariaLabelledBy,
		})

		if (data.length === 0) {
			svgEl.replaceChildren()
			tooltipEl.setAttribute('aria-hidden', 'true')
			return
		}

		const pad = 4
		const plotW = Math.max(8, width - pad * 2)
		const plotH = Math.max(8, height - pad * 2)
		const min = Math.min(...data)
		const max = Math.max(...data)
		const range = max - min || 1

		const showTip = (idx: number, val: number): void => {
			const lbl = labels[idx]
			const fmt = formatChartNumber(val, localeCode, opt.format)
			tooltipEl.textContent = lbl ? `${lbl}: ${fmt}` : fmt
			tooltipEl.setAttribute('aria-hidden', 'false')
		}
		const hideTip = (): void => {
			tooltipEl.setAttribute('aria-hidden', 'true')
		}

		const svgNodes: Element[] = []

		if (variant === BrSparkline.Variant.Bar) {
			const gap = 2
			const barW = Math.max(2, (plotW - gap * (data.length - 1)) / data.length)
			const baseMin = Math.min(0, min)
			const barRange = max - baseMin || 1

			for (let i = 0; i < data.length; i++) {
				const val = data[i]!
				const ratio = (val - baseMin) / barRange
				const bh = Math.max(2, ratio * plotH)
				const bx = pad + i * (barW + gap)
				const by = pad + plotH - bh

				const rect = createSvgEl('rect', {
					'data-sparkline-bar': '',
					'data-index'        : i,
					'data-value'        : val,
					x                   : bx,
					y                   : by,
					width               : barW,
					height              : bh,
					rx                  : Math.min(2, barW / 2),
					fill                : color,
				})
				if (interactive) {
					rect.addEventListener('mouseenter', () => showTip(i, val))
					rect.addEventListener('mouseleave', hideTip)
					rect.addEventListener('click', () => {
						opt.onSelect?.({ index: i, value: val, label: labels[i] })
					})
				}
				svgNodes.push(rect)
			}
		}
		else {
			const pts = data.map((val, i) => ({
				x: data.length <= 1 ? pad + plotW / 2 : pad + (i / (data.length - 1)) * plotW,
				y: pad + plotH - ((val - min) / range) * plotH,
			}))

			const d = _sparkPath(pts, curve === BrSparkline.Curve.Smooth)
			if (variant === BrSparkline.Variant.Area && pts.length > 1) {
				const first = pts[0]!
				const last = pts[pts.length - 1]!
				const areaD = `${d} L ${last.x} ${pad + plotH} L ${first.x} ${pad + plotH} Z`
				svgNodes.push(createSvgEl('path', {
					'data-sparkline-area': '',
					d                    : areaD,
					fill                 : color,
					'fill-opacity'       : 0.18,
				}))
			}

			svgNodes.push(createSvgEl('path', {
				'data-sparkline-path': '',
				d,
				stroke               : color,
				'stroke-width'       : strokeWidth,
			}))

			if (showEndPoint) {
				const lastPt = pts[pts.length - 1]!
				svgNodes.push(createSvgEl('circle', {
					'data-sparkline-point': '',
					cx                    : lastPt.x,
					cy                    : lastPt.y,
					r                     : Math.max(2.5, strokeWidth + 0.75),
					fill                  : color,
				}))
			}

			if (interactive) {
				const sliceW = data.length > 1 ? plotW / (data.length - 1) : plotW
				for (let i = 0; i < data.length; i++) {
					const pt = pts[i]!
					const val = data[i]!
					const hx = Math.max(0, pt.x - sliceW / 2)
					const hit = createSvgEl('rect', {
						'data-sparkline-hit': i,
						x                   : hx,
						y                   : 0,
						width               : Math.max(4, sliceW),
						height,
						fill                : 'transparent',
					})
					hit.addEventListener('mouseenter', () => showTip(i, val))
					hit.addEventListener('mouseleave', hideTip)
					hit.addEventListener('click', () => {
						opt.onSelect?.({ index: i, value: val, label: labels[i] })
					})
					svgNodes.push(hit)
				}
			}
		}

		svgEl.replaceChildren(...svgNodes)
	}

	/** CSS class names applied by `BrSparkline`. */
	public static readonly Classes = {
		Sparkline: 'br:sparkline',
	} as const

	/** Custom attributes applied by `BrSparkline`. */
	public static readonly Attributes = {
		Variant: 'br:variant',
	} as const

	/** Visual variants for `BrSparkline`. */
	public static readonly Variant = {
		Line: 'line',
		Area: 'area',
		Bar : 'bar',
	} as const

	/** Curve modes for `BrSparkline`. */
	public static readonly Curve = {
		Linear: 'linear',
		Smooth: 'smooth',
	} as const

	/** Scoped defaults provider (`BrSparkline.Default`) for descendant `BrSparkline` instances. */
	public static readonly Default: BrDefaultProvider<BrSparklineDefaultOptions> =
		_sparklineDefault.Default
}
