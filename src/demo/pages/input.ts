import type { DemoPage } from '../types'
import type { BrInputSize, BrInputType, BrInputVariant } from '../../components/input'
import { AttachMoney, Close, Edit, Search, Visibility } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrElement } from '../../components/element'
import { BrIcon } from '../../components/icon'
import { BrInput } from '../../components/input'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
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
	keywords: ['input', 'text', 'search', 'password', 'email', 'number', 'leading', 'trailing', 'inputEvents'],
	description: 'Pure single-line <input> wrapper supporting leading and trailing '
		+ 'adornment components, visual variants, size presets, and two-way value binding.',
	api: {
		importFrom: './components/input',
		exports: [
			'BrInput',
			'type BrInputOptions',
			'type BrInputParts',
			'type BrInputVariant',
			'type BrInputSize',
			'type BrInputType',
			'type BrInputMode',
			'type BrInputSlot',
			'type BrInputEventMap',
		],
		signatures: ['new BrInput(options?: BrInputOptions)'],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:input"> > [leading] + <input> + [trailing]',
		rootClass: 'br:input',
		stylesheet: 'src/components/input.scss',
	},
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
		'\ttrailing: State.computed(() => (',
		'\t\tquery.value',
		'\t\t\t? new BrButton({',
		'\t\t\t\tvariant: [BrButton.Variant.Icon],',
		'\t\t\t\tsize: BrButton.Size.Small,',
		"\t\t\t\tevents: { click: () => query.set('') },",
		'\t\t\t}, [new BrIcon(Close)])',
		'\t\t\t: undefined',
		'\t)),',
		'})',
		'',
		'document.body.append(searchInput.element())',
	].join('\n'),
	guides: [
		{
			title: 'Permanent Input Mounting & Focus Forwarding',
			paragraphs: [
				'`BrInput` keeps the inner `<input>` permanently mounted inside `<div class="br:input">` '
					+ 'and dynamically inserts/removes optional `leading` and `trailing` `<div>` slots '
					+ 'around it, so reactive adornments (like a conditional clear button) never '
					+ 'steal focus or reset the caret.',
				'Clicking empty wrapper padding or static adornments (such as icons or unit labels) '
					+ 'forwards focus to `<input>`, while interactive slot children (such as `BrButton`) '
					+ 'remain independently clickable without `<label>` hijacking.',
			],
			callouts: [
				{
					variant: 'tip',
					title: 'events vs inputEvents',
					text: 'Standard `options.events` attaches to the outer `<div>` wrapper. Use '
						+ '`options.inputEvents` for non-bubbling control events such as `focus`, '
						+ '`blur`, `invalid`, and `select` directly on the inner `<input>`.',
				},
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'> (via BrBaseInputOptions)",
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<string>',
			defaultValue: "''",
			description: 'Initial or two-way reactive string value synced on input/change without caret jumps.',
		},
		{
			name: 'type',
			type: 'OptionalStateData<BrInputType>',
			defaultValue: "'text'",
			description: 'Native text/data entry <input> type (text, email, password, search, tel, url, number, date, time, etc.).',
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
			description: 'Single BrComponent or array (static or State-wrapped) rendered beside <input>.',
		},
		{
			name: 'id / name / placeholder / autocomplete / pattern / list',
			type: 'OptionalStateData<string>',
			description: 'Standard HTML attributes synced onto <input> (removed when empty or undefined).',
		},
		{
			name: 'min / max / step',
			type: 'OptionalStateData<string | number>',
			description: 'Numeric and date/time range bounds applied to <input>.',
		},
		{
			name: 'minLength / maxLength',
			type: 'OptionalStateData<number>',
			description: 'Non-negative integer minlength and maxlength bounds on <input>.',
		},
		{
			name: 'inputMode',
			type: 'OptionalStateData<BrInputMode>',
			description: 'Virtual keyboard hint attribute (none, text, decimal, numeric, tel, search, email, url).',
		},
		{
			name: 'disabled / readOnly / required / spellcheck / autofocus',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Boolean native control flags applied to <input>.',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy / ariaInvalid',
			type: 'OptionalStateData<string | boolean>',
			description: 'ARIA labeling, description, and error state attributes applied to <input>.',
		},
		{
			name: 'inputEvents',
			type: 'BrInputEventMap',
			description: 'DOM event listeners bound directly to the inner <input> (e.g. focus, blur, invalid).',
		},
		{
			name: 'parts',
			type: 'BrInputParts',
			description: 'Optional BrElementOptions for internal leading, input, and trailing elements.',
		},
	],
	methods: [
		{ name: 'input', signature: 'field.input', returns: 'HTMLInputElement | undefined', description: 'Underlying `<input>` element when instantiated.' },
		{ name: 'value', signature: 'field.value (get / set)', returns: 'string', description: 'Gets or sets input value (no-op when equal to protect caret) and syncs `options.value`.' },
		{ name: 'name', signature: 'field.name', returns: 'string', description: 'Configured form control `name`.' },
		{ name: 'type', signature: 'field.type', returns: 'BrInputType', description: 'Resolved `<input>` `type` preset (defaults to `\'text\'`).' },
		{ name: 'focus', signature: 'field.focus(options?: FocusOptions)', returns: 'void', description: 'Focuses the underlying `<input>` element.' },
		{ name: 'blur', signature: 'field.blur()', returns: 'void', description: 'Blurs the underlying `<input>` element.' },
		{ name: 'select', signature: 'field.select()', returns: 'void', description: 'Selects text inside the underlying `<input>`.' },
		{ name: 'checkValidity', signature: 'field.checkValidity()', returns: 'boolean', description: 'Delegates to `input.checkValidity()`.' },
		{ name: 'reportValidity', signature: 'field.reportValidity()', returns: 'boolean', description: 'Delegates to `input.reportValidity()`.' },
	],
	constants: [
		{
			name: 'BrInput.Classes & Attributes',
			entries: [
				{ key: 'Classes.Input', value: "'br:input'" },
				{ key: 'Attributes.Variant / Size', value: "'br:variant' / 'br:size'" },
			],
		},
		{
			name: 'BrInput.Variant & Size',
			entries: [
				{ key: 'Variant', value: 'Outlined, Tonal, Transparent' },
				{ key: 'Size', value: 'Small, Medium, Large' },
			],
		},
		{
			name: 'BrInput.Type & InputMode',
			entries: [
				{ key: 'Type', value: 'Text, Email, Password, Search, Tel, Url, Number, Date, Time, DateTimeLocal, Month, Week' },
				{ key: 'InputMode', value: 'None, Text, Decimal, Numeric, Tel, Search, Email, Url' },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'aria-invalid="true"', description: 'Set on `<input>` when `ariaInvalid` is `true` and styled via wrapper selector.' },
		],
	},
	related: ['multi-line-input', 'combobox', 'button', 'component'],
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

		const leadingSlot = State.computed<BrComponent<any> | undefined>(() => (
			showLeading.value ? new BrIcon(Search) : undefined
		))
		const trailingSlot = State.computed<BrComponent<any> | undefined>(() => {
			if (!showClear.value || value.value === '') {
				return undefined
			}

			return new BrButton({
				variant: [BrButton.Variant.Icon],
				onCreate: (ref) => ref.setAttribute('aria-label', 'Clear input'),
				events: {
					click: () => {
						value.set('')
						previewInput.focus()
					},
				},
			}, [new BrIcon(Close)])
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
			return new BrRadioButton({
				name: 'demo-input-variant',
				value: opt.value,
				checked,
			}, [new BrText(opt.label)])
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrInput.Size.Medium)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-input-size',
				value: opt.value,
				checked,
			}, [new BrText(opt.label)])
		})

		const typeRadios = TYPE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrInput.Type.Text)
			checked.subscribe(v => v && type.set(opt.value))
			return new BrRadioButton({
				name: 'demo-input-type',
				value: opt.value,
				checked,
			}, [new BrText(opt.label)])
		})

		// Adornment Gallery
		const searchQuery = new State('')
		const searchExample = new BrInput({
			name: 'demo-search',
			type: BrInput.Type.Search,
			placeholder: 'Search docs...',
			value: searchQuery,
			leading: new BrIcon(Search),
			trailing: State.computed<BrComponent<any> | undefined>(() => (
				searchQuery.value
					? new BrButton({
						variant: [BrButton.Variant.Icon],
						onCreate: (ref) => ref.setAttribute('aria-label', 'Clear search'),
						events: { click: () => searchQuery.set('') },
					}, [new BrIcon(Close)])
					: undefined
			)),
			style: { width: '16rem' },
		})

		const showPassword = new State(false)
		type _ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]
		const passwordExample = new BrInput({
			name: 'demo-password',
			type: State.computed<BrInputType>(() => (
				showPassword.value ? BrInput.Type.Text : BrInput.Type.Password
			)),
			value: 's3cr3t-pass',
			placeholder: 'Password',
			trailing: new BrButton({
				variant: State.computed<_ButtonVariant[]>(() => (
					showPassword.value
						? [BrButton.Variant.Icon, BrButton.Variant.Colored]
						: [BrButton.Variant.Icon]
				)),
				onCreate: (ref) => ref.setAttribute('aria-label', 'Toggle password visibility'),
				events: { click: () => showPassword.set(v => !v) },
			}, [new BrIcon(Visibility)]),
			style: { width: '16rem' },
		})

		const currencyExample = new BrInput({
			name: 'demo-amount',
			type: BrInput.Type.Number,
			inputMode: BrInput.InputMode.Decimal,
			placeholder: '0.00',
			value: '42.00',
			leading: new BrIcon(AttachMoney),
			trailing: new BrElement('span', {}, [new BrText('USD')]),
			style: { width: '14rem' },
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [previewInput],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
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
						new BrSwitch({
							name: 'demo-input-leading',
							checked: showLeading,
						}, [new BrText('Leading icon')]),
						new BrSwitch({
							name: 'demo-input-clear',
							checked: showClear,
						}, [new BrText('Trailing clear button')]),
						new BrSwitch({
							name: 'demo-input-disabled',
							checked: disabled,
						}, [new BrText('Disabled')]),
						new BrSwitch({
							name: 'demo-input-readonly',
							checked: readOnly,
						}, [new BrText('Read-only')]),
						new BrSwitch({
							name: 'demo-input-invalid',
							checked: invalid,
						}, [new BrText('Invalid (error)')]),
					]),
				],
			}),
			sectionBlock('Adornment Examples', [
				el('div', {
					attrs: { 'data-demo': 'row-wrap' },
				}, [searchExample, passwordExample, currencyExample]),
			], 'Common leading and trailing combinations: reactive clear, password toggle, and units.'),
		])
	},
}
