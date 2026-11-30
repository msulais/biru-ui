import type { StyleRecord } from '../../components/component'
import type { DemoPage } from '../types'
import { Add, ConvertToText, RestartAlt } from '../../enums/icons.enum'
import { Colors, FontSizes } from '../../enums/css-variables'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrElement } from '../../components/element'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground, sectionBlock } from '../helpers'

/** Demo page definition for `BrText`. */
export const textPage: DemoPage = {
	id: 'text',
	category: 'Typography',
	title: 'Text',
	subtitle: 'BrText',
	icon: ConvertToText,
	keywords: ['text', 'span', 'Text', 'nodeValue', 'inline', 'BrText'],
	description: 'BrText wraps a bare DOM Text node for zero-overhead reactive strings, '
		+ 'updating Text.nodeValue in place without creating wrapper elements.',
	api: {
		importFrom: './components/text',
		exports: ['BrText'],
		signatures: [
			"new BrText(text: StateData<string>, options?: Omit<ComponentArgs<Text>, 'style'>)",
		],
		extends: 'BrComponent<Text>',
		extendsPageId: 'component',
		domElement: 'Text node',
	},
	example: [
		"import { Colors, FontSizes } from './enums/css-variables'",
		"import { State } from './utils/state'",
		"import { BrElement } from './components/element'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrText } from './components/text'",
		'',
		'const count = new State(0)',
		'const label = State.computed(() => `Clicked ${count.value} time(s)`)',
		'',
		'const paragraph = new BrParagraph({}, [',
		'\tnew BrText(label),',
		"\tnew BrText(' · '),",
		"\tnew BrElement('span', {",
		'\t\tstyle: {',
		'\t\t\tcolor: `rgb(${Colors.Accent})`,',
		"\t\t\t'font-size': FontSizes.XM,",
		"\t\t\t'font-weight': '700',",
		'\t\t},',
		'\t}, [new BrText(label)]),',
		'])',
		'',
		'document.body.append(paragraph.element())',
	].join('\n'),
	guides: [
		{
			title: 'BrText vs BrElement(\'span\')',
			paragraphs: [
				'Choose `BrText` (`src/components/text.ts`) when a string lives directly inside '
					+ 'another element such as `BrButton` or `BrParagraph` and needs no inline CSS. '
					+ 'Wrap `BrText` inside `new BrElement(\'span\', ...)` whenever inline `style` '
					+ 'bindings, CSS classes, attributes, or DOM `events` are needed.',
			],
			table: {
				headers: ['Primitive', 'DOM Node', 'Supports style / CSS', 'Use Case'],
				rows: [
					['BrText', 'DOM Text node', 'No (`Omit<ComponentArgs<Text>, "style">`)', 'Zero-wrapper reactive copy in buttons, headings, and paragraphs'],
					['BrElement(\'span\', ...)', '<span>', 'Yes (`BrElementOptions<\'span\'>`)', 'Highlighted inline badges, colored text, and interactive inline spans'],
				],
			},
		},
	],
	inheritsArgs: "Omit<ComponentArgs<Text>, 'style'>",
	options: [
		{
			name: 'text',
			type: 'StateData<string>',
			description: 'Static string or State<string> bound directly to Text.nodeValue.',
		},
	],
	related: ['element', 'paragraph', 'heading', 'component', 'state'],
	render: () => {
		const count = new State(1)
		const accent = new State(true)
		const bold = new State(true)
		const large = new State(false)

		const counterText = State.computed(() => `Clicked ${count.value} time(s)`)

		const spanPreview = new BrElement('span', {
			style: State.computed<StyleRecord>(() => ({
				color: accent.value ? `rgb(${Colors.Accent})` : `rgb(${Colors.OnSurface})`,
				'font-size': large.value ? FontSizes.XM : FontSizes.XS,
				'font-weight': bold.value ? '700' : '400',
			})),
		}, [new BrText(counterText)])

		const comparison = el('div', {
			attrs: { 'data-demo': 'stack-tight' },
		}, [
			new BrParagraph({}, [
				new BrText('BrText node: '),
				new BrText(counterText),
			]),
			new BrParagraph({}, [
				new BrText("BrElement('span') wrapper: "),
				spanPreview,
			]),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [comparison],
				controls: [
					controlField('Reactive Value', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: () => count.set(v => v + 1) },
						}, [new BrIcon(Add), new BrText('Increment')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => count.set(0) },
						}, [new BrIcon(RestartAlt), new BrText('Reset')]),
					]),
					controlField('Inline Span Styles', [
						new BrSwitch({
							name: 'demo-span-accent',
							checked: accent,
						}, [new BrText('Accent color')]),
						new BrSwitch({
							name: 'demo-span-bold',
							checked: bold,
						}, [new BrText('Bold weight')]),
						new BrSwitch({
							name: 'demo-span-large',
							checked: large,
						}, [new BrText('Larger size')]),
					]),
				],
			}),
			sectionBlock(
				'When to Choose Each',
				[
					new BrParagraph({}, [
						new BrText("Use BrText inside headings, buttons, or paragraphs when no "
							+ "wrapper element is needed. Wrap it with BrElement('span', ...) when "
							+ 'inline CSS styles, classes, or DOM events are required.'),
					]),
				]
			),
		])
	},
}
