import type { DemoPage } from '../types'
import type { BrComboBoxSize, BrComboBoxVariant } from '../../components/combobox'
import {
	Database,
	ExpandAll,
	Filter,
	Home,
	Palette,
	Person,
	RocketLaunch,
	School,
	Settings,
	Work,
} from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrComboBox, BrComboBoxGroup, BrComboBoxItem } from '../../components/combobox'
import { BrComponent } from '../../components/component'
import { BrElement } from '../../components/element'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANT_OPTIONS: { label: string, value: BrComboBoxVariant }[] = [
	{ label: 'Outlined', value: BrComboBox.Variant.Outlined },
	{ label: 'Tonal', value: BrComboBox.Variant.Tonal },
	{ label: 'Transparent', value: BrComboBox.Variant.Transparent },
]

const SIZE_OPTIONS: { label: string, value: BrComboBoxSize }[] = [
	{ label: 'Small', value: BrComboBox.Size.Small },
	{ label: 'Medium', value: BrComboBox.Size.Medium },
	{ label: 'Large', value: BrComboBox.Size.Large },
]

const PREVIEW_PAGES: {
	value    : string
	label    : string
	icon     : string
	disabled?: boolean
}[] = [
	{ value: 'overview', label: 'Overview', icon: Home },
	{ value: 'profile', label: 'Profile', icon: Person },
	{ value: 'theme', label: 'Appearance', icon: Palette },
	{ value: 'data', label: 'Data Sources', icon: Database },
	{ value: 'settings', label: 'Settings', icon: Settings },
	{ value: 'legacy', label: 'Legacy Export (disabled)', icon: Work, disabled: true },
]

const ROLE_ICON_MAP: Record<string, string> = {
	engineer: RocketLaunch,
	designer: Palette,
	researcher: School,
}

