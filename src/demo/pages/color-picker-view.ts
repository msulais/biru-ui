import type { DemoPage } from '../types'
import type { ColorFormat } from '../../components/color-picker-view/color-picker-view'
import { Colorize } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrColorPickerView } from '../../components/color-picker-view/color-picker-view'
import { BrElement } from '../../components/element/element'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const FORMAT_OPTIONS: { label: string, value: ColorFormat }[] = [
	{ label: 'HEX', value: BrColorPickerView.Format.Hex },
	{ label: 'RGB', value: BrColorPickerView.Format.Rgb },
	{ label: 'HSL', value: BrColorPickerView.Format.Hsl },
]

const SWATCH_PRESETS = [
	'#01427f',
	'#2563eb',
	'#0891b2',
	'#16a34a',
	'#eab308',
	'#ea580c',
	'#dc2626',
	'#9333ea',
]

/** Demo page definition for `BrColorPickerView`. */
export const colorPickerViewPage: DemoPage = {
	id: 'color-picker-view',
	category: 'Form Controls',
	title: 'Color Picker View',
	subtitle: 'BrColorPickerView',
	icon: Colorize,
	keywords: ['color', 'picker', 'hex', 'rgb', 'hsl', 'hsv', 'alpha', 'swatches', 'eyedropper'],
	description: 'Inline color picker surface with a 2D saturation/brightness spectrum, '
		+ 'hue and alpha sliders, single HEX/RGB/HSL input, eyedropper, clipboard copy, and preset swatches.',
	api: {
		importFrom: './components/color-picker-view/color-picker-view',
		exports: [
			'BrColorPickerView',
			'ColorFormat',
			'parseColor',
			'formatColor',
			'type BrColorPickerViewOptions',
			'type BrColorPickerViewParts',
			'type ColorFormat',
			'type RgbColor',
			'type HsvColor',
			'type HslColor',
		],
		signatures: [
			'new BrColorPickerView(options?: BrColorPickerViewOptions)',
			'new BrColorPickerView.Default(defaults: BrColorPickerViewDefaultOptions, options: BrDefaultProviderOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:color-picker-view">',
		rootClass: 'br:color-picker-view',
		stylesheet: 'src/components/color-picker-view/color-picker-view.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrColorPickerView } from './components/color-picker-view/color-picker-view'",
		'',
		"const color = new State('#01427f')",
		'',
		'const pickerView = new BrColorPickerView({',
		'\tvalue: color,',
		'\talpha: true,',
		"\tswatches: ['#01427f', '#2563eb', '#16a34a', '#dc2626'],",
		'})',
		'',
		'document.body.append(pickerView.element())',
	].join('\n'),
	options: [
		{ name: 'value', type: 'OptionalStateData<string>', defaultValue: "'#01427f'", description: 'Active color string in hex, rgb(), or hsl() format.' },
		{ name: 'format', type: 'OptionalStateData<ColorFormat>', defaultValue: "'hex'", description: 'Active input & formatting notation: hex, rgb, or hsl.' },
		{ name: 'alpha', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Enables the alpha opacity slider and alpha channel input.' },
		{ name: 'swatches', type: 'OptionalStateData<readonly string[]>', description: 'Optional list of clickable preset swatch color strings.' },
		{ name: 'eyedropper', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Shows the screen EyeDropper button when supported by the browser.' },
		{ name: 'copyable', type: 'OptionalStateData<boolean>', defaultValue: 'true', description: 'Shows the copy-to-clipboard action button.' },
		{ name: 'disabled', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Disables all interactive color controls.' },
		{ name: 'readOnly', type: 'OptionalStateData<boolean>', defaultValue: 'false', description: 'Allows inspection and copying while blocking color edits.' },
		{ name: 'onChange', type: '(value: string, rgba: RgbColor) => unknown', description: 'Invoked when the user interactively changes the color.' },
		{ name: 'parts', type: 'BrColorPickerViewParts', description: 'Per-part options for spectrum, sliders, controls, and swatches.' },
	],
	methods: [
		{ name: 'value', signature: 'get / set value(): string', description: 'Gets or sets the formatted color string.' },
		{ name: 'rgba', signature: 'get rgba(): RgbColor', description: 'Current RGBA color channels.' },
		{ name: 'hsv', signature: 'get hsv(): HsvColor', description: 'Current HSVA color channels.' },
		{ name: 'hsl', signature: 'get hsl(): HslColor', description: 'Current HSLA color channels.' },
		{ name: 'format', signature: 'get / set format(): ColorFormat', description: 'Gets or sets the active color format.' },
		{ name: 'pickFromScreen()', signature: 'pickFromScreen(): Promise<string | undefined>', description: 'Opens the browser EyeDropper API if supported.' },
	],
	constants: [
		{
			name: 'BrColorPickerView.Format',
			description: 'Supported color string serialization formats.',
			entries: [
				{ key: 'Hex', value: "'hex'" },
				{ key: 'Rgb', value: "'rgb'" },
				{ key: 'Hsl', value: "'hsl'" },
			],
		},
		{
			name: 'BrColorPickerView.Classes',
			entries: [
				{ key: 'ColorPickerView', value: "'br:color-picker-view'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="slider" + aria-valuetext', description: 'Spectrum box exposes saturation and brightness percentages to assistive tech.' },
			{ attr: 'aria-pressed', description: 'Preset swatch buttons reflect active selection state.' },
		],
		keyboard: [
			{ keys: ['ArrowLeft', 'ArrowRight'], context: 'Spectrum focused', description: 'Adjusts saturation by 1% (10% with Shift).' },
			{ keys: ['ArrowUp', 'ArrowDown'], context: 'Spectrum focused', description: 'Adjusts brightness by 1% (10% with Shift).' },
		],
	},
	related: ['color-picker', 'slider', 'input'],
	render: () => {
		const value = new State('#01427f')
		const format = new State<ColorFormat>(BrColorPickerView.Format.Hex)
		const alpha = new State(true)
		const showSwatches = new State(true)
		const disabled = new State(false)
		const readOnly = new State(false)

		const view = new BrColorPickerView({
			value,
			format,
			alpha,
			swatches: State.computed<readonly string[]>(() => (showSwatches.value ? SWATCH_PRESETS : [])),
			disabled,
			readOnly,
		})

		const formatRadios = FORMAT_OPTIONS.map(opt => {
			const checked = State.computed(() => format.value === opt.value)
			checked.subscribe(v => {
				if (v) {
					format.set(opt.value)
				}
			})
			return new BrRadioButton({
				name: 'demo-cpv-format',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [view],
				status: [
					new BrElement('p', {}, [
						State.computed(() => `value=${value.value} • format=${format.value} • alpha=${alpha.value}`),
					]),
				],
				controls: [
					controlField('Format', formatRadios),
					controlField('Options', [
						new BrSwitch({ name: 'demo-cpv-alpha', checked: alpha }, ['Alpha slider']),
						new BrSwitch({ name: 'demo-cpv-swatches', checked: showSwatches }, ['Preset swatches']),
						new BrSwitch({ name: 'demo-cpv-readonly', checked: readOnly }, ['Read only']),
						new BrSwitch({ name: 'demo-cpv-disabled', checked: disabled }, ['Disabled']),
					]),
				],
			}),
		])
	},
}
