import type { DemoPage } from '../types'
import type { BrMultiLineInputAlign } from '../../components/multi-line-input'
import type { BrInputSize, BrInputVariant } from '../../components/input'
import { AddCircle, ArrowForward, EditNote } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrIcon } from '../../components/icon'
import { BrMultiLineInput } from '../../components/multi-line-input'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSpan } from '../../components/span'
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
	description: 'Pure non-resizable <textarea> wrapper with side-by-side leading and '
		+ 'trailing adornment slots, vertical alignment, line limits, and pure-CSS field-sizing: content auto-resize.',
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
		'\tleading: new BrButton([new BrIcon(AddCircle)], {',
		'\t\tvariant: [BrButton.Variant.Icon],',
		'\t\tsize: BrButton.Size.Small,',
		'\t}),',
		'\ttrailing: new BrButton([new BrIcon(ArrowForward)], {',
		'\t\tvariant: [BrButton.Variant.Icon, BrButton.Variant.Filled],',
		'\t\tsize: BrButton.Size.Small,',
		'\t}),',
		'})',
		'',
		'document.body.append(composer.element())',
	].join('\n'),
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<string>',
			defaultValue: "''",
			description: 'Initial or two-way reactive string value synced on input/change.',
		},
		{
			name: 'lines',
			type: 'OptionalStateData<number>',
			defaultValue: '3',
			description: 'Default visible line count applied via --br-multi-line-input-lines (lh units).',
		},
		{
			name: 'minLines / maxLines',
			type: 'OptionalStateData<number>',
			description: 'Minimum and maximum visible line bounds applied via CSS custom properties.',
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
			type: 'number / Wrap',
			description: 'Native <textarea> column width and soft/hard wrapping behavior.',
		},
		{
			name: 'leading / trailing',
			type: 'BrInputSlot',
			description: 'Single BrComponent or array placed inline beside <textarea>.',
		},
		{
			name: 'inputEvents',
			type: 'BrInputEventMap',
			description: 'DOM event listeners bound directly to the inner <textarea>.',
		},
	],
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

		const leadingSlot = State.merge<BrComponent<any> | undefined>(() => (
			showLeading.value ? new BrIcon(EditNote) : undefined
		))
		const trailingSlot = State.merge<BrComponent<any> | undefined>(() => (
			showTrailing.value
				? new BrSpan(State.merge(() => `${value.value.length}`))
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
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-multiline-variant',
				value: opt.value,
				checked,
			})
		})

		const sizeRadios = SIZE_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrMultiLineInput.Size.Medium)
			checked.subscribe(v => v && size.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-multiline-size',
				value: opt.value,
				checked,
			})
		})

		const alignRadios = ALIGN_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrMultiLineInput.Align.Top)
			checked.subscribe(v => v && align.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-multiline-align',
				value: opt.value,
				checked,
			})
		})

		const linesRadios = LINES_OPTIONS.map(opt => {
			const checked = new State(opt.value === 3)
			checked.subscribe(v => v && lines.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-multiline-lines',
				value: String(opt.value),
				checked,
			})
		})

		const minLinesRadios = MIN_LINES_OPTIONS.map(opt => {
			const checked = new State(opt.value === undefined)
			checked.subscribe(v => v && minLines.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-multiline-min-lines',
				value: String(opt.value ?? 'none'),
				checked,
			})
		})

		const maxLinesRadios = MAX_LINES_OPTIONS.map(opt => {
			const checked = new State(opt.value === 6)
			checked.subscribe(v => v && maxLines.set(opt.value))
			return new BrRadioButton([new BrText(opt.label)], {
				name: 'demo-multiline-max-lines',
				value: String(opt.value ?? 'none'),
				checked,
			})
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
			leading: new BrButton([new BrIcon(AddCircle)], {
				variant: [BrButton.Variant.Icon],
				size: BrButton.Size.Small,
				onCreate: (ref) => ref.setAttribute('aria-label', 'Attach item'),
			}),
			trailing: new BrButton([new BrIcon(ArrowForward)], {
				variant: [BrButton.Variant.Icon, BrButton.Variant.Filled],
				size: BrButton.Size.Small,
				disabled: State.merge(() => draft.value.trim() === ''),
				onCreate: (ref) => ref.setAttribute('aria-label', 'Send message'),
				events: { click: sendMessage },
			}),
			style: {
				width: '100%',
				'max-width': '26rem',
			},
		})

		return el('div', [
			playground({
				preview: [previewTextarea],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => {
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
						new BrSwitch([new BrText('Auto-resize (field-sizing)')], {
							name: 'demo-multiline-autoresize',
							checked: autoResize,
						}),
						new BrSwitch([new BrText('Leading icon')], {
							name: 'demo-multiline-leading',
							checked: showLeading,
						}),
						new BrSwitch([new BrText('Trailing counter')], {
							name: 'demo-multiline-trailing',
							checked: showTrailing,
						}),
						new BrSwitch([new BrText('Disabled')], {
							name: 'demo-multiline-disabled',
							checked: disabled,
						}),
						new BrSwitch([new BrText('Read-only')], {
							name: 'demo-multiline-readonly',
							checked: readOnly,
						}),
						new BrSwitch([new BrText('Invalid (error)')], {
							name: 'demo-multiline-invalid',
							checked: invalid,
						}),
					]),
				],
			}),
			sectionBlock('Chat Composer Example', [
				composer,
				new BrParagraph([
					new BrText(State.merge(() => (
						`Sent: ${sentCount.value} • Last message: "${lastSent.value}"`
					))),
				]),
			], 'Single-line auto-growing composer (lines: 1, maxLines: 6) with bottom-aligned action buttons.'),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
