import type { DemoPage } from '../types'
import type {
	BrLineChartCurve,
	BrLineChartSeries,
} from '../../components/line-chart/line-chart'
import { ShowChart } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrLineChart } from '../../components/line-chart/line-chart'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const INITIAL_SERIES: BrLineChartSeries[] = [
	{ id: 'revenue', name: 'Revenue', data: [42, 56, 51, 68, 82, 76, 94] },
	{ id: 'expenses', name: 'Expenses', data: [30, 34, 38, 41, 46, 44, 52], dashed: true },
]

/** Demo page definition for `BrLineChart`. */
export const lineChartPage: DemoPage = {
	id         : 'line-chart',
	category   : 'Charts',
	title      : 'Line Chart',
	subtitle   : 'BrLineChart',
	icon       : ShowChart,
	keywords   : [
		'chart',
		'diagram',
		'line',
		'area',
		'trend',
		'curve',
		'smooth',
		'step',
		'time series',
		'BrLineChart',
	],
	description: 'Reactive SVG line and area chart with linear, smooth, and step curves, '
		+ 'null-gap support, crosshair multi-series tooltips, and interactive legend toggling.',
	api: {
		importFrom: './components/line-chart/line-chart',
		exports   : [
			'BrLineChart',
			'type BrLineChartCurve',
			'type BrLineChartDefaultOptions',
			'type BrLineChartOptions',
			'type BrLineChartSelection',
			'type BrLineChartSeries',
		],
		signatures: ['new BrLineChart(options: BrLineChartOptions)'],
		extends   : 'BrElement<\'div\'>',
		extendsPageId: 'element',
		domElement: '<div class="br:line-chart">',
		stylesheet: 'src/components/line-chart/line-chart.scss',
		rootClass : 'br:line-chart',
	},
	example: {
		title: 'Smooth area & dashed line chart',
		code : `import { BrLineChart } from 'biru-ui'

const chart = new BrLineChart({
	title : 'Weekly Revenue',
	labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
	curve : BrLineChart.Curve.Smooth,
	area  : true,
	series: [
		{ name: 'Revenue', data: [42, 56, 51, 68, 82] },
		{ name: 'Expenses', data: [30, 34, 38, 41, 46], dashed: true },
	],
})`,
	},
	options: [
		{ name: 'labels', type: 'OptionalStateData<readonly string[]>', description: 'X-axis category or time labels.' },
		{ name: 'series', type: 'OptionalStateData<readonly BrLineChartSeries[]>', description: 'Series definitions (null values create gaps in the line).' },
		{ name: 'curve', type: 'OptionalStateData<BrLineChartCurve>', defaultValue: "'linear'", description: 'Curve interpolation: linear, smooth, or step.' },
		{ name: 'area', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Fills the region beneath each line with translucent color.' },
		{ name: 'showPoints', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Renders interactive circular markers at each data point.' },
		{ name: 'strokeWidth', type: 'OptionalStateData<number>', defaultValue: '2.5', description: 'Line stroke width in pixels.' },
		{ name: 'onSelect', type: '(selection: BrLineChartSelection) => void', description: 'Called when a point marker is clicked or activated via keyboard.' },
	],
	methods: [
		{ name: 'toggleSeries', signature: 'toggleSeries(id: string): void', description: 'Toggles visibility of a series by id.' },
	],
	constants: [
		{
			name   : 'BrLineChart.Curve',
			entries: [
				{ key: 'Linear', value: '"linear"' },
				{ key: 'Smooth', value: '"smooth"' },
				{ key: 'Step', value: '"step"' },
			],
		},
		{
			name   : 'BrLineChart.LegendPosition',
			entries: [
				{ key: 'Top', value: '"top"' },
				{ key: 'Bottom', value: '"bottom"' },
				{ key: 'None', value: '"none"' },
			],
		},
	],
	accessibility: {
		summary: 'SVG stage uses role="img", point markers support keyboard focus/activation, and hovering shows a consolidated multi-series tooltip.',
		aria   : [
			{ attr: 'role="img"', description: 'Applied to the chart SVG with an accessible aria-label.' },
			{ attr: 'aria-pressed', description: 'Tracks series visibility on each legend button.' },
		],
		keyboard: [
			{ keys: ['Enter', 'Space'], context: 'Focused point', description: 'Triggers onSelect for the focused point marker.' },
		],
	},
	related: ['bar-chart', 'pie-chart', 'scatter-chart'],
	render : () => {
		const curve = new State<BrLineChartCurve>(BrLineChart.Curve.Smooth)
		const area = new State(true)
		const showPoints = new State(true)
		const series = new State<readonly BrLineChartSeries[]>(INITIAL_SERIES)
		const statusText = new State('Click any point marker to trigger onSelect.')

		const randomize = (): void => {
			series.set(INITIAL_SERIES.map((s) => ({
				...s,
				data: s.data.map(() => Math.round(20 + Math.random() * 85)),
			})))
		}

		const chart = new BrLineChart({
			title   : 'Weekly Performance',
			subtitle: 'Hover across columns for multi-series crosshair tooltips.',
			labels  : LABELS,
			series,
			curve,
			area,
			showPoints,
			yAxis   : { label: 'USD (k)' },
			onSelect: (sel) => {
				statusText.set(`Selected: ${sel.label} · ${sel.seriesName} = ${sel.value}`)
			},
		})

		return el('div', { className: 'demo-stack' }, [
			playground({
				preview : [chart],
				status  : [
					el('span', {}, [statusText]),
					new BrButton(
						{
							size   : BrButton.Size.Small,
							variant: [BrButton.Variant.Tonal],
							events : { click: randomize },
						},
						['Randomize data']
					),
				],
				controls: [
					controlField('Curve', [
						new BrRadioButton({
							name   : 'line-demo-curve',
							value  : BrLineChart.Curve.Linear,
							checked: curve.value === BrLineChart.Curve.Linear,
							events : { change: () => curve.set(BrLineChart.Curve.Linear) },
						}, ['Linear']),
						new BrRadioButton({
							name   : 'line-demo-curve',
							value  : BrLineChart.Curve.Smooth,
							checked: curve.value === BrLineChart.Curve.Smooth,
							events : { change: () => curve.set(BrLineChart.Curve.Smooth) },
						}, ['Smooth']),
						new BrRadioButton({
							name   : 'line-demo-curve',
							value  : BrLineChart.Curve.Step,
							checked: curve.value === BrLineChart.Curve.Step,
							events : { change: () => curve.set(BrLineChart.Curve.Step) },
						}, ['Step']),
					]),
					controlField('Options', [
						new BrSwitch({ checked: area }, ['Area fill']),
						new BrSwitch({ checked: showPoints }, ['Show points']),
					]),
				],
			}),
			sectionBlock('Empty State', [
				new BrLineChart({
					labels   : [],
					series   : [],
					emptyText: 'No trend data recorded yet.',
				}),
			]),
		])
	},
}
