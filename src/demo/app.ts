import type { BrHistoryAction, BrLocation } from '../router'
import type { DemoPage } from './types'
import {
	ChevronLeft,
	ChevronRight,
	Close,
	Menu,
	Palette,
} from '../enums/icons.enum'
import { State } from '../utils/state'
import { BrRouter, BrView, BrViews, createMediaQuery } from '../router'
import { BrButton } from '../components/button'
import { BrComponent } from '../components/component'
import { BrDrawer } from '../components/drawer'
import { BrHeading } from '../components/heading'
import { BrIcon } from '../components/icon'
import { BrLinkButton } from '../components/link-button'
import { BrParagraph } from '../components/paragraph'
import { BrSwitch } from '../components/switch'
import { BrText } from '../components/text'
import { codeTag, el, exampleSection, optionsSection } from './helpers'
import { createDemoPages, DEMO_CATEGORIES } from './pages'
import './demo.scss'

type _ThemeMode = 'system' | 'light' | 'dark'

const THEME_MODES: { label: string, value: _ThemeMode }[] = [
	{ label: 'System', value: 'system' },
	{ label: 'Light', value: 'light' },
	{ label: 'Dark', value: 'dark' },
]

/** Configuration options for `createDemoApp()`. */
export type DemoAppOptions = {
	initialPage?: string
	syncUrl    ?: boolean
	router     ?: BrRouter
}

/** Maps a demo page ID to its clean router pathname. */
export function demoPagePath(id: string): string {
	return id === 'overview' ? '/' : `/${id}`
}

function _readInitialTheme(): _ThemeMode {
	const raw = typeof document !== 'undefined'
		? document.documentElement?.getAttribute?.('data-theme')
		: null
	if (raw === 'light' || raw === 'dark' || raw === 'system') {
		return raw
	}

	return 'system'
}

function _readInitialAnimations(): boolean {
	const raw = typeof document !== 'undefined'
		? document.documentElement?.getAttribute?.('data-animation')
		: null
	return raw !== 'off'
}

function _isPrimaryNavClick(ev: MouseEvent): boolean {
	return (ev.button === undefined || ev.button === 0)
		&& !ev.metaKey
		&& !ev.ctrlKey
		&& !ev.shiftKey
		&& !ev.altKey
}

/**
 * Builds the responsive Biru UI component showcase shell powered by `BrRouter`,
 * `BrViews`, `BrView`, `BrLinkButton`, and `createMediaQuery`.
 */
