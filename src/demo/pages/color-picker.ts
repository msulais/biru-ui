import type { DemoPage } from '../types'
import { Palette } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrColorPicker } from '../../components/color-picker/color-picker'
import { BrElement } from '../../components/element/element'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

/** Demo page definition for `BrColorPicker`. */
export const colorPickerPage: DemoPage = {
	id: 'color-picker',
	category: 'Overlays',
	title: 'Color Picker',
	subtitle: 'BrColorPicker',
	icon: Palette,
	keywords: ['color', 'picker', 'popover', 'swatch', 'palette'],
	description: 'Popover-backed color picker extending BrPopover and hosting BrColorPickerView '
		+ 'for anchor-positioned color selection.',
	api: {
		importFrom: './components/color-picker/color-picker',
		exports: [
			'BrColorPicker',
			'type BrColorPickerOptions',
			'type BrColorPickerOpenOptions',
			'type BrColorPickerDefaultOptions',
		],
		signatures: [
			'new BrColorPicker(options?: BrColorPickerOptions)',
			'BrColorPicker.open(picker: BrColorPicker, options?: BrColorPickerOpenOptions): Promise<void>',
		],
		extends: 'BrPopover',
		extendsPageId: 'popover',
		domElement: '<div popover role="dialog" class="br:popover br:color-picker">',
		rootClass: 'br:color-picker',
		stylesheet: 'src/components/color-picker/color-picker.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrButton } from './components/button/button'",
		"import { BrColorPicker } from './components/color-picker/color-picker'",
		'',
		"const color = new State('#01427f')",
		'const picker = new BrColorPicker({ value: color, alpha: true })',
		'',
		'const trigger = new BrButton({',
		'\tvariant: [BrButton.Variant.Outlined],',
		'\tevents: { click: (ev) => BrColorPicker.open(picker, { anchor: ev.currentTarget as HTMLElement }) },',
		"}, ['Pick Color'])",
	].join('\n'),
	options: [
		{ name: 'value', type: 'OptionalStateData<string>', defaultValue: "'#01427f'", description: 'Reactive or static color string forwarded to BrColorPickerView.' },
		{ name: 'format', type: 'OptionalStateData<ColorFormat>', defaultValue: "'hex'", description: 'Active color string notation.' },
		{ name: 'alpha', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Enables the alpha slider inside the popover.' },
		{ name: 'swatches', type: 'OptionalStateData<readonly string[]>', description: 'Optional list of swatch preset colors.' },
		{ name: 'position', type: 'OptionalStateData<BrPopoverPosition>', defaultValue: "'center-bottom-to-right'", description: 'Popover placement preset relative to anchor.' },
		{ name: 'onClose', type: '() => unknown', description: 'Callback invoked when the popover closes.' },
	],
	methods: [
		{ name: 'view', signature: 'get view(): BrColorPickerView | undefined', description: 'Underlying BrColorPickerView instance while mounted.' },
		{ name: 'value', signature: 'get / set value(): string', description: 'Gets or sets the active color value.' },
		{ name: 'rgba', signature: 'get rgba(): RgbColor | undefined', description: 'Current RGBA channels while mounted.' },
	],
	constants: [
		{
			name: 'BrColorPicker.Classes',
			entries: [
				{ key: 'Popover', value: "'br:popover'" },
				{ key: 'ColorPicker', value: "'br:color-picker'" },
			],
		},
		{
			name: 'BrColorPicker.Format',
			entries: [
				{ key: 'Hex', value: "'hex'" },
				{ key: 'Rgb', value: "'rgb'" },
				{ key: 'Hsl', value: "'hsl'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="dialog"', description: 'Announces the color picker popover as a top-layer dialog.' },
		],
		keyboard: [
			{ keys: ['Escape'], context: 'Popover open', description: 'Closes the popover via native light-dismiss.' },
		],
	},
	related: ['color-picker-view', 'popover', 'button'],
	render: () => {
		const color = new State('#01427f')
		const alpha = new State(true)
		const picker = new BrColorPicker({
			value: color,
			alpha,
			swatches: ['#01427f', '#2563eb', '#16a34a', '#eab308', '#dc2626', '#9333ea'],
		})

		const swatchDot = el('span', {
			style: {
				'background-color': color,
				border: '1px solid rgba(var(--br-config-color-border-elevated))',
				'border-radius': '0.25rem',
				display: 'inline-block',
				height: '1rem',
				width: '1rem',
			},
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
							click: (ev) => BrColorPicker.open(picker, {
								anchor: ev.currentTarget as HTMLElement,
							}),
						},
					}, [swatchDot, color]),
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => `Selected color: ${color.value}`),
					]),
				],
				controls: [
					controlField('Options', [
						new BrSwitch({ name: 'demo-cp-alpha', checked: alpha }, ['Alpha channel']),
					]),
				],
			}),
		])
	},
}
