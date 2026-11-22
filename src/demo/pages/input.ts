import type { DemoPage } from '../types'
import type { BrInputSize, BrInputType, BrInputVariant } from '../../components/input'
import { AttachMoney, Close, Edit, Search, Visibility } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrIcon } from '../../components/icon'
import { BrInput } from '../../components/input'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSpan } from '../../components/span'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANT_OPTIONS: { label: string, value: BrInputVariant }[] = [
	{ label: 'Outlined', value: BrInput.Variant.Outlined },
	{ label: 'Tonal', value: BrInput.Variant.Tonal },
	{ label: 'Transparent', value: BrInput.Variant.Transparent },
]

const SIZE_OPTIONS: { label: string, value: BrInputSize }[] = [
	{ label: 'Small', value: BrInput.Size.Small },
	{ label: 'Medium', value: BrInput.Size.Medium },
	{ label: 'Large', value: BrInput.Size.Large },
]

const TYPE_OPTIONS: { label: string, value: BrInputType }[] = [
	{ label: 'text', value: BrInput.Type.Text },
	{ label: 'email', value: BrInput.Type.Email },
	{ label: 'password', value: BrInput.Type.Password },
	{ label: 'search', value: BrInput.Type.Search },
	{ label: 'number', value: BrInput.Type.Number },
]

