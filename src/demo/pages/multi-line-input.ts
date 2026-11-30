import type { DemoPage } from '../types'
import type { BrMultiLineInputAlign } from '../../components/multi-line-input'
import type { BrInputSize, BrInputVariant } from '../../components/input'
import { AddCircle, ArrowForward, EditNote } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrElement } from '../../components/element'
import { BrIcon } from '../../components/icon'
import { BrMultiLineInput } from '../../components/multi-line-input'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANT_OPTIONS: { label: string, value: BrInputVariant }[] = [
	{ label: 'Outlined', value: BrMultiLineInput.Variant.Outlined },
	{ label: 'Tonal', value: BrMultiLineInput.Variant.Tonal },
	{ label: 'Transparent', value: BrMultiLineInput.Variant.Transparent },
]

const SIZE_OPTIONS: { label: string, value: BrInputSize }[] = [
	{ label: 'Small', value: BrMultiLineInput.Size.Small },
	{ label: 'Medium', value: BrMultiLineInput.Size.Medium },
	{ label: 'Large', value: BrMultiLineInput.Size.Large },
]

const ALIGN_OPTIONS: { label: string, value: BrMultiLineInputAlign }[] = [
	{ label: 'Top', value: BrMultiLineInput.Align.Top },
	{ label: 'Center', value: BrMultiLineInput.Align.Center },
	{ label: 'Bottom', value: BrMultiLineInput.Align.Bottom },
]

const LINES_OPTIONS: { label: string, value: number }[] = [
	{ label: '1', value: 1 },
	{ label: '2', value: 2 },
	{ label: '3 (default)', value: 3 },
	{ label: '5', value: 5 },
]

const MIN_LINES_OPTIONS: { label: string, value: number | undefined }[] = [
	{ label: 'None', value: undefined },
	{ label: '1', value: 1 },
	{ label: '2', value: 2 },
	{ label: '4', value: 4 },
]

const MAX_LINES_OPTIONS: { label: string, value: number | undefined }[] = [
	{ label: 'None', value: undefined },
	{ label: '4', value: 4 },
	{ label: '6', value: 6 },
	{ label: '8', value: 8 },
]

