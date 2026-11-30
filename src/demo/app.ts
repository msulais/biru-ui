import type { BrHistoryAction, BrLocation } from '../router'
import type { StateData } from '../utils/state'
import type { DemoPage, DemoTocEntry } from './types'
import {
	ChevronLeft,
	ChevronRight,
	Close,
	Menu,
	Palette,
	Search,
} from '../enums/icons.enum'
import { State } from '../utils/state'
import { BrRouter, BrView, BrViews, createMediaQuery } from '../router'
import { BrButton } from '../components/button'
import { BrComponent } from '../components/component'
import { BrDrawer } from '../components/drawer'
import { BrHeading } from '../components/heading'
import { BrIcon } from '../components/icon'
import { BrInput } from '../components/input'
import { BrLinkButton } from '../components/link-button'
import { BrParagraph } from '../components/paragraph'
import { BrSwitch } from '../components/switch'
import { BrText } from '../components/text'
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
 * powered by `BrRouter`, `BrViews`, `BrView`, `BrLinkButton`, `BrInput`, and `createMediaQuery`.
 */
export function createDemoApp(options?: DemoAppOptions): BrComponent<HTMLDivElement> {
	const theme = new State<_ThemeMode>(_readInitialTheme())
	const animationsEnabled = new State<boolean>(_readInitialAnimations())
	const drawerOpen = new State<boolean>(false)
	const searchQuery = new State<string>('')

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
		new BrHeading({ level: BrHeading.Level.H5 }, [new BrText('Biru UI')]),
		codeTag('Docs'),
	], {
		attrs: { 'data-demo': 'brand' },
	})

	const createSearchBox = (idPrefix: string) => {
		const input = new BrInput({
			id: `${idPrefix}-docs-search`,
			name: `${idPrefix}-docs-search`,
			type: BrInput.Type.Search,
			size: BrInput.Size.Small,
			value: searchQuery,
			placeholder: 'Search docs... (/)',
			ariaLabel: 'Search documentation',
			leading: new BrIcon(Search),
			trailing: State.computed<BrComponent<any> | undefined>(() => (
				searchQuery.value !== ''
					? new BrButton({
						variant: [BrButton.Variant.Icon],
						size: BrButton.Size.Small,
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

		const box = el('div', [input], {
			attrs: { 'data-demo': 'sidebar-search' },
		})

		return { box, input }
	}

	const createNav = (onSelect?: () => void) => {
		const navChildren = State.computed<StateData<BrComponent<any>>[]>(() => {
			const query = searchQuery.value
			const matched = pages.filter(p => _matchesSearch(p, query))

			if (matched.length === 0) {
				return [
					el('div', [
						new BrParagraph({}, [
							new BrText(`No docs match "${query.trim()}".`),
						]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => searchQuery.set('') },
						}, [new BrText('Clear search')]),
					], {
						attrs: { 'data-demo': 'nav-empty' },
					}),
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
						}, [
							new BrIcon(page.icon),
							new BrText(page.title),
						])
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
		})

		return el('nav', navChildren, {
			attrs: {
				'aria-label': 'Component navigation',
				'data-demo': 'nav',
			},
		})
	}

	const createSidebarFooter = (idPrefix: string) => {
		const themeButtons = THEME_MODES.map(mode => (
			new BrButton({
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
			}, [new BrText(mode.label)])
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
			new BrSwitch({
				name: `${idPrefix}-animations`,
				checked: animationsEnabled,
			}, [new BrText('Animations')]),
		], {
			attrs: { 'data-demo': 'sidebar-footer' },
		})
	}

	const drawerSearch = createSearchBox('drawer')
	const mobileDrawer: BrDrawer = new BrDrawer({
		side: BrDrawer.Side.Left,
		open: drawerOpen,
		ariaLabel: 'Component navigation',
		header: [
			createBrand(),
			new BrButton({
				variant: [BrButton.Variant.Icon, BrButton.Variant.Transparent],
				size: BrButton.Size.Small,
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
		variant: [BrButton.Variant.Icon, BrButton.Variant.Transparent],
		size: BrButton.Size.Medium,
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

	const desktopSearch = createSearchBox('desktop')
	const desktopSidebar = el('aside', [
		el('div', [createBrand()], {
			attrs: { 'data-demo': 'sidebar-header' },
		}),
		desktopSearch.box,
		createNav(),
		createSidebarFooter('desktop'),
	], {
		attrs: { 'data-demo': 'sidebar' },
	})

	const buildPageView = (page: DemoPage): BrComponent<any> => {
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

		const tocEntries: DemoTocEntry[] = []
		const articleChildren: BrComponent<any>[] = [
			el('header', [
				el('div', metaChildren, { attrs: { 'data-demo': 'page-meta' } }),
				new BrHeading({ level: BrHeading.Level.H1 }, [new BrText(page.title)]),
				new BrParagraph({}, [new BrText(page.description)]),
			], {
				attrs: { 'data-demo': 'page-header' },
			}),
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

		const playgroundWrap = el('div', [page.render(router)], {
			attrs: {
				id: 'playground',
				'data-demo': 'playground-wrap',
			},
		})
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
					new BrText(prevPage.title),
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
					new BrText(nextPage.title),
					new BrIcon(ChevronRight),
				])
			)
		}

		articleChildren.push(
			el('footer', footerChildren, {
				attrs: { 'data-demo': 'page-footer' },
			})
		)

		const article = el('article', articleChildren, {
			attrs: { 'data-demo': 'page' },
		})

		if (tocEntries.length <= 1) {
			return article
		}

		const activeTocId = new State(tocEntries[0]!.id)
		const tocItems = tocEntries.map(entry => (
			new BrButton({
				variant: [BrButton.Variant.Transparent],
				size: BrButton.Size.Small,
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
			}, [new BrText(entry.title)])
		))

		const tocAside = el('aside', [
			el('div', [new BrText('On this page')], {
				attrs: { 'data-demo': 'toc-title' },
			}),
			el('nav', tocItems, {
				attrs: {
					'aria-label': 'On this page',
					'data-demo': 'toc-list',
				},
			}),
		], {
			attrs: {
				'aria-label': 'On this page',
				'data-demo': 'toc',
			},
		})

		let observer: IntersectionObserver | undefined
		return el('div', [article, tocAside], {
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
				new BrHeading({ level: BrHeading.Level.H1 }, [new BrText('Page Not Found')]),
				new BrParagraph({}, [
					new BrText(State.computed(() => `No demo page matches "${router.pathname.value}".`)),
				]),
			], {
				attrs: { 'data-demo': 'page-header' },
			}),
			el('div', [
				new BrLinkButton({
					router,
					href: '/',
					variant: [BrLinkButton.Variant.Filled],
				}, [
					new BrIcon(ChevronLeft),
					new BrText('Back to Overview'),
				]),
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