/** Demo page definition for `BrInput`. */
export const inputPage: DemoPage = {
	id: 'input',
	category: 'Form Controls',
	title: 'Input',
	subtitle: 'BrInput',
	icon: Edit,
	description: 'Pure single-line <input> wrapper supporting leading and trailing '
		+ 'adornment components, visual variants, size presets, and two-way value binding.',
	example: [
		"import { Close, Search } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrButton } from './components/button'",
		"import { BrIcon } from './components/icon'",
		"import { BrInput } from './components/input'",
		'',
		"const query = new State('')",
		'',
		'const searchInput = new BrInput({',
		"\tname: 'search',",
		'\tvalue: query,',
		'\ttype: BrInput.Type.Search,',
		"\tplaceholder: 'Search components...',",
		'\tleading: new BrIcon(Search),',
		'\ttrailing: State.merge(() => (',
		'\t\tquery.value',
		'\t\t\t? new BrButton([new BrIcon(Close)], {',
		'\t\t\t\tvariant: [BrButton.Variant.Icon],',
		'\t\t\t\tsize: BrButton.Size.Small,',
		"\t\t\t\tevents: { click: () => query.set('') },",
		'\t\t\t})',
		'\t\t\t: undefined',
		'\t)),',
		'})',
		'',
		'document.body.append(searchInput.element())',
	].join('\n'),
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<string>',
			defaultValue: "''",
			description: 'Initial or two-way reactive string value synced on input/change.',
		},
		{
			name: 'type',
			type: 'OptionalStateData<BrInputType>',
			defaultValue: "'text'",
			description: 'Native text/data entry <input> type (text, email, password, search, number, etc.).',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<BrInputVariant>',
			defaultValue: "'outlined'",
			description: 'Container surface preset: outlined, tonal, or transparent.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrInputSize>',
			defaultValue: "'medium'",
			description: 'Height and typography scale: small, medium, or large.',
		},
		{
			name: 'leading / trailing',
			type: 'BrInputSlot',
			description: 'Single BrComponent or array rendered inside optional slots around <input>.',
		},
		{
			name: 'disabled / readOnly / ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables editing, applies read-only styling, or sets error colors.',
		},
		{
			name: 'inputEvents',
			type: 'BrInputEventMap',
			description: 'DOM event listeners bound directly to the inner <input> (e.g. focus, blur, invalid).',
		},
	],
	render: () => {
		const value = new State('Biru UI')
		const variant = new State<BrInputVariant>(BrInput.Variant.Outlined)
		const size = new State<BrInputSize>(BrInput.Size.Medium)
		const type = new State<BrInputType>(BrInput.Type.Text)
		const showLeading = new State(true)
		const showClear = new State(true)
		const disabled = new State(false)
		const readOnly = new State(false)
		const invalid = new State(false)
		const focused = new State(false)

		const leadingSlot = State.merge<BrComponent<any> | undefined>(() => (
			showLeading.value ? new BrIcon(Search) : undefined
		))
		const trailingSlot = State.merge<BrComponent<any> | undefined>(() => {
			if (!showClear.value || value.value === '') {
				return undefined
			}

			return new BrButton([new BrIcon(Close)], {
				variant: [BrButton.Variant.Icon],
				size: BrButton.Size.Small,
				onCreate: (ref) => ref.setAttribute('aria-label', 'Clear input'),
				events: {
					click: () => {
						value.set('')
						previewInput.focus()
					},
				},
			})
		})

		const previewInput = new BrInput({
			name: 'demo-input-preview',
			value,
			variant,
			size,
			type,
			placeholder: 'Type something...',
			leading: leadingSlot,
			trailing: trailingSlot,
			disabled,
			readOnly,
			ariaInvalid: invalid,
			ariaLabel: 'Interactive input preview',
			style: {
				width: '100%',
				'max-width': '22rem',
			},
			inputEvents: {
				focus: () => focused.set(true),
				blur: () => focused.set(false),
			},
		})

		const variantRadios = VARIANT_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrInput.Variant.Outlined)
			checked.subscribe(v => v && variant.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-input-variant',
				value: opt.value,
				checked,
			})
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrInput.Size.Medium)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-input-size',
				value: opt.value,
				checked,
			})
		})

		const typeRadios = TYPE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrInput.Type.Text)
			checked.subscribe(v => v && type.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-input-type',
				value: opt.value,
				checked,
			})
		})

		// Adornment Gallery
		const searchQuery = new State('')
		const searchExample = new BrInput({
			name: 'demo-search',
			type: BrInput.Type.Search,
			placeholder: 'Search docs...',
			value: searchQuery,
			leading: new BrIcon(Search),
			trailing: State.merge<BrComponent<any> | undefined>(() => (
				searchQuery.value
					? new BrButton([new BrIcon(Close)], {
						variant: [BrButton.Variant.Icon],
						size: BrButton.Size.Small,
						onCreate: (ref) => ref.setAttribute('aria-label', 'Clear search'),
						events: { click: () => searchQuery.set('') },
					})
					: undefined
			)),
			style: { width: '16rem' },
		})

		const showPassword = new State(false)
		type _ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]
		const passwordExample = new BrInput({
			name: 'demo-password',
			type: State.merge<BrInputType>(() => (
				showPassword.value ? BrInput.Type.Text : BrInput.Type.Password
			)),
			value: 's3cr3t-pass',
			placeholder: 'Password',
			trailing: new BrButton([new BrIcon(Visibility)], {
				variant: State.merge<_ButtonVariant[]>(() => (
					showPassword.value
						? [BrButton.Variant.Icon, BrButton.Variant.Colored]
						: [BrButton.Variant.Icon]
				)),
				size: BrButton.Size.Small,
				onCreate: (ref) => ref.setAttribute('aria-label', 'Toggle password visibility'),
				events: { click: () => showPassword.set(v => !v) },
			}),
			style: { width: '16rem' },
		})

		const currencyExample = new BrInput({
			name: 'demo-amount',
			type: BrInput.Type.Number,
			inputMode: BrInput.InputMode.Decimal,
			placeholder: '0.00',
			value: '42.00',
			leading: new BrIcon(AttachMoney),
			trailing: new BrSpan('USD'),
			style: { width: '14rem' },
		})

		return el('div', [
			playground({
				preview: [previewInput],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`value="${value.value}" (${value.value.length}) • `
							+ `variant=${variant.value} • size=${size.value} • `
							+ `type=${type.value} • focused=${focused.value}`
						))),
					]),
				],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Type', typeRadios),
					controlField('Slots & Flags', [
						new BrSwitch([new BrText('Leading icon')], {
							name: 'demo-input-leading',
							checked: showLeading,
						}),
						new BrSwitch([new BrText('Trailing clear button')], {
							name: 'demo-input-clear',
							checked: showClear,
						}),
						new BrSwitch([new BrText('Disabled')], {
							name: 'demo-input-disabled',
							checked: disabled,
						}),
						new BrSwitch([new BrText('Read-only')], {
							name: 'demo-input-readonly',
							checked: readOnly,
						}),
						new BrSwitch([new BrText('Invalid (error)')], {
							name: 'demo-input-invalid',
							checked: invalid,
						}),
					]),
				],
			}),
			sectionBlock('Adornment Examples', [
				el('div', [searchExample, passwordExample, currencyExample], {
					attrs: { 'data-demo': 'row-wrap' },
				}),
			], 'Common leading and trailing combinations: reactive clear, password toggle, and units.'),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
