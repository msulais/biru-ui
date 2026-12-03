import type { RouterLocation } from "./history.ts"
import { isExternalHref, resolveUrl } from "./history.ts"
import { Router } from "./router.ts"

/** Router-integration options accepted by `BrLink` and `BrLinkButton`. */
export type RouterLinkOptions = {
	router     ?: Router | boolean
	replace    ?: boolean
	exact      ?: boolean
	ariaCurrent?: string | false
}

/** Binding controller returned by `bindRouterLink()`. */
export type RouterLinkBinding = {
	resolveHref: (raw: string | undefined) => string | undefined
	syncActive : () => void
	cleanup    : () => void
}

function _isLocationActive(
	rawHref: string,
	current: RouterLocation,
	exact: boolean
): boolean {
	const target = resolveUrl(rawHref, current)

	if (exact) {
		if (current.pathname !== target.pathname) {
			return false
		}
	}
	else if (target.pathname !== '/') {
		const isPrefix = current.pathname === target.pathname
			|| current.pathname.startsWith(`${target.pathname}/`)
		if (!isPrefix) {
			return false
		}
	}

	for (const [key, val] of target.searchParams.entries()) {
		if (!current.searchParams.getAll(key).includes(val)) {
			return false
		}
	}

	if (target.hash !== '' && current.hash !== target.hash) {
		return false
	}

	return true
}

/**
 * Attaches SPA navigation and reactive `aria-current` state to an anchor element
 * when `options.router` is provided; returns no-op helpers otherwise.
 */
export function bindRouterLink(
	el: HTMLAnchorElement,
	options: RouterLinkOptions | undefined,
	getRawHref: () => string | undefined,
	getTarget: () => string | undefined,
	getDownload: () => boolean | string | undefined,
	getDisabled?: () => boolean
): RouterLinkBinding {
	if (!options?.router) {
		return {
			resolveHref: (raw) => raw,
			syncActive: () => {},
			cleanup: () => {},
		}
	}

	const router = options.router === true ? Router.default : options.router
	const exact = options.exact ?? true
	const ariaCurrent = options.ariaCurrent === undefined ? 'page' : options.ariaCurrent

	const resolveHref = (raw: string | undefined): string | undefined => {
		if (raw === undefined || raw === '' || isExternalHref(raw)) {
			return raw
		}

		return router.resolve(raw)
	}

	const syncActive = (): void => {
		if (ariaCurrent === false) {
			return
		}

		const disabled = getDisabled?.() ?? false
		const rawHref = getRawHref()
		if (disabled || rawHref === undefined || rawHref === '' || isExternalHref(rawHref)) {
			el.removeAttribute('aria-current')
			return
		}

		if (_isLocationActive(rawHref, router.location.value, exact)) {
			el.setAttribute('aria-current', ariaCurrent)
		}
		else {
			el.removeAttribute('aria-current')
		}
	}

	const onClick = (ev: MouseEvent): void => {
		if (ev.defaultPrevented || getDisabled?.()) {
			return
		}

		if (ev.button !== undefined && ev.button !== 0) {
			return
		}

		if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) {
			return
		}

		const target = (getTarget() ?? '').trim()
		if (target !== '' && target !== '_self') {
			return
		}

		const download = getDownload()
		if (download === true || typeof download === 'string') {
			return
		}

		const rawHref = getRawHref()
		if (rawHref === undefined || rawHref === '' || isExternalHref(rawHref)) {
			return
		}

		ev.preventDefault()
		router.navigate(rawHref, { replace: options.replace })
	}

	el.addEventListener('click', onClick as EventListener)
	const stopLocation = router.location.subscribe(syncActive)

	return {
		resolveHref,
		syncActive,
		cleanup: () => {
			el.removeEventListener('click', onClick as EventListener)
			stopLocation()
		},
	}
}
