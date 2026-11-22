import type { DemoPage } from '../types'
import { Docs } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrLink } from '../../components/link'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSpan } from '../../components/span'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { Colors } from '../../enums/css-variables'
import { controlField, el, playground } from '../helpers'

const COPY_SAMPLES = [
	{
		label: 'Reactive Copy',
		text: 'Compose static text, reactive State strings, styled BrSpan highlights, '
			+ 'and inline BrLink anchors inside a single paragraph.',
	},
	{
		label: 'Zero VDOM',
		text: 'Updates flow directly to the affected DOM text nodes and attributes '
			+ 'without diffing a virtual component tree.',
	},
] as const

/** Demo page definition for `BrParagraph`. */
export const paragraphPage: DemoPage = {
	id: 'paragraph',
	category: 'Typography',
	title: 'Paragraph',
	subtitle: 'BrParagraph',
	icon: Docs,
	description: 'Reactive <p> container component supporting mixed child primitives '
		+ 'such as BrText, BrSpan, and BrLink.',
	example: [
		"import { Colors } from './enums/css-variables'",
		"import { State } from './utils/state'",
		"import { BrLink } from './components/link'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrSpan } from './components/span'",
		"import { BrText } from './components/text'",
		'',
		"const copy = new State('Zero-VDOM updates reach the DOM directly.')",
		'',
		'const intro = new BrParagraph([',
		"\tnew BrSpan('Biru UI: ', {",
		'\t\tstyle: {',
		'\t\t\tcolor: `rgb(${Colors.Accent})`,',
		"\t\t\t'font-weight': '600',",
		'\t\t},',
		'\t}),',
		'\tnew BrText(copy),',
		"\tnew BrText(' '),",
		"\tnew BrLink([new BrText('Learn more')], { href: '/router' }),",
		'])',
		'',
		'document.body.append(intro.element())',
	].join('\n'),
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Static or reactive array of child BrComponent instances.',
		},
		{
			name: 'style',
			type: 'OptionalStateData<Record<string, OptionalStateData<string>>>',
			description: 'Static or reactive inline CSS style bindings.',
		},
		{
			name: 'effect',
			type: '(ref: HTMLParagraphElement) => unknown',
			description: 'Auto-tracked State.effect() run while mounted.',
		},
		{
			name: 'events',
			type: 'GlobalEventHandlersEventMap',
			description: 'Declarative DOM event listeners attached on mount.',
		},
	],
	render: (router) => {
		const copyIndex = new State(0)
		const muted = new State(false)
		const copyText = State.merge(() => COPY_SAMPLES[copyIndex.value]?.text ?? '')

		const opt0 = new State(true)
		const opt1 = new State(false)
		opt0.subscribe(v => v && copyIndex.set(0))
		opt1.subscribe(v => v && copyIndex.set(1))

		const previewParagraph = new BrParagraph([
			new BrSpan('Biru UI: ', {
				style: {
					color: `rgb(${Colors.Accent})`,
					'font-weight': '600',
				},
			}),
			new BrText(copyText),
			new BrText(' Learn more in '),
			new BrLink([new BrText('Theming tokens')], {
				router,
				href: '/',
			}),
			new BrText('.'),
		], {
			style: {
				opacity: State.merge<string>(() => muted.value ? '0.65' : '1'),
			},
		})

		return el('div', [
			playground({
				preview: [previewParagraph],
				controls: [
					controlField('Copy Preset', [
						new BrRadioButton([new BrText(COPY_SAMPLES[0].label)], {
							name: 'demo-paragraph-copy',
							value: '0',
							checked: opt0,
						}),
						new BrRadioButton([new BrText(COPY_SAMPLES[1].label)], {
							name: 'demo-paragraph-copy',
							value: '1',
							checked: opt1,
						}),
					]),
					controlField('Appearance', [
						new BrSwitch([new BrText('Muted opacity (0.65)')], {
							name: 'demo-paragraph-muted',
							checked: muted,
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
