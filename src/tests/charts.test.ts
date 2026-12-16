import { compile } from 'sass'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MockElement } from './_mock-dom'
import { State } from '../utils/state'
import {
	computeNiceScale,
	formatChartNumber,
	observeChartResize,
	resolveChartColor,
	truncateChartLabel,
} from '../components/_chart'
import type { BrBarChartOrientation } from '../components/bar-chart/bar-chart'
import type { BrLineChartCurve } from '../components/line-chart/line-chart'
import { BrBarChart } from '../components/bar-chart/bar-chart'
import { BrLineChart } from '../components/line-chart/line-chart'
import { BrPieChart } from '../components/pie-chart/pie-chart'
import { BrScatterChart } from '../components/scatter-chart/scatter-chart'
import type { BrRadarChartGridShape } from '../components/radar-chart/radar-chart'
import { BrRadarChart } from '../components/radar-chart/radar-chart'
import type { BrGaugeChartVariant } from '../components/gauge-chart/gauge-chart'
import { BrGaugeChart } from '../components/gauge-chart/gauge-chart'
import { BrHeatmapChart } from '../components/heatmap-chart/heatmap-chart'
import type { BrSparklineVariant } from '../components/sparkline/sparkline'
import { BrSparkline } from '../components/sparkline/sparkline'

function findAll(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement[] {
	const results: MockElement[] = []
	const visit = (node: MockElement) => {
		if (predicate(node)) {
			results.push(node)
		}

		for (const child of node.children) {
			if (child instanceof MockElement) {
				visit(child)
			}
		}
	}

	visit(root)
	return results
}

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	return findAll(root, predicate)[0]
}

