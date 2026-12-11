import type { DemoPage } from '../types'
import type { BrDatePickerSelectionMode, DateRange } from '../../components/date-picker-view/date-picker-view'
import { DateRange as DateRangeIcon } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { dateToParts, formatIsoDate } from '../../components/_datetime'
import { BrDatePickerView } from '../../components/date-picker-view/date-picker-view'
import { BrElement } from '../../components/element/element'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

function formatDate(d: Date | undefined): string {
	const parts = dateToParts(d)
	return parts ? formatIsoDate(parts) : '—'
}

/** Demo page definition for `BrDatePickerView`. */
export const datePickerViewPage: DemoPage = {
	id: 'date-picker-view',
	category: 'Form Controls',
	title: 'Date Picker View',
	subtitle: 'BrDatePickerView',
	icon: DateRangeIcon,
	keywords: ['calendar', 'date', 'range', 'readonly', 'view-only', 'month', 'year'],
	description: 'Inline calendar grid supporting single-date and range selection, '
		+ 'selectable: false read-only viewing, month/year/decade drill-down, and keyboard navigation.',
	api: {
		importFrom: './components/date-picker-view/date-picker-view',
		exports: [
			'BrDatePickerView',
			'type BrDatePickerViewOptions',
			'type BrDatePickerViewParts',
			'type BrDatePickerSelectionMode',
			'type BrDatePickerCalendarView',
			'type DateParts',
			'type DateRange',
		],
		signatures: [
			'new BrDatePickerView(options?: BrDatePickerViewOptions)',
			'new BrDatePickerView.Default(defaults: BrDatePickerViewDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:date-picker-view">',
		rootClass: 'br:date-picker-view',
		stylesheet: 'src/components/date-picker-view/date-picker-view.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrDatePickerView } from './components/date-picker-view/date-picker-view'",
		'',
		'const date = new State<Date | undefined>(new Date(2026, 11, 3))',
		'',
		'const calendar = new BrDatePickerView({',
		'\tvalue: date,',
		'\tshowTodayButton: true,',
		'\tshowClearButton: true,',
		'})',
		'',
		'document.body.append(calendar.element())',
	].join('\n'),
	options: [
		{ name: 'value', type: 'OptionalStateData<Date | undefined>', description: 'Selected local civil Date in single mode.' },
		{ name: 'range', type: 'OptionalStateData<DateRange>', description: 'Selected [start, end] Date tuple in range mode.' },
		{ name: 'selectionMode', type: 'OptionalStateData<BrDatePickerSelectionMode>', defaultValue: "'single'", description: 'Selection behavior: single or range.' },
		{ name: 'selectable', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Set to false for a view-only calendar (navigation works, selection disabled).' },
		{ name: 'min', type: 'OptionalStateData<Date>', description: 'Minimum selectable Date.' },
		{ name: 'max', type: 'OptionalStateData<Date>', description: 'Maximum selectable Date.' },
		{ name: 'firstDayOfWeek', type: 'OptionalStateData<number>', defaultValue: '0', description: 'First weekday index (0 = Sunday, 1 = Monday).' },
		{ name: 'showTodayButton', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Shows a footer Today jump button.' },
		{ name: 'showClearButton', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Shows a footer Clear selection button when selectable.' },
	],
	methods: [
		{ name: 'goToDate()', signature: 'goToDate(date: Date): void', description: 'Navigates the visible month to date without selecting.' },
		{ name: 'goToToday()', signature: 'goToToday(select?: boolean): void', description: 'Navigates to today and optionally selects it.' },
		{ name: 'previous() / next()', signature: 'previous(): void / next(): void', description: 'Moves backward or forward by month, year, or decade.' },
		{ name: 'clear()', signature: 'clear(): void', description: 'Clears the active date or range selection.' },
	],
	constants: [
		{
			name: 'BrDatePickerView.SelectionMode',
			entries: [
				{ key: 'Single', value: "'single'" },
				{ key: 'Range', value: "'range'" },
			],
		},
		{
			name: 'BrDatePickerView.View',
			entries: [
				{ key: 'Days', value: "'days'" },
				{ key: 'Months', value: "'months'" },
				{ key: 'Years', value: "'years'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="grid" + role="gridcell"', description: 'Follows WAI-ARIA calendar grid pattern with roving tabindex and aria-selected.' },
			{ attr: 'aria-readonly="true"', description: 'Applied to the grid when selectable is false.' },
		],
		keyboard: [
			{ keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], context: 'Day grid', description: 'Moves focus by day or week across months.' },
			{ keys: ['PageUp', 'PageDown'], context: 'Day grid', description: 'Moves by 1 month (or 1 year with Shift).' },
			{ keys: ['Enter', 'Space'], context: 'Day cell', description: 'Selects the focused date when selectable.' },
		],
	},
	related: ['date-picker', 'date-input', 'time-picker'],
	render: () => {
		const value = new State<Date | undefined>(new Date(2026, 11, 3))
		const range = new State<DateRange>([new Date(2026, 11, 3), new Date(2026, 11, 10)])
		const selectionMode = new State<BrDatePickerSelectionMode>(BrDatePickerView.SelectionMode.Single)
		const selectable = new State(true)
		const mondayFirst = new State(false)

		const calendar = new BrDatePickerView({
			value,
			range,
			selectionMode,
			selectable,
			firstDayOfWeek: State.computed<number>(() => (mondayFirst.value ? 1 : 0)),
			showTodayButton: true,
			showClearButton: true,
		})

		const singleRadio = State.computed(() => selectionMode.value === BrDatePickerView.SelectionMode.Single)
		const rangeRadio = State.computed(() => selectionMode.value === BrDatePickerView.SelectionMode.Range)
		singleRadio.subscribe(v => v && selectionMode.set(BrDatePickerView.SelectionMode.Single))
		rangeRadio.subscribe(v => v && selectionMode.set(BrDatePickerView.SelectionMode.Range))

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [calendar],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							selectionMode.value === 'range'
								? `range=[${formatDate(range.value[0])}, ${formatDate(range.value[1])}] • selectable=${selectable.value}`
								: `value=${formatDate(value.value)} • selectable=${selectable.value}`
						)),
					]),
				],
				controls: [
					controlField('Selection Mode', [
						new BrRadioButton({ name: 'demo-dpv-mode', value: 'single', checked: singleRadio }, ['Single']),
						new BrRadioButton({ name: 'demo-dpv-mode', value: 'range', checked: rangeRadio }, ['Range']),
					]),
					controlField('Options', [
						new BrSwitch({ name: 'demo-dpv-selectable', checked: selectable }, ['Selectable']),
						new BrSwitch({ name: 'demo-dpv-monday', checked: mondayFirst }, ['Monday first']),
					]),
				],
			}),
		])
	},
}
