import type { DemoPage } from '../types'
import { Visibility } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrIf } from '../../components/if'
import { BrParagraph } from '../../components/paragraph'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { codeTag, controlField, el, playground } from '../helpers'

type _DemoUser = {
	id  : number
	name: string
	role: string
}

const ALICE: _DemoUser = { id: 1, name: 'Alice', role: 'Admin' }
const BOB: _DemoUser = { id: 2, name: 'Bob', role: 'Editor' }

/** Demo page definition for `BrIf`. */
export const ifPage: DemoPage = {
	id: 'if',
	category: 'Control Flow',
	title: 'Conditional',
	subtitle: 'BrIf',
	icon: Visibility,
	keywords: ['if', 'conditional', 'show', 'hide', 'fallback', 'keyed', 'truthy', 'narrowing'],
	description: 'Lazy conditional control-flow fragment with truthy type narrowing, '
		+ 'optional fallback branches, and keyed vs. reactive in-place updates.',
	api: {
		importFrom: './components/if',
		exports: [
			'BrIf',
			'type Truthy',
			'type BrIfChildren',
			'type BrIfKeyedChildren',
			'type BrIfFallback',
			'type BrIfOptions',
		],
		signatures: [
			'new BrIf<T>(when: StateData<T>, options: BrIfOptions & { keyed?: false }, children: BrIfChildren<T>)',
			'new BrIf<T>(when: StateData<T>, options: BrIfOptions & { keyed: true }, children: BrIfKeyedChildren<T>)',
		],
		extends: 'BrFragment',
		extendsPageId: 'fragment',
		domElement: '<!-- br:if --> ... <!-- /br:if -->',
	},
	example: [
		{
			title: 'Reactive (default)',
			description: 'Reuses mounted nodes when truthy values change and updates '
				+ 'the narrowed State<Truthy<T>> in place.',
			code: [
				"import { State } from './utils/state'",
				"import { BrIf } from './components/if'",
				"import { BrParagraph } from './components/paragraph'",
				"import { BrText } from './components/text'",
				'',
				'type User = { name: string }',
				"const user = new State<User | undefined>({ name: 'Alice' })",
				'',
				'const greeting = new BrIf(user, {',
				"\tfallback: () => [new BrParagraph({}, [new BrText('Signed out')])],",
				'}, (u) => [',
				'\tnew BrParagraph({}, [',
				'\t\tnew BrText(State.computed(() => `Hello, ${u.value.name}`)),',
				'\t]),',
				'])',
				'',
				'document.body.append(greeting.element())',
			].join('\n'),
		},
		{
			title: 'Keyed remount',
			description: 'Tears down and remounts the truthy branch whenever the condition '
				+ 'resolves to a different value (!Object.is(prev, next)).',
			code: [
				"import { State } from './utils/state'",
				"import { BrIf } from './components/if'",
				"import { BrParagraph } from './components/paragraph'",
				"import { BrText } from './components/text'",
				'',
				'type User = { id: number, name: string }',
				"const user = new State<User | undefined>({ id: 1, name: 'Alice' })",
				'',
				'const profile = new BrIf(user, {',
				'\tkeyed: true,',
				"\tfallback: () => [new BrParagraph({}, [new BrText('No user')])],",
				'}, (u) => [',
				'\tnew BrParagraph({}, [new BrText(`${u.name} (#${u.id})`)]),',
				'])',
				'',
				'document.body.append(profile.element())',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Truthy<T> Narrowing & Branch Modes',
			paragraphs: [
				'`Truthy<T>` (`Exclude<T, false | 0 | \'\' | null | undefined>`) guarantees '
					+ 'inside factory callbacks that falsy states are excluded. While falsy, the '
					+ 'truthy branch is unmounted cleanly (calling `.remove()` on its components) and '
					+ 'replaced by `options.fallback` if provided.',
				'In default non-keyed mode (`keyed: false`), transitioning from one truthy value '
					+ 'to another updates the factory\'s narrowed `State<Truthy<T>>` in place without '
					+ 'destroying DOM nodes. With `keyed: true`, any change where `!Object.is(prev, '
					+ 'next)` tears down and recreates the truthy branch fresh.',
			],
		},
	],
	inheritsArgs: 'BrFragmentOptions',
	options: [
		{
			name: 'when',
			type: 'StateData<T>',
			description: 'Static or reactive condition evaluated by JavaScript truthiness.',
		},
		{
			name: 'children',
			type: 'BrIfChildren<T> | BrIfKeyedChildren<T>',
			description: 'Static component list or factory receiving narrowed State<Truthy<T>> (or Truthy<T> when keyed).',
		},
		{
			name: 'fallback',
			type: 'BrIfFallback',
			description: 'Static component list or factory rendered while when is falsy.',
		},
		{
			name: 'keyed',
			type: 'boolean',
			defaultValue: 'false',
			description: 'When true, tears down and remounts whenever when changes to a different truthy value.',
		},
		{
			name: 'label',
			type: 'string',
			defaultValue: "'br:if'",
			description: 'Text used for the opening and closing Comment boundary markers.',
		},
	],
	methods: [
		{ name: 'element / nodes', signature: 'ifFrag.element() / nodes()', returns: 'DocumentFragment / Node[]', description: 'Inherited from `BrFragment`; lazily mounts active truthy or fallback branch.' },
		{ name: 'remove', signature: 'ifFrag.remove()', returns: 'void', description: 'Unsubscribes `when` before tearing down mounted branches so nested `onRemove` hooks cannot re-mount mid-teardown.' },
	],
	related: ['fragment', 'for', 'router', 'state'],
	render: () => {
		const user = new State<_DemoUser | undefined>(ALICE)
		const keyedMode = new State(false)
		const mountCount = new State(0)

		const renderUserCard = (
			nameText: State<string> | string,
			roleText: State<string> | string,
			mountId: number
		) => (
			el('div', [
				codeTag(nameText),
				codeTag(roleText),
				codeTag(`mount #${mountId}`),
			], {
				attrs: { 'data-demo': 'pill-row' },
			})
		)

		const renderFallback = () => [
			new BrParagraph({}, [new BrText('Signed out (fallback branch active).')]),
		]

		const conditionalPreview = new BrIf(keyedMode, {
			fallback: () => [
				new BrIf(user, {
					fallback: renderFallback,
				}, (u) => {
					const nextMount = mountCount.value + 1
					mountCount.set(nextMount)
					return [
						renderUserCard(
							State.computed(() => u.value.name),
							State.computed(() => u.value.role),
							nextMount
						),
					]
				}),
			],
		}, () => [
			new BrIf(user, {
				keyed: true,
				fallback: renderFallback,
			}, (u) => {
				const nextMount = mountCount.value + 1
				mountCount.set(nextMount)
				return [renderUserCard(u.name, u.role, nextMount)]
			}),
		])

		const userChoices: { label: string, value: _DemoUser | undefined }[] = [
			{ label: 'Signed out', value: undefined },
			{ label: 'Alice (Admin)', value: ALICE },
			{ label: 'Bob (Editor)', value: BOB },
		]

		const userButtons = userChoices.map(choice => (
			new BrButton({
				variant: [BrButton.Variant.Outlined],
				size: BrButton.Size.Small,
				effect: (ref) => {
					const isSelected = user.value?.id === choice.value?.id
					ref.setAttribute('aria-pressed', isSelected ? 'true' : 'false')
				},
				events: {
					click: () => user.set(choice.value),
				},
			}, [new BrText(choice.label)])
		))

		return el('div', [
			playground({
				preview: [conditionalPreview],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`user=${user.value ? `${user.value.name} (${user.value.role})` : 'undefined'}`
							+ ` • keyed=${keyedMode.value} • mounts=${mountCount.value}`
						))),
					]),
				],
				controls: [
					controlField('Condition (when)', userButtons),
					controlField('Reconciliation Mode', [
						new BrSwitch({
							name: 'demo-if-keyed',
							checked: keyedMode,
						}, [new BrText('Keyed remount')]),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
