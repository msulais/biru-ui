import type { HistoryAction, RouterLocation } from '../router'
import type { DemoPage, DemoTocEntry } from './types'
import type { Locale } from '../locales/index'
import {
	Animation,
	ArrowKeyboardUp,
	ChevronLeft,
	ChevronRight,
	Close,
	Contrast,
	FormatAlignLeft,
	Language,
	LeftPanelClose,
	LeftPanelOpen,
	Menu,
	Palette,
	Refresh,
	Search,
	Settings,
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
import { Router, BrView, BrViews } from '../router'
import { BrButton } from '../components/button/button'
import { BrColorPickerView } from '../components/color-picker-view/color-picker-view'
import { BrComponent } from '../components/component/component'
import {
	BrConfig,
	type BrConfigAnimation,
	type BrConfigDensity,
	type BrConfigDirection,
} from '../components/config/config'
import { BrDialog } from '../components/dialog/dialog'
import { BrHeading } from '../components/heading/heading'
import { BrIcon } from '../components/icon/icon'
import { BrInput } from '../components/input/input'
import { BrLinkButton } from '../components/link-button/link-button'
import {
	BrMenu,
	BrMenuItem,
	BrMenuItemRadio,
	BrSubMenu,
} from '../components/menu/menu'
import {
	BrNavigationRail,
	BrNavigationRailItem,
	type BrNavigationRailMode,
} from '../components/navigation-rail/navigation-rail'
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

const THEME_MODES: { label: string, value: _ThemeMode }[] = [
	{ label: 'System', value: 'system' },
	{ label: 'Light', value: 'light' },
	{ label: 'Dark', value: 'dark' },
]

const DENSITY_MODES: {
	label: string
	value: BrConfigDensity
}[] = [
	{ label: 'Auto', value: BrConfig.Density.Auto },
	{ label: 'Compact', value: BrConfig.Density.Compact },
	{ label: 'Comfortable', value: BrConfig.Density.Comfortable },
]

const DIRECTION_MODES: {
	label: string
	value: BrConfigDirection
}[] = [
	{ label: 'Auto', value: BrConfig.Direction.Auto },
	{ label: 'LTR', value: BrConfig.Direction.Ltr },
	{ label: 'RTL', value: BrConfig.Direction.Rtl },
]

const ANIMATION_MODES: {
	label: string
	value: BrConfigAnimation
}[] = [
	{ label: 'System', value: BrConfig.Animation.System },
	{ label: 'On', value: BrConfig.Animation.On },
	{ label: 'Off', value: BrConfig.Animation.Off },
]

const DEFAULT_ACCENT_HEX = '#01427f'
const ACCENT_SWATCHES: readonly string[] = [
	'#01427f',
	'#10b981',
	'#8b5cf6',
	'#f59e0b',
	'#ef4444',
	'#ec4899',
	'#0ea5e9',
	'#6366f1',
]

const LOCALE_OPTIONS: { label: string, locale: Locale }[] = [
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

const LOCALE_BY_CODE = new Map<string, Locale>(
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

function _readInitialAnimation(): BrConfigAnimation {
	return BrConfig.Animation.System
}

function _readInitialDensity(): BrConfigDensity {
	return BrConfig.Density.Auto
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
 * powered by `Router`, `BrViews`, `BrView`, `BrNavigationRail`, `BrInput`, and `BrConfig`.
 */
export function createDemoApp(options?: DemoAppOptions): BrComponent<HTMLDivElement> {
	const theme = new State<_ThemeMode>(_readInitialTheme())
	const accent = new State<string | undefined>(undefined)
	const accentPickerValue = new State<string>(DEFAULT_ACCENT_HEX)
	const density = new State<BrConfigDensity>(_readInitialDensity())
	const direction = new State<BrConfigDirection>(BrConfig.Direction.Auto)
	const localeCode = new State<string>(enUS.code)
	const activeLocale = State.computed<Locale>(() => (
		LOCALE_BY_CODE.get(localeCode.value) ?? enUS
	))
	const animation = new State<BrConfigAnimation>(_readInitialAnimation())
	const railMode = new State<BrNavigationRailMode>(BrNavigationRail.Mode.Expanded)
	const railOpen = new State<boolean>(false)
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

	const createSearchBox = (onOpenSearch: () => void) => {
		const input = new BrInput({
			id: 'desktop-docs-search',
			name: 'desktop-docs-search',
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

		const trigger = new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: {
				'aria-label': 'Search documentation',
				'data-demo': 'sidebar-search-trigger',
			},
			events: {
				click: onOpenSearch,
			},
		}, [new BrIcon(Search)])

		const box = el('div', {
			attrs: { 'data-demo': 'sidebar-search' },
		}, [input, trigger])

		return { box, input }
	}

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

				const items = catPages.map(page => (
					new BrNavigationRailItem({
						href: demoPagePath(page.id),
						icon: page.icon,
						label: page.title,
						selected: State.computed(() => (
							_isPageActive(page.id, router.pathname.value)
						)),
					})
				))

				return el('div', {
					attrs: { 'data-demo': 'nav-group' },
				}, [
					el('div', {
						attrs: { 'data-demo': 'nav-label' },
					}, [category]),
					el('div', {
						attrs: { 'data-demo': 'nav-list' },
					}, items),
				])
			})
			.filter((g): g is BrComponent<HTMLDivElement> => g !== undefined)
	})

	const accentDialog: BrDialog = new BrDialog({
		dismissible: true,
		ariaLabel: 'Accent color',
		attributes: { 'data-demo': 'accent-dialog' },
		header: [
			new BrHeading({ level: BrHeading.Level.H5 }, ['Accent Color']),
			new BrButton({
				variant: [BrButton.Variant.Icon],
				attributes: { 'aria-label': 'Close accent color dialog' },
				events: { click: () => accentDialog.close() },
			}, [new BrIcon(Close)]),
		],
		footer: [
			new BrButton({
				variant: [BrButton.Variant.Outlined],
				disabled: State.computed(() => accent.value === undefined),
				events: {
					click: () => {
						accent.set(undefined)
						accentPickerValue.set(DEFAULT_ACCENT_HEX)
					},
				},
			}, [
				new BrIcon(Refresh),
				'Reset default',
			]),
			new BrButton({
				variant: [BrButton.Variant.Filled],
				events: { click: () => accentDialog.close() },
			}, ['Done']),
		],
	}, [
		new BrColorPickerView({
			value: accentPickerValue,
			alpha: false,
			swatches: ACCENT_SWATCHES,
			ariaLabel: 'Accent color',
			onChange: (value) => {
				accent.set(value)
			},
		}),
	])

	const optionsMenuOpen = new State(false)
	const optionsMenu = new BrMenu({
		open: optionsMenuOpen,
		position: BrMenu.Position.CenterTopToRight,
		ariaLabel: 'Demo options',
	}, [
		new BrSubMenu({
			label: 'Theme',
			leading: new BrIcon(Contrast),
			trailing: State.computed(() => (
				THEME_MODES.find(m => m.value === theme.value)?.label ?? ''
			)),
		}, THEME_MODES.map(mode => (
			new BrMenuItemRadio({
				name: 'demo-theme',
				value: mode.value,
				checked: State.computed(() => theme.value === mode.value),
				onChange: (checked) => {
					if (checked) {
						theme.set(mode.value)
					}
				},
			}, [mode.label])
		))),
		new BrMenuItem({
			leading: new BrIcon(Palette),
			trailing: el('span', {
				attrs: { 'data-demo': 'accent-trailing' },
			}, [
				el('span', {
					attrs: {
						'aria-hidden': 'true',
						'data-demo': 'accent-dot',
					},
				}),
				State.computed(() => accent.value ?? 'Default'),
			]),
			onSelect: () => {
				optionsMenu.hide()
				accentPickerValue.set(accent.value ?? DEFAULT_ACCENT_HEX)
				void BrDialog.open(accentDialog)
			},
		}, ['Accent']),
		new BrSubMenu({
			label: 'Density',
			leading: new BrIcon(Tune),
			trailing: State.computed(() => (
				DENSITY_MODES.find(m => m.value === density.value)?.label ?? ''
			)),
		}, DENSITY_MODES.map(mode => (
			new BrMenuItemRadio({
				name: 'demo-density',
				value: mode.value,
				checked: State.computed(() => density.value === mode.value),
				onChange: (checked) => {
					if (checked) {
						density.set(mode.value)
					}
				},
			}, [mode.label])
		))),
		new BrSubMenu({
			label: 'Direction',
			leading: new BrIcon(FormatAlignLeft),
			trailing: State.computed(() => (
				DIRECTION_MODES.find(m => m.value === direction.value)?.label ?? ''
			)),
		}, DIRECTION_MODES.map(mode => (
			new BrMenuItemRadio({
				name: 'demo-direction',
				value: mode.value,
				checked: State.computed(() => direction.value === mode.value),
				onChange: (checked) => {
					if (checked) {
						direction.set(mode.value)
					}
				},
			}, [mode.label])
		))),
		new BrSubMenu({
			label: 'Language',
			leading: new BrIcon(Language),
			trailing: localeCode,
		}, LOCALE_OPTIONS.map(opt => (
			new BrMenuItemRadio({
				name: 'demo-language',
				value: opt.locale.code,
				checked: State.computed(() => localeCode.value === opt.locale.code),
				onChange: (checked) => {
					if (checked) {
						localeCode.set(opt.locale.code)
					}
				},
			}, [opt.label])
		))),
		new BrSubMenu({
			label: 'Animation',
			leading: new BrIcon(Animation),
			trailing: State.computed(() => (
				ANIMATION_MODES.find(m => m.value === animation.value)?.label ?? ''
			)),
		}, ANIMATION_MODES.map(mode => (
			new BrMenuItemRadio({
				name: 'demo-animation',
				value: mode.value,
				checked: State.computed(() => animation.value === mode.value),
				onChange: (checked) => {
					if (checked) {
						animation.set(mode.value)
					}
				},
			}, [mode.label])
		))),
	])

	const createSidebarFooter = () => el('div', {
		attrs: { 'data-demo': 'sidebar-footer' },
	}, [
		new BrButton({
			variant: [BrButton.Variant.Outlined],
			attributes: {
				'aria-expanded': State.computed(() => String(optionsMenuOpen.value)),
				'aria-haspopup': 'menu',
				'aria-label': 'Demo options',
			},
			events: {
				click: (ev) => {
					if (optionsMenu.isOpen) {
						optionsMenu.hide()
					}
					else {
						void BrMenu.open(optionsMenu, {
							anchor: ev.currentTarget as HTMLElement,
						})
					}
				},
			},
		}, [
			new BrIcon(Settings),
			el('span', { attrs: { 'data-demo': 'footer-label' } }, ['Options']),
			el('span', { attrs: { 'data-demo': 'footer-chevron' } }, [
				new BrIcon(ArrowKeyboardUp),
			]),
		]),
	])

	const focusSearch = () => {
		if (sidebarRail.isModal.value) {
			if (!sidebarRail.isOpen) {
				sidebarRail.show()
			}
		}
		else if (sidebarRail.mode === BrNavigationRail.Mode.Collapsed) {
			sidebarRail.expand()
		}

		sidebarSearch.input.focus()
	}

	const sidebarSearch = createSearchBox(focusSearch)

	const railToggleBtn = new BrButton({
		variant: [BrButton.Variant.Icon],
		attributes: {
			'aria-label': State.computed(() => (
				railMode.value === BrNavigationRail.Mode.Expanded
					? 'Collapse navigation'
					: 'Expand navigation'
			)),
			'data-demo': 'rail-toggle',
		},
		events: {
			click: () => sidebarRail.toggle(),
		},
	}, [
		State.computed(() => (
			railMode.value === BrNavigationRail.Mode.Expanded
				? new BrIcon(LeftPanelClose)
				: new BrIcon(LeftPanelOpen)
		)),
	])

	const railCloseBtn = new BrButton({
		variant: [BrButton.Variant.Icon],
		attributes: {
			'aria-label': 'Close navigation',
			'data-demo': 'rail-close',
		},
		events: {
			click: () => sidebarRail.close(),
		},
	}, [new BrIcon(Close)])

	const sidebarRail: BrNavigationRail = new BrNavigationRail({
		mode: railMode,
		open: railOpen,
		router,
		layout: BrNavigationRail.Layout.Push,
		side: BrNavigationRail.Side.Left,
		size: BrNavigationRail.Size.Medium,
		hideLabel: true,
		modalBreakpoint: '48rem',
		ariaLabel: 'Component navigation',
		attributes: {
			'data-demo': 'sidebar',
		},
		header: [
			el('div', {
				attrs: { 'data-demo': 'sidebar-header' },
			}, [
				createBrand(),
				railToggleBtn,
				railCloseBtn,
			]),
			sidebarSearch.box,
		],
		footer: [
			createSidebarFooter(),
		],
	}, navChildren)

	const menuButton = new BrButton({
		variant: [BrButton.Variant.Icon],
		attributes: {
			'aria-label': 'Open navigation',
		},
		events: {
			click: () => sidebarRail.toggle(),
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
		accent,
		density,
		direction,
		locale: activeLocale,
		animation,
	}, [
		topbar,
		sidebarRail,
		mainHost,
	])

	let cleanups: (() => void)[] = []

	shell.onCreate(() => {
		mainElRef = mainHost.element()
		cleanups.push(sidebarRail.bindTrigger(menuButton))
		cleanups.push(sidebarRail.bindTrigger(railToggleBtn))

		cleanups.push(sidebarRail.isModal.subscribe((isModal) => {
			if (!isModal && optionsMenu.isOpen) {
				optionsMenu.hide()
			}
		}))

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
				focusSearch()
			}

			document.addEventListener('keydown', onKeyDown)
			cleanups.push(() => document.removeEventListener('keydown', onKeyDown))
		}
	})

	shell.onRemove(() => {
		cleanups.forEach(fn => fn())
		cleanups = []
		mainElRef = undefined
		optionsMenu.remove()
		accentDialog.remove()
		if (ownsRouter) {
			router.destroy()
		}
	})

	return shell
}
