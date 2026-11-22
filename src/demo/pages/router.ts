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
	description: 'URL history router with specificity-scored exclusive BrViews, additive '
		+ 'BrView conditions (path, query expressions, hash, media, when), and router-aware links.',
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
				'const outlet = new BrViews([',
				"\tnew BrView('/', [new BrParagraph([new BrText('Home')])], {",
				"\t\ttitle: 'Home · App',",
				'\t}),',
				"\tnew BrView('/users/new', [",
				"\t\tnew BrParagraph([new BrText('Create user')]),",
				'\t]),',
				"\tnew BrView('/users/:id', (ctx) => [",
				'\t\tnew BrParagraph([',
				'\t\t\tnew BrText(State.merge(() => `User #${ctx.params.value.id}`)),',
				'\t\t]),',
				'\t]),',
				"\tnew BrView('/legacy', [], { redirect: '/' }),",
				"\tnew BrView('*', [new BrParagraph([new BrText('404 Not Found')])]),",
				'], { router })',
				'',
				"const userLink = new BrLinkButton([new BrText('User 42')], {",
				'\trouter,',
				"\thref: '/users/42',",
				'\tvariant: [BrLinkButton.Variant.Tonal],',
				'})',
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
				'}, [',
				"\tnew BrParagraph([new BrText('Inspector panel active')]),",
				'], { router })',
				'',
				'document.body.append(inspector.element())',
			].join('\n'),
		},
	],
	options: [
		{
			name: 'mode',
			type: "'browser' | 'hash' | 'memory'",
			defaultValue: 'browser',
			description: 'History storage adapter used by BrRouter.',
		},
		{
			name: 'base',
			type: 'string',
			description: 'Optional URL base path stripped and prepended in browser mode.',
		},
		{
			name: 'condition (BrView)',
			type: 'BrViewCondition',
			description: 'Shorthand ("/home?id=10#abc") or structured path/query/hash/media/when matcher.',
		},
		{
			name: 'keyed (BrView)',
			type: 'boolean',
			defaultValue: 'false',
			description: 'Remounts on param/path changes when true; reuses DOM with reactive ctx.params when false.',
		},
		{
			name: 'fallback',
			type: 'BrViewFallback',
			description: 'Fallback branch mounted when a standalone BrView or BrViews group has no match.',
		},
		{
			name: 'redirect',
			type: 'string',
			description: 'Target URL navigated via replace when the view matches.',
		},
		{
			name: 'title',
			type: 'string | ((params) => string)',
			description: 'Document title applied while the view is active.',
		},
		{
			name: 'router (BrLink / BrViews)',
			type: 'BrRouter | boolean',
			description: 'Router instance shared across views and SPA anchor links.',
		},
	],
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

		const debugSwitch = new BrSwitch([new BrText('Toggle ?debug query')], {
			name: 'demo-router-debug',
			checked: debugActive,
		})

		const miniNavLinks = MINI_LINKS.map(item => (
			new BrLinkButton([new BrText(item.label)], {
				router: miniRouter,
				href: item.href,
				variant: [BrLinkButton.Variant.Transparent],
				size: BrLinkButton.Size.Small,
			})
		))

		const miniOutlet = el('div', [
			new BrViews([
				new BrView('/home', () => [
					new BrParagraph([new BrText('Matched /home.')]),
					el('div', [
						new BrView('?id=10', [codeTag('Nested BrView("?id=10") active')]),
						new BrView('#abc', [codeTag('Nested BrView("#abc") active')]),
					], {
						attrs: { 'data-demo': 'pill-row' },
					}),
				]),
				new BrView('/users/new', () => [
					new BrParagraph([
						new BrText('Static /users/new outranks /users/:id regardless of order.'),
					]),
				]),
				new BrView('/users/:id', (ctx) => {
					userViewMounts++
					const mountNum = userViewMounts
					return [
						new BrParagraph([
							new BrText(State.merge(() => (
								`Param id=${ctx.params.value.id} (view mount #${mountNum})`
							))),
						]),
					]
				}),
				new BrView('/old', [], { redirect: '/home' }),
				new BrView('*', () => [
					new BrParagraph([new BrText('404: Catch-all * route matched.')]),
				]),
			], {
				router: miniRouter,
			}),
			new BrView('?debug', [
				codeTag('Additive standalone BrView("?debug") mounted!'),
			], {
				router: miniRouter,
			}),
		], {
			attrs: { 'data-demo': 'mini-outlet' },
		})

		const miniBrowser = el('div', [
			el('div', [
				new BrButton([new BrIcon(ArrowBack), new BrText('Back')], {
					variant: [BrButton.Variant.Outlined],
					size: BrButton.Size.Small,
					events: { click: () => miniRouter.back() },
				}),
				new BrButton([new BrText('Forward'), new BrIcon(ArrowForward)], {
					variant: [BrButton.Variant.Outlined],
					size: BrButton.Size.Small,
					events: { click: () => miniRouter.forward() },
				}),
				codeTag(State.merge(() => formatUrl(miniRouter.location.value))),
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
					new BrParagraph([
						new BrText(State.merge(() => {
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
