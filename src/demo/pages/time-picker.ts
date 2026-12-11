import type { DemoPage } from '../types'
import type { TimeHourCycle } from '../../components/time-picker/time-picker'
import { Schedule } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { BrTimePicker } from '../../components/time-picker/time-picker'
import { controlField, el, playground } from '../helpers'

/** Demo page definition for `BrTimePicker`. */
export const timePickerPage: DemoPage = {
	id: 'time-picker',
	category: 'Overlays',
	title: 'Time Picker',
	subtitle: 'BrTimePicker',
	icon: Schedule,
	keywords: ['time', 'clock', 'picker', 'popover', '12h', '24h', 'seconds', 'wheel'],
	description: 'Popover-backed multi-column scroll-wheel time picker supporting 12h/24h cycles, '
		+ 'optional seconds, minute/second steps, min/max bounds, and Confirm/Cancel or liveUpdate.',
	api: {
		importFrom: './components/time-picker/time-picker',
		exports: [
			'BrTimePicker',
			'type BrTimePickerOptions',
			'type BrTimePickerOpenOptions',
			'type BrTimePickerParts',
			'type BrTimePickerDefaultOptions',
			'type TimeHourCycle',
		],
		signatures: [
			'new BrTimePicker(options?: BrTimePickerOptions)',
			'BrTimePicker.open(picker: BrTimePicker, options?: BrTimePickerOpenOptions): Promise<void>',
		],
		extends: 'BrPopover',
		extendsPageId: 'popover',
		domElement: '<div popover role="dialog" class="br:popover br:time-picker">',
		rootClass: 'br:time-picker',
		stylesheet: 'src/components/time-picker/time-picker.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrButton } from './components/button/button'",
		"import { BrTimePicker } from './components/time-picker/time-picker'",
		'',
		"const time = new State<string | undefined>('14:30')",
		'const picker = new BrTimePicker({',
		'\tvalue: time,',
		'\thourCycle: BrTimePicker.HourCycle.H12,',
		'\tminuteStep: 5,',
		'})',
		'',
		'const trigger = new BrButton({',
		'\tvariant: [BrButton.Variant.Outlined],',
		'\tevents: { click: (ev) => BrTimePicker.open(picker, { anchor: ev.currentTarget as HTMLElement }) },',
		"}, ['Select Time'])",
	].join('\n'),
	options: [
		{ name: 'value', type: 'OptionalStateData<string | undefined>', description: '24-hour ISO time string (HH:mm or HH:mm:ss).' },
		{ name: 'hourCycle', type: 'OptionalStateData<TimeHourCycle>', defaultValue: '24', description: 'Clock cycle: 12 (with AM/PM) or 24.' },
		{ name: 'showSeconds', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Adds a seconds column and formats HH:mm:ss.' },
		{ name: 'minuteStep / secondStep', type: 'OptionalStateData<number>', defaultValue: '1', description: 'Positive integer step interval for minute/second columns.' },
		{ name: 'liveUpdate', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Commits changes immediately without Confirm/Cancel footer.' },
		{ name: 'min / max', type: 'OptionalStateData<string>', description: 'Inclusive 24h time bounds disabling out-of-range options.' },
	],
	methods: [
		{ name: 'confirm()', signature: 'confirm(): void', description: 'Commits the draft selection, emits onConfirm, and closes.' },
		{ name: 'cancel()', signature: 'cancel(): void', description: 'Discards draft edits, emits onCancel, and closes.' },
	],
	constants: [
		{
			name: 'BrTimePicker.HourCycle',
			entries: [
				{ key: 'H12', value: '12' },
				{ key: 'H24', value: '24' },
			],
		},
		{
			name: 'BrTimePicker.Classes',
			entries: [
				{ key: 'Popover', value: "'br:popover'" },
				{ key: 'TimePicker', value: "'br:time-picker'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="listbox" + role="option"', description: 'Each time unit column renders an accessible listbox with aria-selected options.' },
		],
		keyboard: [
			{ keys: ['ArrowUp', 'ArrowDown'], context: 'Column focused', description: 'Steps to the previous or next enabled value.' },
			{ keys: ['ArrowLeft', 'ArrowRight'], context: 'Column focused', description: 'Switches focus between hour, minute, second, and period columns.' },
			{ keys: ['Enter', 'Escape'], context: 'Popover open', description: 'Confirms or cancels and closes the popover.' },
		],
	},
	related: ['time-input', 'date-picker', 'popover'],
	render: () => {
		const time = new State<string | undefined>('14:30')
		const hourCycle = new State<TimeHourCycle>(BrTimePicker.HourCycle.H24)
		const showSeconds = new State(false)
		const liveUpdate = new State(false)

		const picker = new BrTimePicker({
			value: time,
			hourCycle,
			showSeconds,
			minuteStep: 5,
			liveUpdate,
		})

		const h24 = State.computed(() => hourCycle.value === BrTimePicker.HourCycle.H24)
		const h12 = State.computed(() => hourCycle.value === BrTimePicker.HourCycle.H12)
		h24.subscribe(v => v && hourCycle.set(BrTimePicker.HourCycle.H24))
		h12.subscribe(v => v && hourCycle.set(BrTimePicker.HourCycle.H12))

		return el('div', {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => picker.remove(),
		}, [
			playground({
				preview: [
					new BrButton({
						variant: [BrButton.Variant.Outlined],
						events: {
							click: (ev) => BrTimePicker.open(picker, {
								anchor: ev.currentTarget as HTMLElement,
							}),
						},
					}, [
						new BrIcon(Schedule),
						State.computed(() => time.value ?? 'Pick time'),
					]),
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => `value=${time.value ?? 'undefined'} • hourCycle=${hourCycle.value} • showSeconds=${showSeconds.value}`),
					]),
				],
				controls: [
					controlField('Hour Cycle', [
						new BrRadioButton({ name: 'demo-tp-cycle', value: '24', checked: h24 }, ['24-hour']),
						new BrRadioButton({ name: 'demo-tp-cycle', value: '12', checked: h12 }, ['12-hour (AM/PM)']),
					]),
					controlField('Options', [
						new BrSwitch({ name: 'demo-tp-sec', checked: showSeconds }, ['Show seconds']),
						new BrSwitch({ name: 'demo-tp-live', checked: liveUpdate }, ['Live update']),
					]),
				],
			}),
		])
	},
}