/** Demo page definition for `BrComboBox`. */
export const comboboxPage: DemoPage = {
	id: 'combobox',
	category: 'Form Controls',
	title: 'ComboBox',
	subtitle: 'BrComboBox',
	icon: ExpandAll,
	keywords: [
		'combobox',
		'select',
		'dropdown',
		'autocomplete',
		'listbox',
		'option',
		'searchable',
		'BrComboBoxItem',
		'BrComboBoxGroup',
	],
	description: 'Custom single-select combobox built on BrPopover and small BrButton '
		+ 'options (BrComboBoxItem), with full WAI-ARIA keyboard navigation and optional '
		+ 'popover search filtering.',
	api: {
		importFrom: './components/combobox',
		exports: [
			'BrComboBox',
			'BrComboBoxItem',
			'BrComboBoxGroup',
			'type BrComboBoxOptions',
			'type BrComboBoxParts',
			'type BrComboBoxItemOptions',
			'type BrComboBoxItemParts',
			'type BrComboBoxGroupOptions',
			'type BrComboBoxGroupParts',
		],
		signatures: [
			'new BrComboBox<T extends string = string>(options: BrComboBoxOptions<T>, children: BrComboBoxChildren)',
			'new BrComboBoxItem<T extends string = string>(options: BrComboBoxItemOptions<T>, children: BrComboBoxChildren)',
			'new BrComboBoxGroup(label: StateData<string>, options: BrComboBoxGroupOptions, children: BrComboBoxChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:combobox"> > <button role="combobox"> + <BrPopover role="listbox">',
		rootClass: 'br:combobox',
		stylesheet: 'src/components/combobox.scss',
	},
	example: [
		"import { Home, Palette, Settings } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrComboBox, BrComboBoxGroup, BrComboBoxItem } from './components/combobox'",
		"import { BrIcon } from './components/icon'",
		"import { BrText } from './components/text'",
		'',
		"const selected = new State<string | undefined>('home')",
		'',
		'const combo = new BrComboBox({',
		"\tname: 'section',",
		'\tvalue: selected,',
		'\tsearchable: true,',
		"\tplaceholder: 'Choose section...',",
		'}, [',
		"\tnew BrComboBoxGroup('Navigation', {}, [",
		"\t\tnew BrComboBoxItem({ value: 'home' }, [new BrIcon(Home), new BrText('Home')]),",
		'\t\tnew BrComboBoxItem({',
		"\t\t\tvalue: 'theme',",
		"\t\t\tkeywords: ['colors', 'dark'],",
		"\t\t}, [new BrIcon(Palette), new BrText('Theme')]),",
		'\t]),',
		"\tnew BrComboBoxGroup('System', {}, [",
		'\t\tnew BrComboBoxItem({',
		"\t\t\tvalue: 'settings',",
		"\t\t}, [new BrIcon(Settings), new BrText('Settings')]),",
		'\t]),',
		'])',
		'',
		'document.body.append(combo.element())',
	].join('\n'),
	guides: [
		{
			title: 'Architecture Without <select>',
			paragraphs: [
				'`BrComboBox` avoids native `<select>` limitations by pairing a `BrInput`-styled '
					+ '`<button role="combobox">` trigger with an embedded `BrPopover` (`mode: \'auto\'`). '
					+ 'The popover hosts a scrollable `[role="listbox"]` of small `BrButton`-styled '
					+ '`BrComboBoxItem` options (`br:size="small"`, `role="option"`, `tabindex="-1"`, '
					+ 'and trailing `Check` icon) plus an optional sticky small `BrInput` search bar.',
				'When `options.name` is non-empty, `BrComboBox` syncs an `<input type="hidden">` '
					+ 'with the selected string value for standard HTML `<form>` submission, and '
					+ 'sets `--br-combobox-width` automatically so the popover matches trigger width.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<T>',
			description: 'Initial or two-way reactive selected string value synchronized on selection.',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Initial or two-way reactive popover open state.',
		},
		{
			name: 'placeholder',
			type: 'OptionalStateData<string>',
			description: 'Trigger display text when no option matches the current value.',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<BrComboBoxVariant>',
			defaultValue: "'outlined'",
			description: 'Trigger surface preset: outlined, tonal, or transparent.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrComboBoxSize>',
			defaultValue: "'medium'",
			description: 'Trigger height and typography scale: small, medium, or large.',
		},
		{
			name: 'leading',
			type: 'BrInputSlot',
			description: 'Static or reactive leading adornment displayed inside the trigger button.',
		},
		{
			name: 'renderSelected',
			type: '(item: BrComboBoxItem<T>) => StateData<BrComponent<any>>[]',
			description: 'Custom renderer controlling how the selected item appears inside the trigger.',
		},
		{
			name: 'searchable',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Renders a sticky small BrInput search field at the top of the popover.',
		},
		{
			name: 'searchPlaceholder',
			type: 'OptionalStateData<string>',
			defaultValue: "'Search...'",
			description: 'Placeholder text shown inside the popover search input.',
		},
		{
			name: 'searchQuery',
			type: 'OptionalStateData<string>',
			defaultValue: "''",
			description: 'Controlled or two-way reactive search query string.',
		},
		{
			name: 'filter',
			type: '(item: BrComboBoxItem<T>, query: string) => boolean',
			description: 'Custom option matching predicate (defaults to substring match on label & keywords).',
		},
		{
			name: 'emptyText',
			type: 'OptionalStateData<string>',
			defaultValue: "'No results found'",
			description: 'Status message rendered in [role="status"] when search matches zero options.',
		},
		{
			name: 'position / gap',
			type: 'BrPopoverPosition / number',
			defaultValue: "'center-bottom-to-right' / 4",
			description: 'Placement preset and gap passed to the embedded BrPopover.',
		},
		{
			name: 'id / name / disabled / required / ariaLabel / ariaLabelledBy / ariaDescribedBy / ariaInvalid',
			type: 'OptionalStateData<string | boolean>',
			description: 'Control identification, form submission name, validation flags, and ARIA attributes.',
		},
		{
			name: 'onChange',
			type: '(value, item) => unknown',
			description: 'Callback invoked when user interaction changes the selected value.',
		},
		{
			name: 'parts',
			type: 'BrComboBoxParts',
			description: 'Optional BrElementOptions for internal trigger, leading, value, listbox, empty, and hiddenInput elements.',
		},
	],
	optionGroups: [
		{
			title: 'BrComboBoxItemOptions<T> & BrComboBoxGroupOptions',
			options: [
				{ name: 'value (Item, required)', type: 'StateData<T>', description: 'Unique string value associated with this option.' },
				{ name: 'label (Item)', type: 'OptionalStateData<string>', description: 'Explicit search/display label (falls back to item text content).' },
				{ name: 'keywords (Item)', type: 'OptionalStateData<readonly string[]>', description: 'Additional search terms matched by default filter.' },
				{ name: 'disabled (Item)', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Disables selection and skips option during keyboard navigation.' },
				{ name: 'id (Item / Group)', type: 'OptionalStateData<string>', description: 'Optional custom DOM id (auto-generated for aria-activedescendant when omitted).' },
				{ name: 'parts (Item)', type: 'BrComboBoxItemParts', description: 'Optional BrElementOptions for the internal content <span> inside the option.' },
				{ name: 'parts (Group)', type: 'BrComboBoxGroupParts', description: 'Optional BrElementOptions for internal heading and body elements.' },
			],
		},
	],
	methods: [
		{ name: 'trigger', signature: 'combo.trigger', returns: 'HTMLButtonElement | undefined', description: 'Underlying trigger `<button role="combobox">` element.' },
		{ name: 'popover', signature: 'combo.popover', returns: 'BrPopover | undefined', description: 'Embedded `BrPopover` instance hosting the listbox.' },
		{ name: 'searchInput', signature: 'combo.searchInput', returns: 'BrInput | undefined', description: 'Inner small `BrInput` search bar while `searchable` is active.' },
		{ name: 'value', signature: 'combo.value (get / set)', returns: 'T | undefined', description: 'Gets or sets the selected option value (syncing `options.value` and hidden `<input>`).' },
		{ name: 'selectedItem', signature: 'combo.selectedItem', returns: 'BrComboBoxItem<T> | undefined', description: 'Currently selected `BrComboBoxItem` matching `.value`.' },
		{ name: 'items', signature: 'combo.items', returns: 'BrComboBoxItem<T>[]', description: 'All mounted `BrComboBoxItem` instances in DOM order.' },
		{ name: 'isOpen / disabled / searchable / name', signature: 'combo.isOpen / disabled / searchable / name', returns: 'boolean | string', description: 'Live read-only getters reflecting combobox state.' },
		{ name: 'open / close / toggle', signature: 'combo.open() / close() / toggle(force?)', returns: 'void | boolean', description: 'Imperatively opens, closes, or toggles the combobox popover.' },
		{ name: 'focus / blur', signature: 'combo.focus(opts?) / blur()', returns: 'void', description: 'Focuses/blurs the search input while open and searchable, or the trigger otherwise.' },
		{ name: 'BrComboBoxItem getters', signature: 'item.value / label / keywords / disabled / selected / active / itemId', returns: 'various', description: 'Read-only metadata and state getters on each option item.' },
		{ name: 'BrComboBoxGroup.label', signature: 'group.label', returns: 'string', description: 'Resolved heading string of the option group.' },
	],
	constants: [
		{
			name: 'BrComboBox.Classes, Attributes & CSSVars',
			entries: [
				{ key: 'Classes.ComboBox', value: "'br:combobox'" },
				{ key: 'Attributes.Variant / Size / Placeholder', value: "'br:variant' / 'br:size' / 'br:placeholder'" },
				{ key: 'CSSVars.Width', value: "'--br-combobox-width'" },
				{ key: 'Variant / Size', value: 'Outlined/Tonal/Transparent · Small/Medium/Large' },
			],
		},
		{
			name: 'BrComboBoxItem Constants',
			entries: [
				{ key: 'Classes.Button', value: "'br:button'" },
				{ key: 'Attributes.Active / Size', value: "'br:active' / 'br:size'" },
			],
		},
	],
	accessibility: {
		summary: 'Follows the WAI-ARIA Combobox pattern with `aria-haspopup="listbox"`, `aria-activedescendant`, `role="group"`, and polite live-region empty status.',
		aria: [
			{ attr: 'role="combobox"', description: 'Applied to the `<button>` trigger (and the inner `<input>` while searchable popover is open) with `aria-expanded` and `aria-controls`.' },
			{ attr: 'role="listbox" / role="option"', description: 'Listbox container and option buttons (`tabindex="-1"`, `aria-selected`, `aria-disabled`).' },
			{ attr: 'role="group" + aria-labelledby', description: 'Applied to each `BrComboBoxGroup` pointing to its heading element.' },
			{ attr: 'role="status" + aria-live="polite"', description: 'Announces `emptyText` when filtering yields zero visible items.' },
		],
		keyboard: [
			{ keys: ['Enter', 'Space', 'ArrowDown'], context: 'Closed', description: 'Opens popover and highlights selected (or first enabled) option.' },
			{ keys: ['ArrowUp'], context: 'Closed', description: 'Opens popover and highlights selected (or last enabled) option.' },
			{ keys: ['Home', 'End'], context: 'Closed', description: 'Opens popover to first or last enabled option.' },
			{ keys: ['ArrowDown', 'ArrowUp'], context: 'Open', description: 'Moves active highlight across visible enabled options (wrapping around bounds).' },
			{ keys: ['PageDown', 'PageUp'], context: 'Open', description: 'Jumps active highlight by 10 items clamped to visible list bounds.' },
			{ keys: ['Home', 'End'], context: 'Open', description: 'Jumps to first/last enabled item (when `searchable: false` or search query is empty).' },
			{ keys: ['Enter'], context: 'Open', description: 'Selects active option, closes popover, and restores focus to trigger.' },
			{ keys: ['Alt', 'ArrowUp'], context: 'Open', description: 'Commits active option (or closes) and returns focus to trigger.' },
			{ keys: ['Escape'], context: 'Open', description: 'Closes popover without changing selection and restores trigger focus.' },
			{ keys: ['Tab'], context: 'Open', description: 'Closes popover and continues natural focus traversal.' },
		],
	},
	related: ['popover', 'input', 'button', 'radio-button'],
	render: () => {
		const value = new State<string | undefined>('overview')
		const open = new State(false)
		const variant = new State<BrComboBoxVariant>(BrComboBox.Variant.Outlined)
		const size = new State<BrComboBoxSize>(BrComboBox.Size.Medium)
		const searchable = new State(true)
		const showLeading = new State(false)
		const disabled = new State(false)
		const invalid = new State(false)

		const leadingSlot = State.computed<BrComponent<any> | undefined>(() => (
			showLeading.value ? new BrIcon(Filter) : undefined
		))

		const previewCombo = new BrComboBox(
			{
				name: 'demo-combobox-preview',
				value,
				open,
				variant,
				size,
				searchable,
				leading: leadingSlot,
				disabled,
				ariaInvalid: invalid,
				placeholder: 'Select a page...',
				ariaLabel: 'Interactive combobox preview',
				style: {
					width: '100%',
					'max-width': '22rem',
				},
			},
			PREVIEW_PAGES.map(item => (
				new BrComboBoxItem({
					value: item.value,
					label: item.label,
					disabled: item.disabled,
				}, [
					new BrIcon(item.icon),
					new BrText(item.label),
				])
			))
		)

		const variantRadios = VARIANT_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrComboBox.Variant.Outlined)
			checked.subscribe(v => v && variant.set(opt.value))
			return new BrRadioButton({
				name: 'demo-combobox-variant',
				value: opt.value,
				checked,
			}, [new BrText(opt.label)])
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrComboBox.Size.Medium)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-combobox-size',
				value: opt.value,
				checked,
			}, [new BrText(opt.label)])
		})

		const timezoneValue = new State<string | undefined>('utc+7')
		const groupedExample = new BrComboBox({
			name: 'demo-combobox-timezone',
			value: timezoneValue,
			searchable: true,
			searchPlaceholder: 'Search city or keyword...',
			placeholder: 'Choose timezone...',
			ariaLabel: 'Timezone selector',
			style: { width: '16rem' },
		}, [
			new BrComboBoxGroup('Asia-Pacific', {}, [
				new BrComboBoxItem({
					value: 'utc+7',
					keywords: ['indonesia', 'wib', 'asia'],
				}, [new BrText('Jakarta (UTC+7)')]),
				new BrComboBoxItem({
					value: 'utc+9',
					keywords: ['japan', 'jst', 'asia'],
				}, [new BrText('Tokyo (UTC+9)')]),
			]),
			new BrComboBoxGroup('Americas & Europe', {}, [
				new BrComboBoxItem({
					value: 'utc+0',
					keywords: ['uk', 'gmt', 'europe'],
				}, [new BrText('London (UTC+0)')]),
				new BrComboBoxItem({
					value: 'utc-5',
					keywords: ['us', 'est', 'america'],
				}, [new BrText('New York (UTC-5)')]),
			]),
		])

		const roleValue = new State<string | undefined>('engineer')
		const richTriggerExample = new BrComboBox({
			name: 'demo-combobox-role',
			value: roleValue,
			placeholder: 'Select role...',
			ariaLabel: 'Role with custom trigger display',
			renderSelected: (item) => {
				const icon = ROLE_ICON_MAP[item.value]
				return icon
					? [new BrIcon(icon), new BrElement('span', {}, [new BrText(item.label)])]
					: [new BrElement('span', {}, [new BrText(item.label)])]
			},
			style: { width: '16rem' },
		}, [
			new BrComboBoxItem({ value: 'engineer' }, [
				new BrIcon(RocketLaunch),
				new BrText('Software Engineer'),
			]),
			new BrComboBoxItem({ value: 'designer' }, [
				new BrIcon(Palette),
				new BrText('Product Designer'),
			]),
			new BrComboBoxItem({ value: 'researcher' }, [
				new BrIcon(School),
				new BrText('Researcher'),
			]),
		])

		return el('div', {attrs: { 'data-demo': 'stack' }}, [
			playground({
				preview: [previewCombo],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`value=${value.value ?? 'undefined'} • open=${open.value} • `
							+ `variant=${variant.value} • size=${size.value} • `
							+ `searchable=${searchable.value}`
						))),
					]),
				],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Options & Flags', [
						new BrSwitch({
							name: 'demo-combobox-searchable',
							checked: searchable,
						}, [new BrText('Searchable popover')]),
						new BrSwitch({
							name: 'demo-combobox-leading',
							checked: showLeading,
						}, [new BrText('Leading icon')]),
						new BrSwitch({
							name: 'demo-combobox-disabled',
							checked: disabled,
						}, [new BrText('Disabled')]),
						new BrSwitch({
							name: 'demo-combobox-invalid',
							checked: invalid,
						}, [new BrText('Invalid (error)')]),
					]),
				],
			}),
			sectionBlock('Grouped Search & Custom Trigger', [
				el('div', {attrs: { 'data-demo': 'row-wrap' }}, [groupedExample, richTriggerExample]),
			], 'Searchable BrComboBoxGroup sections with keyword matching alongside '
				+ 'renderSelected trigger customization.'),
		])
	},
}
