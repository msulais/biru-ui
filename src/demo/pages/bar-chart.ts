import type { DemoPage } from '../types'
import type {
	BrBarChartOrientation,
	BrBarChartSeries,
} from '../../components/bar-chart/bar-chart'
import { Dashboard } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrBarChart } from '../../components/bar-chart/bar-chart'
import { BrButton } from '../../components/button/button'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']

const INITIAL_SERIES: BrBarChartSeries[] = [
	{ id: 'desktop', name: 'Desktop', data: [120, 148, 136, 172, 190, 214] },
	{ id: 'mobile', name: 'Mobile', data: [84, 96, 112, 128, 152, 178] },
	{ id: 'tablet', name: 'Tablet', data: [32, 28, 36, 40, 44, 48] },
]

/** Demo page definition for `BrBarChart`. */
export const barChartPage: DemoPage = {
	id         : 'bar-chart',
	category   : 'Charts',
	title      : 'Bar Chart',
	subtitle   : 'BrBarChart',
	icon       : Dashboard,
	keywords   : [
		'chart',
		'diagram',
		'bar',
		'column',
		'stacked',
		'horizontal',
		'grouped',
		'data visualization',
		'BrBarChart',
	],
	description: 'Reactive SVG bar chart supporting vertical and horizontal orientations, '
		+ 'grouped or stacked series, interactive legend toggling, hover tooltips, and selection.',
	api: {
		importFrom: './components/bar-chart/bar-chart',
		exports   : [
			'BrBarChart',
			'type BrBarChartDefaultOptions',
			'type BrBarChartOptions',
			'type BrBarChartOrientation',
			'type BrBarChartSelection',
			'type BrBarChartSeries',
		],
		signatures: ['new BrBarChart(options: BrBarChartOptions)'],
		extends   : 'BrElement<\'div\'>',
		extendsPageId: 'element',
		domElement: '<div class="br:bar-chart">',
		stylesheet: 'src/components/bar-chart/bar-chart.scss',
		rootClass : 'br:bar-chart',
	},
	example: {
		title: 'Grouped & stacked bar chart',
		code : `import { BrBarChart } from 'biru-ui'

const chart = new BrBarChart({
	title     : 'Monthly Active Users',
	categories: ['Jan', 'Feb', 'Mar', 'Apr'],
	series    : [
		{ name: 'Desktop', data: [120, 148, 136, 172] },
		{ name: 'Mobile', data: [84, 96, 112, 128] },
	],
	onSelect  : (sel) => console.log(sel.category, sel.seriesName, sel.value),
})`,
	},
	options: [
		{ name: 'categories', type: 'OptionalStateData<readonly string[]>', description: 'Category labels along the category axis.' },
		{ name: 'series', type: 'OptionalStateData<readonly BrBarChartSeries[]>', description: 'Array of named numeric series to plot.' },
		{ name: 'orientation', type: 'OptionalStateData<BrBarChartOrientation>', defaultValue: "'vertical'", description: 'Bar direction: vertical columns or horizontal bars.' },
		{ name: 'stacked', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Stacks series values within each category.' },
		{ name: 'showValues', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Renders numeric value labels above or beside bars.' },
		{ name: 'barRadius', type: 'OptionalStateData<number>', defaultValue: '4', description: 'Corner radius in pixels applied to bar rectangles.' },
		{ name: 'legend', type: 'OptionalStateData<ChartLegendPosition>', defaultValue: "'bottom'", description: 'Interactive legend placement (top, bottom, or none).' },
		{ name: 'onSelect', type: '(selection: BrBarChartSelection) => void', description: 'Called when a bar is clicked or activated via keyboard.' },
	],
	methods: [
		{ name: 'toggleSeries', signature: 'toggleSeries(id: string): void', description: 'Toggles visibility of a series by id.' },
	],
	constants: [
		{
			name   : 'BrBarChart.Orientation',
			entries: [
				{ key: 'Vertical', value: '"vertical"' },
				{ key: 'Horizontal', value: '"horizontal"' },
			],
		},
		{
			name   : 'BrBarChart.LegendPosition',
			entries: [
				{ key: 'Top', value: '"top"' },
				{ key: 'Bottom', value: '"bottom"' },
				{ key: 'None', value: '"none"' },
			],
		},
	],
	accessibility: {
		summary: 'SVG root uses role="img", interactive bars act as focusable buttons, and legend items announce visibility via aria-pressed.',
		aria   : [
			{ attr: 'role="img"', description: 'Applied to the chart SVG with an accessible aria-label.' },
			{ attr: 'aria-pressed', description: 'Tracks whether each legend series is currently visible.' },
		],
		keyboard: [
			{ keys: ['Enter', 'Space'], context: 'Focused bar', description: 'Triggers onSelect for the focused bar.' },
		],
	},
	related: ['line-chart', 'pie-chart', 'scatter-chart'],
	render : () => {
		const orientation = new State<BrBarChartOrientation>(BrBarChart.Orientation.Vertical)
		const stacked = new State(false)
		const showValues = new State(false)
		const series = new State<readonly BrBarChartSeries[]>(INITIAL_SERIES)
		const statusText = new State('Click any bar to trigger onSelect.')

		const randomize = (): void => {
			series.set(INITIAL_SERIES.map((s) => ({
				...s,
				data: s.data.map(() => Math.round(25 + Math.random() * 200)),
			})))
		}

		const chart = new BrBarChart({
			title     : 'Traffic by Platform',
			subtitle  : 'Click legend items to toggle series, or click a bar to inspect.',
			categories: MONTHS,
			series,
			orientation,
			stacked,
			showValues,
			valueAxis : { label: 'Sessions (k)' },
			onSelect  : (sel) => {
				statusText.set(`Selected: ${sel.category} · ${sel.seriesName} = ${sel.value}`)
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
					controlField('Orientation', [
						new BrRadioButton({
							name   : 'bar-demo-orientation',
							value  : BrBarChart.Orientation.Vertical,
							checked: orientation.value === BrBarChart.Orientation.Vertical,
							events : { change: () => orientation.set(BrBarChart.Orientation.Vertical) },
						}, ['Vertical']),
						new BrRadioButton({
							name   : 'bar-demo-orientation',
							value  : BrBarChart.Orientation.Horizontal,
							checked: orientation.value === BrBarChart.Orientation.Horizontal,
							events : { change: () => orientation.set(BrBarChart.Orientation.Horizontal) },
						}, ['Horizontal']),
					]),
					controlField('Options', [
						new BrSwitch({ checked: stacked }, ['Stacked']),
						new BrSwitch({ checked: showValues }, ['Show values']),
					]),
				],
			}),
			sectionBlock('Empty State', [
				new BrBarChart({
					categories: [],
					series    : [],
					emptyText : 'No platform metrics for the selected range.',
				}),
			]),
		])
	},
}
