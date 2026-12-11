import type { DemoPage } from '../types'
import type { BrLinearProgressIndicatorSize } from '../../components/linear-progress-indicator/linear-progress-indicator'
import { Stream } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrElement } from '../../components/element/element'
import { BrLinearProgressIndicator } from '../../components/linear-progress-indicator/linear-progress-indicator'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSlider } from '../../components/slider/slider'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const SIZE_OPTIONS: { label: string, value: BrLinearProgressIndicatorSize }[] = [
	{ label: 'Small', value: BrLinearProgressIndicator.Size.Small },
	{ label: 'Medium', value: BrLinearProgressIndicator.Size.Medium },
	{ label: 'Large', value: BrLinearProgressIndicator.Size.Large },
]

/** Demo page definition for `BrLinearProgressIndicator`. */
export const linearProgressIndicatorPage: DemoPage = {
	id: 'linear-progress-indicator',
	category: 'Feedback',
	title: 'Linear Progress',
	subtitle: 'BrLinearProgressIndicator',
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
		importFrom: './components/linear-progress-indicator/linear-progress-indicator',
		exports: [
			'BrLinearProgressIndicator',
			'type BrLinearProgressIndicatorOptions',
			'type BrLinearProgressIndicatorSize',
			'type BrLinearProgressIndicatorDefaultOptions',
		],
		signatures: ['new BrLinearProgressIndicator(options?: BrLinearProgressIndicatorOptions)'],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div role="progressbar">',
		rootClass: 'br:linear-progress-indicator',
		stylesheet: 'src/components/linear-progress-indicator/linear-progress-indicator.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrLinearProgressIndicator } from './components/linear-progress-indicator/linear-progress-indicator'",
		'',
		'const progress = new State<number | undefined>(40)',
		'const buffer = new State(75)',
		'',
		'const bar = new BrLinearProgressIndicator({',
		'\tvalue: progress,',
		'\tbuffer,',
		'\tsize: BrLinearProgressIndicator.Size.Medium,',
		"\tariaLabel: 'Download progress',",
		'})',
		'',
		'document.body.append(bar.element())',
	].join('\n'),
	guides: [
		{
			title: 'Primary Progress & Secondary Buffer',
			paragraphs: [
				'`BrLinearProgressIndicator` renders two internal bars: an optional secondary '
					+ '`buffer` track (`--br-linear-progress-buffer`) behind the primary progress '
					+ 'bar (`--br-linear-progress`). Setting `value` to `undefined` '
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
			type: 'OptionalStateData<BrLinearProgressIndicatorSize>',
			defaultValue: "'medium'",
			description: "Height preset ('small', 'medium', or 'large').",
		},
		{
			name: 'hideTrack',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Hides the background track (sets br:hide-track); the buffer bar stays visible.',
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
		{ name: 'size', signature: 'indicator.size', returns: 'BrLinearProgressIndicatorSize', description: 'Resolved visual height preset.' },
	],
	constants: [
		{
			name: 'BrLinearProgressIndicator.Classes & Attributes',
			entries: [
				{ key: 'Classes.LinearProgressIndicator', value: "'br:linear-progress-indicator'" },
				{ key: 'Attributes.Size', value: "'br:size'" },
				{ key: 'Attributes.Indeterminate', value: "'br:indeterminate'" },
				{ key: 'Attributes.HideTrack', value: "'br:hide-track'" },
			],
		},
		{
			name: 'BrLinearProgressIndicator.Size',
			entries: [
				{ key: 'Small / Medium / Large', value: "'small' | 'medium' | 'large'" },
			],
		},
	],
	related: ['circular-progress-indicator', 'video', 'slider', 'default'],
	render: () => {
		const indeterminate = new State(false)
		const numericValue = new State(45)
		const bufferValue = new State(75)
		const hideTrack = new State(false)
		const size = new State<BrLinearProgressIndicatorSize>(
			BrLinearProgressIndicator.Size.Medium
		)
		const effectiveValue = State.computed<number | undefined>(() => (
			indeterminate.value ? undefined : numericValue.value
		))

		const indicator = new BrLinearProgressIndicator({
			value: effectiveValue,
			buffer: bufferValue,
			size,
			hideTrack,
			style: {
				'max-width': '24rem',
			},
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrLinearProgressIndicator.Size.Medium)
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
						new BrSwitch({
							name: 'demo-linear-hide-track',
							checked: hideTrack,
						}, ['Hide track']),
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
