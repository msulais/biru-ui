/** Normalized router location snapshot. */
export type RouterLocation = {
	pathname    : string
	search      : string
	searchParams: URLSearchParams
	hash        : string
	state       : unknown
}

/** Source action describing how a location change occurred. */
export type HistoryAction = 'push' | 'replace' | 'pop'

/** Callback invoked on external history changes (`popstate` / `hashchange`). */
export type HistoryListener = (location: RouterLocation, action: HistoryAction) => void

/** History adapter interface used by `Router` to read, format, and mutate URLs. */
export type RouterHistory = {
	read   : () => RouterLocation
	href   : (location: RouterLocation) => string
	push   : (location: RouterLocation) => void
	replace: (location: RouterLocation) => void
	go     : (delta: number) => void
	listen : (listener: HistoryListener) => () => void
}

const _DUMMY_ORIGIN = 'http://br.local'
const _PROTOCOL_RE = /^[a-zA-Z][a-zA-Z\d+\-.]*:/

/** Normalizes a router base path (`undefined`, `""`, or `"/"` -> `""`; `"/app/"` -> `"/app"`). */
export function normalizeBase(base?: string): string {
	if (!base) {
		return ''
	}

	const trimmed = base.trim().replace(/^\/+|\/+$/g, '').replace(/\/+/g, '/')
	return trimmed ? `/${trimmed}` : ''
}

/** Normalizes a URL pathname with leading `/`, collapsed slashes, and no trailing `/`. */
export function normalizePathname(pathname: string): string {
	if (!pathname) {
		return '/'
	}

	let normalized = pathname.replace(/\/+/g, '/')
	if (!normalized.startsWith('/')) {
		normalized = `/${normalized}`
	}

	if (normalized.length > 1 && normalized.endsWith('/')) {
		normalized = normalized.slice(0, -1)
	}

	return normalized
}

/** Parses a URL path/search/hash string into a normalized `RouterLocation`. */
export function parseUrl(input: string, state: unknown = null): RouterLocation {
	const url = new URL(input || '/', _DUMMY_ORIGIN)
	const hash = url.hash === '#' ? '' : url.hash
	return {
		pathname: normalizePathname(url.pathname),
		search: url.search,
		searchParams: new URLSearchParams(url.search),
		hash,
		state,
	}
}

/** Formats a `RouterLocation` back into `pathname + search + hash`. */
export function formatUrl(location: Pick<RouterLocation, 'pathname' | 'search' | 'hash'>): string {
	return `${location.pathname}${location.search}${location.hash}`
}

/** Resolves a relative or absolute navigation target `to` against `current`. */
export function resolveUrl(
	to: string,
	current: RouterLocation,
	state: unknown = null
): RouterLocation {
	const base = `${_DUMMY_ORIGIN}${formatUrl(current)}`
	const url = new URL(to, base)
	const hash = url.hash === '#' ? '' : url.hash
	return {
		pathname: normalizePathname(url.pathname),
		search: url.search,
		searchParams: new URLSearchParams(url.search),
		hash,
		state,
	}
}

/** Returns `true` when `href` uses an external scheme (e.g. `https:`, `mailto:`) or `//`. */
export function isExternalHref(href: string): boolean {
	return _PROTOCOL_RE.test(href) || href.startsWith('//')
}

function _stripBase(pathname: string, base: string): string {
	const norm = normalizePathname(pathname)
	if (!base) {
		return norm
	}

	if (norm === base) {
		return '/'
	}

	if (norm.startsWith(`${base}/`)) {
		return norm.slice(base.length) || '/'
	}

	return norm
}

function _withBase(pathname: string, base: string): string {
	const norm = normalizePathname(pathname)
	if (!base) {
		return norm
	}

	return norm === '/' ? base : `${base}${norm}`
}

