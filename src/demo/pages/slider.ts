import type { DemoPage } from '../types'
import type {
	BrSliderOrientation,
	BrSliderStep,
	BrSliderTickPlacement,
} from '../../components/slider/slider'
import { Tune } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSlider } from '../../components/slider/slider'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'
import { BrElement } from '../../components/element/element'

const STEP_OPTIONS: { label: string, value: BrSliderStep }[] = [
	{ label: '1', value: 1 },
	{ label: '5', value: 5 },
	{ label: '10', value: 10 },
	{ label: "'any'", value: 'any' },
]

type _TickOption = {
	label    : string
	ticks    : boolean | number
	placement: BrSliderTickPlacement
}

const TICK_OPTIONS: _TickOption[] = [
	{ label: 'Off', ticks: false, placement: BrSlider.TickPlacement.Both },
	{ label: 'Top', ticks: 10, placement: BrSlider.TickPlacement.Top },
	{ label: 'Bottom', ticks: 10, placement: BrSlider.TickPlacement.Bottom },
	{ label: 'Both', ticks: 10, placement: BrSlider.TickPlacement.Both },
]

/** Demo page definition for `BrSlider`. */
export const sliderPage: DemoPage = {
	id: 'slider',
	category: 'Form Controls',
	title: 'Slider',
	subtitle: 'BrSlider',
	icon: Tune,
	keywords: [
		'slider',
		'range',
		'min',
		'max',
		'step',
		'ticks',
		'tooltip',
		'vertical',
		'stepUp',
		'stepDown',
		'progress',
	],
	description: 'Range slider wrapping <input type="range"> with a '
		+ 'rounded active/inactive pill track, double-ring animated thumb, tick marks, '
		+ 'optional floating tooltip, and horizontal/vertical orientations.',
	api: {
		importFrom: './components/slider/slider',
		exports: [
			'BrSlider',
			'type BrSliderOptions',
			'type BrSliderParts',
			'type BrSliderStep',
			'type BrSliderOrientation',
			'type BrSliderTickPlacement',
			'type BrSliderDefaultOptions',
		],
		signatures: [
			'new BrSlider(options?: BrSliderOptions)',
			'new BrSlider.Default(defaults: BrSliderDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:slider"><input type="range"> + <div><span></div> + <span></div>',
		rootClass: 'br:slider',
		stylesheet: 'src/components/slider/slider.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrSlider } from './components/slider/slider'",
		'',
		'const volume = new State(45)',
		'',
		'const slider = new BrSlider({',
		"\tname: 'volume',",
		'\tmin: 0,',
		'\tmax: 100,',
		'\tstep: 5,',
		'\tvalue: volume,',
		'\tticks: 10,',
		'\ttickPlacement: BrSlider.TickPlacement.Both,',
		'\ttooltip: true,',
		'\tformatTooltip: v => `${v}%`,',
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
				'When reactive `min`, `max`, or `step` States update, the current `value`, '
					+ 'reactive `options.value` State, `--br-slider-progress`, and tick marks update '
					+ 'automatically.',
			],
		},
		{
			title: 'Ticks, Tooltips & Vertical Orientation',
			paragraphs: [
				'Set `ticks: true` to draw marks at every numeric `step` interval, or pass a '
					+ 'positive number (e.g. `ticks: 10`) for custom spacing even when `step` is '
					+ "`'any'`. Control placement with `tickPlacement` (`top`, `bottom`, or `both`).",
				'Enable `tooltip: true` with an optional `formatTooltip` formatter to reveal a '
					+ 'floating value pill above (or beside, in `vertical` mode) the thumb on hover, '
					+ 'drag, and keyboard focus.',
			],
		},
	],
	inheritsArgs: "Omit<BrElementOptions<'div'>, 'id'>",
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
			name: 'orientation',
			type: 'OptionalStateData<BrSliderOrientation>',
			defaultValue: "'horizontal'",
			description: 'Axis orientation written to aria-orientation on <input>: horizontal or vertical.',
		},
		{
			name: 'ticks',
			type: 'OptionalStateData<boolean | number>',
			defaultValue: 'false',
			description: 'Renders tick marks using numeric step (when true) or a custom interval (number > 0), capped at 100 intervals.',
		},
		{
			name: 'tickPlacement',
			type: 'OptionalStateData<BrSliderTickPlacement>',
			defaultValue: "'both'",
			description: 'Placement of tick marks relative to the track: top, bottom, or both.',
		},
		{
			name: 'tooltip',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Displays a floating value tooltip on hover, drag, and focus-visible.',
		},
		{
			name: 'formatTooltip',
			type: '(value: number) => string',
			defaultValue: 'String(value)',
			description: 'Optional formatter for the floating tooltip text.',
		},
		{
			name: 'id / name',
			type: 'OptionalStateData<string>',
			description: 'Element id (routed to <input>) and form submission name attributes.',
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
		{
			name: 'inputEvents',
			type: 'InputEventMap',
			description: 'DOM event listeners bound directly to the underlying <input type="range">.',
		},
		{
			name: 'parts',
			type: 'BrSliderParts',
			description: 'Optional BrElementOptions for internal input, track, fill, thumb, ticks, and tooltip elements.',
		},
	],
	methods: [
		{ name: 'input', signature: 'slider.input', returns: 'HTMLInputElement | undefined', description: 'Underlying `<input type="range">` element.' },
		{ name: 'min', signature: 'slider.min', returns: 'number', description: 'Effective lower bound (defaults to `0`).' },
		{ name: 'max', signature: 'slider.max', returns: 'number', description: 'Effective upper bound (defaults to `100`).' },
		{ name: 'step', signature: 'slider.step', returns: "number | 'any'", description: 'Effective step increment (defaults to `1`).' },
		{ name: 'orientation', signature: 'slider.orientation', returns: 'BrSliderOrientation', description: 'Resolved slider orientation (`\'horizontal\'` or `\'vertical\'`).' },
		{ name: 'value', signature: 'slider.value (get / set)', returns: 'number', description: 'Gets or sets the clamped/stepped numeric value and syncs `options.value`.' },
		{ name: 'progress', signature: 'slider.progress', returns: 'number', description: 'Normalized slider progress in `[0, 1]`.' },
		{ name: 'stepUp', signature: 'slider.stepUp(count = 1)', returns: 'number', description: 'Increments `value` by `count` steps (clamped to `[min, max]`) and returns it.' },
		{ name: 'stepDown', signature: 'slider.stepDown(count = 1)', returns: 'number', description: 'Decrements `value` by `count` steps (clamped to `[min, max]`) and returns it.' },
		{ name: 'focus / blur', signature: 'slider.focus(options?) / slider.blur()', returns: 'void', description: 'Forwards focus or blur to the underlying `<input type="range">`.' },
	],
	constants: [
		{
			name: 'BrSlider.Classes & Attributes',
			entries: [
				{ key: 'Classes.Slider', value: "'br:slider'" },
				{ key: 'Attributes.Ticks', value: "'br:ticks'" },
				{ key: 'Attributes.Tooltip', value: "'br:tooltip'" },
			],
		},
		{
			name: 'BrSlider.CSSVars',
			entries: [
				{ key: 'Progress', value: "'--br-slider-progress'" },
				{ key: 'TrackSize', value: "'--br-slider-track-size'" },
				{ key: 'ThumbSize', value: "'--br-slider-thumb-size'" },
				{ key: 'DotSize', value: "'--br-slider-dot-size'" },
			],
		},
		{
			name: 'BrSlider.Orientation',
			entries: [
				{ key: 'Horizontal', value: "'horizontal'" },
				{ key: 'Vertical', value: "'vertical'" },
			],
		},
		{
			name: 'BrSlider.TickPlacement',
			entries: [
				{ key: 'Top', value: "'top'" },
				{ key: 'Bottom', value: "'bottom'" },
				{ key: 'Both', value: "'both'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'aria-orientation', description: 'Applied to `<input>` (`"horizontal"` or `"vertical"`).' },
			{ attr: 'aria-valuetext', description: 'Announces formatted units such as `"45%"` instead of raw numbers.' },
			{ attr: 'aria-invalid="true"', description: 'Applies error palette styling while `ariaInvalid` is `true`.' },
		],
		keyboard: [
			{ keys: ['ArrowRight', 'ArrowUp'], description: 'Increases value by one step.' },
			{ keys: ['ArrowLeft', 'ArrowDown'], description: 'Decreases value by one step.' },
			{ keys: ['Home', 'End'], description: 'Jumps directly to `min` or `max`.' },
			{ keys: ['PageUp', 'PageDown'], description: 'Moves by a larger step increment.' },
		],
	},
	related: ['input', 'switch', 'theming', 'state'],
	render: () => {
		const volume = new State(45)
		const orientation = new State<BrSliderOrientation>(BrSlider.Orientation.Horizontal)
		const step = new State<BrSliderStep>(5)
		const ticks = new State<boolean | number>(false)
		const tickPlacement = new State<BrSliderTickPlacement>(BrSlider.TickPlacement.Both)
		const tooltip = new State(true)
		const disabled = new State(false)
		const invalid = new State(false)

		const slider = new BrSlider({
			name: 'demo-volume',
			min: 0,
			max: 100,
			step,
			orientation,
			ticks,
			tickPlacement,
			tooltip,
			formatTooltip: (v) => `${step.value === 'any' ? v.toFixed(1) : v}%`,
			value: volume,
			disabled,
			ariaInvalid: invalid,
			ariaLabel: 'Volume',
			ariaValueText: State.computed(() => `${Math.round(volume.value)}%`),
			style: {
				height: State.computed<string>(() => (
					orientation.value === BrSlider.Orientation.Vertical ? '10rem' : ''
				)),
				width: State.computed<string>(() => (
					orientation.value === BrSlider.Orientation.Vertical ? '' : '100%'
				)),
				'max-width': State.computed<string>(() => (
					orientation.value === BrSlider.Orientation.Vertical ? '' : '20rem'
				)),
			},
		})

		const orientationRadios = [
			{ label: 'Horizontal', value: BrSlider.Orientation.Horizontal },
			{ label: 'Vertical', value: BrSlider.Orientation.Vertical },
		].map(opt => {
			const checked = new State(opt.value === BrSlider.Orientation.Horizontal)
			checked.subscribe(v => v && orientation.set(opt.value))
			return new BrRadioButton({
				name: 'demo-slider-orientation',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		const stepRadios = STEP_OPTIONS.map(opt => {
			const checked = new State(opt.value === 5)
			checked.subscribe(v => v && step.set(opt.value))
			return new BrRadioButton({
				name: 'demo-slider-step',
				value: String(opt.value),
				checked,
			}, [opt.label])
		})

		const tickRadios = TICK_OPTIONS.map(opt => {
			const checked = new State(opt.label === 'Off')
			checked.subscribe(v => {
				if (v) {
					ticks.set(opt.ticks)
					tickPlacement.set(opt.placement)
				}
			})
			return new BrRadioButton({
				name: 'demo-slider-ticks',
				value: opt.label.toLowerCase(),
				checked,
			}, [opt.label])
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [slider],
				status: [
					new BrElement('p', {}, [
						State.computed(() => {
							const pct = Math.round((volume.value / 100) * 100)
							const formatted = step.value === 'any'
								? volume.value.toFixed(1)
								: String(volume.value)
							return `Value: ${formatted} • Progress: ${pct}% • Step: ${step.value}`
								+ ` • Orientation: ${orientation.value}`
						}),
					]),
				],
				controls: [
					controlField('Orientation', orientationRadios),
					controlField('Step Increment', stepRadios),
					controlField('Tick Marks', tickRadios),
					controlField('Imperative Stepping', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => slider.stepDown() },
						}, ['stepDown()']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => slider.stepUp() },
						}, ['stepUp()']),
					]),
					controlField('Flags', [
						new BrSwitch({
							name: 'demo-slider-tooltip',
							checked: tooltip,
						}, ['Tooltip']),
						new BrSwitch({
							name: 'demo-slider-disabled',
							checked: disabled,
						}, ['Disabled']),
						new BrSwitch({
							name: 'demo-slider-invalid',
							checked: invalid,
						}, ['Invalid (error)']),
					]),
				],
			}),
		])
	},
}