describe('Chart Core (_chart.ts)', () => {
	it('computes clean nice scales across positive, negative, and degenerate domains', () => {
		const pos = computeNiceScale(0, 93, 5)
		expect(pos.min).toBe(0)
		expect(pos.max).toBeGreaterThanOrEqual(93)
		expect(pos.ticks.length).toBeGreaterThanOrEqual(4)

		const flat = computeNiceScale(50, 50, 4)
		expect(flat.min).toBeLessThan(50)
		expect(flat.max).toBeGreaterThan(50)

		const zero = computeNiceScale(0, 0, 4)
		expect(zero.min).toBe(0)
		expect(zero.max).toBeGreaterThan(0)

		const neg = computeNiceScale(-45, 38, 5)
		expect(neg.min).toBeLessThanOrEqual(-45)
		expect(neg.max).toBeGreaterThanOrEqual(38)
	})

	it('resolves series colors, formats numbers, and truncates labels', () => {
		expect(resolveChartColor(0, '#123456')).toBe('#123456')
		expect(resolveChartColor(2, undefined, ['#aaa', '#bbb'])).toBe('#aaa')
		expect(resolveChartColor(0)).toContain('--br-chart-color-1')

		expect(formatChartNumber(1234.567, 'en-US')).toBe('1,234.57')
		expect(formatChartNumber(42, 'en-US', (v) => `$${v}`)).toBe('$42')

		expect(truncateChartLabel('Short', 10)).toBe('Short')
		expect(truncateChartLabel('VeryLongCategoryName', 6)).toBe('VeryL…')
	})

	it('shares a single ResizeObserver across elements and disconnects when empty', () => {
		let instances = 0
		let disconnectCalls = 0
		const observed = new Set<Element>()
		let latestCb: ResizeObserverCallback | undefined

		class FakeResizeObserver {
			constructor(cb: ResizeObserverCallback) {
				instances++
				latestCb = cb
			}

			public observe(el: Element): void {
				observed.add(el)
			}

			public unobserve(el: Element): void {
				observed.delete(el)
			}

			public disconnect(): void {
				disconnectCalls++
				observed.clear()
			}
		}

		const prev = (globalThis as { ResizeObserver?: unknown }).ResizeObserver
		;(globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeResizeObserver

		try {
			const elA = document.createElement('div')
			const elB = document.createElement('div')
			const cbA = vi.fn()
			const cbB = vi.fn()

			const unsubA = observeChartResize(elA, cbA)
			const unsubB = observeChartResize(elB, cbB)

			expect(instances).toBe(1)
			expect(observed.size).toBe(2)

			latestCb?.(
				[
					{ target: elA, contentRect: { width: 420, height: 240 } as DOMRectReadOnly },
				] as unknown as ResizeObserverEntry[],
				{} as ResizeObserver
			)
			expect(cbA).toHaveBeenCalledWith(420, 240)
			expect(cbB).not.toHaveBeenCalled()

			unsubA()
			expect(observed.size).toBe(1)
			expect(disconnectCalls).toBe(0)

			unsubB()
			expect(observed.size).toBe(0)
			expect(disconnectCalls).toBe(1)
		}
		finally {
			;(globalThis as { ResizeObserver?: unknown }).ResizeObserver = prev
		}
	})
})

describe('BrBarChart', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders grouped vertical bars, supports legend toggle, tooltip, and onSelect', () => {
		const onSelect = vi.fn()
		const chart = new BrBarChart({
			title     : 'Sales',
			categories: ['Q1', 'Q2'],
			series    : [
				{ id: 'a', name: 'Online', data: [100, 150] },
				{ id: 'b', name: 'Store', data: [60, 80] },
			],
			showValues: true,
			onSelect,
		})
		const el = chart.element() as unknown as MockElement
		expect(el.classList.contains('br:bar-chart')).toBe(true)
		expect(el.getAttribute('br:orientation')).toBe('vertical')

		const bars = findAll(el, (n) => n.getAttribute('data-bar-rect') !== null)
		expect(bars.length).toBe(4)

		// Hover shows tooltip and dims other series
		bars[0]!.dispatchEvent({ type: 'mouseenter' })
		const tooltip = findFirst(el, (n) => n.getAttribute('data-chart') === 'tooltip')!
		expect(tooltip.getAttribute('aria-hidden')).toBe('false')
		expect(tooltip.textContent).toContain('Q1')
		expect(tooltip.textContent).toContain('Online')

		// Click fires onSelect
		bars[0]!.dispatchEvent({ type: 'click' })
		expect(onSelect).toHaveBeenCalledWith({
			seriesId     : 'a',
			seriesName   : 'Online',
			seriesIndex  : 0,
			category     : 'Q1',
			categoryIndex: 0,
			value        : 100,
		})

		// Legend toggle hides series 'a'
		const legendBtns = findAll(el, (n) => n.getAttribute('data-chart') === 'legend-item')
		expect(legendBtns.length).toBe(2)
		legendBtns[0]!.dispatchEvent({ type: 'click' })
		const remainingBars = findAll(el, (n) => n.getAttribute('data-bar-rect') !== null)
		expect(remainingBars.length).toBe(2)

		chart.remove()
	})

	it('reacts to orientation, stacked, and empty state updates and compiles SCSS', () => {
		const orientation = new State<BrBarChartOrientation>(BrBarChart.Orientation.Vertical)
		const stacked = new State(false)
		const categories = new State<readonly string[]>(['A', 'B'])
		const chart = new BrBarChart({
			categories,
			series: [
				{ name: 'S1', data: [10, 20] },
				{ name: 'S2', data: [30, 40] },
			],
			orientation,
			stacked,
		})
		const el = chart.element() as unknown as MockElement

		orientation.set(BrBarChart.Orientation.Horizontal)
		stacked.set(true)
		expect(el.getAttribute('br:orientation')).toBe('horizontal')
		expect(el.getAttribute('br:stacked')).toBe('')

		categories.set([])
		const emptyEl = findFirst(el, (n) => n.getAttribute('data-chart') === 'empty')!
		expect(emptyEl.getAttribute('hidden')).toBeNull()

		chart.remove()

		const compiled = compile('src/components/bar-chart/bar-chart.scss')
		expect(compiled.css).toContain('.br\\:bar-chart')
	})
})

