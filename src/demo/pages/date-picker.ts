import type { DemoPage } from '../types'
import { CalendarMonth } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { dateToParts, formatIsoDate } from '../../components/_datetime'
import { BrButton } from '../../components/button/button'
import { BrDatePicker } from '../../components/date-picker/date-picker'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

function formatDate(d: Date | undefined): string {
	const parts = dateToParts(d)
	return parts ? formatIsoDate(parts) : 'undefined'
}

/** Demo page definition for `BrDatePicker`. */
export const datePickerPage: DemoPage = {
	id: 'date-picker',
	category: 'Overlays',
	title: 'Date Picker',
	subtitle: 'BrDatePicker',
	icon: CalendarMonth,
	keywords: ['calendar', 'date', 'picker', 'popover', 'range'],
	description: 'Popover-backed calendar date picker extending BrPopover and wrapping BrDatePickerView.',
	api: {
		importFrom: './components/date-picker/date-picker',
		exports: [
			'BrDatePicker',
			'type BrDatePickerOptions',
			'type BrDatePickerOpenOptions',
			'type BrDatePickerDefaultOptions',
			'type BrDatePickerSelectionMode',
			'type BrDatePickerCalendarView',
		],
		signatures: [
			'new BrDatePicker(options?: BrDatePickerOptions)',
			'BrDatePicker.open(picker: BrDatePicker, options?: BrDatePickerOpenOptions): Promise<void>',
		],
		extends: 'BrPopover',
		extendsPageId: 'popover',
		domElement: '<div popover role="dialog" class="br:popover br:date-picker">',
		rootClass: 'br:date-picker',
		stylesheet: 'src/components/date-picker/date-picker.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrButton } from './components/button/button'",
		"import { BrDatePicker } from './components/date-picker/date-picker'",
		'',
		'const date = new State<Date | undefined>(new Date(2026, 11, 3))',
		'const picker = new BrDatePicker({ value: date, showTodayButton: true })',
		'',
		'const trigger = new BrButton({',
		'\tvariant: [BrButton.Variant.Outlined],',
		'\tevents: { click: (ev) => BrDatePicker.open(picker, { anchor: ev.currentTarget as HTMLElement }) },',
		"}, ['Select Date'])",
	].join('\n'),
	options: [
		{ name: 'value', type: 'OptionalStateData<Date | undefined>', description: 'Selected local civil Date in single mode.' },
		{ name: 'range', type: 'OptionalStateData<DateRange>', description: 'Selected [start, end] Date tuple in range mode.' },
		{ name: 'selectionMode', type: 'OptionalStateData<BrDatePickerSelectionMode>', defaultValue: "'single'", description: 'Selection behavior: single or range.' },
		{ name: 'selectable', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Set to false for read-only viewing inside the popover.' },
		{ name: 'closeOnSelect', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Automatically hides the popover after completing selection.' },
		{ name: 'onClose', type: '() => unknown', description: 'Callback invoked when the popover closes.' },
	],
	methods: [
		{ name: 'view', signature: 'get view(): BrDatePickerView | undefined', description: 'Underlying BrDatePickerView instance while mounted.' },
		{ name: 'value', signature: 'get / set value(): Date | undefined', description: 'Gets or sets the selected Date.' },
		{ name: 'range', signature: 'get / set range(): DateRange', description: 'Gets or sets the selected Date range.' },
	],
	constants: [
		{
			name: 'BrDatePicker.Classes',
			entries: [
				{ key: 'Popover', value: "'br:popover'" },
				{ key: 'DatePicker', value: "'br:date-picker'" },
			],
		},
		{
			name: 'BrDatePicker.SelectionMode',
			entries: [
				{ key: 'Single', value: "'single'" },
				{ key: 'Range', value: "'range'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="dialog"', description: 'Top-layer calendar dialog anchored to the invoking trigger.' },
		],
		keyboard: [
			{ keys: ['Escape'], context: 'Popover open', description: 'Dismisses the date picker popover.' },
		],
	},
	related: ['date-picker-view', 'date-input', 'popover'],
	render: () => {
		const date = new State<Date | undefined>(new Date(2026, 11, 3))
		const closeOnSelect = new State(true)
		const picker = new BrDatePicker({
			value: date,
			closeOnSelect,
			showTodayButton: true,
			showClearButton: true,
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => picker.remove(),
		}, [
			playground({
				preview: [
					new BrButton({
						variant: [BrButton.Variant.Outlined],
						events: {
							click: (ev) => BrDatePicker.open(picker, {
								anchor: ev.currentTarget as HTMLElement,
							}),
						},
					}, [
						new BrIcon(CalendarMonth),
						State.computed(() => (date.value ? formatDate(date.value) : 'Pick a date')),
					]),
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => `value=${formatDate(date.value)} • closeOnSelect=${closeOnSelect.value}`),
					]),
				],
				controls: [
					controlField('Options', [
						new BrSwitch({ name: 'demo-dp-close', checked: closeOnSelect }, ['Close on select']),
					]),
				],
			}),
		])
	},
}
