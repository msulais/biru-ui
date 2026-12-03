/** Cascade layer priority for injected library stylesheets. */
export type StyleLayer = 'base' | 'component'

/** Options configuring target `Document` and cascade layer for `injectStyle`. */
export type InjectStyleOptions = {
	doc?: Document
	layer?: StyleLayer
}

const _injectedStyles = new WeakMap<Document, Map<string, string>>()

function _isUserStylesheet(el: Element): boolean {
	const tag = el.tagName.toUpperCase()
	if (tag === 'STYLE') {
		return el.getAttribute('data-br-style') === null
	}

	if (tag === 'LINK') {
		const rel = (el.getAttribute('rel') ?? '').toLowerCase().trim()
		return rel !== '' && rel.split(/\s+/).includes('stylesheet')
	}

	return false
}

function _findInsertionAnchor(container: Element, layer: StyleLayer): ChildNode | null {
	let lastBase: Element | null = null
	let lastComponent: Element | null = null
	let firstComponent: Element | null = null
	let firstUserSheet: Element | null = null

	const children = Array.from(container.children ?? [])
	for (const child of children) {
		const tag = child.tagName.toUpperCase()
		const brId = child.getAttribute('data-br-style')
		const brLayer = child.getAttribute('data-br-style-layer')

		if (tag === 'STYLE' && brId !== null) {
			if (brLayer === 'base') {
				lastBase = child
			}
			else if (brLayer === 'component') {
				if (!firstComponent) {
					firstComponent = child
				}

				lastComponent = child
			}
		}
		else if (_isUserStylesheet(child)) {
			if (!firstUserSheet) {
				firstUserSheet = child
			}
		}
	}

	if (layer === 'base') {
		if (lastBase) {
			return lastBase.nextSibling
		}

		return firstComponent ?? firstUserSheet
	}

	if (lastComponent) {
		return lastComponent.nextSibling
	}

	if (lastBase) {
		return lastBase.nextSibling
	}

	return firstUserSheet
}

/**
 * Injects a compiled CSS string once into `doc.head` (or `doc.documentElement`),
 * preserving `base` -> `component` -> user stylesheet cascade ordering.
 * Returns `true` when a new `<style>` tag was inserted, or `false` if skipped or updated.
 */
export function injectStyle(id: string, css: string, options?: InjectStyleOptions): boolean {
	const doc = options?.doc ?? (typeof document !== 'undefined' ? document : undefined)
	if (!doc) {
		return false
	}

	let seen = _injectedStyles.get(doc)
	if (!seen) {
		seen = new Map()
		_injectedStyles.set(doc, seen)
	}

	if (seen.get(id) === css) {
		return false
	}

	const container = doc.head ?? doc.documentElement
	if (!container || typeof doc.createElement !== 'function') {
		return false
	}

	const children = Array.from(container.children ?? [])
	for (const child of children) {
		if (child.tagName.toUpperCase() === 'STYLE' && child.getAttribute('data-br-style') === id) {
			if (child.textContent !== css) {
				child.textContent = css
			}

			seen.set(id, css)
			return false
		}
	}

	const layer = options?.layer ?? 'component'
	const style = doc.createElement('style')
	style.setAttribute('data-br-style', id)
	style.setAttribute('data-br-style-layer', layer)
	style.textContent = css

	const anchor = _findInsertionAnchor(container, layer)
	if (typeof container.insertBefore === 'function') {
		container.insertBefore(style, anchor)
	}
	else if (typeof container.append === 'function') {
		container.append(style)
	}
	else if (typeof container.appendChild === 'function') {
		container.appendChild(style)
	}
	else {
		return false
	}

	seen.set(id, css)
	return true
}
