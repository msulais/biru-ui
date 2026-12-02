import type { DemoPage } from '../types'
import type { BrLinearLoadingIndicatorSize } from '../../components/linear-loading-indicator'
import { Stream } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrElement } from '../../components/element'
import { BrLinearLoadingIndicator } from '../../components/linear-loading-indicator'
import { BrRadioButton } from '../../components/radio-button'
import { BrSlider } from '../../components/slider'
import { BrSwitch } from '../../components/switch'
import { controlField, el, playground } from '../helpers'

const SIZE_OPTIONS: { label: string, value: BrLinearLoadingIndicatorSize }[] = [
	{ label: 'Small', value: BrLinearLoadingIndicator.Size.Small },
	{ label: 'Medium', value: BrLinearLoadingIndicator.Size.Medium },
	{ label: 'Large', value: BrLinearLoadingIndicator.Size.Large },
]

/** Demo page definition for `BrLinearLoadingIndicator`. */
export const linearLoadingIndicatorPage: DemoPage = {
	id: 'linear-loading-indicator',
	category: 'Feedback',
	title: 'Linear Loading',
	subtitle: 'BrLinearLoadingIndicator',
	icon: Stream,
	keywords: [
		'linear',
		'loading',
		'progress',
		'progressbar',
		'buffer',
		'indeterminate',
		'determinate',
	],
	description: 'Horizontal progressbar supporting indeterminate sliding animation, '
		+ 'determinate progress, optional secondary buffer bar, and size presets.',
	api: {
		importFrom: './components/linear-loading-indicator',
		exports: [
			'BrLinearLoadingIndicator',
			'type BrLinearLoadingIndicatorOptions',
			'type BrLinearLoadingIndicatorSize',
			'type BrLinearLoadingIndicatorDefaultOptions',
		],
		signatures: ['new BrLinearLoadingIndicator(options?: BrLinearLoadingIndicatorOptions)'],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div role="progressbar">',
		rootClass: 'br:linear-loading-indicator',
		stylesheet: 'src/components/linear-loading-indicator.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrLinearLoadingIndicator } from './components/linear-loading-indicator'",
		'',
		'const progress = new State<number | undefined>(40)',
		'const buffer = new State(75)',
		'',
		'const bar = new BrLinearLoadingIndicator({',
		'\tvalue: progress,',
		'\tbuffer,',
		'\tsize: BrLinearLoadingIndicator.Size.Medium,',
		"\tariaLabel: 'Download progress',",
		'})',
		'',
		'document.body.append(bar.element())',
	].join('\n'),
	guides: [
		{
			title: 'Primary Progress & Secondary Buffer',
			paragraphs: [
				'`BrLinearLoadingIndicator` renders two internal bars: an optional secondary '
					+ '`buffer` track (`--br-linear-loading-buffer`) behind the primary progress '
					+ 'bar (`--br-linear-loading-progress`). Setting `value` to `undefined` '
					+ 'switches the primary bar to an indeterminate sweep while keeping `buffer` visible.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<number>',
			defaultValue: 'undefined',
			description: 'Current numeric progress; undefined enters indeterminate mode.',
		},
		{
			name: 'buffer',
			type: 'OptionalStateData<number>',
			description: 'Optional secondary buffer value clamped to [min, max].',
		},
		{
			name: 'min / max',
			type: 'OptionalStateData<number>',
			defaultValue: '0 / 100',
			description: 'Lower and upper numeric bounds.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrLinearLoadingIndicatorSize>',
			defaultValue: "'medium'",
			description: "Height preset ('small', 'medium', or 'large').",
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy / ariaValueText',
			type: 'OptionalStateData<string>',
			defaultValue: "'Loading'",
			description: 'Accessibility attributes applied on the role="progressbar" root.',
		},
	],
	methods: [
		{ name: 'value / buffer', signature: 'indicator.value', returns: 'number | undefined', description: 'Clamped primary and secondary buffer values.' },
		{ name: 'progress / bufferProgress', signature: 'indicator.progress', returns: 'number', description: 'Normalized progress ratios in [0, 1].' },
		{ name: 'isIndeterminate', signature: 'indicator.isIndeterminate', returns: 'boolean', description: 'Whether indeterminate mode is active.' },
		{ name: 'size', signature: 'indicator.size', returns: 'BrLinearLoadingIndicatorSize', description: 'Resolved visual height preset.' },
	],
	constants: [
		{
			name: 'BrLinearLoadingIndicator.Classes & Attributes',
			entries: [
				{ key: 'Classes.LinearLoadingIndicator', value: "'br:linear-loading-indicator'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
				{ key: 'Attributes.Indeterminate', value: "'br:indeterminate'" },
			],
		},
		{
			name: 'BrLinearLoadingIndicator.Size',
			entries: [
				{ key: 'Small / Medium / Large', value: "'small' | 'medium' | 'large'" },
			],
		},
	],
	related: ['circular-loading-indicator', 'video', 'slider', 'default'],
	render: () => {
		const indeterminate = new State(false)
		const numericValue = new State(45)
		const bufferValue = new State(75)
		const size = new State<BrLinearLoadingIndicatorSize>(
			BrLinearLoadingIndicator.Size.Medium
		)
		const effectiveValue = State.computed<number | undefined>(() => (
			indeterminate.value ? undefined : numericValue.value
		))

		const indicator = new BrLinearLoadingIndicator({
			value: effectiveValue,
			buffer: bufferValue,
			size,
			style: {
				'max-width': '24rem',
			},
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrLinearLoadingIndicator.Size.Medium)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-linear-size',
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
							+ ` • buffer=${bufferValue.value}`
							+ ` • size=${size.value}`
						)),
					]),
				],
				controls: [
					controlField('Mode', [
						new BrSwitch({
							name: 'demo-linear-indeterminate',
							checked: indeterminate,
						}, ['Indeterminate']),
					]),
					controlField('Progress Value', [
						new BrSlider({
							min: 0,
							max: 100,
							step: 5,
							value: numericValue,
							disabled: indeterminate,
							ariaLabel: 'Linear progress value',
						}),
					]),
					controlField('Buffer Value', [
						new BrSlider({
							min: 0,
							max: 100,
							step: 5,
							value: bufferValue,
							ariaLabel: 'Linear buffer value',
						}),
					]),
					controlField('Size', sizeRadios),
				],
			}),
		])
	},
}
