import type { DemoPage } from '../types'
import type { BrPieChartSlice } from '../../components/pie-chart/pie-chart'
import { Category } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrPieChart } from '../../components/pie-chart/pie-chart'
import { BrSlider } from '../../components/slider/slider'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const SLICES: BrPieChartSlice[] = [
	{ id: 'organic', label: 'Organic Search', value: 420 },
	{ id: 'direct', label: 'Direct', value: 260 },
	{ id: 'referral', label: 'Referral', value: 185 },
	{ id: 'social', label: 'Social', value: 135 },
]

/** Demo page definition for `BrPieChart`. */
export const pieChartPage: DemoPage = {
	id         : 'pie-chart',
	category   : 'Charts',
	title      : 'Pie & Donut Chart',
	subtitle   : 'BrPieChart',
	icon       : Category,
	keywords   : [
		'chart',
		'diagram',
		'pie',
		'donut',
		'doughnut',
		'proportion',
		'percentage',
		'BrPieChart',
	],
	description: 'Reactive SVG pie and donut chart with configurable innerRadius, '
		+ 'center summary text, dynamic percentage recalculation on legend toggle, and selection.',
	api: {
		importFrom: './components/pie-chart/pie-chart',
		exports   : [
			'BrPieChart',
			'type BrPieChartDefaultOptions',
			'type BrPieChartOptions',
			'type BrPieChartSelection',
			'type BrPieChartSlice',
		],
		signatures: ['new BrPieChart(options: BrPieChartOptions)'],
		extends   : 'BrElement<\'div\'>',
		extendsPageId: 'element',
		domElement: '<div class="br:pie-chart">',
		stylesheet: 'src/components/pie-chart/pie-chart.scss',
		rootClass : 'br:pie-chart',
	},
	example: {
		title: 'Donut chart with center total',
		code : `import { BrPieChart } from 'biru-ui'

const chart = new BrPieChart({
	title      : 'Acquisition Channels',
	innerRadius: 0.6,
	centerLabel: 'Total Visits',
	showLabels : true,
	data       : [
		{ label: 'Organic', value: 420 },
		{ label: 'Direct', value: 260 },
		{ label: 'Referral', value: 185 },
		{ label: 'Social', value: 135 },
	],
})`,
	},
	options: [
		{ name: 'data', type: 'OptionalStateData<readonly BrPieChartSlice[]>', description: 'Slice items with label, positive numeric value, and optional color.' },
		{ name: 'innerRadius', type: 'OptionalStateData<number>', defaultValue: '0', description: 'Inner cutout ratio in [0, 0.88]. Values > 0 render a donut chart.' },
		{ name: 'padAngle', type: 'OptionalStateData<number>', defaultValue: '0.8', description: 'Angular gap in degrees between adjacent slices.' },
		{ name: 'showLabels', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Draws percentage labels on slices >= 6%.' },
		{ name: 'centerLabel', type: 'OptionalStateData<string>', description: 'Secondary label displayed inside a donut hole.' },
		{ name: 'centerValue', type: 'OptionalStateData<string>', description: 'Primary metric displayed inside a donut hole (defaults to total).' },
		{ name: 'onSelect', type: '(selection: BrPieChartSelection) => void', description: 'Called when a slice is clicked or activated via keyboard.' },
	],
	methods: [
		{ name: 'toggleSlice', signature: 'toggleSlice(id: string): void', description: 'Toggles visibility of a slice and recalculates percentages.' },
	],
	constants: [
		{
			name   : 'BrPieChart.LegendPosition',
			entries: [
				{ key: 'Top', value: '"top"' },
				{ key: 'Bottom', value: '"bottom"' },
				{ key: 'None', value: '"none"' },
			],
		},
	],
	accessibility: {
		summary: 'SVG root uses role="img", slices expose their label, value, and percentage via aria-label, and legend buttons recalculate remaining shares.',
		aria   : [
			{ attr: 'role="img"', description: 'Applied to the chart SVG with an accessible aria-label.' },
			{ attr: 'aria-pressed', description: 'Tracks slice visibility on each legend button.' },
		],
		keyboard: [
			{ keys: ['Enter', 'Space'], context: 'Focused slice', description: 'Triggers onSelect for the focused slice.' },
		],
	},
	related: ['bar-chart', 'line-chart', 'scatter-chart'],
	render : () => {
		const innerRadius = new State(0.58)
		const showLabels = new State(true)
		const statusText = new State('Click any slice to trigger onSelect.')

		const chart = new BrPieChart({
			title      : 'Acquisition Channels',
			subtitle   : 'Adjust innerRadius to morph between Pie and Donut.',
			data       : SLICES,
			innerRadius,
			showLabels,
			centerLabel: 'Visits',
			onSelect   : (sel) => {
				statusText.set(`Selected: ${sel.label} = ${sel.value} (${sel.percentage}%)`)
			},
		})

		return el('div', { className: 'demo-stack' }, [
			playground({
				preview : [chart],
				status  : [el('span', {}, [statusText])],
				controls: [
					controlField('Inner Radius (Donut)', [
						new BrSlider({
							min  : 0,
							max  : 0.78,
							step : 0.02,
							value: innerRadius,
						}),
					]),
					controlField('Labels', [
						new BrSwitch({ checked: showLabels }, ['Show % labels']),
					]),
				],
			}),
			sectionBlock('Empty State', [
				new BrPieChart({
					data     : [],
					emptyText: 'No slices to display.',
				}),
			]),
		])
	},
}
