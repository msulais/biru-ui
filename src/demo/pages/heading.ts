import type { DemoPage } from '../types'
import { Description } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrComponent } from '../../components/component'
import { BrHeading } from '../../components/heading'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrText } from '../../components/text'
import { codeTag, controlField, el, playground, sectionBlock } from '../helpers'

type _HeadingLevel = (typeof BrHeading.Level)[keyof typeof BrHeading.Level]

const LEVELS: { label: string, level: _HeadingLevel, token: string }[] = [
	{ label: 'H1', level: BrHeading.Level.H1, token: '--g-font-size-xxl' },
	{ label: 'H2', level: BrHeading.Level.H2, token: '--g-font-size-xl' },
	{ label: 'H3', level: BrHeading.Level.H3, token: '--g-font-size-l' },
	{ label: 'H4', level: BrHeading.Level.H4, token: '--g-font-size-xxm' },
	{ label: 'H5', level: BrHeading.Level.H5, token: '--g-font-size-xm' },
	{ label: 'H6', level: BrHeading.Level.H6, token: '--g-font-size-m' },
]

/** Demo page definition for `BrHeading`. */
export const headingPage: DemoPage = {
	id: 'heading',
	category: 'Typography',
	title: 'Heading',
	subtitle: 'BrHeading',
	icon: Description,
	description: 'Semantic <h1>–<h6> heading component with reactive children and '
		+ 'typography scale presets mapped from --g-font-size-xxl down to --g-font-size-m.',
	example: [
		"import { State } from './utils/state'",
		"import { BrHeading } from './components/heading'",
		"import { BrText } from './components/text'",
		'',
		"const title = new State('Biru UI')",
		'const heading = new BrHeading([new BrText(title)], {',
		'\tlevel: BrHeading.Level.H2,',
		'\tstyle: {',
		"\t\t'letter-spacing': '-0.02em',",
		'\t},',
		'})',
		'',
		'document.body.append(heading.element())',
	].join('\n'),
	options: [
		{
			name: 'level',
			type: '1 | 2 | 3 | 4 | 5 | 6',
			defaultValue: 'BrHeading.Level.H1 (1)',
			description: 'Semantic HTML heading tag level (<h1> through <h6>).',
		},
		{
			name: 'style',
			type: 'OptionalStateData<Record<string, OptionalStateData<string>>>',
			description: 'Static or reactive inline CSS styles applied to the heading.',
		},
		{
			name: 'events',
			type: 'GlobalEventHandlersEventMap',
			description: 'Declarative DOM event listener map cleaned up on .remove().',
		},
		{
			name: 'effect',
			type: '(ref: HTMLHeadingElement) => unknown',
			description: 'Auto-tracked State.effect() callback bound to component lifetime.',
		},
	],
	render: () => {
		const activeLevel = new State<_HeadingLevel>(BrHeading.Level.H1)
		const makeHeading = (lvl: _HeadingLevel) => (
			new BrHeading([new BrText(`Heading Level ${lvl}`)], { level: lvl })
		)
		const headingSlot = new State<BrComponent<any>>(makeHeading(activeLevel.value))
		let unsub: (() => void) | undefined

		const levelRadios = LEVELS.map(item => {
			const checked = new State(item.level === BrHeading.Level.H1)
			checked.subscribe(isChecked => {
				if (isChecked) {
					activeLevel.set(item.level)
				}
			})
			return new BrRadioButton([new BrText(item.label)], {
				name: 'demo-heading-level',
				value: String(item.level),
				checked,
			})
		})

		const scaleRows = LEVELS.map(item => (
			el('div', [
				codeTag(`${item.label} (${item.token})`),
				new BrHeading([new BrText(`Biru UI ${item.label} Sample`)], {
					level: item.level,
				}),
			], {
				attrs: { 'data-demo': 'scale-row' },
			})
		))

		return el('div', [
			playground({
				preview: [headingSlot],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => {
							const info = LEVELS.find(l => l.level === activeLevel.value)
							return `Tag: <h${activeLevel.value}> • Token: ${info?.token ?? ''}`
						})),
					]),
				],
				controls: [
					controlField('Heading Level', levelRadios),
				],
			}),
			sectionBlock('Typography Scale', [
				el('div', scaleRows, { attrs: { 'data-demo': 'scale-list' } }),
			], 'All six semantic levels from BrHeading.Level.H1 to BrHeading.Level.H6.'),
		], {
			attrs: { 'data-demo': 'stack' },
			onCreate: () => {
				unsub = activeLevel.subscribe(lvl => {
					headingSlot.set(makeHeading(lvl))
				})
			},
			onRemove: () => {
				unsub?.()
				unsub = undefined
			},
		})
	},
}
