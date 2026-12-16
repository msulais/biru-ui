import type { DemoPage } from '../types'
import type { BrScatterChartSeries } from '../../components/scatter-chart/scatter-chart'
import { Apps } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrScatterChart } from '../../components/scatter-chart/scatter-chart'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const SCATTER_SERIES: BrScatterChartSeries[] = [
	{
		id  : 'web',
		name: 'Web Apps',
		data: [
			{ x: 18, y: 74, label: 'Portal' },
			{ x: 32, y: 82, label: 'Dashboard' },
			{ x: 48, y: 68, label: 'Docs' },
			{ x: 64, y: 91, label: 'Storefront' },
			{ x: 82, y: 88, label: 'Admin' },
		],
	},
	{
		id  : 'mobile',
		name: 'Mobile Apps',
		data: [
			{ x: 24, y: 58, label: 'iOS Lite' },
			{ x: 41, y: 76, label: 'Android' },
			{ x: 58, y: 84, label: 'iOS Pro' },
			{ x: 75, y: 72, label: 'Tablet' },
		],
	},
]

const BUBBLE_SERIES: BrScatterChartSeries[] = [
	{
		id  : 'web',
		name: 'Web Apps',
		data: [
			{ x: 18, y: 74, size: 120, label: 'Portal' },
			{ x: 32, y: 82, size: 340, label: 'Dashboard' },
			{ x: 48, y: 68, size: 90, label: 'Docs' },
			{ x: 64, y: 91, size: 520, label: 'Storefront' },
			{ x: 82, y: 88, size: 240, label: 'Admin' },
		],
	},
	{
		id  : 'mobile',
		name: 'Mobile Apps',
		data: [
			{ x: 24, y: 58, size: 160, label: 'iOS Lite' },
			{ x: 41, y: 76, size: 410, label: 'Android' },
			{ x: 58, y: 84, size: 480, label: 'iOS Pro' },
			{ x: 75, y: 72, size: 110, label: 'Tablet' },
		],
	},
]

/** Demo page definition for `BrScatterChart`. */
export const scatterChartPage: DemoPage = {
	id         : 'scatter-chart',
	category   : 'Charts',
	title      : 'Scatter & Bubble Chart',
	subtitle   : 'BrScatterChart',
	icon       : Apps,
	keywords   : [
		'chart',
		'diagram',
		'scatter',
		'bubble',
		'correlation',
		'xy',
		'plot',
		'BrScatterChart',
	],
	description: 'Reactive SVG scatter and bubble chart with numeric X/Y axes, '
		+ 'area-proportional bubble sizing via point.size, interactive legend, and selection.',
	api: {
		importFrom: './components/scatter-chart/scatter-chart',
		exports   : [
			'BrScatterChart',
			'type BrScatterChartDefaultOptions',
			'type BrScatterChartOptions',
			'type BrScatterChartPoint',
			'type BrScatterChartSelection',
			'type BrScatterChartSeries',
		],
		signatures: ['new BrScatterChart(options: BrScatterChartOptions)'],
		extends   : 'BrElement<\'div\'>',
		extendsPageId: 'element',
		domElement: '<div class="br:scatter-chart">',
		stylesheet: 'src/components/scatter-chart/scatter-chart.scss',
		rootClass : 'br:scatter-chart',
	},
	example: {
		title: 'Bubble chart with size dimension',
		code : `import { BrScatterChart } from 'biru-ui'

const chart = new BrScatterChart({
	title : 'Engagement vs Satisfaction',
	xAxis : { label: 'Engagement (%)' },
	yAxis : { label: 'Satisfaction (%)' },
	series: [
		{
			name: 'Web Apps',
			data: [
				{ x: 32, y: 82, size: 340, label: 'Dashboard' },
				{ x: 64, y: 91, size: 520, label: 'Storefront' },
			],
		},
	],
})`,
	},
	options: [
		{ name: 'series', type: 'OptionalStateData<readonly BrScatterChartSeries[]>', description: 'Multi-series numeric X/Y points with optional size and label.' },
		{ name: 'pointRadius', type: 'OptionalStateData<number>', defaultValue: '5', description: 'Uniform point radius in pixels when point.size is not provided.' },
		{ name: 'minBubbleRadius', type: 'OptionalStateData<number>', defaultValue: '5', description: 'Minimum bubble radius in pixels when point.size is used.' },
		{ name: 'maxBubbleRadius', type: 'OptionalStateData<number>', defaultValue: '20', description: 'Maximum bubble radius in pixels when point.size is used.' },
		{ name: 'xAxis', type: 'OptionalStateData<ChartAxisOptions>', description: 'X-axis label, domain bounds, tick count, and formatter.' },
		{ name: 'yAxis', type: 'OptionalStateData<ChartAxisOptions>', description: 'Y-axis label, domain bounds, tick count, and formatter.' },
		{ name: 'onSelect', type: '(selection: BrScatterChartSelection) => void', description: 'Called when a point or bubble is clicked or activated via keyboard.' },
	],
	methods: [
		{ name: 'toggleSeries', signature: 'toggleSeries(id: string): void', description: 'Toggles visibility of a series by id.' },
	],
	constants: [
		{
			name   : 'BrScatterChart.LegendPosition',
			entries: [
				{ key: 'Top', value: '"top"' },
				{ key: 'Bottom', value: '"bottom"' },
				{ key: 'None', value: '"none"' },
			],
		},
	],
	accessibility: {
		summary: 'SVG stage uses role="img" and each point exposes coordinates and optional label via aria-label with keyboard selection.',
		aria   : [
			{ attr: 'role="img"', description: 'Applied to the chart SVG with an accessible aria-label.' },
			{ attr: 'aria-pressed', description: 'Tracks series visibility on each legend button.' },
		],
		keyboard: [
			{ keys: ['Enter', 'Space'], context: 'Focused point', description: 'Triggers onSelect for the focused point.' },
		],
	},
	related: ['bar-chart', 'line-chart', 'pie-chart'],
	render : () => {
		const bubbleMode = new State(true)
		const series = State.computed<readonly BrScatterChartSeries[]>(
			() => bubbleMode.value ? BUBBLE_SERIES : SCATTER_SERIES
		)
		const statusText = new State('Click any point to trigger onSelect.')

		const chart = new BrScatterChart({
			title   : 'Engagement vs Satisfaction',
			subtitle: 'Toggle Bubble Mode to scale circle areas by active user count.',
			series,
			xAxis   : { label: 'Engagement (%)' },
			yAxis   : { label: 'Satisfaction (%)' },
			onSelect: (sel) => {
				statusText.set(
					`Selected: ${sel.point.label ?? sel.seriesName} (${sel.point.x}, ${sel.point.y})`
				)
			},
		})

		return el('div', { className: 'demo-stack' }, [
			playground({
				preview : [chart],
				status  : [el('span', {}, [statusText])],
				controls: [
					controlField('Mode', [
						new BrSwitch({ checked: bubbleMode }, ['Bubble size mode']),
					]),
				],
			}),
			sectionBlock('Empty State', [
				new BrScatterChart({
					series   : [],
					emptyText: 'No coordinate points available.',
				}),
			]),
		])
	},
}
