import type { DemoPage } from '../types'
import { Docs } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrElement } from '../../components/element'
import { BrLink } from '../../components/link'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { Colors } from '../../enums/css-variables'
import { controlField, el, playground } from '../helpers'

const TEXT_SAMPLES = [
	{
		label: 'Default',
		text: 'Compose static text, reactive State strings, styled BrElement(\'span\') highlights, '
			+ 'and inline BrLink anchors inside a single paragraph.',
	},
	{
		label: 'Short',
		text: 'Only this reactive text updates while the span and link stay intact.',
	},
] as const

/** Demo page definition for `BrParagraph`. */
export const paragraphPage: DemoPage = {
	id: 'paragraph',
	category: 'Typography',
	title: 'Paragraph',
	subtitle: 'BrParagraph',
	icon: Docs,
	keywords: ['paragraph', 'p', 'text', 'copy', 'typography', 'children'],
	description: 'Reactive <p> container component supporting mixed child primitives '
		+ 'such as BrText, BrElement, and BrLink.',
	api: {
		importFrom: './components/paragraph',
		exports: ['BrParagraph', 'type BrParagraphOptions'],
		signatures: [
			'new BrParagraph(options: BrParagraphOptions, children: BrElementChildren)',
		],
		extends: "BrElement<'p'>",
		extendsPageId: 'element',
		domElement: '<p>',
		rootClass: 'br:paragraph',
		stylesheet: 'src/components/paragraph.scss',
	},
	example: [
		"import { Colors } from './enums/css-variables'",
		"import { State } from './utils/state'",
		"import { BrElement } from './components/element'",
		"import { BrLink } from './components/link'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrText } from './components/text'",
		'',
		"const text = new State('Compose inline spans, reactive text, and links.')",
		'',
		'const intro = new BrParagraph({}, [',
		"\tnew BrElement('span', {",
		'\t\tstyle: {',
		'\t\t\tcolor: `rgb(${Colors.Accent})`,',
		"\t\t\t'font-weight': '600',",
		'\t\t},',
		"\t}, [new BrText('Biru UI: ')]),",
		'\tnew BrText(text),',
		"\tnew BrText(' '),",
		"\tnew BrLink({ href: '/theming' }, [new BrText('Learn more')]),",
		'])',
		'',
		'document.body.append(intro.element())',
	].join('\n'),
	guides: [
		{
			title: 'Fine-Grained Child Updates',
			paragraphs: [
				'When a child `BrText` wraps a `State<string>`, updating that state mutates '
					+ 'only the `Text.nodeValue` in place while sibling `BrElement` and `BrLink` '
					+ 'nodes remain mounted and keep their DOM state.',
				'Passing a `State`-wrapped array to `children` or `State<BrComponent>` slots '
					+ 'uses `manageChildren()` to clean up displaced child components automatically.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'p'>",
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Static or reactive array of child BrComponent instances or State slots.',
		},
	],
	constants: [
		{
			name: 'BrParagraph.Classes',
			entries: [
				{ key: 'Paragraph', value: "'br:paragraph'", note: 'Applies --g-font-size-xxs, --g-color-on-surface, line-height: 1.5' },
			],
		},
	],
	related: ['heading', 'text', 'link', 'element', 'component'],
	render: (router) => {
		const sampleIndex = new State(0)
		const muted = new State(false)
		const sampleText = State.computed(() => TEXT_SAMPLES[sampleIndex.value]?.text ?? '')

		const opt0 = new State(true)
		const opt1 = new State(false)
		opt0.subscribe(v => v && sampleIndex.set(0))
		opt1.subscribe(v => v && sampleIndex.set(1))

		const previewParagraph = new BrParagraph({
			style: {
				opacity: State.computed<string>(() => muted.value ? '0.65' : '1'),
			},
		}, [
			new BrElement('span', {
				style: {
					color: `rgb(${Colors.Accent})`,
					'font-weight': '600',
				},
			}, [new BrText('Biru UI: ')]),
			new BrText(sampleText),
			new BrText(' Learn more in '),
			new BrLink({
				router,
				href: '/theming',
			}, [new BrText('Theming tokens')]),
			new BrText('.'),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [previewParagraph],
				controls: [
					controlField('Sample Text', [
						new BrRadioButton({
							name: 'demo-paragraph-text',
							value: '0',
							checked: opt0,
						}, [new BrText(TEXT_SAMPLES[0].label)]),
						new BrRadioButton({
							name: 'demo-paragraph-text',
							value: '1',
							checked: opt1,
						}, [new BrText(TEXT_SAMPLES[1].label)]),
					]),
					controlField('Appearance', [
						new BrSwitch({
							name: 'demo-paragraph-muted',
							checked: muted,
						}, [new BrText('Muted opacity (0.65)')]),
					]),
				],
			}),
		])
	},
}