export function createDemoApp(options?: DemoAppOptions): BrComponent<HTMLDivElement> {
	const theme = new State<_ThemeMode>(_readInitialTheme())
	const animationsEnabled = new State<boolean>(_readInitialAnimations())
	const drawerOpen = new State<boolean>(false)

	let mainElRef: HTMLElement | undefined
	const handleScroll = (_loc: BrLocation, action: BrHistoryAction): void => {
		if (action !== 'push') {
			return
		}

		if (mainElRef && typeof mainElRef.scrollTo === 'function') {
			mainElRef.scrollTo(0, 0)
		}

		if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
			window.scrollTo(0, 0)
		}
	}

	const hasBrowser = typeof window !== 'undefined' && Boolean(window.location)
	let router: BrRouter
	let ownsRouter = false

	if (options?.router) {
		router = options.router
	}
	else if (options?.syncUrl === false || !hasBrowser) {
		ownsRouter = true
		router = new BrRouter({
			mode: BrRouter.Mode.Memory,
			initialEntries: [demoPagePath(options?.initialPage ?? 'overview')],
			scroll: handleScroll,
		})
	}
	else {
		ownsRouter = true
		router = new BrRouter({
			mode: BrRouter.Mode.Browser,
			base: import.meta.env?.BASE_URL,
			scroll: handleScroll,
		})
		if (options?.initialPage) {
			router.navigate(demoPagePath(options.initialPage), { replace: true })
		}
	}

	const pages = createDemoPages(router)

	const createBrand = () => el('div', [
		new BrIcon(Palette),
		new BrHeading([new BrText('Biru UI')], { level: BrHeading.Level.H5 }),
		codeTag('UI'),
	], {
		attrs: { 'data-demo': 'brand' },
	})

	const createNav = (onSelect?: () => void) => {
		const groups = DEMO_CATEGORIES
			.map(category => {
				const catPages = pages.filter(p => p.category === category)
				if (catPages.length === 0) {
					return undefined
				}

				const links = catPages.map(page => (
					new BrLinkButton([
						new BrIcon(page.icon),
						new BrText(page.title),
					], {
						router,
						href: demoPagePath(page.id),
						variant: [BrLinkButton.Variant.Transparent],
						size: BrLinkButton.Size.Medium,
						events: onSelect
							? {
								click: (ev) => {
									if (_isPrimaryNavClick(ev)) {
										onSelect()
									}
								},
							}
							: undefined,
					})
				))

				return el('div', [
					el('div', [new BrText(category)], {
						attrs: { 'data-demo': 'nav-label' },
					}),
					el('div', links, {
						attrs: { 'data-demo': 'nav-list' },
					}),
				], {
					attrs: { 'data-demo': 'nav-group' },
				})
			})
			.filter((g): g is BrComponent<HTMLDivElement> => g !== undefined)

		return el('nav', groups, {
			attrs: {
				'aria-label': 'Component navigation',
				'data-demo': 'nav',
			},
		})
	}

	const createSidebarFooter = (idPrefix: string) => {
		const themeButtons = THEME_MODES.map(mode => (
			new BrButton([new BrText(mode.label)], {
				variant: [BrButton.Variant.Outlined],
				size: BrButton.Size.Small,
				effect: (ref) => {
					ref.setAttribute(
						'aria-pressed',
						theme.value === mode.value ? 'true' : 'false'
					)
				},
				events: {
					click: () => theme.set(mode.value),
				},
			})
		))

		return el('div', [
			el('div', [
				el('span', [new BrText('Theme')], {
					attrs: { 'data-demo': 'footer-label' },
				}),
				el('div', themeButtons, {
					attrs: {
						role: 'group',
						'aria-label': 'Theme mode',
						'data-demo': 'theme-group',
					},
				}),
			], {
				attrs: { 'data-demo': 'footer-block' },
			}),
			new BrSwitch([new BrText('Animations')], {
				name: `${idPrefix}-animations`,
				checked: animationsEnabled,
			}),
		], {
			attrs: { 'data-demo': 'sidebar-footer' },
		})
	}

	const mobileDrawer: BrDrawer = new BrDrawer([
		createNav(() => mobileDrawer.close()),
	], {
		side: BrDrawer.Side.Left,
		open: drawerOpen,
		ariaLabel: 'Component navigation',
		header: [
			createBrand(),
			new BrButton([new BrIcon(Close)], {
				variant: [BrButton.Variant.Icon, BrButton.Variant.Transparent],
				size: BrButton.Size.Small,
				onCreate: (ref) => ref.setAttribute('aria-label', 'Close navigation'),
				events: {
					click: () => mobileDrawer.close(),
				},
			}),
		],
		footer: [
			createSidebarFooter('drawer'),
		],
	})

	const menuButton = new BrButton([new BrIcon(Menu)], {
		variant: [BrButton.Variant.Icon, BrButton.Variant.Transparent],
		size: BrButton.Size.Medium,
		onCreate: (ref) => ref.setAttribute('aria-label', 'Open navigation'),
		effect: (ref) => {
			ref.setAttribute('aria-expanded', drawerOpen.value ? 'true' : 'false')
		},
		events: {
			click: () => BrDrawer.open(mobileDrawer),
		},
	})

	const activePageTitle = State.merge(() => {
		const path = router.pathname.value
		const found = pages.find(p => (
			p.id === 'overview'
				? path === '/' || path === '/overview'
				: path === demoPagePath(p.id)
		))
		return found ? found.title : 'Not Found'
	})

	const topbar = el('header', [
		menuButton,
		createBrand(),
		codeTag(activePageTitle),
	], {
		attrs: { 'data-demo': 'topbar' },
	})

	const desktopSidebar = el('aside', [
		el('div', [createBrand()], {
			attrs: { 'data-demo': 'sidebar-header' },
		}),
		createNav(),
		createSidebarFooter('desktop'),
	], {
		attrs: { 'data-demo': 'sidebar' },
	})

	const buildPageView = (page: DemoPage): BrComponent<HTMLElement> => {
		const index = pages.findIndex(p => p.id === page.id)
		const prevPage = index > 0 ? pages[index - 1] : undefined
		const nextPage = index >= 0 && index < pages.length - 1 ? pages[index + 1] : undefined

		const metaChildren: BrComponent<any>[] = [
			el('span', [new BrText(page.category)], {
				attrs: { 'data-demo': 'category-badge' },
			}),
		]
		if (page.subtitle) {
			metaChildren.push(codeTag(page.subtitle))
		}

		const articleChildren: BrComponent<any>[] = [
			el('header', [
				el('div', metaChildren, { attrs: { 'data-demo': 'page-meta' } }),
				new BrHeading([new BrText(page.title)], { level: BrHeading.Level.H1 }),
				new BrParagraph([new BrText(page.description)]),
			], {
				attrs: { 'data-demo': 'page-header' },
			}),
			page.render(router),
		]

		if (page.example && (!Array.isArray(page.example) || page.example.length > 0)) {
			articleChildren.push(exampleSection(page.example))
		}

		if (page.options && page.options.length > 0) {
			articleChildren.push(optionsSection(page.options))
		}

		const footerChildren: BrComponent<any>[] = [
			prevPage
				? new BrLinkButton([
					new BrIcon(ChevronLeft),
					new BrText(prevPage.title),
				], {
					router,
					href: demoPagePath(prevPage.id),
					variant: [BrLinkButton.Variant.Outlined],
				})
				: el('span'),
		]

		if (nextPage) {
			footerChildren.push(
				new BrLinkButton([
					new BrText(nextPage.title),
					new BrIcon(ChevronRight),
				], {
					router,
					href: demoPagePath(nextPage.id),
					variant: [BrLinkButton.Variant.Tonal],
				})
			)
		}

		articleChildren.push(
			el('footer', footerChildren, {
				attrs: { 'data-demo': 'page-footer' },
			})
		)

		return el('article', articleChildren, {
			attrs: { 'data-demo': 'page' },
		})
	}

	const buildNotFoundView = (): BrComponent<HTMLElement> => (
		el('article', [
			el('header', [
				el('div', [
					el('span', [new BrText('Routing')], {
						attrs: { 'data-demo': 'category-badge' },
					}),
					codeTag('404'),
				], {
					attrs: { 'data-demo': 'page-meta' },
				}),
				new BrHeading([new BrText('Page Not Found')], { level: BrHeading.Level.H1 }),
				new BrParagraph([
					new BrText(State.merge(() => `No demo page matches "${router.pathname.value}".`)),
				]),
			], {
				attrs: { 'data-demo': 'page-header' },
			}),
			el('div', [
				new BrLinkButton([
					new BrIcon(ChevronLeft),
					new BrText('Back to Overview'),
				], {
					router,
					href: '/',
					variant: [BrLinkButton.Variant.Filled],
				}),
			]),
		], {
			attrs: { 'data-demo': 'page' },
		})
	)

	const pageViews = pages.map(page => (
		new BrView(
			page.id === 'overview'
				? { path: ['/', '/overview'] }
				: demoPagePath(page.id),
			() => [buildPageView(page)],
			{
				title: `${page.title} · Biru UI`,
			}
		)
	))
	const notFoundView = new BrView('*', () => [buildNotFoundView()], {
		title: 'Page Not Found · Biru UI',
	})

	const mainViews = new BrViews([...pageViews, notFoundView], { router })
	const mainHost = el('main', [mainViews], {
		attrs: { 'data-demo': 'main' },
	})

	const shell = el('div', [
		topbar,
		desktopSidebar,
		mainHost,
	], {
		className: 'demo:shell',
	})

	const isDesktop = createMediaQuery('(min-width: 48rem)')
	let cleanups: (() => void)[] = []

	shell.onCreate(() => {
		mainElRef = mainHost.element()

		const stopTokens = State.effect(() => {
			if (typeof document !== 'undefined' && document.documentElement?.setAttribute) {
				document.documentElement.setAttribute('data-theme', theme.value)
				document.documentElement.setAttribute(
					'data-animation',
					animationsEnabled.value ? 'system' : 'off'
				)
			}
		})
		cleanups.push(stopTokens)

		cleanups.push(isDesktop.subscribe((matches) => {
			if (matches && mobileDrawer.isOpen) {
				mobileDrawer.close()
			}
		}, true))
	})

	shell.onRemove(() => {
		cleanups.forEach(fn => fn())
		cleanups = []
		mainElRef = undefined
		mobileDrawer.remove()
		if (ownsRouter) {
			router.destroy()
		}
	})

	return shell
}
