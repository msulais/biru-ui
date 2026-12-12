import type { HistoryAction, RouterLocation } from '../router'
import type { DemoPage, DemoTocEntry } from './types'
import type { BrLocale } from '../locales/index'
import {
	ChevronLeft,
	ChevronRight,
	Close,
	CollapseAll,
	Contrast,
	DarkMode,
	ExpandAll,
	Language,
	LightMode,
	Menu,
	Palette,
	Search,
	Tune,
} from '../enums/icons.enum'
import {
	arSA,
	deDE,
	enUS,
	esES,
	frFR,
	hiIN,
	idID,
	itIT,
	jaJP,
	koKR,
	msMY,
	nlNL,
	ptBR,
	ruRU,
	thTH,
	trTR,
	viVN,
	zhCN,
	zhTW,
} from '../locales/index'
import { State } from '../utils/state'
import { Router, BrView, BrViews, createMediaQuery } from '../router'
import { BrButton } from '../components/button/button'
import { BrComboBox, BrComboBoxItem } from '../components/combobox/combobox'
import { BrComponent } from '../components/component/component'
import {
	BrConfig,
	type BrConfigAnimation,
	type BrConfigDensity,
	type BrConfigDirection,
} from '../components/config/config'
import { BrDrawer } from '../components/drawer/drawer'
import { BrHeading } from '../components/heading/heading'
import { BrIcon } from '../components/icon/icon'
import { BrInput } from '../components/input/input'
import { BrLinkButton } from '../components/link-button/link-button'
import { BrSwitch } from '../components/switch/switch'
import {
	accessibilitySection,
	apiSummaryCard,
	codeTag,
	constantsSection,
	el,
	exampleSection,
	guideSection,
	methodsSection,
	optionsSection,
	relatedSection,
	slugify,
} from './helpers'
import { createDemoPages, DEMO_CATEGORIES } from './pages'
import './demo.scss'
import { BrElement } from '../components/element/element'
import type { ComponentChildren, OptionalComponentChildren } from '../components/_utils'

type _ThemeMode = 'system' | 'light' | 'dark'
type _ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

const TONAL_VARIANT: _ButtonVariant[] = [BrButton.Variant.Tonal, BrButton.Variant.Colored]
const NO_VARIANT: _ButtonVariant[] = []

const THEME_MODES: { label: string, value: _ThemeMode, icon: string }[] = [
	{ label: 'System', value: 'system', icon: Contrast },
	{ label: 'Light', value: 'light', icon: LightMode },
	{ label: 'Dark', value: 'dark', icon: DarkMode },
]

const DENSITY_MODES: {
	label: string
	value: BrConfigDensity
	icon : string
}[] = [
	{ label: 'Auto', value: BrConfig.Density.Auto, icon: Tune },
	{ label: 'Compact', value: BrConfig.Density.Compact, icon: CollapseAll },
	{ label: 'Comfortable', value: BrConfig.Density.Comfortable, icon: ExpandAll },
]

const DIRECTION_MODES: {
	label: string
	value: BrConfigDirection
}[] = [
	{ label: 'Auto', value: BrConfig.Direction.Auto },
	{ label: 'LTR', value: BrConfig.Direction.Ltr },
	{ label: 'RTL', value: BrConfig.Direction.Rtl },
]

const LOCALE_OPTIONS: { label: string, locale: BrLocale }[] = [
	{ label: 'English (en-US)', locale: enUS },
	{ label: 'Bahasa Indonesia (id-ID)', locale: idID },
	{ label: 'Español (es-ES)', locale: esES },
	{ label: '中文 简体 (zh-CN)', locale: zhCN },
	{ label: '中文 繁體 (zh-TW)', locale: zhTW },
	{ label: '日本語 (ja-JP)', locale: jaJP },
	{ label: '한국어 (ko-KR)', locale: koKR },
	{ label: 'Français (fr-FR)', locale: frFR },
	{ label: 'Deutsch (de-DE)', locale: deDE },
	{ label: 'Português - Brasil (pt-BR)', locale: ptBR },
	{ label: 'Bahasa Melayu (ms-MY)', locale: msMY },
	{ label: 'Tiếng Việt (vi-VN)', locale: viVN },
	{ label: 'ไทย (th-TH)', locale: thTH },
	{ label: 'العربية (ar-SA)', locale: arSA },
	{ label: 'हिन्दी (hi-IN)', locale: hiIN },
	{ label: 'Italiano (it-IT)', locale: itIT },
	{ label: 'Русский (ru-RU)', locale: ruRU },
	{ label: 'Türkçe (tr-TR)', locale: trTR },
	{ label: 'Nederlands (nl-NL)', locale: nlNL },
]