describe('BrLineChart', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders curve modes, area fills, null-gap segments, and crosshair selection', () => {
		const onSelect = vi.fn()
		const curve = new State<BrLineChartCurve>(BrLineChart.Curve.Smooth)
		const chart = new BrLineChart({
			title : 'Trend',
			labels: ['Mon', 'Tue', 'Wed', 'Thu'],
			curve,
			area  : true,
			series: [
				{ id: 'rev', name: 'Revenue', data: [10, 25, null, 40] },
			],
			onSelect,
		})
		const el = chart.element() as unknown as MockElement
		expect(el.classList.contains('br:line-chart')).toBe(true)
		expect(el.getAttribute('br:curve')).toBe('smooth')
		expect(el.getAttribute('br:area')).toBe('')

		// Null value at index 2 splits path into 2 segments
		const linePaths = findAll(el, (n) => n.getAttribute('data-line-path') !== null)
		expect(linePaths.length).toBe(2)

		const points = findAll(el, (n) => n.getAttribute('data-line-point') !== null)
		expect(points.length).toBe(3)

		points[1]!.dispatchEvent({ type: 'click' })
		expect(onSelect).toHaveBeenCalledWith({
			seriesId   : 'rev',
			seriesName : 'Revenue',
			seriesIndex: 0,
			label      : 'Tue',
			index      : 1,
			value      : 25,
		})

		curve.set(BrLineChart.Curve.Step)
		expect(el.getAttribute('br:curve')).toBe('step')

		chart.remove()

		const compiled = compile('src/components/line-chart/line-chart.scss')
		expect(compiled.css).toContain('.br\\:line-chart')
	})
})

describe('BrPieChart', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders donut slices, center summary, legend recalculation, and onSelect', () => {
		const onSelect = vi.fn()
		const chart = new BrPieChart({
			title      : 'Share',
			innerRadius: 0.6,
			centerLabel: 'Total',
			showLabels : true,
			data       : [
				{ id: 'a', label: 'Alpha', value: 75 },
				{ id: 'b', label: 'Beta', value: 25 },
			],
			onSelect,
		})
		const el = chart.element() as unknown as MockElement
		expect(el.classList.contains('br:pie-chart')).toBe(true)
		expect(el.getAttribute('br:donut')).toBe('')

		const slices = findAll(el, (n) => n.getAttribute('data-pie-slice') !== null)
		expect(slices.length).toBe(2)
		expect(slices[0]!.getAttribute('data-percentage')).toBe('75')

		const centerVal = findFirst(el, (n) => n.getAttribute('data-pie-center-value') !== null)!
		expect(centerVal.textContent).toBe('100')

		slices[0]!.dispatchEvent({ type: 'click' })
		expect(onSelect).toHaveBeenCalledWith({
			id        : 'a',
			label     : 'Alpha',
			value     : 75,
			percentage: 75,
			index     : 0,
		})

		// Toggle off 'b' -> 'a' becomes 100% full-circle donut
		chart.toggleSlice('b')
		const updatedSlices = findAll(el, (n) => n.getAttribute('data-pie-slice') !== null)
		expect(updatedSlices.length).toBe(1)
		expect(updatedSlices[0]!.getAttribute('data-percentage')).toBe('100')

		chart.remove()

		const compiled = compile('src/components/pie-chart/pie-chart.scss')
		expect(compiled.css).toContain('.br\\:pie-chart')
	})
})

