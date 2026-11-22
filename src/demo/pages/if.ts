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
	description: 'Lazy conditional control-flow fragment with truthy type narrowing, '
		+ 'optional fallback branches, and keyed vs. reactive in-place updates.',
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
				'const greeting = new BrIf(user, (u) => [',
				'\tnew BrParagraph([',
				'\t\tnew BrText(State.merge(() => `Hello, ${u.value.name}`)),',
				'\t]),',
				'], {',
				"\tfallback: () => [new BrParagraph([new BrText('Signed out')])],",
				'})',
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
				'const profile = new BrIf(user, (u) => [',
				'\tnew BrParagraph([new BrText(`${u.name} (#${u.id})`)]),',
				'], {',
				'\tkeyed: true,',
				"\tfallback: () => [new BrParagraph([new BrText('No user')])],",
				'})',
				'',
				'document.body.append(profile.element())',
			].join('\n'),
		},
	],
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
			defaultValue: 'br:if',
			description: 'Text used for the opening and closing Comment boundary markers.',
		},
	],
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
			new BrParagraph([new BrText('Signed out (fallback branch active).')]),
		]

		const conditionalPreview = new BrIf(keyedMode, () => [
			new BrIf(user, (u) => {
				const nextMount = mountCount.value + 1
				mountCount.set(nextMount)
				return [renderUserCard(u.name, u.role, nextMount)]
			}, {
				keyed: true,
				fallback: renderFallback,
			}),
		], {
			fallback: () => [
				new BrIf(user, (u) => {
					const nextMount = mountCount.value + 1
					mountCount.set(nextMount)
					return [
						renderUserCard(
							State.merge(() => u.value.name),
							State.merge(() => u.value.role),
							nextMount
						),
					]
				}, {
					fallback: renderFallback,
				}),
			],
		})

		const userChoices: { label: string, value: _DemoUser | undefined }[] = [
			{ label: 'Signed out', value: undefined },
			{ label: 'Alice (Admin)', value: ALICE },
			{ label: 'Bob (Editor)', value: BOB },
		]

		const userButtons = userChoices.map(choice => (
			new BrButton([new BrText(choice.label)], {
				variant: [BrButton.Variant.Outlined],
				size: BrButton.Size.Small,
				effect: (ref) => {
					const isSelected = user.value?.id === choice.value?.id
					ref.setAttribute('aria-pressed', isSelected ? 'true' : 'false')
				},
				events: {
					click: () => user.set(choice.value),
				},
			})
		))

		return el('div', [
			playground({
				preview: [conditionalPreview],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`user=${user.value ? `${user.value.name} (${user.value.role})` : 'undefined'}`
							+ ` • keyed=${keyedMode.value} • mounts=${mountCount.value}`
						))),
					]),
				],
				controls: [
					controlField('Condition (when)', userButtons),
					controlField('Reconciliation Mode', [
						new BrSwitch([new BrText('Keyed remount')], {
							name: 'demo-if-keyed',
							checked: keyedMode,
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