/** Demo page definition for `BrMultiLineInput`. */
export const multiLineInputPage: DemoPage = {
	id: 'multi-line-input',
	category: 'Form Controls',
	title: 'Multi-Line Input',
	subtitle: 'BrMultiLineInput',
	icon: EditNote,
	keywords: ['textarea', 'multi-line', 'multiline', 'autoResize', 'field-sizing', 'lines', 'composer'],
	description: 'Pure non-resizable <textarea> wrapper with side-by-side leading and '
		+ 'trailing adornment slots, vertical alignment, line limits, and pure-CSS field-sizing: content auto-resize.',
	api: {
		importFrom: './components/multi-line-input',
		exports: [
			'BrMultiLineInput',
			'type BrMultiLineInputOptions',
			'type BrMultiLineInputParts',
			'type BrMultiLineInputAlign',
			'type BrMultiLineInputWrap',
			'type BrInputSlot',
			'type BrInputVariant',
			'type BrInputSize',
			'type BrInputEventMap',
		],
		signatures: ['new BrMultiLineInput(options?: BrMultiLineInputOptions)'],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:multi-line-input"> > [leading] + <textarea> + [trailing]',
		rootClass: 'br:multi-line-input',
		stylesheet: 'src/components/multi-line-input.scss',
	},
	example: [
		"import { AddCircle, ArrowForward } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrButton } from './components/button'",
		"import { BrIcon } from './components/icon'",
		"import { BrMultiLineInput } from './components/multi-line-input'",
		'',
		"const message = new State('')",
		'',
		'const composer = new BrMultiLineInput({',
		"\tname: 'message',",
		'\tvalue: message,',
		'\tlines: 1,',
		'\tminLines: 1,',
		'\tmaxLines: 6,',
		'\tautoResize: true,',
		'\talign: BrMultiLineInput.Align.Bottom,',
		"\tplaceholder: 'Write a message...',",
		'\tleading: new BrButton({',
		'\t\tvariant: [BrButton.Variant.Icon],',
		'\t\tsize: BrButton.Size.Small,',
		'\t}, [new BrIcon(AddCircle)]),',
		'\ttrailing: new BrButton({',
		'\t\tvariant: [BrButton.Variant.Icon, BrButton.Variant.Filled],',
		'\t\tsize: BrButton.Size.Small,',
		'\t}, [new BrIcon(ArrowForward)]),',
		'})',
		'',
		'document.body.append(composer.element())',
	].join('\n'),
	guides: [
		{
			title: 'CSS Line Units & Pure-CSS Auto-Resize',
			paragraphs: [
				'`BrMultiLineInput` sets `resize: none` and computes height via CSS `lh` line-height '
					+ 'units bound to `--br-multi-line-input-lines`, `--br-multi-line-input-min-lines`, '
					+ 'and `--br-multi-line-input-max-lines`.',
				'When `autoResize: true` (`br:auto-resize` attribute), `<textarea>` uses pure CSS '
					+ '`field-sizing: content` bounded smoothly between `minLines`/`lines` and `maxLines` '
					+ 'with zero JavaScript reflow loops.',
			],
		},
	],
	inheritsArgs: "BrBaseInputOptions & BrElementOptions<'div'>",
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<string>',
			defaultValue: "''",
			description: 'Initial or two-way reactive string value synced on input/change.',
		},
		{
			name: 'variant / size',
			type: 'OptionalStateData<Variant / Size>',
			defaultValue: "'outlined' / 'medium'",
			description: 'Container surface preset and density scale.',
		},
		{
			name: 'lines',
			type: 'OptionalStateData<number>',
			defaultValue: '3',
			description: 'Default visible line count (>= 1 integer), clamped to [minLines, maxLines].',
		},
		{
			name: 'minLines / maxLines',
			type: 'OptionalStateData<number>',
			description: 'Minimum and maximum visible line bounds (>= 1 integer; maxLines >= minLines).',
		},
		{
			name: 'autoResize',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Enables pure-CSS field-sizing: content growth bounded by minLines and maxLines.',
		},
		{
			name: 'align',
			type: 'OptionalStateData<BrMultiLineInputAlign>',
			defaultValue: "'top'",
			description: 'Vertical alignment for leading/trailing slots: top, center, or bottom.',
		},
		{
			name: 'cols / wrap',
			type: 'number / BrMultiLineInputWrap',
			description: 'Native <textarea> column width (>= 1) and soft/hard wrapping behavior.',
		},
		{
			name: 'leading / trailing',
			type: 'BrInputSlot',
			description: 'Single BrComponent or array placed inline beside <textarea>.',
		},
		{
			name: 'id / name / placeholder / disabled / readOnly / required / minLength / maxLength / autocomplete / spellcheck / autofocus',
			type: 'OptionalStateData<string | boolean | number>',
			description: 'Shared input attributes inherited from BrBaseInputOptions.',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy / ariaInvalid',
			type: 'OptionalStateData<string | boolean>',
			description: 'ARIA attributes synced onto the inner <textarea>.',
		},
		{
			name: 'inputEvents',
			type: 'BrInputEventMap',
			description: 'DOM event listeners bound directly to the inner <textarea>.',
		},
		{
			name: 'parts',
			type: 'BrMultiLineInputParts',
			description: 'Optional BrElementOptions for internal leading, textarea, and trailing elements.',
		},
	],
	methods: [
		{ name: 'textarea', signature: 'field.textarea', returns: 'HTMLTextAreaElement | undefined', description: 'Underlying `<textarea>` element when instantiated.' },
		{ name: 'value', signature: 'field.value (get / set)', returns: 'string', description: 'Gets or sets textarea string value and syncs `options.value`.' },
		{ name: 'name', signature: 'field.name', returns: 'string', description: 'Configured form control `name`.' },
		{ name: 'align', signature: 'field.align', returns: 'BrMultiLineInputAlign', description: 'Resolved vertical slot alignment (`\'top\'`, `\'center\'`, or `\'bottom\'`).' },
		{ name: 'lines', signature: 'field.lines', returns: 'number', description: 'Resolved visible line count clamped within `[minLines, maxLines]`.' },
		{ name: 'minLines / maxLines', signature: 'field.minLines / field.maxLines', returns: 'number | undefined', description: 'Normalized lower and upper line bounds.' },
		{ name: 'autoResize', signature: 'field.autoResize', returns: 'boolean', description: 'Whether `field-sizing: content` auto-resize is active.' },
		{ name: 'focus / blur / select', signature: 'field.focus() / blur() / select()', returns: 'void', description: 'Delegates focus and text selection to the inner `<textarea>`.' },
		{ name: 'checkValidity / reportValidity', signature: 'field.checkValidity() / reportValidity()', returns: 'boolean', description: 'Delegates native HTML validation to `<textarea>`.' },
	],
	constants: [
		{
			name: 'BrMultiLineInput.Classes & Attributes',
			entries: [
				{ key: 'Classes.MultiLineInput', value: "'br:multi-line-input'" },
				{ key: 'Attributes.Variant / Size', value: "'br:variant' / 'br:size'" },
				{ key: 'Attributes.Align / AutoResize', value: "'br:align' / 'br:auto-resize'" },
			],
		},
		{
			name: 'BrMultiLineInput.CSSVars',
			entries: [
				{ key: 'Lines', value: "'--br-multi-line-input-lines'" },
				{ key: 'MinLines', value: "'--br-multi-line-input-min-lines'" },
				{ key: 'MaxLines', value: "'--br-multi-line-input-max-lines'" },
			],
		},
		{
			name: 'BrMultiLineInput.Align & Wrap & Presets',
			entries: [
				{ key: 'Align', value: "Top ('top'), Center ('center'), Bottom ('bottom')" },
				{ key: 'Wrap', value: "Soft ('soft'), Hard ('hard')" },
				{ key: 'Variant / Size', value: 'Outlined/Tonal/Transparent · Small/Medium/Large' },
			],
		},
	],
	related: ['input', 'button', 'component', 'state'],
	render: () => {
		const value = new State('First line\nSecond line')
		const variant = new State<BrInputVariant>(BrMultiLineInput.Variant.Outlined)
		const size = new State<BrInputSize>(BrMultiLineInput.Size.Medium)
		const align = new State<BrMultiLineInputAlign>(BrMultiLineInput.Align.Top)
		const lines = new State<number>(3)
		const minLines = new State<number | undefined>(undefined)
		const maxLines = new State<number | undefined>(6)
		const autoResize = new State(false)
		const showLeading = new State(true)
		const showTrailing = new State(true)
		const disabled = new State(false)
		const readOnly = new State(false)
		const invalid = new State(false)

		const leadingSlot = State.computed<BrComponent<any> | undefined>(() => (
			showLeading.value ? new BrIcon(EditNote) : undefined
		))
		const trailingSlot = State.computed<BrComponent<any> | undefined>(() => (
			showTrailing.value
				? new BrElement('span', {}, [new BrText(State.computed(() => `${value.value.length}`))])
				: undefined
		))

		const previewTextarea = new BrMultiLineInput({
			name: 'demo-multiline-preview',
			value,
			variant,
			size,
			align,
			lines,
			minLines,
			maxLines,
			autoResize,
			placeholder: 'Write multi-line text...',
			leading: leadingSlot,
			trailing: trailingSlot,
			disabled,
			readOnly,
			ariaInvalid: invalid,
			ariaLabel: 'Interactive multi-line input preview',
			style: {
				width: '100%',
				'max-width': '26rem',
			},
		})

		const variantRadios = VARIANT_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrMultiLineInput.Variant.Outlined)
			checked.subscribe(v => v && variant.set(opt.value))
			return new BrRadioButton({
				name: 'demo-multiline-variant',
				value: opt.value,
				checked,
			}, [new BrText(opt.label)])
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrMultiLineInput.Size.Medium)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton({
				name: 'demo-multiline-size',
				value: opt.value,
				checked,
			}, [new BrText(opt.label)])
		})

		const alignRadios = ALIGN_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrMultiLineInput.Align.Top)
			checked.subscribe(v => v && align.set(opt.value))
			return new BrRadioButton({
				name: 'demo-multiline-align',
				value: opt.value,
				checked,
			}, [new BrText(opt.label)])
		})

		const linesRadios = LINES_OPTIONS.map(opt => {
			const checked = new State(opt.value === 3)
			checked.subscribe(v => v && lines.set(opt.value))
			return new BrRadioButton({
				name: 'demo-multiline-lines',
				value: String(opt.value),
				checked,
			}, [new BrText(opt.label)])
		})

		const minLinesRadios = MIN_LINES_OPTIONS.map(opt => {
			const checked = new State(opt.value === undefined)
			checked.subscribe(v => v && minLines.set(opt.value))
			return new BrRadioButton({
				name: 'demo-multiline-min-lines',
				value: String(opt.value ?? 'none'),
				checked,
			}, [new BrText(opt.label)])
		})

		const maxLinesRadios = MAX_LINES_OPTIONS.map(opt => {
			const checked = new State(opt.value === 6)
			checked.subscribe(v => v && maxLines.set(opt.value))
			return new BrRadioButton({
				name: 'demo-multiline-max-lines',
				value: String(opt.value ?? 'none'),
				checked,
			}, [new BrText(opt.label)])
		})

		// Chat Composer Showcase
		const draft = new State('')
		const sentCount = new State(0)
		const lastSent = new State('none')

		const sendMessage = () => {
			const trimmed = draft.value.trim()
			if (!trimmed) {
				return
			}

			sentCount.set(c => c + 1)
			lastSent.set(trimmed)
			draft.set('')
		}

		const composer = new BrMultiLineInput({
			name: 'demo-composer',
			value: draft,
			lines: 1,
			minLines: 1,
			maxLines: 6,
			autoResize: true,
			align: BrMultiLineInput.Align.Bottom,
			placeholder: 'Write a message...',
			leading: new BrButton({
				variant: [BrButton.Variant.Icon],
				onCreate: (ref) => ref.setAttribute('aria-label', 'Attach item'),
			}, [new BrIcon(AddCircle)]),
			trailing: new BrButton({
				variant: [BrButton.Variant.Icon, BrButton.Variant.Filled],
				disabled: State.computed(() => draft.value.trim() === ''),
				onCreate: (ref) => ref.setAttribute('aria-label', 'Send message'),
				events: { click: sendMessage },
			}, [new BrIcon(ArrowForward)]),
			style: {
				width: '100%',
				'max-width': '26rem',
			},
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [previewTextarea],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => {
							const text = value.value
							const lineCount = text === '' ? 0 : text.split('\n').length
							const minStr = minLines.value ?? 'none'
							const maxStr = maxLines.value ?? 'none'
							return (
								`textLines=${lineCount} • chars=${text.length} • `
								+ `lines=${lines.value} (min=${minStr}, max=${maxStr}) • `
								+ `align=${align.value} • autoResize=${autoResize.value}`
							)
						})),
					]),
				],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Slot Alignment', alignRadios),
					controlField('Lines (default)', linesRadios),
					controlField('Min Lines', minLinesRadios),
					controlField('Max Lines', maxLinesRadios),
					controlField('Slots & Flags', [
						new BrSwitch({
							name: 'demo-multiline-autoresize',
							checked: autoResize,
						}, [new BrText('Auto-resize (field-sizing)')]),
						new BrSwitch({
							name: 'demo-multiline-leading',
							checked: showLeading,
						}, [new BrText('Leading icon')]),
						new BrSwitch({
							name: 'demo-multiline-trailing',
							checked: showTrailing,
						}, [new BrText('Trailing counter')]),
						new BrSwitch({
							name: 'demo-multiline-disabled',
							checked: disabled,
						}, [new BrText('Disabled')]),
						new BrSwitch({
							name: 'demo-multiline-readonly',
							checked: readOnly,
						}, [new BrText('Read-only')]),
						new BrSwitch({
							name: 'demo-multiline-invalid',
							checked: invalid,
						}, [new BrText('Invalid (error)')]),
					]),
				],
			}),
			sectionBlock('Chat Composer Example', [
				composer,
				new BrParagraph({}, [
					new BrText(State.computed(() => (
						`Sent: ${sentCount.value} • Last message: "${lastSent.value}"`
					))),
				]),
			], 'Single-line auto-growing composer (lines: 1, maxLines: 6) with bottom-aligned action buttons.'),
		])
	},
}