describe('BrScatterChart', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders scatter & bubble modes with area-scaled radii and onSelect', () => {
		const onSelect = vi.fn()
		const chart = new BrScatterChart({
			title : 'Correlation',
			xAxis : { label: 'Speed' },
			yAxis : { label: 'Score' },
			series: [
				{
					id  : 's1',
					name: 'Group A',
					data: [
						{ x: 10, y: 20, size: 100, label: 'Small' },
						{ x: 50, y: 80, size: 900, label: 'Large' },
					],
				},
			],
			onSelect,
		})
		const el = chart.element() as unknown as MockElement
		expect(el.classList.contains('br:scatter-chart')).toBe(true)
		expect(el.getAttribute('br:bubble')).toBe('')

		const pts = findAll(el, (n) => n.getAttribute('data-scatter-point') !== null)
		expect(pts.length).toBe(2)
		const rSmall = Number(pts[0]!.getAttribute('r'))
		const rLarge = Number(pts[1]!.getAttribute('r'))
		expect(rLarge).toBeGreaterThan(rSmall)

		pts[1]!.dispatchEvent({ type: 'click' })
		expect(onSelect).toHaveBeenCalledWith({
			seriesId   : 's1',
			seriesName : 'Group A',
			seriesIndex: 0,
			point      : { x: 50, y: 80, size: 900, label: 'Large' },
			index      : 1,
		})

		chart.remove()

		const compiled = compile('src/components/scatter-chart/scatter-chart.scss')
		expect(compiled.css).toContain('.br\\:scatter-chart')
	})
})

describe('BrRadarChart', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders polygon & circle grids, vertices, tooltips, legend toggle, and onSelect', () => {
		const onSelect = vi.fn()
		const gridShape = new State<BrRadarChartGridShape>(BrRadarChart.GridShape.Polygon)
		const chart = new BrRadarChart({
			title : 'Scores',
			axes  : ['Speed', 'DX', 'Size', 'A11y'],
			max   : 100,
			gridShape,
			series: [
				{ id: 's1', name: 'Biru', data: [90, 88, 95, 92] },
				{ id: 's2', name: 'Other', data: [70, 75, 65, 80] },
			],
			onSelect,
		})
		const el = chart.element() as unknown as MockElement
		expect(el.classList.contains('br:radar-chart')).toBe(true)
		expect(el.getAttribute('br:grid-shape')).toBe('polygon')

		const polys = findAll(el, (n) => n.getAttribute('data-radar-polygon') !== null)
		expect(polys.length).toBe(2)

		const pts = findAll(el, (n) => n.getAttribute('data-radar-point') !== null)
		expect(pts.length).toBe(8)

		pts[0]!.dispatchEvent({ type: 'click' })
		expect(onSelect).toHaveBeenCalledWith({
			seriesId   : 's1',
			seriesName : 'Biru',
			seriesIndex: 0,
			axis       : 'Speed',
			axisIndex  : 0,
			value      : 90,
		})

		gridShape.set(BrRadarChart.GridShape.Circle)
		expect(el.getAttribute('br:grid-shape')).toBe('circle')

		chart.toggleSeries('s2')
		expect(findAll(el, (n) => n.getAttribute('data-radar-polygon') !== null).length).toBe(1)

		chart.remove()

		const compiled = compile('src/components/radar-chart/radar-chart.scss')
		expect(compiled.css).toContain('.br\\:radar-chart')
	})
})

