import type { DemoPage } from '../types'
import type { InputSize, InputVariant, TimeHourCycle } from '../../components/time-input/time-input'
import { Schedule } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrElement } from '../../components/element/element'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { BrTimeInput } from '../../components/time-input/time-input'
import { controlField, el, playground } from '../helpers'

const VARIANT_OPTIONS: { label: string, value: InputVariant }[] = [
	{ label: 'Outlined', value: BrTimeInput.Variant.Outlined },
	{ label: 'Tonal', value: BrTimeInput.Variant.Tonal },
	{ label: 'Transparent', value: BrTimeInput.Variant.Transparent },
]

const SIZE_OPTIONS: { label: string, value: InputSize }[] = [
	{ label: 'Small', value: BrTimeInput.Size.Small },
	{ label: 'Medium', value: BrTimeInput.Size.Medium },
	{ label: 'Large', value: BrTimeInput.Size.Large },
]

/** Demo page definition for `BrTimeInput`. */
export const timeInputPage: DemoPage = {
	id: 'time-input',
	category: 'Form Controls',
	title: 'Time Input',
	subtitle: 'BrTimeInput',
	icon: Schedule,
	keywords: ['time', 'input', 'spinbutton', 'segments', 'clock', '12h', '24h'],
	description: 'Segmented keyboard time input styled like BrInput with 12h/24h spinbuttons, '
		+ 'optional seconds, paste parsing, hidden form input, and integrated BrTimePicker.',
	api: {
		importFrom: './components/time-input/time-input',
		exports: [
			'BrTimeInput',
			'type BrTimeInputOptions',
			'type BrTimeInputParts',
			'type BrTimeInputDefaultOptions',
			'type TimeHourCycle',
		],
		signatures: [
			'new BrTimeInput(options?: BrTimeInputOptions)',
			'new BrTimeInput.Default(defaults: BrTimeInputDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:time-input">',
		rootClass: 'br:time-input',
		stylesheet: 'src/components/time-input/time-input.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrTimeInput } from './components/time-input/time-input'",
		'',
		"const time = new State<string | undefined>('14:30')",
		'',
		'const input = new BrTimeInput({',
		"\tname: 'startTime',",
		'\tvalue: time,',
		'\thourCycle: BrTimeInput.HourCycle.H12,',
		"\tariaLabel: 'Start time',",
		'})',
		'',
		'document.body.append(input.element())',
	].join('\n'),
	options: [
		{ name: 'value', type: 'OptionalStateData<string | undefined>', description: 'Two-way bound 24h ISO time (HH:mm or HH:mm:ss).' },
		{ name: 'hourCycle', type: 'OptionalStateData<TimeHourCycle>', defaultValue: '24', description: 'Clock display cycle: 12 (with AM/PM) or 24.' },
		{ name: 'showSeconds', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Adds a seconds segment.' },
		{ name: 'variant', type: 'OptionalStateData<InputVariant>', defaultValue: "'outlined'", description: 'Container style: outlined, tonal, or transparent.' },
		{ name: 'size', type: 'OptionalStateData<InputSize>', defaultValue: "'medium'", description: 'Control height preset: small, medium, or large.' },
		{ name: 'picker', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Renders the trailing clock button wired to BrTimePicker.' },
		{ name: 'disabled / readOnly', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Disables interaction or marks segments read-only.' },
	],
	methods: [
		{ name: 'openPicker() / closePicker()', signature: 'openPicker(): void / closePicker(): void', description: 'Imperatively opens or closes the integrated BrTimePicker.' },
		{ name: 'clear()', signature: 'clear(): void', description: 'Resets all segments to placeholder state.' },
		{ name: 'checkValidity()', signature: 'checkValidity(): boolean', description: 'Checks required, min, and max time constraints.' },
	],
	constants: [
		{
			name: 'BrTimeInput.HourCycle',
			entries: [
				{ key: 'H12', value: '12' },
				{ key: 'H24', value: '24' },
			],
		},
		{
			name: 'BrTimeInput.Variant',
			entries: [
				{ key: 'Outlined', value: "'outlined'" },
				{ key: 'Tonal', value: "'tonal'" },
				{ key: 'Transparent', value: "'transparent'" },
			],
		},
		{
			name: 'BrTimeInput.Size',
			entries: [
				{ key: 'Small', value: "'small'" },
				{ key: 'Medium', value: "'medium'" },
				{ key: 'Large', value: "'large'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="group" + role="spinbutton"', description: 'Each time segment exposes aria-valuenow, aria-valuemin, aria-valuemax, and aria-valuetext.' },
		],
		keyboard: [
			{ keys: ['0-9'], context: 'Numeric segment', description: 'Types digits with smart auto-advance.' },
			{ keys: ['A', 'P'], context: 'Period segment (12h)', description: 'Switches directly to AM or PM.' },
			{ keys: ['ArrowUp', 'ArrowDown'], context: 'Segment focused', description: 'Steps the active segment with wrap-around.' },
		],
	},
	related: ['time-picker', 'date-input', 'input'],
	render: () => {
		const value = new State<string | undefined>('14:30')
		const hourCycle = new State<TimeHourCycle>(BrTimeInput.HourCycle.H24)
		const showSeconds = new State(false)
		const variant = new State<InputVariant>(BrTimeInput.Variant.Outlined)
		const size = new State<InputSize>(BrTimeInput.Size.Medium)
		const showPicker = new State(true)

		const timeInput = new BrTimeInput({
			name: 'demo-time',
			value,
			hourCycle,
			showSeconds,
			variant,
			size,
			picker: showPicker,
			ariaLabel: 'Demo time input',
		})

		const h24 = State.computed(() => hourCycle.value === BrTimeInput.HourCycle.H24)
		const h12 = State.computed(() => hourCycle.value === BrTimeInput.HourCycle.H12)
		h24.subscribe(v => v && hourCycle.set(BrTimeInput.HourCycle.H24))
		h12.subscribe(v => v && hourCycle.set(BrTimeInput.HourCycle.H12))

		const variantRadios = VARIANT_OPTIONS.map(opt => {
			const checked = State.computed(() => variant.value === opt.value)
			checked.subscribe(v => v && variant.set(opt.value))
			return new BrRadioButton({ name: 'demo-ti-variant', value: opt.value, checked }, [opt.label])
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = State.computed(() => size.value === opt.value)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({ name: 'demo-ti-size', value: opt.value, checked }, [opt.label])
		})

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [timeInput],
				status: [
					new BrElement('p', {}, [
						State.computed(() => `value=${value.value ?? 'undefined'} • hourCycle=${hourCycle.value} • showSeconds=${showSeconds.value}`),
					]),
				],
				controls: [
					controlField('Hour Cycle', [
						new BrRadioButton({ name: 'demo-ti-cycle', value: '24', checked: h24 }, ['24-hour']),
						new BrRadioButton({ name: 'demo-ti-cycle', value: '12', checked: h12 }, ['12-hour']),
					]),
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Options', [
						new BrSwitch({ name: 'demo-ti-sec', checked: showSeconds }, ['Show seconds']),
						new BrSwitch({ name: 'demo-ti-picker', checked: showPicker }, ['Clock button']),
					]),
				],
			}),
		])
	},
}
