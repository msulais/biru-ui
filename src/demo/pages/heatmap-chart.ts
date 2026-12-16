import type { DemoPage } from '../types'
import { Cards } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrHeatmapChart } from '../../components/heatmap-chart/heatmap-chart'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SLOTS = ['Morning', 'Midday', 'Afternoon', 'Evening']
const ACTIVITY: readonly (readonly number[])[] = [
	[18, 42, 64, 58, 49, 22, 14],
	[52, 78, 92, 86, 74, 38, 26],
	[44, 68, 84, 79, 66, 48, 34],
	[28, 36, 46, 52, 61, 72, 54],
]

/** Demo page definition for `BrHeatmapChart`. */
export const heatmapChartPage: DemoPage = {
	id         : 'heatmap-chart',
	category   : 'Charts',
	title      : 'Heatmap Chart',
	subtitle   : 'BrHeatmapChart',
	icon       : Cards,
	keywords   : ['chart', 'diagram', 'heatmap', 'matrix', 'grid', 'density', 'BrHeatmapChart'],
	description: 'Reactive SVG 2D heatmap matrix with continuous color scaling, '
		+ 'optional cell value labels, legend color scale bar, hover tooltips, and cell selection.',
	api: {
		importFrom   : './components/heatmap-chart/heatmap-chart',
		exports      : [
			'BrHeatmapChart',
			'type BrHeatmapChartDefaultOptions',
			'type BrHeatmapChartOptions',
			'type BrHeatmapChartSelection',
		],
		signatures   : ['new BrHeatmapChart(options: BrHeatmapChartOptions)'],
		extends      : "BrElement<'div'>",
		extendsPageId: 'element',
		domElement   : '<div class="br:heatmap-chart">',
		stylesheet   : 'src/components/heatmap-chart/heatmap-chart.scss',
		rootClass    : 'br:heatmap-chart',
	},
	example: {
		title: 'Weekly activity heatmap',
		code : `import { BrHeatmapChart } from 'biru-ui'

const heatmap = new BrHeatmapChart({
	title     : 'Weekly Activity',
	xLabels   : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
	yLabels   : ['Morning', 'Afternoon', 'Evening'],
	showValues: true,
	data      : [
		[18, 42, 64, 58, 49],
		[52, 78, 92, 86, 74],
		[28, 36, 46, 52, 61],
	],
})`,
	},
	options: [
		{ name: 'xLabels / yLabels', type: 'OptionalStateData<readonly string[]>', description: 'Column and row labels for the 2D matrix.' },
		{ name: 'data', type: 'OptionalStateData<readonly (readonly (number | null)[])[]>', description: '2D numeric matrix indexed as data[yIndex][xIndex].' },
		{ name: 'color', type: 'OptionalStateData<string>', defaultValue: 'accent token', description: 'Base color scaled by opacity when minColor/maxColor are omitted.' },
		{ name: 'minColor / maxColor', type: 'OptionalStateData<string>', description: 'Optional low-to-high RGB/hex color gradient endpoints.' },
		{ name: 'showValues', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Renders formatted numeric values inside each cell.' },
		{ name: 'showScale', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Renders the min-to-max color scale bar beneath the grid.' },
		{ name: 'onSelect', type: '(selection: BrHeatmapChartSelection) => void', description: 'Called when a cell is clicked or activated via keyboard.' },
	],
	accessibility: {
		summary: 'SVG root uses role="img" and each populated cell is a focusable button exposing its row, column, and value via aria-label.',
		aria   : [
			{ attr: 'role="img"', description: 'Applied to the chart SVG with an accessible aria-label.' },
			{ attr: 'aria-label', description: 'Announces row label, column label, and formatted value per cell.' },
		],
		keyboard: [
			{ keys: ['Enter', 'Space'], context: 'Focused cell', description: 'Triggers onSelect for the focused cell.' },
		],
	},
	related: ['bar-chart', 'scatter-chart', 'table'],
	render : () => {
		const showValues = new State(true)
		const showScale = new State(true)
		const statusText = new State('Click any cell to trigger onSelect.')

		const heatmap = new BrHeatmapChart({
			title   : 'Weekly Traffic Density',
			subtitle: 'Hover or click cells to inspect traffic intensity by time slot.',
			xLabels : DAYS,
			yLabels : SLOTS,
			data    : ACTIVITY,
			showValues,
			showScale,
			onSelect: (sel) => {
				statusText.set(`Selected: ${sel.yLabel} · ${sel.xLabel} = ${sel.value}`)
			},
		})

		return el('div', { className: 'demo-stack' }, [
			playground({
				preview : [heatmap],
				status  : [el('span', {}, [statusText])],
				controls: [
					controlField('Display', [
						new BrSwitch({ checked: showValues }, ['Show cell values']),
						new BrSwitch({ checked: showScale }, ['Show color scale']),
					]),
				],
			}),
			sectionBlock('Empty State', [
				new BrHeatmapChart({
					xLabels  : [],
					yLabels  : [],
					data     : [],
					emptyText: 'No matrix values recorded.',
				}),
			]),
		])
	},
}
