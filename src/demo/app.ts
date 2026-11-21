import type { DemoPage } from './types'
import {
	ChevronLeft,
	ChevronRight,
	Close,
	Menu,
	Palette,
} from '../enums/icons.enum'
import { State } from '../utils/state'
import { BrButton } from '../components/button'
import { BrComponent } from '../components/component'
import { BrDrawer } from '../components/drawer'
import { BrHeading } from '../components/heading'
import { BrIcon } from '../components/icon'
import { BrParagraph } from '../components/paragraph'
import { BrSwitch } from '../components/switch'
import { BrText } from '../components/text'
import { codeTag, el, optionsSection } from './helpers'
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
	syncHash   ?: boolean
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

function _readHashPageId(): string | undefined {
	if (typeof window === 'undefined' || !window.location?.hash) {
		return undefined
	}

	const trimmed = window.location.hash.replace(/^#/, '').trim()
	return trimmed || undefined
}

/**
 * Builds the responsive Biru UI component showcase shell featuring a persistent
 * desktop sidebar, mobile `BrDrawer` navigation, theme/motion controls, and
 * organized component pages with descriptions, interactive playgrounds, and options.
 */
export function createDemoApp(options?: DemoAppOptions): BrComponent<HTMLDivElement> {
	const theme = new State<_ThemeMode>(_readInitialTheme())
	const animationsEnabled = new State<boolean>(_readInitialAnimations())
	const drawerOpen = new State<boolean>(false)

	let pages: DemoPage[] = []
	const resolvePage = (id?: string): DemoPage => (
		pages.find(p => p.id === id) ?? pages[0]!
	)

	const activePageId = new State<string>('overview')
	const navigateTo = (id: string): void => {
		const target = resolvePage(id)
		activePageId.set(target.id)
		if (
			options?.syncHash !== false
			&& typeof window !== 'undefined'
			&& window.location
		) {
			const nextHash = `#${target.id}`
			if (window.location.hash !== nextHash) {
				if (typeof window.history?.replaceState === 'function') {
					window.history.replaceState(null, '', nextHash)
				}
				else {
					window.location.hash = target.id
				}
			}
		}
	}

	pages = createDemoPages(navigateTo)
	activePageId.set(resolvePage(options?.initialPage ?? _readHashPageId()).id)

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

				const buttons = catPages.map(page => (
					new BrButton([
						new BrIcon(page.icon),
						new BrText(page.title),
					], {
						variant: [BrButton.Variant.Transparent],
						size: BrButton.Size.Medium,
						effect: (ref) => {
							if (activePageId.value === page.id) {
								ref.setAttribute('aria-current', 'page')
							}
							else {
								ref.removeAttribute('aria-current')
							}
						},
						events: {
							click: () => {
								navigateTo(page.id)
								onSelect?.()
							},
						},
					})
				))

				return el('div', [
					el('div', [new BrText(category)], {
						attrs: { 'data-demo': 'nav-label' },
					}),
					el('div', buttons, {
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

	const topbar = el('header', [
		menuButton,
		createBrand(),
		codeTag(State.merge(() => resolvePage(activePageId.value).title)),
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

	const mainHost = el('main', [], {
		attrs: { 'data-demo': 'main' },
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
			page.render(),
		]

		if (page.options && page.options.length > 0) {
			articleChildren.push(optionsSection(page.options))
		}

		const footerChildren: BrComponent<any>[] = [
			prevPage
				? new BrButton([
					new BrIcon(ChevronLeft),
					new BrText(prevPage.title),
				], {
					variant: [BrButton.Variant.Outlined],
					events: { click: () => navigateTo(prevPage.id) },
				})
				: el('span'),
		]

		if (nextPage) {
			footerChildren.push(
				new BrButton([
					new BrText(nextPage.title),
					new BrIcon(ChevronRight),
				], {
					variant: [BrButton.Variant.Tonal],
					events: { click: () => navigateTo(nextPage.id) },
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

	const shell = el('div', [
		topbar,
		desktopSidebar,
		mainHost,
	], {
		className: 'demo:shell',
	})

	let activePageComponent: BrComponent<HTMLElement> | undefined
	let cleanups: (() => void)[] = []

	shell.onCreate(() => {
		const mainEl = mainHost.element()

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

		const renderActivePage = (id: string) => {
			activePageComponent?.remove()
			const page = resolvePage(id)
			activePageComponent = buildPageView(page)
			mainEl.replaceChildren(activePageComponent.element())
			if (typeof mainEl.scrollTo === 'function') {
				mainEl.scrollTo(0, 0)
			}
		}

		cleanups.push(activePageId.subscribe(renderActivePage, true))

		if (
			options?.syncHash !== false
			&& typeof window !== 'undefined'
			&& typeof window.addEventListener === 'function'
		) {
			const onHashChange = () => {
				const hashId = _readHashPageId()
				if (hashId) {
					activePageId.set(resolvePage(hashId).id)
				}
			}
			window.addEventListener('hashchange', onHashChange)
			cleanups.push(() => window.removeEventListener('hashchange', onHashChange))
		}

		if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
			const media = window.matchMedia('(min-width: 48rem)')
			const onMediaChange = (ev: MediaQueryListEvent) => {
				if (ev.matches && mobileDrawer.isOpen) {
					mobileDrawer.close()
				}
			}
			media.addEventListener('change', onMediaChange)
			cleanups.push(() => media.removeEventListener('change', onMediaChange))
		}
	})

	shell.onRemove(() => {
		cleanups.forEach(fn => fn())
		cleanups = []
		activePageComponent?.remove()
		activePageComponent = undefined
		mobileDrawer.remove()
	})

	return shell
}