/** Creates an HTML5 History API adapter (`pushState`/`replaceState`/`popstate`). */
export function createBrowserHistory(base?: string): RouterHistory {
	const normBase = normalizeBase(base)

	const read = (): RouterLocation => {
		if (typeof window === 'undefined' || !window.location) {
			return parseUrl('/')
		}

		const loc = window.location
		const pathname = _stripBase(loc.pathname ?? '/', normBase)
		const search = loc.search ?? ''
		const hash = loc.hash === '#' ? '' : (loc.hash ?? '')
		const state = typeof window.history !== 'undefined' ? (window.history.state ?? null) : null
		return {
			pathname,
			search,
			searchParams: new URLSearchParams(search),
			hash,
			state,
		}
	}

	const href = (location: RouterLocation): string => {
		return `${_withBase(location.pathname, normBase)}${location.search}${location.hash}`
	}

	const push = (location: RouterLocation): void => {
		if (typeof window !== 'undefined' && typeof window.history?.pushState === 'function') {
			window.history.pushState(location.state ?? null, '', href(location))
		}
	}

	const replace = (location: RouterLocation): void => {
		if (typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
			window.history.replaceState(location.state ?? null, '', href(location))
		}
	}

	const go = (delta: number): void => {
		if (typeof window !== 'undefined' && typeof window.history?.go === 'function') {
			window.history.go(delta)
		}
	}

	const listen = (listener: HistoryListener): () => void => {
		if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
			return () => {}
		}

		const onPopState = (): void => {
			listener(read(), 'pop')
		}

		window.addEventListener('popstate', onPopState)
		return () => {
			window.removeEventListener('popstate', onPopState)
		}
	}

	return { read, href, push, replace, go, listen }
}

/** Creates a hash-based history adapter (`#/path?query#hash`) requiring zero server rewrites. */
export function createHashHistory(): RouterHistory {
	const read = (): RouterLocation => {
		if (typeof window === 'undefined' || !window.location) {
			return parseUrl('/')
		}

		const rawHash = window.location.hash ?? ''
		const stripped = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash
		const target = stripped.startsWith('/') ? stripped : `/${stripped}`
		const state = typeof window.history !== 'undefined' ? (window.history.state ?? null) : null
		return parseUrl(target, state)
	}

	const href = (location: RouterLocation): string => {
		return `#${formatUrl(location)}`
	}

	const initial = read()
	let lastUrl = formatUrl(initial)
	let lastState = initial.state

	const record = (location: RouterLocation): void => {
		lastUrl = formatUrl(location)
		lastState = location.state
	}

	const push = (location: RouterLocation): void => {
		record(location)
		if (typeof window === 'undefined') {
			return
		}

		const targetHref = href(location)
		if (typeof window.history?.pushState === 'function') {
			window.history.pushState(location.state ?? null, '', targetHref)
		}
		else if (window.location) {
			window.location.hash = targetHref
		}
	}

	const replace = (location: RouterLocation): void => {
		record(location)
		if (typeof window === 'undefined') {
			return
		}

		const targetHref = href(location)
		if (typeof window.history?.replaceState === 'function') {
			window.history.replaceState(location.state ?? null, '', targetHref)
		}
		else if (window.location) {
			window.location.hash = targetHref
		}
	}

	const go = (delta: number): void => {
		if (typeof window !== 'undefined' && typeof window.history?.go === 'function') {
			window.history.go(delta)
		}
	}

	const listen = (listener: HistoryListener): () => void => {
		if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
			return () => {}
		}

		const onChange = (): void => {
			const next = read()
			const nextUrl = formatUrl(next)
			if (nextUrl === lastUrl && Object.is(next.state, lastState)) {
				return
			}

			record(next)
			listener(next, 'pop')
		}

		window.addEventListener('hashchange', onChange)
		window.addEventListener('popstate', onChange)
		return () => {
			window.removeEventListener('hashchange', onChange)
			window.removeEventListener('popstate', onChange)
		}
	}

	return { read, href, push, replace, go, listen }
}

/** Creates an isolated in-memory history adapter suitable for tests and non-DOM runtimes. */
export function createMemoryHistory(
	initialEntries: string[] = ['/'],
	initialIndex?: number
): RouterHistory {
	const entries: RouterLocation[] = (initialEntries.length > 0 ? initialEntries : ['/'])
		.map(entry => parseUrl(entry))
	let index = initialIndex === undefined
		? entries.length - 1
		: Math.max(0, Math.min(entries.length - 1, initialIndex))
	const listeners = new Set<HistoryListener>()

	const read = (): RouterLocation => {
		return entries[index]!
	}

	const href = (location: RouterLocation): string => {
		return formatUrl(location)
	}

	const push = (location: RouterLocation): void => {
		entries.splice(index + 1)
		entries.push(location)
		index = entries.length - 1
	}

	const replace = (location: RouterLocation): void => {
		entries[index] = location
	}

	const go = (delta: number): void => {
		const nextIndex = Math.max(0, Math.min(entries.length - 1, index + delta))
		if (nextIndex === index) {
			return
		}

		index = nextIndex
		const next = entries[index]!
		for (const listener of [...listeners]) {
			listener(next, 'pop')
		}
	}

	const listen = (listener: HistoryListener): () => void => {
		listeners.add(listener)
		return () => {
			listeners.delete(listener)
		}
	}

	return { read, href, push, replace, go, listen }
}
