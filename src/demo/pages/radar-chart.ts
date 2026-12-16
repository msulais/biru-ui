import type { DemoPage } from '../types'
import type {
	BrRadarChartGridShape,
	BrRadarChartSeries,
} from '../../components/radar-chart/radar-chart'
import { Api } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrRadarChart } from '../../components/radar-chart/radar-chart'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const AXES = ['Speed', 'Reliability', 'Accessibility', 'DX', 'Bundle Size', 'Theming']

const SERIES: BrRadarChartSeries[] = [
	{ id: 'biru', name: 'Biru UI', data: [95, 92, 94, 90, 98, 96] },
	{ id: 'baseline', name: 'Baseline', data: [72, 80, 76, 84, 62, 74] },
]

/** Demo page definition for `BrRadarChart`. */
export const radarChartPage: DemoPage = {
	id         : 'radar-chart',
	category   : 'Charts',
	title      : 'Radar Chart',
	subtitle   : 'BrRadarChart',
	icon       : Api,
	keywords   : ['chart', 'diagram', 'radar', 'spider', 'web', 'polar', 'BrRadarChart'],
	description: 'Reactive SVG radar (spider/web) chart comparing multiple series across '
		+ 'radial axes with polygon or circle grids, interactive legend, and vertex selection.',
	api: {
		importFrom   : './components/radar-chart/radar-chart',
		exports      : [
			'BrRadarChart',
			'type BrRadarChartDefaultOptions',
			'type BrRadarChartGridShape',
			'type BrRadarChartOptions',
			'type BrRadarChartSelection',
			'type BrRadarChartSeries',
		],
		signatures   : ['new BrRadarChart(options: BrRadarChartOptions)'],
		extends      : "BrElement<'div'>",
		extendsPageId: 'element',
		domElement   : '<div class="br:radar-chart">',
		stylesheet   : 'src/components/radar-chart/radar-chart.scss',
		rootClass    : 'br:radar-chart',
	},
	example: {
		title: 'Multi-axis radar comparison',
		code : `import { BrRadarChart } from 'biru-ui'

const chart = new BrRadarChart({
	title : 'Library Scorecard',
	axes  : ['Speed', 'Reliability', 'Accessibility', 'DX', 'Bundle Size'],
	max   : 100,
	series: [
		{ name: 'Biru UI', data: [95, 92, 94, 90, 98] },
		{ name: 'Baseline', data: [72, 80, 76, 84, 62] },
	],
})`,
	},
	options: [
		{ name: 'axes', type: 'OptionalStateData<readonly string[]>', description: 'Three or more axis labels arranged radially.' },
		{ name: 'series', type: 'OptionalStateData<readonly BrRadarChartSeries[]>', description: 'Named numeric series aligned with axes.' },
		{ name: 'max', type: 'OptionalStateData<number>', description: 'Explicit radial maximum (auto-computed when omitted).' },
		{ name: 'levels', type: 'OptionalStateData<number>', defaultValue: '4', description: 'Number of concentric grid rings.' },
		{ name: 'gridShape', type: 'OptionalStateData<BrRadarChartGridShape>', defaultValue: "'polygon'", description: 'Concentric grid shape: polygon or circle.' },
		{ name: 'showPoints', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Renders interactive circular markers at each vertex.' },
		{ name: 'onSelect', type: '(selection: BrRadarChartSelection) => void', description: 'Called when a vertex is clicked or activated via keyboard.' },
	],
	methods: [
		{ name: 'toggleSeries', signature: 'toggleSeries(id: string): void', description: 'Toggles visibility of a series by id.' },
	],
	constants: [
		{
			name   : 'BrRadarChart.GridShape',
			entries: [
				{ key: 'Polygon', value: '"polygon"' },
				{ key: 'Circle', value: '"circle"' },
			],
		},
	],
	accessibility: {
		summary: 'SVG root uses role="img", vertices act as focusable buttons with axis/series aria-labels, and legend buttons announce visibility via aria-pressed.',
		aria   : [
			{ attr: 'role="img"', description: 'Applied to the chart SVG with an accessible aria-label.' },
			{ attr: 'aria-pressed', description: 'Tracks series visibility on each legend item.' },
		],
		keyboard: [
			{ keys: ['Enter', 'Space'], context: 'Focused vertex', description: 'Triggers onSelect for the focused vertex.' },
		],
	},
	related: ['bar-chart', 'line-chart', 'pie-chart'],
	render : () => {
		const gridShape = new State<BrRadarChartGridShape>(BrRadarChart.GridShape.Polygon)
		const showPoints = new State(true)
		const statusText = new State('Click any vertex to trigger onSelect.')

		const chart = new BrRadarChart({
			title   : 'Framework Scorecard',
			subtitle: 'Hover vertices to compare all visible series on that axis.',
			axes    : AXES,
			max     : 100,
			series  : SERIES,
			gridShape,
			showPoints,
			onSelect: (sel) => {
				statusText.set(`Selected: ${sel.axis} · ${sel.seriesName} = ${sel.value}`)
			},
		})

		return el('div', { className: 'demo-stack' }, [
			playground({
				preview : [chart],
				status  : [el('span', {}, [statusText])],
				controls: [
					controlField('Grid Shape', [
						new BrRadioButton({
							name   : 'radar-demo-grid',
							value  : BrRadarChart.GridShape.Polygon,
							checked: gridShape.value === BrRadarChart.GridShape.Polygon,
							events : { change: () => gridShape.set(BrRadarChart.GridShape.Polygon) },
						}, ['Polygon']),
						new BrRadioButton({
							name   : 'radar-demo-grid',
							value  : BrRadarChart.GridShape.Circle,
							checked: gridShape.value === BrRadarChart.GridShape.Circle,
							events : { change: () => gridShape.set(BrRadarChart.GridShape.Circle) },
						}, ['Circle']),
					]),
					controlField('Markers', [
						new BrSwitch({ checked: showPoints }, ['Show vertices']),
					]),
				],
			}),
			sectionBlock('Empty State', [
				new BrRadarChart({
					axes     : [],
					series   : [],
					emptyText: 'Provide at least 3 axes to render a radar chart.',
				}),
			]),
		])
	},
}
