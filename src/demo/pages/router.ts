import type { DemoPage } from '../types'
import { ArrowBack, ArrowForward, GridView } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrRouter, BrView, BrViews, formatUrl } from '../../router'
import { BrButton } from '../../components/button'
import { BrIcon } from '../../components/icon'
import { BrLinkButton } from '../../components/link-button'
import { BrParagraph } from '../../components/paragraph'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { codeTag, controlField, el, playground } from '../helpers'

const MINI_LINKS: { label: string, href: string }[] = [
	{ label: '/home', href: '/home' },
	{ label: '/home?id=10', href: '/home?id=10' },
	{ label: '/home?id=10#abc', href: '/home?id=10#abc' },
	{ label: '/users/new', href: '/users/new' },
	{ label: '/users/42', href: '/users/42' },
	{ label: '/users/99', href: '/users/99' },
	{ label: '/old (redirect)', href: '/old' },
	{ label: '/unknown (404)', href: '/unknown' },
]

/** Demo page definition for `BrRouter`, `BrView`, and `BrViews`. */
export const routerPage: DemoPage = {
	id: 'router',
	category: 'Routing',
	title: 'Router & Views',
	subtitle: 'BrRouter · BrView · BrViews',
	icon: GridView,
	keywords: [
		'router',
		'routing',
		'view',
		'views',
		'spa',
		'history',
		'browser',
		'hash',
		'memory',
		'params',
		'query',
		'searchParams',
		'media',
		'createMediaQuery',
		'guard',
		'beforeNavigate',
		'redirect',
	],
	description: 'URL history router with specificity-scored exclusive BrViews, additive '
		+ 'BrView conditions (path, query expressions, hash, media, when), and router-aware links.',
	api: {
		importFrom: './router',
		exports: ['BrRouter', 'BrView', 'BrViews', 'createMediaQuery'],
		signatures: [
			'new BrRouter(options?: BrRouterOptions)',
			'new BrView(condition: BrViewCondition, options: BrViewOptions, children: BrViewChildren = [])',
			'new BrViews(options: BrViewsOptions, views: BrView[])',
			'createMediaQuery(query: string): State<boolean>',
		],
		domElement: '<!-- br:view --> / <!-- br:views -->',
	},
	example: [
		{
			title: 'BrRouter, BrViews & BrLinkButton',
			description: 'Exclusive specificity-scored routing with static, parameterized, '
				+ 'redirect, and catch-all views paired with router-aware links.',
			code: [
				"import { State } from './utils/state'",
				"import { BrRouter, BrView, BrViews } from './router'",
				"import { BrLinkButton } from './components/link-button'",
				"import { BrParagraph } from './components/paragraph'",
				"import { BrText } from './components/text'",
				'',
				'const router = new BrRouter({ mode: BrRouter.Mode.Browser })',
				'',
				'const outlet = new BrViews({ router }, [',
				"\tnew BrView('/', {",
				"\t\ttitle: 'Home · App',",
				"\t}, [new BrParagraph({}, [new BrText('Home')])]),",
				"\tnew BrView('/users/new', {}, [",
				"\t\tnew BrParagraph({}, [new BrText('Create user')]),",
				'\t]),',
				"\tnew BrView('/users/:id', {}, (ctx) => [",
				'\t\tnew BrParagraph({}, [',
				'\t\t\tnew BrText(State.computed(() => `User #${ctx.params.value.id}`)),',
				'\t\t]),',
				'\t]),',
				"\tnew BrView('/legacy', { redirect: '/' }, []),",
				"\tnew BrView('*', {}, [new BrParagraph({}, [new BrText('404 Not Found')])]),",
				'])',
				'',
				"const userLink = new BrLinkButton({",
				'\trouter,',
				"\thref: '/users/42',",
				'\tvariant: [BrLinkButton.Variant.Tonal],',
				"}, [new BrText('User 42')])",
				'',
				'document.body.append(userLink.element(), outlet.element())',
			].join('\n'),
		},
		{
			title: 'Additive BrView (Query, Hash & Media)',
			description: 'Standalone BrView mounts independently whenever its query expression, '
				+ 'hash, or responsive media query matches the current location.',
			code: [
				"import { BrRouter, BrView } from './router'",
				"import { BrParagraph } from './components/paragraph'",
				"import { BrText } from './components/text'",
				'',
				'const router = new BrRouter()',
				'',
				'const inspector = new BrView({',
				"\tquery: 'debug & !silent',",
				"\thash: '#details',",
				"\tmedia: '(min-width: 48rem)',",
				'}, { router }, [',
				"\tnew BrParagraph({}, [new BrText('Inspector panel active')]),",
				'])',
				'',
				'document.body.append(inspector.element())',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Standalone BrView (Additive) vs BrViews (Exclusive)',
			paragraphs: [
				'Both `BrView` and `BrViews` anchor their rendered children between `Comment` '
					+ 'markers with zero wrapper DOM elements.',
			],
			bullets: [
				{
					term: 'Standalone BrView (if, additive)',
					text: 'Evaluates independently so multiple sibling `BrView`s can render together—ideal '
						+ 'for `?modal=edit` panels, `#details` hash sections, or `media` overlays.',
				},
				{
					term: 'BrViews (switch, exclusive)',
					text: 'Evaluates all child `BrView` descriptors using a single `router.location` '
						+ 'subscription and mounts only the single highest-scoring match (static > `:param` > '
						+ '`/*` > `*`, plus query/hash/media/when bonuses), breaking ties by declaration order.',
				},
			],
		},
		{
			title: 'Router Resolution & Nesting Rules',
			paragraphs: [
				'`BrView` and `BrViews` resolve their router in three steps: (1) explicit '
					+ '`options.router`, (2) inherited active router inside an enclosing factory '
					+ '`() => [...]`, or (3) global fallback `BrRouter.default` (configurable once '
					+ 'via `BrRouter.setDefault(router)`).',
			],
			bullets: [
				{
					term: 'Use factories () => [...] when nesting',
					text: 'Factories run while the outer view pushes its router active, so nested '
						+ '`BrView` / `BrViews` inherit it automatically.',
				},
				{
					term: 'Paths are always full paths',
					text: 'Every `BrView` matches against full `location.pathname` (e.g. write '
						+ '`\'/docs/button\'` inside `\'/docs/*\'`, not `\'/button\'`).',
				},
				{
					term: 'keyed: false keeps outer state intact',
					text: 'Param or child path changes (`/users/1` → `/users/2`) update `ctx.params` '
						+ 'reactively without remounting unless `keyed: true` is set.',
				},
			],
			code: {
				title: 'Nested Prefix Shell Example',
				code: [
					"new BrView('/docs/*', { router }, () => [",
					'\t// Nested BrViews inherits the enclosing router automatically',
					'\tnew BrViews({}, [',
					"\t\tnew BrView('/docs', {}, () => [new BrText('Intro')]),",
					"\t\tnew BrView('/docs/:slug', {}, ctx => [",
					'\t\t\tnew BrText(State.computed(() => ctx.params.value.slug)),',
					'\t\t]),',
					'\t]),',
					']),',
				].join('\n'),
			},
		},
		{
			title: 'Shorthand Strings & Boolean Query Syntax',
			table: {
				headers: ['Condition Syntax', 'Matches'],
				rows: [
					['"/home"', 'Exact pathname match'],
					['"/users/:id" / ":id?"', 'Dynamic segment (or optional segment) stored in `ctx.params.value.id`'],
					['"/docs/*"', 'Prefix layout match; remainder available at `ctx.params.value["*"]`'],
					['"*"', 'Catch-all fallback with lowest specificity score'],
					['"?id=10" / "#abc"', 'Query expression or hash match on any pathname'],
					['"(page=home | page=about) & !id=90 | none"', 'Boolean query parser supporting `|`, `&`, `!`, `( ... )`, `none`, bare keys, and quoted values'],
				],
			},
		},
	],
	options: [
		{
			name: 'mode (BrRouter)',
			type: "'browser' | 'hash' | 'memory'",
			defaultValue: "'browser'",
			description: 'History storage adapter used by BrRouter (falls back to memory without window.location).',
		},
		{
			name: 'base (BrRouter)',
			type: 'string',
			description: 'Optional URL base path stripped and prepended in browser mode.',
		},
		{
			name: 'initialEntries / initialIndex',
			type: 'string[] / number',
			description: 'Initial history stack entries and cursor index for memory history mode.',
		},
		{
			name: 'scroll (BrRouter)',
			type: "'top' | 'none' | ((loc, action) => void)",
			defaultValue: "'top'",
			description: 'Scroll restoration strategy executed on navigation.',
		},
	],
	optionGroups: [
		{
			title: 'BrView & BrViews Options',
			options: [
				{ name: 'condition (BrView)', type: 'BrViewCondition', description: 'Shorthand ("/home?id=10#abc") or structured BrViewConditionObject.' },
				{ name: 'router', type: 'BrRouter', description: 'Router instance (defaults to enclosing factory router or BrRouter.default).' },
				{ name: 'fallback', type: 'BrViewFallback', description: 'Branch rendered when a standalone BrView or BrViews group has no match.' },
				{ name: 'keyed (BrView)', type: 'boolean', defaultValue: 'false', description: 'Remounts on param/path changes when true; updates ctx.params reactively when false.' },
				{ name: 'redirect (BrView)', type: 'string', description: 'Target URL navigated via replace when the view matches.' },
				{ name: 'title (BrView)', type: 'string | ((params) => string)', description: 'Updates document.title automatically when matched.' },
				{ name: 'label', type: 'string', defaultValue: "'br:view' / 'br:views'", description: 'Comment boundary marker label.' },
			],
		},
		{
			title: 'BrViewConditionObject & BrViewContext',
			options: [
				{ name: 'path / hash', type: 'string | string[]', description: 'One or more path patterns or hash fragments (`#...`) to match.' },
				{ name: 'query', type: 'string | BrQueryObject | ((params) => boolean)', description: 'Boolean expression string, key-matcher record, or predicate.' },
				{ name: 'media', type: 'string', description: 'CSS media query string tracked lazily via createMediaQuery().' },
				{ name: 'when', type: 'StateData<boolean>', description: 'Additional static or reactive boolean guard.' },
				{ name: 'exact / validate', type: 'boolean / Record<string, BrParamValidator>', description: 'Disable trailing-exact matching or validate `:param` segments.' },
				{ name: 'ctx (factory)', type: '{ params, searchParams, location, hash, router, navigate }', description: 'Reactive route context passed to `BrView` factory functions.' },
			],
		},
	],
	methods: [
		{ name: 'location / pathname / searchParams / hash', signature: 'router.location / pathname / searchParams / hash', returns: 'State<...>', description: 'Reactive location states updated atomically inside `State.batch()`.' },
		{ name: 'navigate', signature: 'router.navigate(to: string | number, opts?: BrNavigateOptions)', returns: 'boolean', description: 'Navigates to relative/absolute URL (or history delta), running registered guards.' },
		{ name: 'setSearchParams', signature: 'router.setSearchParams(next, opts?: BrSearchParamsOptions)', returns: 'boolean', description: 'Merges (`merge !== false`) or replaces query parameters and navigates.' },
		{ name: 'back / forward', signature: 'router.back() / router.forward()', returns: 'void', description: 'Moves backward or forward one history entry.' },
		{ name: 'resolve', signature: 'router.resolve(to: string)', returns: 'string', description: 'Formats `to` using active adapter (`base` in browser mode or `#` in hash mode).' },
		{ name: 'isActive', signature: 'router.isActive(condition: BrViewCondition, opts?: { exact?: boolean })', returns: 'State<boolean>', description: 'Returns a lazily activated `State<boolean>` indicating whether `condition` matches.' },
		{ name: 'beforeNavigate', signature: 'router.beforeNavigate(guard)', returns: '() => boolean', description: 'Registers a guard returning `false` to cancel or a URL string to redirect.' },
		{ name: 'destroy', signature: 'router.destroy()', returns: 'void', description: 'Detaches window history listeners and clears registered guards.' },
		{ name: 'default / setDefault', signature: 'BrRouter.default / BrRouter.setDefault(router)', returns: 'BrRouter / void', isStatic: true, description: 'Gets or configures the lazily created global fallback router.' },
		{ name: 'createMediaQuery', signature: 'createMediaQuery(query: string)', returns: 'State<boolean>', description: 'Lazily listens to `window.matchMedia(query)` only while subscribers exist.' },
	],
	constants: [
		{
			name: 'BrRouter.Mode',
			entries: [
				{ key: 'Browser', value: "'browser'", note: 'History pushState / popstate' },
				{ key: 'Hash', value: "'hash'", note: 'URL #/... fragment routing' },
				{ key: 'Memory', value: "'memory'", note: 'In-memory stack for tests & embeds' },
			],
		},
	],
	related: ['link', 'link-button', 'if', 'state'],
	render: () => {
		const miniRouter = new BrRouter({
			mode: BrRouter.Mode.Memory,
			initialEntries: ['/home'],
			scroll: 'none',
		})
		const debugActive = new State(false)
		let userViewMounts = 0

		const stopDebugSync = miniRouter.searchParams.subscribe((params) => {
			debugActive.set(params.has('debug'))
		})
		const stopDebugState = debugActive.subscribe((isDebug) => {
			miniRouter.setSearchParams({
				debug: isDebug ? '1' : null,
			})
		})

		const debugSwitch = new BrSwitch({
			name: 'demo-router-debug',
			checked: debugActive,
		}, [new BrText('Toggle ?debug query')])

		const miniNavLinks = MINI_LINKS.map(item => (
			new BrLinkButton({
				router: miniRouter,
				href: item.href,
				variant: [BrLinkButton.Variant.Transparent],
				size: BrLinkButton.Size.Small,
			}, [new BrText(item.label)])
		))

		const miniOutlet = el('div', [
			new BrViews({
				router: miniRouter,
			}, [
				new BrView('/home', {}, () => [
					new BrParagraph({}, [new BrText('Matched /home.')]),
					el('div', [
						new BrView('?id=10', {}, [codeTag('Nested BrView("?id=10") active')]),
						new BrView('#abc', {}, [codeTag('Nested BrView("#abc") active')]),
					], {
						attrs: { 'data-demo': 'pill-row' },
					}),
				]),
				new BrView('/users/new', {}, () => [
					new BrParagraph({}, [
						new BrText('Static /users/new outranks /users/:id regardless of order.'),
					]),
				]),
				new BrView('/users/:id', {}, (ctx) => {
					userViewMounts++
					const mountNum = userViewMounts
					return [
						new BrParagraph({}, [
							new BrText(State.computed(() => (
								`Param id=${ctx.params.value.id} (view mount #${mountNum})`
							))),
						]),
					]
				}),
				new BrView('/old', { redirect: '/home' }, []),
				new BrView('*', {}, () => [
					new BrParagraph({}, [new BrText('404: Catch-all * route matched.')]),
				]),
			]),
			new BrView('?debug', {
				router: miniRouter,
			}, [
				codeTag('Additive standalone BrView("?debug") mounted!'),
			]),
		], {
			attrs: { 'data-demo': 'mini-outlet' },
		})

		const miniBrowser = el('div', [
			el('div', [
				new BrButton({
					variant: [BrButton.Variant.Outlined],
					size: BrButton.Size.Small,
					events: { click: () => miniRouter.back() },
				}, [new BrIcon(ArrowBack), new BrText('Back')]),
				new BrButton({
					variant: [BrButton.Variant.Outlined],
					size: BrButton.Size.Small,
					events: { click: () => miniRouter.forward() },
				}, [new BrText('Forward'), new BrIcon(ArrowForward)]),
				codeTag(State.computed(() => formatUrl(miniRouter.location.value))),
			], {
				attrs: { 'data-demo': 'mini-bar' },
			}),
			el('div', miniNavLinks, {
				attrs: { 'data-demo': 'mini-nav' },
			}),
			miniOutlet,
		], {
			attrs: { 'data-demo': 'mini-router' },
		})

		return el('div', [
			playground({
				preview: [miniBrowser],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => {
							const loc = miniRouter.location.value
							return `pathname=${loc.pathname} • search=${loc.search || 'none'}`
								+ ` • hash=${loc.hash || 'none'}`
						})),
					]),
				],
				controls: [
					controlField('Additive Query View', [debugSwitch]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				stopDebugSync()
				stopDebugState()
				miniRouter.destroy()
			},
		})
	},
}