const LOCALE_BY_CODE = new Map<string, BrLocale>(
	LOCALE_OPTIONS.map(o => [o.locale.code, o.locale])
)

/** Configuration options for `createDemoApp()`. */
export type DemoAppOptions = {
	initialPage?: string
	syncUrl    ?: boolean
	router     ?: Router
}

/** Maps a demo page ID to its clean router pathname. */
export function demoPagePath(id: string): string {
	return id === 'overview' ? '/' : `/${id}`
}

function _isPageActive(pageId: string, pathname: string): boolean {
	return pageId === 'overview'
		? pathname === '/' || pathname === '/overview'
		: pathname === demoPagePath(pageId)
}

function _readInitialTheme(): _ThemeMode {
	return 'system'
}

function _readInitialAnimations(): boolean {
	return true
}

function _readInitialDensity(): BrConfigDensity {
	return BrConfig.Density.Auto
}

function _isPrimaryNavClick(ev: MouseEvent): boolean {
	return (ev.button === undefined || ev.button === 0)
		&& !ev.metaKey
		&& !ev.ctrlKey
		&& !ev.shiftKey
		&& !ev.altKey
}

function _matchesSearch(page: DemoPage, rawQuery: string): boolean {
	const trimmed = rawQuery.trim().toLowerCase()
	if (trimmed === '') {
		return true
	}

	const parts: string[] = [
		page.title,
		page.subtitle ?? '',
		page.category,
		page.description,
		...(page.keywords ?? []),
		page.api?.importFrom ?? '',
		...(page.api?.exports ?? []),
		...(page.options ?? []).map(o => o.name),
		...(page.optionGroups ?? []).flatMap(g => g.options.map(o => o.name)),
		...(page.methods ?? []).map(m => m.name),
		...(page.constants ?? []).map(c => c.name),
	]
	const haystack = parts.join(' ').toLowerCase()
	const tokens = trimmed.split(/\s+/)
	return tokens.every(tok => haystack.includes(tok))
}

/**
 * Builds the responsive Biru UI interactive documentation and showcase shell
 * powered by `Router`, `BrViews`, `BrView`, `BrLinkButton`, `BrInput`, and `createMediaQuery`.
 */
