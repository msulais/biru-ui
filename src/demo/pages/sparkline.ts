import type { DemoPage } from '../types'
import type {
	BrSparklineCurve,
	BrSparklineVariant,
} from '../../components/sparkline/sparkline'
import { TrendingUp } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSparkline } from '../../components/sparkline/sparkline'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const SAMPLE = [14, 18, 16, 24, 21, 29, 34, 31, 42, 39, 48]
const LABELS = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11']

/** Demo page definition for `BrSparkline`. */
export const sparklinePage: DemoPage = {
	id         : 'sparkline',
	category   : 'Charts',
	title      : 'Sparkline',
	subtitle   : 'BrSparkline',
	icon       : TrendingUp,
	keywords   : ['chart', 'diagram', 'sparkline', 'inline', 'mini', 'trend', 'kpi', 'BrSparkline'],
	description: 'Compact inline SVG trend graphic (line, area, or bar) designed for '
		+ 'BrTable cells, BrCard KPI headers, and dense dashboards.',
	api: {
		importFrom   : './components/sparkline/sparkline',
		exports      : [
			'BrSparkline',
			'type BrSparklineCurve',
			'type BrSparklineDefaultOptions',
			'type BrSparklineOptions',
			'type BrSparklineSelection',
			'type BrSparklineVariant',
		],
		signatures   : ['new BrSparkline(options: BrSparklineOptions)'],
		extends      : "BrElement<'div'>",
		extendsPageId: 'element',
		domElement   : '<div class="br:sparkline">',
		stylesheet   : 'src/components/sparkline/sparkline.scss',
		rootClass    : 'br:sparkline',
	},
	example: {
		title: 'Inline sparkline in a KPI row',
		code : `import { BrSparkline } from 'biru-ui'

const spark = new BrSparkline({
	data   : [14, 18, 16, 24, 29, 34, 42, 48],
	variant: BrSparkline.Variant.Area,
	width  : 140,
	height : 36,
})`,
	},
	options: [
		{ name: 'data', type: 'OptionalStateData<readonly number[]>', description: 'Ordered numeric values to plot.' },
		{ name: 'labels', type: 'OptionalStateData<readonly string[]>', description: 'Optional labels displayed in hover tooltips.' },
		{ name: 'variant', type: 'OptionalStateData<BrSparklineVariant>', defaultValue: "'line'", description: 'Sparkline visual mode: line, area, or bar.' },
		{ name: 'curve', type: 'OptionalStateData<BrSparklineCurve>', defaultValue: "'smooth'", description: 'Line interpolation: smooth or linear.' },
		{ name: 'width / height', type: 'OptionalStateData<number>', defaultValue: '120 / 32', description: 'Inline SVG dimensions in CSS pixels.' },
		{ name: 'showEndPoint', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Highlights the latest data point on line/area sparklines.' },
		{ name: 'onSelect', type: '(selection: BrSparklineSelection) => void', description: 'Called when a point or bar is clicked.' },
	],
	constants: [
		{
			name   : 'BrSparkline.Variant',
			entries: [
				{ key: 'Line', value: '"line"' },
				{ key: 'Area', value: '"area"' },
				{ key: 'Bar', value: '"bar"' },
			],
		},
		{
			name   : 'BrSparkline.Curve',
			entries: [
				{ key: 'Linear', value: '"linear"' },
				{ key: 'Smooth', value: '"smooth"' },
			],
		},
	],
	accessibility: {
		summary: 'Compact inline SVG exposes role="img" with an aria-label and an unobtrusive hover tooltip.',
		aria   : [
			{ attr: 'role="img"', description: 'Applied to the sparkline SVG element.' },
		],
	},
	related: ['line-chart', 'bar-chart', 'table'],
	render : () => {
		const variant = new State<BrSparklineVariant>(BrSparkline.Variant.Area)
		const curve = new State<BrSparklineCurve>(BrSparkline.Curve.Smooth)
		const showEndPoint = new State(true)
		const statusText = new State('Hover or click points on the sparkline.')

		const spark = new BrSparkline({
			data    : SAMPLE,
			labels  : LABELS,
			variant,
			curve,
			showEndPoint,
			width   : 180,
			height  : 44,
			onSelect: (sel) => {
				statusText.set(`Selected: ${sel.label ?? `#${sel.index + 1}`} = ${sel.value}`)
			},
		})

		return el('div', { className: 'demo-stack' }, [
			playground({
				preview : [
					el('div', {
						style: { display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' },
					}, [
						el('strong', {}, ['Weekly Signups: 48']),
						spark,
					]),
				],
				status  : [el('span', {}, [statusText])],
				controls: [
					controlField('Variant', [
						new BrRadioButton({
							name   : 'spark-demo-variant',
							value  : BrSparkline.Variant.Line,
							checked: variant.value === BrSparkline.Variant.Line,
							events : { change: () => variant.set(BrSparkline.Variant.Line) },
						}, ['Line']),
						new BrRadioButton({
							name   : 'spark-demo-variant',
							value  : BrSparkline.Variant.Area,
							checked: variant.value === BrSparkline.Variant.Area,
							events : { change: () => variant.set(BrSparkline.Variant.Area) },
						}, ['Area']),
						new BrRadioButton({
							name   : 'spark-demo-variant',
							value  : BrSparkline.Variant.Bar,
							checked: variant.value === BrSparkline.Variant.Bar,
							events : { change: () => variant.set(BrSparkline.Variant.Bar) },
						}, ['Bar']),
					]),
					controlField('Curve', [
						new BrRadioButton({
							name   : 'spark-demo-curve',
							value  : BrSparkline.Curve.Smooth,
							checked: curve.value === BrSparkline.Curve.Smooth,
							events : { change: () => curve.set(BrSparkline.Curve.Smooth) },
						}, ['Smooth']),
						new BrRadioButton({
							name   : 'spark-demo-curve',
							value  : BrSparkline.Curve.Linear,
							checked: curve.value === BrSparkline.Curve.Linear,
							events : { change: () => curve.set(BrSparkline.Curve.Linear) },
						}, ['Linear']),
					]),
					controlField('Options', [
						new BrSwitch({ checked: showEndPoint }, ['Highlight end point']),
					]),
				],
			}),
		])
	},
}
