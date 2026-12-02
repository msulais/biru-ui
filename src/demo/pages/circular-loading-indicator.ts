import type { DemoPage } from '../types'
import type { BrCircularLoadingIndicatorSize } from '../../components/circular-loading-indicator'
import { Autorenew } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrCircularLoadingIndicator } from '../../components/circular-loading-indicator'
import { BrElement } from '../../components/element'
import { BrRadioButton } from '../../components/radio-button'
import { BrSlider } from '../../components/slider'
import { BrSwitch } from '../../components/switch'
import { controlField, el, playground } from '../helpers'

const SIZE_OPTIONS: { label: string, value: BrCircularLoadingIndicatorSize }[] = [
	{ label: 'Small', value: BrCircularLoadingIndicator.Size.Small },
	{ label: 'Medium', value: BrCircularLoadingIndicator.Size.Medium },
	{ label: 'Large', value: BrCircularLoadingIndicator.Size.Large },
]

/** Demo page definition for `BrCircularLoadingIndicator`. */
export const circularLoadingIndicatorPage: DemoPage = {
	id: 'circular-loading-indicator',
	category: 'Feedback',
	title: 'Circular Loading',
	subtitle: 'BrCircularLoadingIndicator',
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
		importFrom: './components/circular-loading-indicator',
		exports: [
			'BrCircularLoadingIndicator',
			'type BrCircularLoadingIndicatorOptions',
			'type BrCircularLoadingIndicatorSize',
			'type BrCircularLoadingIndicatorDefaultOptions',
		],
		signatures: ['new BrCircularLoadingIndicator(options?: BrCircularLoadingIndicatorOptions)'],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div role="progressbar"> + <svg>',
		rootClass: 'br:circular-loading-indicator',
		stylesheet: 'src/components/circular-loading-indicator.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrCircularLoadingIndicator } from './components/circular-loading-indicator'",
		'',
		'const progress = new State<number | undefined>(undefined)',
		'',
		'const spinner = new BrCircularLoadingIndicator({',
		'\tvalue: progress,',
		'\tsize: BrCircularLoadingIndicator.Size.Large,',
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
			type: 'OptionalStateData<BrCircularLoadingIndicatorSize>',
			defaultValue: "'medium'",
			description: "Visual size preset ('small', 'medium', or 'large').",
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
		{ name: 'size', signature: 'indicator.size', returns: 'BrCircularLoadingIndicatorSize', description: 'Resolved visual size preset.' },
	],
	constants: [
		{
			name: 'BrCircularLoadingIndicator.Classes & Attributes',
			entries: [
				{ key: 'Classes.CircularLoadingIndicator', value: "'br:circular-loading-indicator'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
				{ key: 'Attributes.Indeterminate', value: "'br:indeterminate'" },
			],
		},
		{
			name: 'BrCircularLoadingIndicator.Size',
			entries: [
				{ key: 'Small / Medium / Large', value: "'small' | 'medium' | 'large'" },
			],
		},
	],
	related: ['linear-loading-indicator', 'video', 'slider', 'default'],
	render: () => {
		const indeterminate = new State(true)
		const numericValue = new State(65)
		const size = new State<BrCircularLoadingIndicatorSize>(
			BrCircularLoadingIndicator.Size.Large
		)
		const effectiveValue = State.computed<number | undefined>(() => (
			indeterminate.value ? undefined : numericValue.value
		))

		const indicator = new BrCircularLoadingIndicator({
			value: effectiveValue,
			size,
			ariaValueText: State.computed(() => (
				indeterminate.value ? 'Loading' : `${Math.round(numericValue.value)}%`
			)),
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrCircularLoadingIndicator.Size.Large)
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
