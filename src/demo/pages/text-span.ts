import type { DemoPage } from '../types'
import { Add, ConvertToText, RestartAlt } from '../../enums/icons.enum'
import { Colors, FontSizes } from '../../enums/css-variables'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrSpan } from '../../components/span'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground, sectionBlock } from '../helpers'

/** Demo page definition for `BrText` and `BrSpan`. */
export const textSpanPage: DemoPage = {
	id: 'text-span',
	category: 'Typography',
	title: 'Text & Span',
	subtitle: 'BrText · BrSpan',
	icon: ConvertToText,
	keywords: ['text', 'span', 'Text', 'nodeValue', 'inline', 'BrText', 'BrSpan'],
	description: 'BrText wraps a bare DOM Text node for zero-overhead reactive strings, '
		+ 'while BrSpan renders a styleable <span> element supporting inline CSS and events.',
	api: {
		importFrom: './components/span',
		exports: ['BrSpan', 'type BrSpanOptions'],
		signatures: [
			"new BrText(text: StateData<string>, options?: Omit<ComponentArgs<Text>, 'style'>)",
			'new BrSpan(text: StateData<string>, options?: BrSpanOptions)',
		],
		extends: 'BrComponent<Text | HTMLSpanElement>',
		extendsPageId: 'component',
		domElement: 'Text node (BrText) / <span> (BrSpan)',
		rootClass: 'br:span (BrSpan)',
		stylesheet: 'src/components/span.scss',
	},
	example: [
		"import { Colors, FontSizes } from './enums/css-variables'",
		"import { State } from './utils/state'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrSpan } from './components/span'",
		"import { BrText } from './components/text'",
		'',
		'const count = new State(0)',
		'const label = State.computed(() => `Clicked ${count.value} time(s)`)',
		'',
		'const paragraph = new BrParagraph({}, [',
		'\tnew BrText(label),',
		"\tnew BrText(' · '),",
		'\tnew BrSpan(label, {',
		'\t\tstyle: {',
		'\t\t\tcolor: `rgb(${Colors.Accent})`,',
		"\t\t\t'font-size': FontSizes.XM,",
		"\t\t\t'font-weight': '700',",
		'\t\t},',
		'\t}),',
		'])',
		'',
		'document.body.append(paragraph.element())',
	].join('\n'),
	guides: [
		{
			title: 'BrText vs BrSpan',
			paragraphs: [
				'Choose `BrText` (`src/components/text.ts`) when a string lives directly inside '
					+ 'another element such as `BrButton` or `BrParagraph` and needs no inline CSS. '
					+ 'Choose `BrSpan` (`src/components/span.ts`) whenever inline `style` bindings, '
					+ 'CSS classes, or DOM `events` are needed.',
			],
			table: {
				headers: ['Primitive', 'DOM Node', 'Supports style / CSS', 'Use Case'],
				rows: [
					['BrText', 'DOM Text node', 'No (`Omit<ComponentArgs<Text>, "style">`)', 'Zero-wrapper reactive copy in buttons, headings, and paragraphs'],
					['BrSpan', '<span class="br:span">', 'Yes (`ComponentArgs<HTMLSpanElement>`)', 'Highlighted inline badges, colored text, and interactive inline spans'],
				],
			},
		},
	],
	inheritsArgs: 'ComponentArgs<HTMLSpanElement> (BrSpan) / Omit<ComponentArgs<Text>, "style"> (BrText)',
	options: [
		{
			name: 'text',
			type: 'StateData<string>',
			description: 'Static string or State<string> bound directly to nodeValue (BrText) or textContent (BrSpan).',
		},
	],
	constants: [
		{
			name: 'BrSpan.Classes',
			entries: [
				{ key: 'Span', value: "'br:span'", note: 'Sets color: inherit' },
			],
		},
	],
	related: ['paragraph', 'heading', 'component', 'state'],
	render: () => {
		const count = new State(1)
		const accent = new State(true)
		const bold = new State(true)
		const large = new State(false)

		const counterText = State.computed(() => `Clicked ${count.value} time(s)`)

		const spanPreview = new BrSpan(counterText, {
			style: {
				color: State.computed<string>(() => (
					accent.value ? `rgb(${Colors.Accent})` : `rgb(${Colors.OnSurface})`
				)),
				'font-size': State.computed<string>(() => (
					large.value ? FontSizes.XM : FontSizes.XS
				)),
				'font-weight': State.computed<string>(() => bold.value ? '700' : '400'),
			},
		})

		const comparison = el('div', [
			new BrParagraph({}, [
				new BrText('BrText node: '),
				new BrText(counterText),
			]),
			new BrParagraph({}, [
				new BrText('BrSpan element: '),
				spanPreview,
			]),
		], {
			attrs: { 'data-demo': 'stack-tight' },
		})

		return el('div', [
			playground({
				preview: [comparison],
				controls: [
					controlField('Reactive Value', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							size: BrButton.Size.Small,
							events: { click: () => count.set(v => v + 1) },
						}, [new BrIcon(Add), new BrText('Increment')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => count.set(0) },
						}, [new BrIcon(RestartAlt), new BrText('Reset')]),
					]),
					controlField('BrSpan Styles', [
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
						new BrText('Use BrText inside headings, buttons, or paragraphs when no '
							+ 'wrapper element is needed. Use BrSpan when inline CSS styles, '
							+ 'classes, or DOM events are required.'),
					]),
				]
			),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
