import type { DemoPage } from '../types'
import type { BrCircularProgressIndicatorSize } from '../../components/circular-progress-indicator/circular-progress-indicator'
import { Autorenew } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrCircularProgressIndicator } from '../../components/circular-progress-indicator/circular-progress-indicator'
import { BrElement } from '../../components/element/element'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSlider } from '../../components/slider/slider'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const SIZE_OPTIONS: { label: string, value: BrCircularProgressIndicatorSize }[] = [
	{ label: 'Small', value: BrCircularProgressIndicator.Size.Small },
	{ label: 'Medium', value: BrCircularProgressIndicator.Size.Medium },
	{ label: 'Large', value: BrCircularProgressIndicator.Size.Large },
]

/** Demo page definition for `BrCircularProgressIndicator`. */
export const circularProgressIndicatorPage: DemoPage = {
	id: 'circular-progress-indicator',
	category: 'Feedback',
	title: 'Circular Progress',
	subtitle: 'BrCircularProgressIndicator',
	icon: Autorenew,
	keywords: [
		'loading',
		'spinner',
		'circular',
		'progress',
		'progressbar',
		'indeterminate',
		'determinate',
	],
	description: 'SVG-based circular progressbar supporting indeterminate spinning, '
		+ 'determinate progress arcs, and small/medium/large size presets.',
	api: {
		importFrom: './components/circular-progress-indicator/circular-progress-indicator',
		exports: [
			'BrCircularProgressIndicator',
			'type BrCircularProgressIndicatorOptions',
			'type BrCircularProgressIndicatorSize',
			'type BrCircularProgressIndicatorDefaultOptions',
		],
		signatures: ['new BrCircularProgressIndicator(options?: BrCircularProgressIndicatorOptions)'],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div role="progressbar"> + <svg>',
		rootClass: 'br:circular-progress-indicator',
		stylesheet: 'src/components/circular-progress-indicator/circular-progress-indicator.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrCircularProgressIndicator } from './components/circular-progress-indicator/circular-progress-indicator'",
		'',
		'const progress = new State<number | undefined>(undefined)',
		'',
		'const spinner = new BrCircularProgressIndicator({',
		'\tvalue: progress,',
		'\tsize: BrCircularProgressIndicator.Size.Large,',
		"\tariaLabel: 'Uploading file',",
		'})',
		'',
		'document.body.append(spinner.element())',
		'// Switch to determinate:',
		'progress.set(65)',
	].join('\n'),
	guides: [
		{
			title: 'Indeterminate vs Determinate Modes',
			paragraphs: [
				'Omit `value` (or pass `undefined`) to render a continuous indeterminate '
					+ 'spinner (`br:indeterminate`). Providing any finite number switches to a '
					+ 'determinate SVG arc clamped to `[min, max]` with `aria-valuemin`, '
					+ '`aria-valuemax`, and `aria-valuenow`.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<number>',
			defaultValue: 'undefined',
			description: 'Current numeric progress; undefined enters indeterminate spinning mode.',
		},
		{
			name: 'min / max',
			type: 'OptionalStateData<number>',
			defaultValue: '0 / 100',
			description: 'Lower and upper numeric bounds in determinate mode.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrCircularProgressIndicatorSize>',
			defaultValue: "'medium'",
			description: "Visual size preset ('small', 'medium', or 'large').",
		},
		{
			name: 'hideTrack',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Hides the background track circle (sets br:hide-track).',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy / ariaValueText',
			type: 'OptionalStateData<string>',
			defaultValue: "'Loading'",
			description: 'Accessibility attributes applied on the role="progressbar" root.',
		},
	],
	methods: [
		{ name: 'value', signature: 'indicator.value', returns: 'number | undefined', description: 'Clamped numeric value or undefined when indeterminate.' },
		{ name: 'progress', signature: 'indicator.progress', returns: 'number', description: 'Normalized progress in [0, 1].' },
		{ name: 'isIndeterminate', signature: 'indicator.isIndeterminate', returns: 'boolean', description: 'Whether indeterminate mode is active.' },
		{ name: 'size', signature: 'indicator.size', returns: 'BrCircularProgressIndicatorSize', description: 'Resolved visual size preset.' },
	],
	constants: [
		{
			name: 'BrCircularProgressIndicator.Classes & Attributes',
			entries: [
				{ key: 'Classes.CircularProgressIndicator', value: "'br:circular-progress-indicator'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
				{ key: 'Attributes.Indeterminate', value: "'br:indeterminate'" },
				{ key: 'Attributes.HideTrack', value: "'br:hide-track'" },
			],
		},
		{
			name: 'BrCircularProgressIndicator.Size',
			entries: [
				{ key: 'Small / Medium / Large', value: "'small' | 'medium' | 'large'" },
			],
		},
	],
	related: ['linear-progress-indicator', 'video', 'slider', 'default'],
	render: () => {
		const indeterminate = new State(true)
		const numericValue = new State(65)
		const hideTrack = new State(false)
		const size = new State<BrCircularProgressIndicatorSize>(
			BrCircularProgressIndicator.Size.Large
		)
		const effectiveValue = State.computed<number | undefined>(() => (
			indeterminate.value ? undefined : numericValue.value
		))

		const indicator = new BrCircularProgressIndicator({
			value: effectiveValue,
			size,
			hideTrack,
			ariaValueText: State.computed(() => (
				indeterminate.value ? 'Loading' : `${Math.round(numericValue.value)}%`
			)),
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrCircularProgressIndicator.Size.Large)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-circular-size',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [indicator],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`mode=${indeterminate.value ? 'indeterminate' : 'determinate'}`
							+ ` • value=${indeterminate.value ? 'undefined' : numericValue.value}`
							+ ` • size=${size.value}`
						)),
					]),
				],
				controls: [
					controlField('Mode', [
						new BrSwitch({
							name: 'demo-circular-indeterminate',
							checked: indeterminate,
						}, ['Indeterminate']),
						new BrSwitch({
							name: 'demo-circular-hide-track',
							checked: hideTrack,
						}, ['Hide track']),
					]),
					controlField('Value (determinate)', [
						new BrSlider({
							min: 0,
							max: 100,
							step: 5,
							value: numericValue,
							disabled: indeterminate,
							ariaLabel: 'Progress value',
						}),
					]),
					controlField('Size', sizeRadios),
				],
			}),
		])
	},
}
