import type { ComponentChildren } from '../../components/_utils'
import type { DemoPage } from '../types'
import {
	Bookmark,
	FormatBold,
	FormatItalic,
	FormatUnderlined,
	ToggleOn,
} from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrCheckBox } from '../../components/checkbox'
import { BrElement } from '../../components/element'
import { BrIcon } from '../../components/icon'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import {
	BrToggleButton,
	type BrToggleButtonSize,
	type BrToggleButtonVariant,
} from '../../components/toggle-button'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANTS: { label: string, value: BrToggleButtonVariant }[] = [
	{ label: 'Filled', value: BrToggleButton.Variant.Filled },
	{ label: 'Tonal', value: BrToggleButton.Variant.Tonal },
	{ label: 'Colored', value: BrToggleButton.Variant.Colored },
	{ label: 'Transparent', value: BrToggleButton.Variant.Transparent },
	{ label: 'Outlined', value: BrToggleButton.Variant.Outlined },
	{ label: 'Icon', value: BrToggleButton.Variant.Icon },
]

const SIZES: { label: string, value: BrToggleButtonSize }[] = [
	{ label: 'Small', value: BrToggleButton.Size.Small },
	{ label: 'Medium', value: BrToggleButton.Size.Medium },
	{ label: 'Large', value: BrToggleButton.Size.Large },
]

