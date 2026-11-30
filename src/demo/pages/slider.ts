import type { DemoPage } from '../types'
import type { BrSliderStep } from '../../components/slider'
import { SwapVert } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSlider } from '../../components/slider'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

const STEP_OPTIONS: { label: string, value: BrSliderStep }[] = [
	{ label: '1', value: 1 },
	{ label: '5', value: 5 },
	{ label: '10', value: 10 },
	{ label: "'any'", value: 'any' },
]

/** Demo page definition for `BrSlider`. */
export const sliderPage: DemoPage = {
	id: 'slider',
	category: 'Form Controls',
	title: 'Slider',
	subtitle: 'BrSlider',
	icon: SwapVert,
	keywords: ['slider', 'range', 'min', 'max', 'step', 'stepUp', 'stepDown', 'progress'],
	description: 'Styled <input type="range"> slider with a hollow-ring thumb, '
		+ 'split active/inactive track, step snapping, and reactive min/max/step bounds.',
	api: {
		importFrom: './components/slider',
		exports: ['BrSlider', 'type BrSliderOptions', 'type BrSliderStep'],
		signatures: ['new BrSlider(options?: BrSliderOptions)'],
		extends: 'BrComponent<HTMLInputElement>',
		extendsPageId: 'component',
		domElement: '<input type="range">',
		rootClass: 'br:slider',
		stylesheet: 'src/components/slider.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrSlider } from './components/slider'",
		'',
		'const volume = new State(45)',
		'',
		'const slider = new BrSlider({',
		"\tname: 'volume',",
		'\tmin: 0,',
		'\tmax: 100,',
		'\tstep: 5,',
		'\tvalue: volume,',
		"\tariaLabel: 'Volume',",
		'\tariaValueText: State.computed(() => `${volume.value}%`),',
		'})',
		'',
		'document.body.append(slider.element())',
		'// Imperative stepping: slider.stepUp()',
	].join('\n'),
	guides: [
		{
			title: 'Clamping, Decimal Precision & Reactive Bounds',
			paragraphs: [
				'`BrSlider` clamps and snaps numeric values to `[min, max]` and `step` without '
					+ 'floating-point drift (`0.1 + 0.2`), applies `min`/`max`/`step` attributes '
					+ 'before initial `value` so `<input type="range">` never clips against HTML '
					+ 'defaults (`0..100`), and supports `step: \'any\'` for continuous scrubbing.',
				'When reactive `min`, `max`, or `step` States update, the current `value` and '
					+ 'reactive `options.value` State re-clamp automatically.',
			],
		},
	],
	inheritsArgs: 'ComponentArgs<HTMLInputElement>',
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<number>',
			defaultValue: 'midpoint',
			description: 'Clamped and stepped numeric value synced on both input and change events.',
		},
		{
			name: 'min',
			type: 'OptionalStateData<number>',
			defaultValue: '0',
			description: 'Lower numeric bound; reactive changes re-clamp value automatically.',
		},
		{
			name: 'max',
			type: 'OptionalStateData<number>',
			defaultValue: '100',
			description: 'Upper numeric bound.',
		},
		{
			name: 'step',
			type: "OptionalStateData<number | 'any'>",
			defaultValue: '1',
			description: 'Positive increment size or "any" for continuous values without snapping.',
		},
		{
			name: 'id / name',
			type: 'OptionalStateData<string>',
			description: 'Element id and form submission name attributes.',
		},
		{
			name: 'disabled / ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables interaction or applies error palette colors via aria-invalid="true".',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'Standard ARIA labeling and description attributes on <input>.',
		},
		{
			name: 'ariaValueText',
			type: 'OptionalStateData<string>',
			description: 'Human-readable assistive value text mapped to aria-valuetext (e.g. "45%").',
		},
	],
	methods: [
		{ name: 'min', signature: 'slider.min', returns: 'number', description: 'Effective lower bound (defaults to `0`).' },
		{ name: 'max', signature: 'slider.max', returns: 'number', description: 'Effective upper bound (defaults to `100`).' },
		{ name: 'step', signature: 'slider.step', returns: "number | 'any'", description: 'Effective step increment (defaults to `1`).' },
		{ name: 'value', signature: 'slider.value (get / set)', returns: 'number', description: 'Gets or sets the clamped/stepped numeric value and syncs `options.value`.' },
		{ name: 'progress', signature: 'slider.progress', returns: 'number', description: 'Normalized slider progress in `[0, 1]`.' },
		{ name: 'stepUp', signature: 'slider.stepUp(count = 1)', returns: 'number', description: 'Increments `value` by `count` steps (clamped to `[min, max]`) and returns it.' },
		{ name: 'stepDown', signature: 'slider.stepDown(count = 1)', returns: 'number', description: 'Decrements `value` by `count` steps (clamped to `[min, max]`) and returns it.' },
	],
	constants: [
		{
			name: 'BrSlider.Classes',
			entries: [{ key: 'Slider', value: "'br:slider'" }],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'aria-valuetext', description: 'Announces formatted units such as `"45%"` instead of raw numbers.' },
			{ attr: 'aria-invalid="true"', description: 'Applies error styling while `ariaInvalid` is `true`.' },
		],
		keyboard: [
			{ keys: ['ArrowRight', 'ArrowUp'], description: 'Increases value by one step.' },
			{ keys: ['ArrowLeft', 'ArrowDown'], description: 'Decreases value by one step.' },
			{ keys: ['Home', 'End'], description: 'Jumps directly to `min` or `max`.' },
			{ keys: ['PageUp', 'PageDown'], description: 'Moves by a larger step increment.' },
		],
	},
	related: ['input', 'theming', 'popover', 'state'],
	render: () => {
		const volume = new State(45)
		const step = new State<BrSliderStep>(5)
		const disabled = new State(false)
		const invalid = new State(false)

		const slider = new BrSlider({
			name: 'demo-volume',
			min: 0,
			max: 100,
			step,
			value: volume,
			disabled,
			ariaInvalid: invalid,
			ariaLabel: 'Volume',
			ariaValueText: State.computed(() => `${Math.round(volume.value)}%`),
			style: {
				width: '100%',
				'max-width': '20rem',
			},
		})

		const stepRadios = STEP_OPTIONS.map(opt => {
			const checked = new State(opt.value === 5)
			checked.subscribe(v => v && step.set(opt.value))
			return new BrRadioButton({
				name: 'demo-slider-step',
				value: String(opt.value),
				checked,
			}, [new BrText(opt.label)])
		})

		return el('div', [
			playground({
				preview: [slider],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => {
							const pct = Math.round((volume.value / 100) * 100)
							const formatted = step.value === 'any'
								? volume.value.toFixed(1)
								: String(volume.value)
							return `Value: ${formatted} • Progress: ${pct}% • Step: ${step.value}`
						})),
					]),
				],
				controls: [
					controlField('Step Increment', stepRadios),
					controlField('Imperative Stepping', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => slider.stepDown() },
						}, [new BrText('stepDown()')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => slider.stepUp() },
						}, [new BrText('stepUp()')]),
					]),
					controlField('Flags', [
						new BrSwitch({
							name: 'demo-slider-disabled',
							checked: disabled,
						}, [new BrText('Disabled')]),
						new BrSwitch({
							name: 'demo-slider-invalid',
							checked: invalid,
						}, [new BrText('Invalid (error)')]),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