export function createDemoApp(options?: DemoAppOptions): BrComponent<HTMLDivElement> {
	const theme = new State<_ThemeMode>(_readInitialTheme())
	const density = new State<BrConfigDensity>(_readInitialDensity())
	const direction = new State<BrConfigDirection>(BrConfig.Direction.Auto)
	const localeCode = new State<string>(enUS.code)
	const activeLocale = State.computed<BrLocale>(() => (
		LOCALE_BY_CODE.get(localeCode.value) ?? enUS
	))
	const animationsEnabled = new State<boolean>(_readInitialAnimations())
	const drawerOpen = new State<boolean>(false)
	const searchQuery = new State<string>('')

	let mainElRef: HTMLElement | undefined
	const handleScroll = (_loc: RouterLocation, action: HistoryAction): void => {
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
	let router: Router
	let ownsRouter = false

	if (options?.router) {
		router = options.router
	}
	else if (options?.syncUrl === false || !hasBrowser) {
		ownsRouter = true
		router = new Router({
			mode: Router.Mode.Memory,
			initialEntries: [demoPagePath(options?.initialPage ?? 'overview')],
			scroll: handleScroll,
		})
	}
	else {
		ownsRouter = true
		router = new Router({
			mode: Router.Mode.Browser,
			base: import.meta.env?.BASE_URL,
			scroll: handleScroll,
		})
		if (options?.initialPage) {
			router.navigate(demoPagePath(options.initialPage), { replace: true })
		}
	}

	const pages = createDemoPages(router)

	const createBrand = () => el('div', {
		attrs: { 'data-demo': 'brand' },
	}, [
		new BrIcon(Palette),
		new BrHeading({ level: BrHeading.Level.H5 }, ['Biru UI']),
		codeTag('Docs'),
	])

	const createSearchBox = (idPrefix: string) => {
		const input = new BrInput({
			id: `${idPrefix}-docs-search`,
			name: `${idPrefix}-docs-search`,
			type: BrInput.Type.Search,
			value: searchQuery,
			placeholder: 'Search docs... (/)',
			ariaLabel: 'Search documentation',
			leading: new BrIcon(Search),
			trailing: State.computed<BrComponent<any> | undefined>(() => (
				searchQuery.value !== ''
					? new BrButton({
						variant: [BrButton.Variant.Icon],
						onCreate: (ref) => ref.setAttribute('aria-label', 'Clear search'),
						events: {
							click: () => {
								searchQuery.set('')
								input.focus()
							},
						},
					}, [new BrIcon(Close)])
					: undefined
			)),
		})

		const box = el('div', {
			attrs: { 'data-demo': 'sidebar-search' },
		}, [input])

		return { box, input }
	}

	const createNav = (onSelect?: () => void) => {
		const navChildren: OptionalComponentChildren = State.computed<ComponentChildren>(() => {
			const query = searchQuery.value
			const matched = pages.filter(p => _matchesSearch(p, query))

			if (matched.length === 0) {
				return [
					el('div', {
						attrs: { 'data-demo': 'nav-empty' },
					}, [
						new BrElement('p', {}, [
							`No docs match "${query.trim()}".`,
						]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => searchQuery.set('') },
						}, ['Clear search']),
					]),
				]
			}

			return DEMO_CATEGORIES
				.map(category => {
					const catPages = matched.filter(p => p.category === category)
					if (catPages.length === 0) {
						return undefined
					}

					const links = catPages.map(page => (
						new BrLinkButton({
							router,
							href: demoPagePath(page.id),
							variant: State.computed<_ButtonVariant[]>(() => (
								_isPageActive(page.id, router.pathname.value) ? TONAL_VARIANT : NO_VARIANT
							)),
							events: onSelect
								? {
									click: (ev) => {
										if (_isPrimaryNavClick(ev)) {
											onSelect()
										}
									},
								}
								: undefined,
						}, [
							new BrIcon(page.icon),
							page.title,
						])
					))

					return el('div', {
						attrs: { 'data-demo': 'nav-group' },
					}, [
						el('div', {
							attrs: { 'data-demo': 'nav-label' },
						}, [category]),
						el('div', {
							attrs: { 'data-demo': 'nav-list' },
						}, links),
					])
				})
				.filter((g): g is BrComponent<HTMLDivElement> => g !== undefined)
		})

		return el('nav', {
			attrs: {
				'aria-label': 'Component navigation',
				'data-demo': 'nav',
			},
		}, navChildren)
	}

	const createSidebarFooter = (idPrefix: string) => {
		const themeCombo = new BrComboBox<_ThemeMode>({
			id: `${idPrefix}-theme`,
			name: `${idPrefix}-theme`,
			value: theme,
			ariaLabel: 'Theme mode',
			style: { width: '100%' },
		}, THEME_MODES.map(mode => (
			new BrComboBoxItem<_ThemeMode>({
				value: mode.value,
				label: mode.label,
			}, [
				new BrIcon(mode.icon),
				mode.label,
			])
		)))

		const densityCombo = new BrComboBox<BrConfigDensity>({
			id: `${idPrefix}-density`,
			name: `${idPrefix}-density`,
			value: density,
			ariaLabel: 'Density mode',
			style: { width: '100%' },
		}, DENSITY_MODES.map(mode => (
			new BrComboBoxItem<BrConfigDensity>({
				value: mode.value,
				label: mode.label,
			}, [
				new BrIcon(mode.icon),
				mode.label,
			])
		)))

		const directionCombo = new BrComboBox<BrConfigDirection>({
			id: `${idPrefix}-direction`,
			name: `${idPrefix}-direction`,
			value: direction,
			ariaLabel: 'Text direction',
			style: { width: '100%' },
		}, DIRECTION_MODES.map(mode => (
			new BrComboBoxItem<BrConfigDirection>({
				value: mode.value,
				label: mode.label,
			}, [mode.label])
		)))

		const languageCombo = new BrComboBox<string>({
			id: `${idPrefix}-language`,
			name: `${idPrefix}-language`,
			value: localeCode,
			searchable: true,
			leading: new BrIcon(Language),
			ariaLabel: 'Language',
			style: { width: '100%' },
		}, LOCALE_OPTIONS.map(opt => (
			new BrComboBoxItem<string>({
				value: opt.locale.code,
				label: opt.label,
			}, [opt.label])
		)))

		return el('div', {
			attrs: { 'data-demo': 'sidebar-footer' },
		}, [
			el('div', {
				attrs: { 'data-demo': 'footer-block' },
			}, [
				el('label', {
					attrs: {
						for: `${idPrefix}-theme`,
						'data-demo': 'footer-label',
					},
				}, ['Theme']),
				themeCombo,
			]),
			el('div', {
				attrs: { 'data-demo': 'footer-block' },
			}, [
				el('label', {
					attrs: {
						for: `${idPrefix}-density`,
						'data-demo': 'footer-label',
					},
				}, ['Density']),
				densityCombo,
			]),
			el('div', {
				attrs: { 'data-demo': 'footer-block' },
			}, [
				el('label', {
					attrs: {
						for: `${idPrefix}-direction`,
						'data-demo': 'footer-label',
					},
				}, ['Direction']),
				directionCombo,
			]),
			el('div', {
				attrs: { 'data-demo': 'footer-block' },
			}, [
				el('label', {
					attrs: {
						for: `${idPrefix}-language`,
						'data-demo': 'footer-label',
					},
				}, ['Language']),
				languageCombo,
			]),
			new BrSwitch({
				name: `${idPrefix}-animations`,
				checked: animationsEnabled,
			}, ['Animations']),
		])
	}

	const drawerSearch = createSearchBox('drawer')
	const mobileDrawer: BrDrawer = new BrDrawer({
		side: BrDrawer.Side.Left,
		open: drawerOpen,
		ariaLabel: 'Component navigation',
		header: [
			createBrand(),
			new BrButton({
				variant: [BrButton.Variant.Icon],
				onCreate: (ref) => ref.setAttribute('aria-label', 'Close navigation'),
				events: {
					click: () => mobileDrawer.close(),
				},
			}, [new BrIcon(Close)]),
		],
		footer: [
			createSidebarFooter('drawer'),
		],
	}, [
		drawerSearch.box,
		createNav(() => mobileDrawer.close()),
	])

	const menuButton = new BrButton({
		variant: [BrButton.Variant.Icon],
		onCreate: (ref) => ref.setAttribute('aria-label', 'Open navigation'),
		effect: (ref) => {
			ref.setAttribute('aria-expanded', drawerOpen.value ? 'true' : 'false')
		},
		events: {
			click: () => BrDrawer.open(mobileDrawer),
		},
	}, [new BrIcon(Menu)])

	const activePageTitle = State.computed(() => {
		const path = router.pathname.value
		const found = pages.find(p => _isPageActive(p.id, path))
		return found ? found.title : 'Not Found'
	})

	const topbar = el('header', {
		attrs: { 'data-demo': 'topbar' },
	}, [
		menuButton,
		createBrand(),
		codeTag(activePageTitle),
	])

	const desktopSearch = createSearchBox('desktop')
	const desktopSidebar = el('aside', {
		attrs: { 'data-demo': 'sidebar' },
	}, [
		el('div', {
			attrs: { 'data-demo': 'sidebar-header' },
		}, [createBrand()]),
		desktopSearch.box,
		createNav(),
		createSidebarFooter('desktop'),
	])

	const buildPageView = (page: DemoPage): BrComponent<any> => {
		const index = pages.findIndex(p => p.id === page.id)
		const prevPage = index > 0 ? pages[index - 1] : undefined
		const nextPage = index >= 0 && index < pages.length - 1 ? pages[index + 1] : undefined

		const metaChildren: BrComponent<any>[] = [
			el('span', {
				attrs: { 'data-demo': 'category-badge' },
			}, [page.category]),
		]
		if (page.subtitle) {
			metaChildren.push(codeTag(page.subtitle))
		}

		const tocEntries: DemoTocEntry[] = []
		const articleChildren: BrComponent<any>[] = [
			el('header', {
				attrs: { 'data-demo': 'page-header' },
			}, [
				el('div', { attrs: { 'data-demo': 'page-meta' } }, metaChildren),
				new BrHeading({ level: BrHeading.Level.H1 }, [page.title]),
				new BrElement('p', {}, [page.description]),
			]),
		]

		const addSection = <T extends HTMLElement>(
			id: string,
			title: string,
			comp: BrComponent<T>
		) => {
			let elRef: HTMLElement | undefined
			comp.onCreate(ref => {
				elRef = ref
			})
			comp.onRemove(() => {
				elRef = undefined
			})
			tocEntries.push({ id, title, getEl: () => elRef })
			articleChildren.push(comp)
		}

		if (page.api) {
			addSection('api-summary', 'API Summary', apiSummaryCard(page.api, router, 'api-summary'))
		}

		const playgroundWrap = el('div', {
			attrs: {
				id: 'playground',
				'data-demo': 'playground-wrap',
			},
		}, [page.render(router)])
		addSection(
			'playground',
			page.id === 'overview' ? 'Directory' : 'Interactive Demo',
			playgroundWrap
		)

		if (page.example && (!Array.isArray(page.example) || page.example.length > 0)) {
			addSection(
				'examples',
				'Implementation Example',
				exampleSection(page.example, 'Implementation Example', 'examples')
			)
		}

		if (page.guides) {
			for (const guide of page.guides) {
				const secId = guide.id ?? slugify(guide.title)
				addSection(secId, guide.title, guideSection(guide))
			}
		}

		if (page.options && page.options.length > 0) {
			addSection(
				'options',
				'Options',
				optionsSection(page.options, {
					id: 'options',
					inherits: page.inheritsArgs,
					router,
				})
			)
		}

		if (page.optionGroups) {
			for (const grp of page.optionGroups) {
				const grpId = grp.id ?? slugify(grp.title)
				addSection(
					grpId,
					grp.title,
					optionsSection(grp.options, {
						title: grp.title,
						id: grpId,
						inherits: grp.inherits,
						description: grp.description,
						router,
					})
				)
			}
		}

		if (page.methods && page.methods.length > 0) {
			addSection('methods', 'Methods & Getters', methodsSection(page.methods, 'methods'))
		}

		if (page.constants && page.constants.length > 0) {
			addSection(
				'constants',
				'Static Constants & Tokens',
				constantsSection(page.constants, 'constants')
			)
		}

		if (page.accessibility) {
			addSection(
				'accessibility',
				'Accessibility & Keyboard',
				accessibilitySection(page.accessibility, 'accessibility')
			)
		}

		if (page.related && page.related.length > 0) {
			addSection(
				'related',
				'Related Documentation',
				relatedSection(page.related, pages, router, 'related')
			)
		}

		const footerChildren: BrComponent<any>[] = [
			prevPage
				? new BrLinkButton({
					router,
					href: demoPagePath(prevPage.id),
					variant: [BrLinkButton.Variant.Outlined],
				}, [
					new BrIcon(ChevronLeft),
					prevPage.title,
				])
				: el('span'),
		]

		if (nextPage) {
			footerChildren.push(
				new BrLinkButton({
					router,
					href: demoPagePath(nextPage.id),
					variant: [BrLinkButton.Variant.Tonal],
				}, [
					nextPage.title,
					new BrIcon(ChevronRight),
				])
			)
		}

		articleChildren.push(
			el('footer', {
				attrs: { 'data-demo': 'page-footer' },
			}, footerChildren)
		)

		const article = el('article', {
			attrs: { 'data-demo': 'page' },
		}, articleChildren)

		if (tocEntries.length <= 1) {
			return article
		}

		const activeTocId = new State(tocEntries[0]!.id)
		const tocItems = tocEntries.map(entry => (
			new BrButton({
				variant: State.computed<_ButtonVariant[]>(() => (
					activeTocId.value === entry.id ? TONAL_VARIANT : NO_VARIANT
				)),
				effect: (ref) => {
					if (activeTocId.value === entry.id) {
						ref.setAttribute('aria-current', 'location')
					}
					else {
						ref.removeAttribute('aria-current')
					}
				},
				events: {
					click: () => {
						activeTocId.set(entry.id)
						const target = entry.getEl()
						if (target && typeof target.scrollIntoView === 'function') {
							target.scrollIntoView({ behavior: 'smooth', block: 'start' })
						}
					},
				},
			}, [entry.title])
		))

		const tocAside = el('aside', {
			attrs: {
				'aria-label': 'On this page',
				'data-demo': 'toc',
			},
		}, [
			el('div', {
				attrs: { 'data-demo': 'toc-title' },
			}, ['On this page']),
			el('nav', {
				attrs: {
					'aria-label': 'On this page',
					'data-demo': 'toc-list',
				},
			}, tocItems),
		])

		let observer: IntersectionObserver | undefined
		return el('div', {
			attrs: { 'data-demo': 'page-layout' },
			onCreate: () => {
				if (typeof IntersectionObserver !== 'function') {
					return
				}

				observer = new IntersectionObserver((entries) => {
					for (const item of entries) {
						if (item.isIntersecting && item.target.id) {
							activeTocId.set(item.target.id)
							break
						}
					}
				}, {
					rootMargin: '-12% 0px -70% 0px',
					threshold: 0,
				})

				for (const entry of tocEntries) {
					const target = entry.getEl()
					if (target) {
						observer.observe(target)
					}
				}
			},
			onRemove: () => {
				observer?.disconnect()
				observer = undefined
			},
		}, [article, tocAside])
	}

	const buildNotFoundView = (): BrComponent<HTMLElement> => (
		el('article', {
			attrs: { 'data-demo': 'page' },
		}, [
			el('header', {
				attrs: { 'data-demo': 'page-header' },
			}, [
				el('div', {
					attrs: { 'data-demo': 'page-meta' },
				}, [
					el('span', {
						attrs: { 'data-demo': 'category-badge' },
					}, ['Routing']),
					codeTag('404'),
				]),
				new BrHeading({ level: BrHeading.Level.H1 }, ['Page Not Found']),
				new BrElement('p', {}, [
					State.computed(() => `No demo page matches "${router.pathname.value}".`),
				]),
			]),
			el('div', {}, [
				new BrLinkButton({
					router,
					href: '/',
					variant: [BrLinkButton.Variant.Filled],
				}, [
					new BrIcon(ChevronLeft),
					'Back to Overview',
				]),
			]),
		])
	)

	const pageViews = pages.map(page => (
		new BrView(
			page.id === 'overview'
				? { path: ['/', '/overview'] }
				: demoPagePath(page.id),
			{
				title: `${page.title} · Biru UI`,
			},
			() => [buildPageView(page)]
		)
	))
	const notFoundView = new BrView('*', {
		title: 'Page Not Found · Biru UI',
	}, () => [buildNotFoundView()])

	const mainViews = new BrViews({ router }, [...pageViews, notFoundView])
	const mainHost = el('main', {
		attrs: { 'data-demo': 'main' },
	}, [mainViews])

	const shell = new BrConfig({
		className: 'demo:shell',
		theme,
		density,
		direction,
		locale: activeLocale,
		animation: State.computed<BrConfigAnimation>(() => (
			animationsEnabled.value ? BrConfig.Animation.System : BrConfig.Animation.Off
		)),
	}, [
		topbar,
		desktopSidebar,
		mainHost,
	])

	const isDesktop = createMediaQuery('(min-width: 48rem)')
	let cleanups: (() => void)[] = []

	shell.onCreate(() => {
		mainElRef = mainHost.element()

		cleanups.push(isDesktop.subscribe((matches) => {
			if (matches && mobileDrawer.isOpen) {
				mobileDrawer.close()
			}
		}, true))

		if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
			const onKeyDown = (ev: Event) => {
				const keyEv = ev as KeyboardEvent
				const key = keyEv.key
				const isShortcut = (key === 'k' || key === 'K') && (keyEv.ctrlKey || keyEv.metaKey)
				const isSlash = key === '/' && !keyEv.ctrlKey && !keyEv.metaKey && !keyEv.altKey
				if (!isShortcut && !isSlash) {
					return
				}

				const activeEl = (document as Document & { activeElement?: Element | null }).activeElement
				const tag = activeEl?.tagName?.toUpperCase()
				const isEditable = tag === 'INPUT'
					|| tag === 'TEXTAREA'
					|| tag === 'SELECT'
					|| activeEl?.getAttribute?.('contenteditable') === 'true'
				if (isSlash && isEditable) {
					return
				}

				keyEv.preventDefault?.()
				desktopSearch.input.focus()
			}

			document.addEventListener('keydown', onKeyDown)
			cleanups.push(() => document.removeEventListener('keydown', onKeyDown))
		}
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
