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
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSpan } from '../../components/span'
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
	description: 'Custom single-select combobox built on BrPopover and small BrButton '
		+ 'options (BrComboBoxItem), with full WAI-ARIA keyboard navigation and optional '
		+ 'popover search filtering.',
	example: [
		"import { Home, Palette, Settings } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrComboBox, BrComboBoxGroup, BrComboBoxItem } from './components/combobox'",
		"import { BrIcon } from './components/icon'",
		"import { BrText } from './components/text'",
		'',
		"const selected = new State<string | undefined>('home')",
		'',
		'const combo = new BrComboBox([',
		"\tnew BrComboBoxGroup('Navigation', [",
		"\t\tnew BrComboBoxItem([new BrIcon(Home), new BrText('Home')], { value: 'home' }),",
		"\t\tnew BrComboBoxItem([new BrIcon(Palette), new BrText('Theme')], {",
		"\t\t\tvalue: 'theme',",
		"\t\t\tkeywords: ['colors', 'dark'],",
		'\t\t}),',
		'\t]),',
		"\tnew BrComboBoxGroup('System', [",
		"\t\tnew BrComboBoxItem([new BrIcon(Settings), new BrText('Settings')], {",
		"\t\t\tvalue: 'settings',",
		'\t\t}),',
		'\t]),',
		'], {',
		"\tname: 'section',",
		'\tvalue: selected,',
		'\tsearchable: true,',
		"\tplaceholder: 'Choose section...',",
		'})',
		'',
		'document.body.append(combo.element())',
	].join('\n'),
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<T>',
			description: 'Initial or two-way reactive selected value synchronized on selection.',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Initial or two-way reactive popover open state.',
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
			name: 'searchable',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Renders a sticky small BrInput search field at the top of the popover.',
		},
		{
			name: 'searchQuery / filter',
			type: 'OptionalStateData<string> / (item, query) => boolean',
			description: 'Reactive search text binding and custom match predicate.',
		},
		{
			name: 'leading / renderSelected',
			type: 'BrInputSlot / (item) => BrComponent[]',
			description: 'Leading trigger adornment and custom selected-value renderer.',
		},
		{
			name: 'disabled / required / ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables interaction, marks required, or applies error styling.',
		},
		{
			name: 'onChange',
			type: '(value, item) => unknown',
			description: 'Callback invoked when user interaction changes the selected value.',
		},
	],
	render: () => {
		const value = new State<string | undefined>('overview')
		const open = new State(false)
		const variant = new State<BrComboBoxVariant>(BrComboBox.Variant.Outlined)
		const size = new State<BrComboBoxSize>(BrComboBox.Size.Medium)
		const searchable = new State(true)
		const showLeading = new State(false)
		const disabled = new State(false)
		const invalid = new State(false)

		const leadingSlot = State.merge<BrComponent<any> | undefined>(() => (
			showLeading.value ? new BrIcon(Filter) : undefined
		))

		const previewCombo = new BrComboBox(
			PREVIEW_PAGES.map(item => (
				new BrComboBoxItem([
					new BrIcon(item.icon),
					new BrText(item.label),
				], {
					value: item.value,
					label: item.label,
					disabled: item.disabled,
				})
			)),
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
			}
		)

		const variantRadios = VARIANT_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrComboBox.Variant.Outlined)
			checked.subscribe(v => v && variant.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-combobox-variant',
				value: opt.value,
				checked,
			})
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrComboBox.Size.Medium)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-combobox-size',
				value: opt.value,
				checked,
			})
		})

		const timezoneValue = new State<string | undefined>('utc+7')
		const groupedExample = new BrComboBox([
			new BrComboBoxGroup('Asia-Pacific', [
				new BrComboBoxItem([new BrText('Jakarta (UTC+7)')], {
					value: 'utc+7',
					keywords: ['indonesia', 'wib', 'asia'],
				}),
				new BrComboBoxItem([new BrText('Tokyo (UTC+9)')], {
					value: 'utc+9',
					keywords: ['japan', 'jst', 'asia'],
				}),
			]),
			new BrComboBoxGroup('Americas & Europe', [
				new BrComboBoxItem([new BrText('London (UTC+0)')], {
					value: 'utc+0',
					keywords: ['uk', 'gmt', 'europe'],
				}),
				new BrComboBoxItem([new BrText('New York (UTC-5)')], {
					value: 'utc-5',
					keywords: ['us', 'est', 'america'],
				}),
			]),
		], {
			name: 'demo-combobox-timezone',
			value: timezoneValue,
			searchable: true,
			searchPlaceholder: 'Search city or keyword...',
			placeholder: 'Choose timezone...',
			ariaLabel: 'Timezone selector',
			style: { width: '16rem' },
		})

		const roleValue = new State<string | undefined>('engineer')
		const richTriggerExample = new BrComboBox([
			new BrComboBoxItem([
				new BrIcon(RocketLaunch),
				new BrText('Software Engineer'),
			], { value: 'engineer' }),
			new BrComboBoxItem([
				new BrIcon(Palette),
				new BrText('Product Designer'),
			], { value: 'designer' }),
			new BrComboBoxItem([
				new BrIcon(School),
				new BrText('Researcher'),
			], { value: 'researcher' }),
		], {
			name: 'demo-combobox-role',
			value: roleValue,
			placeholder: 'Select role...',
			ariaLabel: 'Role with custom trigger display',
			renderSelected: (item) => {
				const icon = ROLE_ICON_MAP[item.value]
				return icon
					? [new BrIcon(icon), new BrSpan(item.label)]
					: [new BrSpan(item.label)]
			},
			style: { width: '16rem' },
		})

		return el('div', [
			playground({
				preview: [previewCombo],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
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
						new BrSwitch([new BrText('Searchable popover')], {
							name: 'demo-combobox-searchable',
							checked: searchable,
						}),
						new BrSwitch([new BrText('Leading icon')], {
							name: 'demo-combobox-leading',
							checked: showLeading,
						}),
						new BrSwitch([new BrText('Disabled')], {
							name: 'demo-combobox-disabled',
							checked: disabled,
						}),
						new BrSwitch([new BrText('Invalid (error)')], {
							name: 'demo-combobox-invalid',
							checked: invalid,
						}),
					]),
				],
			}),
			sectionBlock('Grouped Search & Custom Trigger', [
				el('div', [groupedExample, richTriggerExample], {
					attrs: { 'data-demo': 'row-wrap' },
				}),
			], 'Searchable BrComboBoxGroup sections with keyword matching alongside '
				+ 'renderSelected trigger customization.'),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
