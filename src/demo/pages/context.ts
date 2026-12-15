import type { DemoPage } from '../types'
import { AccountTree } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrCard } from '../../components/card/card'
import { createContext } from '../../components/context/context'
import { BrElement } from '../../components/element/element'
import { BrIf } from '../../components/if/if'
import { BrInput } from '../../components/input/input'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

type _WorkspaceRole = 'viewer' | 'editor' | 'admin'

type _WorkspaceValue = {
	name: State<string>
	role: State<_WorkspaceRole>
}

const ROLES: { label: string; value: _WorkspaceRole }[] = [
	{ label: 'Viewer', value: 'viewer' },
	{ label: 'Editor', value: 'editor' },
	{ label: 'Admin', value: 'admin' },
]

const WorkspaceContext = createContext<_WorkspaceValue>({
	name: new State('Guest (default)'),
	role: new State<_WorkspaceRole>('viewer'),
}, 'demo:workspace')

/** Documentation and interactive playground for `BrContext` and `createContext()`. */
export const contextPage: DemoPage = {
	id: 'context',
	category: 'Foundations',
	title: 'Context Provider',
	subtitle: 'BrContext · createContext',
	icon: AccountTree,
	keywords: [
		'context',
		'BrContext',
		'createContext',
		'provider',
		'consumer',
		'dependency injection',
		'prop drilling',
		'scope',
		'ambient',
	],
	description: 'Comment-anchored context providers (`createContext()` / `BrContext`) that '
		+ 'propagate arbitrary typed values—primitives, objects, services, or reactive `State` '
		+ 'signals—down a component subtree without prop drilling or wrapper DOM elements.',
	api: {
		importFrom: './components/context/context',
		exports: [
			'BrContext',
			'createContext',
			'type BrContextScope',
			'type BrContextProvider',
			'type BrContextConsumer',
			'type BrContextChildren',
			'type BrContextProviderOptions',
			'type BrContextConsumerOptions',
			'type BrContextConsumerRender',
		],
		signatures: [
			'createContext<T>(defaultValue: T, label?: string): BrContextScope<T>',
			'createContext<T = undefined>(defaultValue?: undefined, label?: string): BrContextScope<T | undefined>',
			'new <Context>.Provider(value: T, options?: BrContextProviderOptions, children?: BrContextChildren)',
			'new <Context>.Consumer(options: BrContextConsumerOptions, render: (value: T) => OptionalComponentChildren)',
		],
		extends: 'BrFragment',
		extendsPageId: 'fragment',
		domElement: 'DocumentFragment + Comment markers (<!--br:context-->)',
	},
	example: [
		{
			title: 'Reactive Context with Provider & Consumer',
			code: [
				"import { BrElement, createContext, State } from 'biru-ui'",
				'',
				"const ThemeContext = createContext<State<'light' | 'dark'>>(new State('light'), 'theme')",
				"const theme = new State<'light' | 'dark'>('dark')",
				'',
				'const app = new ThemeContext.Provider(theme, {}, [',
				'\tnew ThemeContext.Consumer({}, (activeTheme) => [',
				"\t\tnew BrElement('p', {}, [State.computed(() => `Theme: ${activeTheme.value}`)]),",
				'\t]),',
				"\tnew BrElement('div', {",
				'\t\teffect: (el) => {',
				'\t\t\tel.dataset.theme = ThemeContext.current().value',
				'\t\t},',
				'\t}),',
				'])',
			].join('\n'),
		},
		{
			title: 'Lazy Child Factory & Imperative with()',
			code: [
				"import { BrElement, createContext } from 'biru-ui'",
				'',
				"const UserContext = createContext<string>('guest', 'user')",
				'',
				'// Lazy factory runs while Provider is active on the context stack',
				"const section = new UserContext.Provider('alice', {}, () => [",
				"\tnew BrElement('p', {}, [`Signed in as ${UserContext.current()}`]),",
				'])',
				'',
				'// Imperative scoping for helpers or tests',
				"const greeting = UserContext.with('bob', () => `Hello, ${UserContext.current()}`)",
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'When to Read Context',
			paragraphs: [
				'Because JavaScript evaluates child array arguments (`[new MyChild()]`) before '
					+ 'the enclosing `new Context.Provider(...)` mounts, read `Context.current()` '
					+ 'during mount-time callbacks (`onCreate`, `ref`, `effect`, `BrIf`, `BrFor`, '
					+ '`BrView`), inside `<Context>.Consumer`, or inside a lazy `Provider` child '
					+ 'factory (`() => [...]`).',
				'To share mutable or reactive data, store a `State<T>` (or an object containing '
					+ '`State` properties and actions) in context so descendants auto-track updates '
					+ 'without remounting the provider subtree.',
			],
		},
		{
			title: 'Nesting, Falsy Values & Ambient Preservation',
			bullets: [
				{
					term: 'Shadowing & isolation',
					text: 'Nested `<Context>.Provider` fragments shadow outer providers for their '
						+ 'subtree while siblings keep reading the outer value.',
				},
				{
					term: 'Explicit undefined & falsy values',
					text: 'Providing `undefined`, `null`, `0`, `false`, or `""` overrides '
						+ '`defaultValue`; use `Context.has()` to distinguish an explicit '
						+ 'provider from the fallback.',
				},
				{
					term: 'Survives withoutDefaults()',
					text: 'Unlike `BrDefault` option scopes, context keys are preserved across '
						+ '`withoutDefaults()` boundaries inside composite widgets.',
				},
			],
		},
	],
	inheritsArgs: 'BrFragmentOptions',
	options: [
		{
			name: 'value',
			type: 'T',
			description: 'Typed value provided by `<Context>.Provider` to all descendants in its subtree.',
		},
		{
			name: 'children',
			type: 'OptionalComponentChildren | (() => OptionalComponentChildren)',
			description: 'Static, reactive, or lazily evaluated child list rendered between comment boundary markers.',
		},
		{
			name: 'options.label',
			type: 'string',
			defaultValue: "'br:context'",
			description: 'Customizes the opening and closing HTML Comment boundary marker text.',
		},
	],
	methods: [
		{
			name: 'createContext',
			signature: 'createContext<T>(defaultValue?: T, label?: string)',
			returns: 'BrContextScope<T>',
			description: 'Creates an isolated context descriptor with `Provider`, `Consumer`, `current()`, `has()`, and `with()`.',
			isStatic: true,
		},
		{
			name: 'context.current',
			signature: 'context.current()',
			returns: 'T',
			description: 'Returns the nearest active provided value, or `defaultValue` when outside any provider.',
		},
		{
			name: 'context.has',
			signature: 'context.has()',
			returns: 'boolean',
			description: 'Returns `true` if a `Provider` or `with()` scope is currently active for this context.',
		},
		{
			name: 'context.with',
			signature: 'context.with<R>(value: T, fn: () => R)',
			returns: 'R',
			description: 'Imperatively executes `fn()` with `value` active on the context stack and restores it on exit.',
		},
	],
	related: ['default', 'config', 'fragment', 'state'],
	render: () => {
		const workspaceName = new State('Biru Studio')
		const workspaceRole = new State<_WorkspaceRole>('editor')
		const nestedName = new State('Sandbox Override')
		const showDynamic = new State(true)

		const outerValue: _WorkspaceValue = {
			name: workspaceName,
			role: workspaceRole,
		}
		const nestedValue: _WorkspaceValue = {
			name: nestedName,
			role: new State<_WorkspaceRole>('admin'),
		}

		const roleRadios = ROLES.map(item => {
			const checked = new State(item.value === workspaceRole.value)
			checked.subscribe(v => v && workspaceRole.set(item.value))
			return new BrRadioButton({
				name: 'demo-context-role',
				value: item.value,
				checked,
			}, [item.label])
		})

		const renderBadgeCard = (heading: string) => new WorkspaceContext.Consumer({}, (ctx) => {
			const hasProvider = WorkspaceContext.has()
			return [
				new BrCard({
					variant: BrCard.Variant.Outlined,
					style: { padding: '0.75rem 1rem', 'min-width': '13rem' },
				}, [
					el('div', { attrs: { 'data-demo': 'stack' }, style: { gap: '0.25rem' } }, [
						el('strong', {}, [heading]),
						new BrElement('p', {}, [
							State.computed(() => `${ctx.name.value} (${ctx.role.value})`),
						]),
						new BrElement('small', {}, [
							hasProvider ? 'has() = true' : 'has() = false (default)',
						]),
					]),
				]),
			]
		})

		const outsideCard = renderBadgeCard('Outside Provider')

		const providerTree = new WorkspaceContext.Provider(outerValue, {}, [
			renderBadgeCard('Outer Consumer'),
			new WorkspaceContext.Provider(nestedValue, {}, [
				renderBadgeCard('Nested Provider'),
			]),
			new BrIf(showDynamic, {}, () => [
				renderBadgeCard('Dynamic (BrIf)'),
			]),
		])

		const factoryExample = new WorkspaceContext.Provider(outerValue, {}, () => {
			const current = WorkspaceContext.current()
			return [
				new BrCard({
					variant: BrCard.Variant.Elevated,
					style: { padding: '0.75rem 1rem' },
				}, [
					new BrElement('p', {}, [
						State.computed(() => (
							`Lazy factory read "${current.name.value}" with role "${current.role.value}"`
						)),
					]),
				]),
			]
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [
					el('div', {
						attrs: { 'data-demo': 'row-wrap' },
					}, [outsideCard, providerTree]),
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`Outer Provider -> name="${workspaceName.value}" • role="${workspaceRole.value}"`
						)),
					]),
				],
				controls: [
					controlField('Outer Workspace Name', [
						new BrInput({
							value: workspaceName,
							placeholder: 'Workspace name',
							size: BrInput.Size.Small,
						}),
					]),
					controlField('Outer Role', roleRadios),
					controlField('Nested Shadow Name', [
						new BrInput({
							value: nestedName,
							placeholder: 'Nested override',
							size: BrInput.Size.Small,
						}),
					]),
					controlField('Dynamic Subtree', [
						new BrSwitch({
							name: 'demo-context-dynamic',
							checked: showDynamic,
						}, ['Mount dynamic BrIf consumer']),
					]),
				],
			}),
			sectionBlock('Lazy Child Factory', [
				factoryExample,
			], 'Pass `() => [...]` as `Provider` children so child constructors can call `Context.current()` directly.'),
		])
	},
}
