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
	description: 'Styled <input type="range"> slider with a hollow-ring thumb, '
		+ 'split active/inactive track, step snapping, and reactive min/max/step bounds.',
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
		'\tariaValueText: State.merge(() => `${volume.value}%`),',
		'})',
		'',
		'document.body.append(slider.element())',
		'// Imperative stepping: slider.stepUp()',
	].join('\n'),
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<number>',
			defaultValue: 'midpoint',
			description: 'Clamped and stepped numeric value with two-way State binding.',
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
			description: 'Increment size or "any" for continuous values without snapping.',
		},
		{
			name: 'disabled / ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables interaction or applies error palette colors.',
		},
		{
			name: 'ariaValueText',
			type: 'OptionalStateData<string>',
			description: 'Human-readable assistive value text (e.g. "45%").',
		},
	],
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
			ariaValueText: State.merge(() => `${Math.round(volume.value)}%`),
			style: {
				width: '100%',
				'max-width': '20rem',
			},
		})

		const stepRadios = STEP_OPTIONS.map(opt => {
			const checked = new State(opt.value === 5)
			checked.subscribe(v => v && step.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-slider-step',
				value: String(opt.value),
				checked,
			})
		})

		return el('div', [
			playground({
				preview: [slider],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => {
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
						new BrButton([new BrText('stepDown()')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => slider.stepDown() },
						}),
						new BrButton([new BrText('stepUp()')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => slider.stepUp() },
						}),
					]),
					controlField('Flags', [
						new BrSwitch([new BrText('Disabled')], {
							name: 'demo-slider-disabled',
							checked: disabled,
						}),
						new BrSwitch([new BrText('Invalid (error)')], {
							name: 'demo-slider-invalid',
							checked: invalid,
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
