import type { DemoPage } from '../types'
import type { BrGaugeChartVariant } from '../../components/gauge-chart/gauge-chart'
import { Speed } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrGaugeChart } from '../../components/gauge-chart/gauge-chart'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSlider } from '../../components/slider/slider'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const THRESHOLDS = [
	{ value: 0, color: '#ef4444' },
	{ value: 50, color: '#f59e0b' },
	{ value: 75, color: '#10b981' },
]

/** Demo page definition for `BrGaugeChart`. */
export const gaugeChartPage: DemoPage = {
	id         : 'gauge-chart',
	category   : 'Charts',
	title      : 'Gauge Chart',
	subtitle   : 'BrGaugeChart',
	icon       : Speed,
	keywords   : ['chart', 'diagram', 'gauge', 'meter', 'kpi', 'radial', 'semi', 'BrGaugeChart'],
	description: 'Reactive SVG KPI gauge supporting semi-circle and radial arcs, '
		+ 'color thresholds, target tick marker, range bounds, and hover tooltips.',
	api: {
		importFrom   : './components/gauge-chart/gauge-chart',
		exports      : [
			'BrGaugeChart',
			'type BrGaugeChartDefaultOptions',
			'type BrGaugeChartOptions',
			'type BrGaugeChartThreshold',
			'type BrGaugeChartVariant',
		],
		signatures   : ['new BrGaugeChart(options: BrGaugeChartOptions)'],
		extends      : "BrElement<'div'>",
		extendsPageId: 'element',
		domElement   : '<div class="br:gauge-chart">',
		stylesheet   : 'src/components/gauge-chart/gauge-chart.scss',
		rootClass    : 'br:gauge-chart',
	},
	example: {
		title: 'KPI gauge with thresholds & target',
		code : `import { BrGaugeChart } from 'biru-ui'

const gauge = new BrGaugeChart({
	title     : 'System Health',
	label     : 'Uptime Score',
	value     : 82,
	target    : 90,
	thresholds: [
		{ value: 0, color: '#ef4444' },
		{ value: 50, color: '#f59e0b' },
		{ value: 75, color: '#10b981' },
	],
	format    : (v) => \`\${v}%\`,
})`,
	},
	options: [
		{ name: 'value', type: 'OptionalStateData<number>', description: 'Current numeric value clamped to [min, max].' },
		{ name: 'min / max', type: 'OptionalStateData<number>', defaultValue: '0 / 100', description: 'Lower and upper numeric bounds.' },
		{ name: 'target', type: 'OptionalStateData<number>', description: 'Optional target marker tick rendered across the track.' },
		{ name: 'variant', type: 'OptionalStateData<BrGaugeChartVariant>', defaultValue: "'semi'", description: 'Arc geometry: semi (180°) or radial (270°).' },
		{ name: 'thresholds', type: 'OptionalStateData<readonly BrGaugeChartThreshold[]>', description: 'Value-to-color breakpoints for status coloring.' },
		{ name: 'thickness', type: 'OptionalStateData<number>', defaultValue: '16', description: 'Arc stroke thickness in pixels.' },
		{ name: 'showRange', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Displays min and max labels at arc endpoints.' },
	],
	constants: [
		{
			name   : 'BrGaugeChart.Variant',
			entries: [
				{ key: 'Semi', value: '"semi"' },
				{ key: 'Radial', value: '"radial"' },
			],
		},
	],
	accessibility: {
		summary: 'SVG exposes role="img" along with aria-valuemin, aria-valuemax, aria-valuenow, and a descriptive aria-label.',
		aria   : [
			{ attr: 'aria-valuemin / aria-valuemax / aria-valuenow', description: 'Reflects the current gauge range and value.' },
		],
	},
	related: ['pie-chart', 'circular-progress-indicator', 'sparkline'],
	render : () => {
		const value = new State(78)
		const variant = new State<BrGaugeChartVariant>(BrGaugeChart.Variant.Semi)
		const showRange = new State(true)

		const gauge = new BrGaugeChart({
			title     : 'Service Health',
			label     : 'Performance Score',
			value,
			min       : 0,
			max       : 100,
			target    : 85,
			variant,
			showRange,
			thresholds: THRESHOLDS,
			format    : (v) => `${Math.round(v)}%`,
		})

		return el('div', { className: 'demo-stack' }, [
			playground({
				preview : [gauge],
				controls: [
					controlField('Value', [
						new BrSlider({ min: 0, max: 100, step: 1, value }),
					]),
					controlField('Variant', [
						new BrRadioButton({
							name   : 'gauge-demo-variant',
							value  : BrGaugeChart.Variant.Semi,
							checked: variant.value === BrGaugeChart.Variant.Semi,
							events : { change: () => variant.set(BrGaugeChart.Variant.Semi) },
						}, ['Semi (180°)']),
						new BrRadioButton({
							name   : 'gauge-demo-variant',
							value  : BrGaugeChart.Variant.Radial,
							checked: variant.value === BrGaugeChart.Variant.Radial,
							events : { change: () => variant.set(BrGaugeChart.Variant.Radial) },
						}, ['Radial (270°)']),
					]),
					controlField('Options', [
						new BrSwitch({ checked: showRange }, ['Show min/max labels']),
					]),
				],
			}),
		])
	},
}