/** Demo page definition for `BrToggleButton`. */
export const toggleButtonPage: DemoPage = {
	id: 'toggle-button',
	category: 'Actions',
	title: 'Toggle Button',
	subtitle: 'BrToggleButton',
	icon: ToggleOn,
	keywords: [
		'toggle',
		'toggle-button',
		'button',
		'checkbox',
		'pressed',
		'checked',
		'filled',
		'variant',
	],
	description: 'Checkbox-backed <label class="br:button"> toggle button wrapping '
		+ '<input type="checkbox"> and automatically applying variant="filled" when checked.',
	api: {
		importFrom: './components/toggle-button',
		exports: [
			'BrToggleButton',
			'type BrToggleButtonOptions',
			'type BrToggleButtonParts',
			'type BrToggleButtonVariant',
			'type BrToggleButtonSize',
			'type BrToggleButtonDefaultOptions',
		],
		signatures: [
			'new BrToggleButton(options?: BrToggleButtonOptions, children?: OptionalComponentChildren)',
			'new BrToggleButton.Default(defaults: BrToggleButtonDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'label'>",
		extendsPageId: 'element',
		domElement: '<label class="br:button"> > <input type="checkbox"> + children',
		rootClass: 'br:button',
		stylesheet: 'src/components/button.scss',
	},
	example: [
		"import { Bookmark } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrIcon } from './components/icon'",
		"import { BrToggleButton } from './components/toggle-button'",
		'',
		'const bookmarked = new State(false)',
		'',
		'const saveToggle = new BrToggleButton({',
		"\tname: 'bookmark',",
		'\tvariant: [BrToggleButton.Variant.Outlined],',
		'\tsize: BrToggleButton.Size.Medium,',
		'\tchecked: bookmarked,',
		'}, [',
		'\tnew BrIcon(Bookmark),',
		"\tState.computed(() => (bookmarked.value ? 'Bookmarked' : 'Bookmark')),",
		'])',
		'',
		'document.body.append(saveToggle.element())',
	].join('\n'),
	guides: [
		{
			title: 'Checkbox Semantics with Automatic Filled Active Styling',
			paragraphs: [
				'`BrToggleButton` renders a `<label class="br:button">` containing a visually '
					+ 'hidden `<input type="checkbox">` overlay (`pointer-events: auto`) followed by '
					+ 'direct button children. Clicking anywhere on the button or pressing Space '
					+ 'toggles the underlying checkbox natively and participates in HTML form '
					+ 'submission.',
				'While `checked` is `false`, `br:variant` renders your configured `options.variant` '
					+ 'tokens. When `checked` becomes `true`, `br:variant` automatically switches to '
					+ '`filled` — or `icon filled` if `BrToggleButton.Variant.Icon` is included — '
					+ 'and restores your configured tokens on uncheck.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'label'>",
	options: [
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Optional static or reactive child components (icons, text, reactive slots).',
		},
		{
			name: 'checked',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Initial or two-way reactive toggle State<boolean>. Switches br:variant to filled when true.',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<BrToggleButtonVariant[]>',
			description: 'Unchecked br:variant tokens (icon is also preserved alongside filled when checked).',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrToggleButtonSize>',
			defaultValue: "'medium'",
			description: 'Height and icon scale preset written to br:size: small, medium, or large.',
		},
		{
			name: 'disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables the underlying checkbox input and applies muted button styling.',
		},
		{
			name: 'required',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Marks the underlying checkbox as required for form constraint validation.',
		},
		{
			name: 'id / name / value',
			type: 'OptionalStateData<string>',
			description: 'Native form input attributes applied to the inner `<input>` (value defaults to "on").',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'ARIA labeling attributes applied directly to the inner `<input>`.',
		},
		{
			name: 'ariaInvalid',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Sets aria-invalid="true" on `<input>` and highlights the button border/focus outline with error tokens.',
		},
		{
			name: 'parts',
			type: 'BrToggleButtonParts',
			description: 'Optional BrElementOptions for the internal `<input type="checkbox">` element.',
		},
	],
	methods: [
		{ name: 'input', signature: 'btn.input', returns: 'HTMLInputElement | undefined', description: 'Underlying `<input type="checkbox">` element.' },
		{ name: 'checked', signature: 'btn.checked (get / set)', returns: 'boolean', description: 'Gets or sets the checked state, updates `br:variant`, and syncs `options.checked`.' },
		{ name: 'name', signature: 'btn.name', returns: 'string', description: 'Configured form control `name`.' },
		{ name: 'value', signature: 'btn.value', returns: 'string', description: 'Configured form `value` (defaults to `\'on\'` when unset).' },
		{ name: 'toggle', signature: 'btn.toggle(force?: boolean)', returns: 'boolean', description: 'Toggles `checked` (or forces `force`) and returns the resulting boolean.' },
	],
	constants: [
		{
			name: 'Re-exported from BrButton',
			entries: [
				{ key: 'Classes.Button', value: "'br:button'" },
				{ key: 'Attributes.Variant / Size', value: "'br:variant' / 'br:size'" },
				{ key: 'Variant', value: 'Filled, Tonal, Colored, Transparent, Outlined, Icon' },
				{ key: 'Size', value: 'Small, Medium, Large' },
			],
		},
	],
	accessibility: {
		summary: 'Uses a native `<input type="checkbox">` inside `<label>` for Space activation, form submission, and focus-visible outlines.',
		aria: [
			{ attr: 'aria-label', description: 'Recommended when using `BrToggleButton.Variant.Icon` without visible label text.' },
			{ attr: 'aria-invalid="true"', description: 'Applied to `<input>` when `ariaInvalid` is `true`.' },
		],
		keyboard: [
			{ keys: ['Space'], description: 'Toggles the checkbox and updates `br:variant` while focused.' },
		],
	},
	related: ['button', 'link-button', 'checkbox', 'switch', 'default'],
	render: () => {
		const checked = new State(false)
		const disabled = new State(false)
		const withIcon = new State(true)
		const withLabel = new State(true)
		const activeSize = new State<BrToggleButtonSize>(BrToggleButton.Size.Medium)
		const variantStates = new Map<BrToggleButtonVariant, State<boolean>>([
			[BrToggleButton.Variant.Filled, new State(false)],
			[BrToggleButton.Variant.Tonal, new State(false)],
			[BrToggleButton.Variant.Colored, new State(false)],
			[BrToggleButton.Variant.Transparent, new State(false)],
			[BrToggleButton.Variant.Outlined, new State(true)],
			[BrToggleButton.Variant.Icon, new State(false)],
		])

		const activeVariants = State.computed(() => (
			VARIANTS
				.filter(v => variantStates.get(v.value)?.value)
				.map(v => v.value)
		))

		const previewChildren = State.computed(() => {
			const items: ComponentChildren = []
			if (withIcon.value) {
				items.push(new BrIcon(Bookmark))
			}
			if (withLabel.value) {
				items.push(State.computed(() => (checked.value ? 'Bookmarked' : 'Bookmark')))
			}
			return items
		})

		const previewBtn = new BrToggleButton({
			name: 'demo-toggle-preview',
			variant: activeVariants,
			size: activeSize,
			checked,
			disabled,
			ariaLabel: 'Toggle bookmark',
		}, previewChildren)

		const variantChecks = VARIANTS.map(v => (
			new BrCheckBox({
				name: `demo-tbtn-var-${v.value}`,
				checked: variantStates.get(v.value),
			}, [v.label])
		))

		const sizeRadios = SIZES.map(s => {
			const isSelected = new State(s.value === BrToggleButton.Size.Medium)
			isSelected.subscribe(v => v && activeSize.set(s.value))
			return new BrRadioButton({
				name: 'demo-toggle-button-size',
				value: s.value,
				checked: isSelected,
			}, [s.label])
		})

		const bold = new State(true)
		const italic = new State(false)
		const underlined = new State(false)
		const pinned = new State(false)

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [previewBtn],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`checked=${checked.value} • `
							+ `effectiveVariant=[${checked.value
								? (activeVariants.value.includes(BrToggleButton.Variant.Icon)
									? 'icon, filled'
									: 'filled')
								: (activeVariants.value.join(', ') || 'none')}] • `
							+ `Size: ${activeSize.value}`
						)),
					]),
				],
				controls: [
					controlField('Unchecked Variants', variantChecks),
					controlField('Size', sizeRadios),
					controlField('State & Content', [
						new BrSwitch({
							name: 'demo-tbtn-checked',
							checked,
						}, ['Checked']),
						new BrSwitch({
							name: 'demo-tbtn-icon',
							checked: withIcon,
						}, ['Leading icon']),
						new BrSwitch({
							name: 'demo-tbtn-label',
							checked: withLabel,
						}, ['Show label']),
						new BrSwitch({
							name: 'demo-tbtn-disabled',
							checked: disabled,
						}, ['Disabled']),
					]),
				],
			}),
			sectionBlock('Formatting Toolbar Example', [
				el('div', { attrs: { 'data-demo': 'row-wrap' } }, [
					new BrToggleButton({
						name: 'fmt-bold',
						variant: [BrToggleButton.Variant.Icon, BrToggleButton.Variant.Outlined],
						checked: bold,
						ariaLabel: 'Bold',
					}, [new BrIcon(FormatBold)]),
					new BrToggleButton({
						name: 'fmt-italic',
						variant: [BrToggleButton.Variant.Icon, BrToggleButton.Variant.Outlined],
						checked: italic,
						ariaLabel: 'Italic',
					}, [new BrIcon(FormatItalic)]),
					new BrToggleButton({
						name: 'fmt-underline',
						variant: [BrToggleButton.Variant.Icon, BrToggleButton.Variant.Outlined],
						checked: underlined,
						ariaLabel: 'Underline',
					}, [new BrIcon(FormatUnderlined)]),
					new BrToggleButton({
						name: 'fmt-pin',
						variant: [BrToggleButton.Variant.Tonal],
						checked: pinned,
					}, [
						new BrIcon(Bookmark),
						State.computed(() => (pinned.value ? 'Pinned' : 'Pin')),
					]),
				]),
			], 'Icon-only formatting buttons retain the square icon token alongside filled when checked.'),
		])
	},
}
