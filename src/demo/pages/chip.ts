import type { DemoPage } from '../types'
import {
	Add,
	FilterAlt,
	Label,
	Person,
	Star,
} from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import {
	BrFilterChip,
	BrInputChip,
	type BrChipVariant,
} from '../../components/chip/chip'
import { BrElement } from '../../components/element/element'
import { BrFor } from '../../components/for/for'
import { BrIcon } from '../../components/icon/icon'
import { BrInput } from '../../components/input/input'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANTS: { label: string, value: BrChipVariant }[] = [
	{ label: 'Outlined', value: BrFilterChip.Variant.Outlined },
	{ label: 'Tonal', value: BrFilterChip.Variant.Tonal },
]

const FILTER_ITEMS = [
	{ value: 'design', label: 'Design', icon: Star },
	{ value: 'frontend', label: 'Frontend', icon: Label },
	{ value: 'accessibility', label: 'Accessibility', icon: FilterAlt },
	{ value: 'performance', label: 'Performance', icon: Star },
	{ value: 'testing', label: 'Testing', icon: Label },
]

const INITIAL_TAGS = ['Alice', 'Bob', 'Charlie', 'Diana']

/** Demo page definition for `BrFilterChip` and `BrInputChip`. */
export const chipPage: DemoPage = {
	id: 'chip',
	category: 'Actions',
	title: 'Chip',
	subtitle: 'BrFilterChip · BrInputChip',
	icon: Label,
	keywords: [
		'chip',
		'filter',
		'input',
		'tag',
		'badge',
		'pill',
		'selection',
		'material',
	],
	description: 'Material Design 3 filter chips (checkbox-backed with optional checkmark) '
		+ 'and input chips (clickable/selectable with leading slot and controlled onRemove).',
	api: {
		importFrom: './components/chip/chip',
		exports: [
			'BrFilterChip',
			'BrInputChip',
			'type BrFilterChipOptions',
			'type BrInputChipOptions',
			'type BrChipVariant',
			'type BrChipSlot',
		],
		signatures: [
			'new BrFilterChip(options?: BrFilterChipOptions, children?: OptionalComponentChildren)',
			'new BrInputChip(options?: BrInputChipOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'label' | 'div'>",
		extendsPageId: 'element',
		domElement: '<label class="br:chip"> | <div class="br:chip">',
		rootClass: 'br:chip',
		stylesheet: 'src/components/chip/chip.scss',
	},
	example: [
		"import { Label } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrFilterChip, BrInputChip } from './components/chip/chip'",
		"import { BrIcon } from './components/icon/icon'",
		'',
		'const design = new State(true)',
		'',
		'const filterChip = new BrFilterChip({',
		"\tvalue: 'design',",
		'\tselected: design,',
		"}, 'Design')",
		'',
		'const inputChip = new BrInputChip({',
		'\tleading: new BrIcon(Label),',
		'\tselectable: true,',
		'\tonRemove: () => console.log("removed"),',
		"}, 'Priority')",
		'',
		'document.body.append(filterChip.element(), inputChip.element())',
	].join('\n'),
	guides: [
		{
			title: 'Filter Chips vs. Input Chips',
			paragraphs: [
				'`BrFilterChip` wraps a native `<input type="checkbox">` so it participates in '
					+ 'HTML form submission and Space toggling. When `selected` is `true`, it '
					+ 'automatically displays a leading checkmark icon (replacing any `leading` '
					+ 'slot) unless `showCheckmark: false` is set.',
				'`BrInputChip` represents discrete user input such as tags, recipients, or active '
					+ 'filters. It renders a clickable/selectable `<button br:action>` alongside an '
					+ 'optional `<button br:remove>`. Clicking remove or pressing `Backspace`/`Delete` '
					+ 'only fires `onRemove` — the chip never self-removes, keeping `State` and '
					+ '`BrFor` as the single source of truth.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'label'> / BrElementOptions<'div'>",
	options: [
		{
			name: 'variant',
			type: 'OptionalStateData<BrChipVariant>',
			defaultValue: "'outlined'",
			description: "Visual style preset: 'outlined' (default) or 'tonal'. Selected chips switch to accent fill.",
		},
		{
			name: 'selected',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Selection state for both BrFilterChip and BrInputChip (two-way synced with State<boolean>).',
		},
		{
			name: 'showCheckmark',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'BrFilterChip option to show/hide the automatic leading checkmark when selected.',
		},
		{
			name: 'leading / trailing',
			type: 'BrChipSlot',
			description: 'Optional adornment slots. Images inside leading automatically render as circular avatars.',
		},
		{
			name: 'selectable',
			type: 'OptionalStateData<boolean>',
			description: 'BrInputChip toggle behavior (defaults to true when selected is set; exposes aria-pressed).',
		},
		{
			name: 'removable / onRemove',
			type: 'OptionalStateData<boolean> / (ev) => unknown',
			description: 'BrInputChip trailing remove button and callback fired on click or Backspace/Delete.',
		},
	],
	methods: [
		{
			name: 'chip.toggle(force?)',
			signature: 'toggle(force?: boolean): boolean',
			description: 'Toggles selected state and returns the resulting boolean.',
		},
		{
			name: 'chip.focus(options?)',
			signature: 'focus(options?: FocusOptions): void',
			description: 'Moves focus to the underlying checkbox (BrFilterChip) or action button (BrInputChip).',
		},
	],
	constants: [
		{
			name: 'BrFilterChip.Variant / BrInputChip.Variant',
			entries: [
				{ key: 'Outlined', value: "'outlined'", note: 'Default bordered chip surface.' },
				{ key: 'Tonal', value: "'tonal'", note: 'Subtle neutral tonal surface when unselected.' },
			],
		},
	],
	accessibility: {
		summary: 'BrFilterChip uses a native <input type="checkbox"> and BrInputChip pairs a '
			+ 'primary <button br:action> with a localized <button br:remove>.',
		aria: [
			{ attr: 'aria-pressed', description: 'Set on BrInputChip action button when selectable.' },
			{ attr: 'aria-label', description: 'Applied to BrInputChip remove button (defaults to locale.common.remove).' },
		],
		keyboard: [
			{ keys: ['Space'], context: 'BrFilterChip', description: 'Toggles the underlying checkbox.' },
			{ keys: ['Enter', 'Space'], context: 'BrInputChip', description: 'Activates or selects the chip.' },
			{ keys: ['Backspace', 'Delete'], context: 'BrInputChip', description: 'Emits onRemove when removable.' },
		],
	},
	related: ['toggle-button', 'checkbox', 'button', 'input'],
	render() {
		const activeVariant = new State<BrChipVariant>(BrFilterChip.Variant.Outlined)
		const showCheckmark = new State(true)
		const withLeading = new State(false)
		const disabled = new State(false)
		const selectedStates = new Map<string, State<boolean>>(
			FILTER_ITEMS.map(item => [
				item.value,
				new State(item.value === 'design' || item.value === 'accessibility'),
			])
		)

		const filterRow = el('div', {
			attrs: { 'data-demo': 'row-wrap' },
			style: { maxWidth: '28rem' },
		}, FILTER_ITEMS.map(item => (
			new BrFilterChip({
				value: item.value,
				variant: activeVariant,
				selected: selectedStates.get(item.value),
				showCheckmark,
				disabled,
				leading: State.computed(() => (
					withLeading.value ? new BrIcon(item.icon) : undefined
				)),
			}, [item.label])
		)))

		const variantRadios = VARIANTS.map(v => {
			const isSelected = new State(v.value === BrFilterChip.Variant.Outlined)
			isSelected.subscribe(checked => checked && activeVariant.set(v.value))
			return new BrRadioButton({
				name: 'demo-chip-variant',
				value: v.value,
				checked: isSelected,
			}, [v.label])
		})

		// Input chips interactive section
		const tags = new State<string[]>([...INITIAL_TAGS])
		const selectedTag = new State<string | undefined>(undefined)
		const draftTag = new State('')
		const lastEvent = new State('Click a chip to select, or press × / Backspace to remove.')

		const addTag = () => {
			const next = draftTag.value.trim()
			if (!next || tags.value.includes(next)) {
				return
			}

			tags.set([...tags.value, next])
			draftTag.set('')
			lastEvent.set(`Added "${next}"`)
		}

		const inputChipRow = el('div', { attrs: { 'data-demo': 'row-wrap' } }, [
			new BrFor(tags, { key: (tag) => tag }, (tagState) => {
				const tag = tagState.value
				return new BrInputChip({
					value: tag,
					variant: activeVariant,
					selected: State.computed(() => selectedTag.value === tag),
					selectable: true,
					leading: new BrIcon(Person),
					onClick: () => lastEvent.set(`Clicked "${tag}"`),
					onSelect: (isSel) => selectedTag.set(isSel ? tag : undefined),
					onRemove: () => {
						tags.set(tags.value.filter(t => t !== tag))
						if (selectedTag.value === tag) {
							selectedTag.set(undefined)
						}

						lastEvent.set(`Removed "${tag}"`)
					},
				}, [tagState])
			}),
		])

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [filterRow],
				status: [
					new BrElement('p', {}, [
						State.computed(() => {
							const active = FILTER_ITEMS
								.filter(item => selectedStates.get(item.value)?.value)
								.map(item => item.value)
							return `Selected: [${active.join(', ')}] • Variant: ${activeVariant.value}`
						}),
					]),
				],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Options', [
						new BrSwitch({ name: 'demo-chip-check', checked: showCheckmark }, ['Show checkmark']),
						new BrSwitch({ name: 'demo-chip-leading', checked: withLeading }, ['Leading icon']),
						new BrSwitch({ name: 'demo-chip-disabled', checked: disabled }, ['Disabled']),
					]),
				],
			}),
			sectionBlock('Input Chips (Selectable & Controlled Removal)', [
				el('div', { attrs: { 'data-demo': 'stack' } }, [
					el('div', { attrs: { 'data-demo': 'row-wrap' } }, [
						new BrInput({
							value: draftTag,
							placeholder: 'Add a recipient...',
							inputEvents: {
								keydown: (ev) => {
									if (ev.key === 'Enter') {
										ev.preventDefault()
										addTag()
									}
								},
							},
						}),
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: addTag },
						}, [new BrIcon(Add), 'Add']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: {
								click: () => {
									tags.set([...INITIAL_TAGS])
									selectedTag.set(undefined)
									lastEvent.set('Reset tags')
								},
							},
						}, ['Reset']),
					]),
					inputChipRow,
					new BrElement('p', {}, [lastEvent]),
				]),
			], 'Clicking × or pressing Backspace/Delete emits onRemove; the parent updates State so BrFor removes the chip.'),
		])
	},
}