describe('BrGaugeChart', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders semi & radial gauges with threshold coloring and target marker', () => {
		const value = new State(82)
		const variant = new State<BrGaugeChartVariant>(BrGaugeChart.Variant.Semi)
		const chart = new BrGaugeChart({
			title     : 'Health',
			label     : 'Uptime',
			value,
			target    : 90,
			variant,
			thresholds: [
				{ value: 0, color: '#ef4444' },
				{ value: 75, color: '#10b981' },
			],
			format    : (v) => `${v}%`,
		})
		const el = chart.element() as unknown as MockElement
		expect(el.classList.contains('br:gauge-chart')).toBe(true)
		expect(el.getAttribute('br:variant')).toBe('semi')

		const metric = findFirst(el, (n) => n.getAttribute('data-gauge-metric') !== null)!
		expect(metric.textContent).toBe('82%')

		const valArc = findFirst(el, (n) => n.getAttribute('data-gauge-value') !== null)!
		expect(valArc.getAttribute('stroke')).toBe('#10b981')
		expect(findFirst(el, (n) => n.getAttribute('data-gauge-target') !== null)).toBeDefined()

		value.set(30)
		variant.set(BrGaugeChart.Variant.Radial)
		expect(el.getAttribute('br:variant')).toBe('radial')
		const updatedArc = findFirst(el, (n) => n.getAttribute('data-gauge-value') !== null)!
		expect(updatedArc.getAttribute('stroke')).toBe('#ef4444')

		chart.remove()

		const compiled = compile('src/components/gauge-chart/gauge-chart.scss')
		expect(compiled.css).toContain('.br\\:gauge-chart')
	})
})

describe('BrHeatmapChart', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders 2D cells, supports null gaps, value labels, scale bar, and onSelect', () => {
		const onSelect = vi.fn()
		const chart = new BrHeatmapChart({
			title     : 'Matrix',
			xLabels   : ['Mon', 'Tue'],
			yLabels   : ['AM', 'PM'],
			showValues: true,
			data      : [
				[10, 80],
				[null, 50],
			],
			onSelect,
		})
		const el = chart.element() as unknown as MockElement
		expect(el.classList.contains('br:heatmap-chart')).toBe(true)

		// 3 populated cells (null cell skipped)
		const cells = findAll(el, (n) => n.getAttribute('data-heatmap-cell') !== null)
		expect(cells.length).toBe(3)

		cells[1]!.dispatchEvent({ type: 'click' })
		expect(onSelect).toHaveBeenCalledWith({
			xLabel: 'Tue',
			yLabel: 'AM',
			xIndex: 1,
			yIndex: 0,
			value : 80,
		})

		chart.remove()

		const compiled = compile('src/components/heatmap-chart/heatmap-chart.scss')
		expect(compiled.css).toContain('.br\\:heatmap-chart')
	})
})

describe('BrSparkline', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders line, area, and bar sparkline variants with hover tooltip and onSelect', () => {
		const onSelect = vi.fn()
		const variant = new State<BrSparklineVariant>(BrSparkline.Variant.Area)
		const spark = new BrSparkline({
			data  : [10, 25, 18, 40],
			labels: ['W1', 'W2', 'W3', 'W4'],
			variant,
			onSelect,
		})
		const el = spark.element() as unknown as MockElement
		expect(el.classList.contains('br:sparkline')).toBe(true)
		expect(el.getAttribute('br:variant')).toBe('area')
		expect(findFirst(el, (n) => n.getAttribute('data-sparkline-area') !== null)).toBeDefined()
		expect(findFirst(el, (n) => n.getAttribute('data-sparkline-point') !== null)).toBeDefined()

		const hit = findFirst(el, (n) => n.getAttribute('data-sparkline-hit') === '3')!
		hit.dispatchEvent({ type: 'mouseenter' })
		const tip = findFirst(el, (n) => n.getAttribute('data-sparkline') === 'tooltip')!
		expect(tip.getAttribute('aria-hidden')).toBe('false')
		expect(tip.textContent).toBe('W4: 40')

		hit.dispatchEvent({ type: 'click' })
		expect(onSelect).toHaveBeenCalledWith({ index: 3, value: 40, label: 'W4' })

		variant.set(BrSparkline.Variant.Bar)
		expect(el.getAttribute('br:variant')).toBe('bar')
		expect(findAll(el, (n) => n.getAttribute('data-sparkline-bar') !== null).length).toBe(4)

		spark.remove()

		const compiled = compile('src/components/sparkline/sparkline.scss')
		expect(compiled.css).toContain('.br\\:sparkline')
	})
})
