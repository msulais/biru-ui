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
	keywords: ['heading', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'typography', 'title'],
	description: 'Semantic <h1>–<h6> heading component with reactive children and '
		+ 'typography scale presets mapped from --g-font-size-xxl down to --g-font-size-m.',
	api: {
		importFrom: './components/heading',
		exports: ['BrHeading', 'type BrHeadingOptions'],
		signatures: [
			'new BrHeading(options: BrHeadingOptions, children: OptionalStateData<StateData<BrComponent<any>>[]>)',
		],
		extends: 'BrComponent<HTMLHeadingElement>',
		extendsPageId: 'component',
		domElement: '<h1> – <h6>',
		rootClass: 'br:heading',
		stylesheet: 'src/components/heading.scss',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrHeading } from './components/heading'",
		"import { BrText } from './components/text'",
		'',
		"const title = new State('Biru UI')",
		'const heading = new BrHeading({',
		'\tlevel: BrHeading.Level.H2,',
		'\tstyle: {',
		"\t\t'letter-spacing': '-0.02em',",
		'\t},',
		'}, [new BrText(title)])',
		'',
		'document.body.append(heading.element())',
	].join('\n'),
	guides: [
		{
			title: 'Semantic Tag & Typography Scale',
			paragraphs: [
				'`BrHeading` checks `options.level` against `BrHeading.Level` at element '
					+ 'creation time via `isValidEnumValue()`, falling back to `<h1>` when omitted '
					+ 'or invalid. Styling uses `&:is(h1)`–`&:is(h6)` selectors in `heading.scss`.',
			],
			table: {
				headers: ['Level Constant', 'Element', 'Font Size Token'],
				rows: [
					['BrHeading.Level.H1 (1)', '<h1>', '--g-font-size-xxl (2.25rem)'],
					['BrHeading.Level.H2 (2)', '<h2>', '--g-font-size-xl (2rem)'],
					['BrHeading.Level.H3 (3)', '<h3>', '--g-font-size-l (1.75rem)'],
					['BrHeading.Level.H4 (4)', '<h4>', '--g-font-size-xxm (1.5rem)'],
					['BrHeading.Level.H5 (5)', '<h5>', '--g-font-size-xm (1.25rem)'],
					['BrHeading.Level.H6 (6)', '<h6>', '--g-font-size-m (1.125rem)'],
				],
			},
		},
	],
	inheritsArgs: 'ComponentArgs<HTMLHeadingElement>',
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Static or reactive array of child BrComponent instances or State slots.',
		},
		{
			name: 'level',
			type: '1 | 2 | 3 | 4 | 5 | 6',
			defaultValue: 'BrHeading.Level.H1 (1)',
			description: 'Semantic HTML heading tag level (<h1> through <h6>).',
		},
	],
	constants: [
		{
			name: 'BrHeading.Classes',
			entries: [
				{ key: 'Heading', value: "'br:heading'" },
			],
		},
		{
			name: 'BrHeading.Level',
			entries: [
				{ key: 'H1', value: '1' },
				{ key: 'H2', value: '2' },
				{ key: 'H3', value: '3' },
				{ key: 'H4', value: '4' },
				{ key: 'H5', value: '5' },
				{ key: 'H6', value: '6' },
			],
		},
	],
	related: ['paragraph', 'text-span', 'theming', 'component'],
	render: () => {
		const activeLevel = new State<_HeadingLevel>(BrHeading.Level.H1)
		const makeHeading = (lvl: _HeadingLevel) => (
			new BrHeading({ level: lvl }, [new BrText(`Heading Level ${lvl}`)])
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
			return new BrRadioButton({
				name: 'demo-heading-level',
				value: String(item.level),
				checked,
			}, [new BrText(item.label)])
		})

		const scaleRows = LEVELS.map(item => (
			el('div', [
				codeTag(`${item.label} (${item.token})`),
				new BrHeading({
					level: item.level,
				}, [new BrText(`Biru UI ${item.label} Sample`)]),
			], {
				attrs: { 'data-demo': 'scale-row' },
			})
		))

		return el('div', [
			playground({
				preview: [headingSlot],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => {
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
