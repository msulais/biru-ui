import type { DemoPage } from '../types'
import type { InputSize, InputVariant } from '../../components/date-input/date-input'
import { Today } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { dateToParts, formatIsoDate } from '../../components/_datetime'
import { BrDateInput } from '../../components/date-input/date-input'
import { BrElement } from '../../components/element/element'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

function formatDate(d: Date | undefined): string {
	const parts = dateToParts(d)
	return parts ? formatIsoDate(parts) : 'undefined'
}

const VARIANT_OPTIONS: { label: string, value: InputVariant }[] = [
	{ label: 'Outlined', value: BrDateInput.Variant.Outlined },
	{ label: 'Tonal', value: BrDateInput.Variant.Tonal },
	{ label: 'Transparent', value: BrDateInput.Variant.Transparent },
]

const SIZE_OPTIONS: { label: string, value: InputSize }[] = [
	{ label: 'Small', value: BrDateInput.Size.Small },
	{ label: 'Medium', value: BrDateInput.Size.Medium },
	{ label: 'Large', value: BrDateInput.Size.Large },
]

/** Demo page definition for `BrDateInput`. */
export const dateInputPage: DemoPage = {
	id: 'date-input',
	category: 'Form Controls',
	title: 'Date Input',
	subtitle: 'BrDateInput',
	icon: Today,
	keywords: ['date', 'input', 'spinbutton', 'segments', 'calendar', 'picker', 'form'],
	description: 'Segmented keyboard date input styled like BrInput using the unambiguous '
		+ 'DD MMM YYYY format with day/month/year spinbuttons, numeric and letter month entry, '
		+ 'paste parsing, hidden form input, and integrated BrDatePicker.',
	api: {
		importFrom: './components/date-input/date-input',
		exports: [
			'BrDateInput',
			'type BrDateInputOptions',
			'type BrDateInputParts',
			'type BrDateInputDefaultOptions',
		],
		signatures: [
			'new BrDateInput(options?: BrDateInputOptions)',
			'new BrDateInput.Default(defaults: BrDateInputDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:date-input">',
		rootClass: 'br:date-input',
		stylesheet: 'src/components/date-input/date-input.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrDateInput } from './components/date-input/date-input'",
		'',
		'const birthDate = new State<Date | undefined>(new Date(2026, 11, 3))',
		'',
		'const input = new BrDateInput({',
		"\tname: 'birthdate',",
		'\tvalue: birthDate,',
		'\tshowTodayButton: true,',
		"\tariaLabel: 'Birth date',",
		'})',
		'',
		'document.body.append(input.element())',
	].join('\n'),
	options: [
		{ name: 'value', type: 'OptionalStateData<Date | undefined>', description: 'Two-way bound local civil Date value.' },
		{ name: 'locale', type: 'OptionalStateData<string>', description: 'Locale string used for short/long month names and calendar labels.' },
		{ name: 'variant', type: 'OptionalStateData<InputVariant>', defaultValue: "'outlined'", description: 'Container style: outlined, tonal, or transparent.' },
		{ name: 'size', type: 'OptionalStateData<InputSize>', defaultValue: "'medium'", description: 'Control height preset: small, medium, or large.' },
		{ name: 'picker', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Renders the trailing calendar button wired to BrDatePicker.' },
		{ name: 'min / max', type: 'OptionalStateData<Date>', description: 'Inclusive Date bounds validated by checkValidity() and BrDatePicker.' },
		{ name: 'disabled / readOnly', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Disables interaction or marks segments read-only.' },
	],
	methods: [
		{ name: 'openPicker() / closePicker()', signature: 'openPicker(): void / closePicker(): void', description: 'Imperatively opens or closes the integrated BrDatePicker.' },
		{ name: 'clear()', signature: 'clear(): void', description: 'Resets all segments to placeholder state.' },
		{ name: 'checkValidity()', signature: 'checkValidity(): boolean', description: 'Checks required, min, max, and isDateDisabled constraints.' },
	],
	constants: [
		{
			name: 'BrDateInput.Variant',
			entries: [
				{ key: 'Outlined', value: "'outlined'" },
				{ key: 'Tonal', value: "'tonal'" },
				{ key: 'Transparent', value: "'transparent'" },
			],
		},
		{
			name: 'BrDateInput.Size',
			entries: [
				{ key: 'Small', value: "'small'" },
				{ key: 'Medium', value: "'medium'" },
				{ key: 'Large', value: "'large'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="group" + role="spinbutton"', description: 'Each date segment exposes aria-valuenow, aria-valuemin, aria-valuemax, and aria-valuetext.' },
		],
		keyboard: [
			{ keys: ['0-9'], context: 'Segment focused', description: 'Types numeric segment values with smart auto-advance.' },
			{ keys: ['A-Z'], context: 'Month focused', description: 'Type-ahead matches localized month abbreviations (for example J -> Jan, Ju -> Jun, Jul).' },
			{ keys: ['ArrowUp', 'ArrowDown'], context: 'Segment focused', description: 'Increments or decrements the active date segment.' },
			{ keys: ['ArrowLeft', 'ArrowRight', 'Space'], context: 'Segment focused', description: 'Moves focus between day, month, and year segments.' },
		],
	},
	related: ['date-picker', 'date-picker-view', 'input'],
	render: () => {
		const value = new State<Date | undefined>(new Date(2026, 11, 3))
		const variant = new State<InputVariant>(BrDateInput.Variant.Outlined)
		const size = new State<InputSize>(BrDateInput.Size.Medium)
		const showPicker = new State(true)
		const disabled = new State(false)

		const dateInput = new BrDateInput({
			name: 'demo-date',
			value,
			variant,
			size,
			picker: showPicker,
			disabled,
			showTodayButton: true,
			showClearButton: true,
			ariaLabel: 'Demo date input',
		})

		const variantRadios = VARIANT_OPTIONS.map(opt => {
			const checked = State.computed(() => variant.value === opt.value)
			checked.subscribe(v => v && variant.set(opt.value))
			return new BrRadioButton({ name: 'demo-di-variant', value: opt.value, checked }, [opt.label])
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = State.computed(() => size.value === opt.value)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({ name: 'demo-di-size', value: opt.value, checked }, [opt.label])
		})

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [dateInput],
				status: [
					new BrElement('p', {}, [
						State.computed(() => `value=${formatDate(value.value)} • variant=${variant.value} • size=${size.value}`),
					]),
				],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Options', [
						new BrSwitch({ name: 'demo-di-picker', checked: showPicker }, ['Calendar button']),
						new BrSwitch({ name: 'demo-di-disabled', checked: disabled }, ['Disabled']),
					]),
				],
			}),
		])
	},
}
