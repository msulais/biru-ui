/** Deterministic 4-character hash prefix preventing class collisions in standalone exports. */
export const WYSIWYG_STYLE_PREFIX = 'b7e4'

/** Collision-safe static CSS class names emitted by `BrWysiwygEditor`. */
export const WYSIWYG_CLASSES = {
	doc      : `${WYSIWYG_STYLE_PREFIX}-doc`,
	bold     : `${WYSIWYG_STYLE_PREFIX}-bold`,
	code     : `${WYSIWYG_STYLE_PREFIX}-code`,
	italic   : `${WYSIWYG_STYLE_PREFIX}-italic`,
	strike   : `${WYSIWYG_STYLE_PREFIX}-strike`,
	underline: `${WYSIWYG_STYLE_PREFIX}-underline`,
} as const

/** Returns the self-contained `<style>` CSS rules for standalone `<iframe>` / print output. */
export function getWysiwygStandaloneCss(): string {
	const d = `.${WYSIWYG_CLASSES.doc}`
	const bold = `.${WYSIWYG_CLASSES.bold}`
	const code = `.${WYSIWYG_CLASSES.code}`
	const italic = `.${WYSIWYG_CLASSES.italic}`
	const strike = `.${WYSIWYG_CLASSES.strike}`
	const underline = `.${WYSIWYG_CLASSES.underline}`

	return [
		`${d}{background-color:#fff;color:#0f172a;font-family:ui-sans-serif,system-ui,sans-serif;font-size:16px;line-height:1.5;overflow-wrap:break-word;word-break:break-word}`,
		`${d}>*+*{margin-block-start:0.5rem}`,
		`${d} h1,${d} h2,${d} h3,${d} p,${d} blockquote,${d} pre,${d} ul,${d} ol{margin:0}`,
		`${d} h1{font-size:2rem;font-weight:700}`,
		`${d} h2{font-size:1.5rem;font-weight:700}`,
		`${d} h3{font-size:1.25rem;font-weight:600}`,
		`${d} p{font-size:1rem}`,
		`${d} a{color:#01427f;text-decoration:underline;text-underline-offset:0.125rem}`,
		`${d} ${bold}{font-weight:700}`,
		`${d} ${italic}{font-style:italic}`,
		`${d} ${underline}{text-decoration-line:underline}`,
		`${d} ${strike}{text-decoration-line:line-through}`,
		`${d} ${underline}${strike}{text-decoration-line:underline line-through}`,
		`${d} ${code},${d} code{background-color:rgba(15,23,42,0.08);border-radius:0.25rem;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,'Liberation Mono','Courier New',monospace;font-size:0.875rem;padding:0.125rem 0.25rem}`,
		`${d} pre{background-color:rgba(15,23,42,0.06);border:1px solid rgba(15,23,42,0.12);border-radius:0.25rem;overflow-x:auto;padding:0.75rem}`,
		`${d} pre>code{background-color:transparent;display:block;padding:0;white-space:pre}`,
		`${d} blockquote{background-color:rgba(1,66,127,0.05);border-inline-start:3px solid #01427f;border-radius:0 0.25rem 0.25rem 0;color:rgba(15,23,42,0.85);padding:0.5rem 0.75rem}`,
		`${d} ul,${d} ol{padding-inline-start:1.5rem}`,
		`${d} ul>li+li,${d} ol>li+li{margin-block-start:0.125rem}`,
		`${d} ul{list-style-type:disc}`,
		`${d} ul ul{list-style-type:circle}`,
		`${d} ol{list-style-type:decimal}`,
		`${d} hr:not([data-br-page-break]){border:0;border-top:1px solid rgba(15,23,42,0.2);margin-block:1rem}`,
		`${d} hr[data-br-page-break]{border:0;break-after:page;margin:0;page-break-after:always;visibility:hidden}`,
		`${d} :has(>img[data-br-position]){isolation:isolate;position:relative}`,
		`${d} img{border-radius:0.25rem;display:block;height:auto;max-width:100%}`,
		`${d} img[data-br-align=center]{margin-inline:auto}`,
		`${d} img[data-br-align=right]{margin-inline-start:auto}`,
		`${d} img[data-br-position]{position:absolute}`,
		`${d} img[data-br-position=front]{z-index:2}`,
		`${d} img[data-br-position=behind]{z-index:-1}`,
		`${d} table{border-collapse:collapse;table-layout:fixed;width:100%}`,
		`${d} table[style*=margin-left],${d} table[style*=margin-right]{width:auto}`,
		`${d} table th,${d} table td{border:1px solid rgba(15,23,42,0.22);min-width:3rem;padding:0.25rem 0.5rem;text-align:start;vertical-align:top}`,
		`${d} table th{background-color:rgba(15,23,42,0.06);font-weight:600}`,
		`${d} table tr{break-inside:avoid}`,
		`${d} div[data-br-columns]{display:grid;gap:0.75rem}`,
		`${d} div[data-br-columns]>div[data-br-column]{min-width:0}`,
		`${d} div[data-br-columns]>div[data-br-column]>*+*{margin-block-start:0.25rem}`,
		`@media print{${d} ${code},${d} blockquote,${d} code,${d} mark,${d} pre,${d} table th,${d} [style*=background],${d} [style*=color]{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`,
	].join('')
}

/** Wraps sanitized body HTML with its self-contained `<style>` block and scoped root `<div>`. */
export function wrapWysiwygHtml(bodyHtml: string): string {
	return `<style>${getWysiwygStandaloneCss()}</style><div class="${WYSIWYG_CLASSES.doc}">${bodyHtml}</div>`
}

/** Flat inline formatting state stored on a single canonical `<span>` run. */
export type InlineRunStyle = {
	bold      : boolean
	italic    : boolean
	underline : boolean
	strike    : boolean
	code      : boolean
	fontSize  : string
	fontFamily: string
	color     : string
	background: string
}

/** Returns an unformatted default `InlineRunStyle`. */
export function createEmptyRunStyle(): InlineRunStyle {
	return {
		bold: false,
		italic: false,
		underline: false,
		strike: false,
		code: false,
		fontSize: '',
		fontFamily: '',
		color: '',
		background: '',
	}
}

/** Returns whether `run` carries no inline formatting properties. */
export function isEmptyRunStyle(run: InlineRunStyle): boolean {
	return !run.bold
		&& !run.italic
		&& !run.underline
		&& !run.strike
		&& !run.code
		&& !run.fontSize
		&& !run.fontFamily
		&& !run.color
		&& !run.background
}

/** Returns whether two `InlineRunStyle` objects represent the exact same formatting. */
export function runStyleEquals(a: InlineRunStyle, b: InlineRunStyle): boolean {
	return a.bold === b.bold
		&& a.italic === b.italic
		&& a.underline === b.underline
		&& a.strike === b.strike
		&& a.code === b.code
		&& a.fontSize === b.fontSize
		&& a.fontFamily === b.fontFamily
		&& a.color === b.color
		&& a.background === b.background
}

/** Serializes static boolean formatting flags into alphabetically ordered hash-prefixed classes. */
export function serializeRunClasses(run: InlineRunStyle): string {
	const classes: string[] = []
	if (run.bold) {
		classes.push(WYSIWYG_CLASSES.bold)
	}

	if (run.code) {
		classes.push(WYSIWYG_CLASSES.code)
	}

	if (run.italic) {
		classes.push(WYSIWYG_CLASSES.italic)
	}

	if (run.strike) {
		classes.push(WYSIWYG_CLASSES.strike)
	}

	if (run.underline) {
		classes.push(WYSIWYG_CLASSES.underline)
	}

	return classes.join(' ')
}

/** Serializes dynamic inline properties (`font-family`, `font-size`, `color`, `background-color`). */
export function serializeRunStyleCss(run: InlineRunStyle): string {
	const parts: string[] = []
	if (run.fontFamily) {
		parts.push(`font-family: ${run.fontFamily}`)
	}

	if (run.fontSize) {
		parts.push(`font-size: ${run.fontSize}`)
	}

	if (run.color) {
		parts.push(`color: ${run.color}`)
	}

	if (run.background) {
		parts.push(`background-color: ${run.background}`)
	}

	return parts.join('; ')
}

/** Applies a canonical `InlineRunStyle` onto a `<span>` element in-place. */
export function applyRunStyleToSpan(span: HTMLElement, run: InlineRunStyle): void {
	const cls = serializeRunClasses(run)
	if (cls) {
		span.setAttribute('class', cls)
	}
	else {
		span.removeAttribute('class')
	}

	const css = serializeRunStyleCss(run)
	if (css) {
		span.setAttribute('style', css)
	}
	else {
		span.removeAttribute('style')
	}

	span.removeAttribute('data-br-code')
}

function _applyRunClasses(rawClass: string, target: InlineRunStyle): void {
	if (!rawClass) {
		return
	}

	for (const token of rawClass.split(/\s+/)) {
		if (token === WYSIWYG_CLASSES.bold) {
			target.bold = true
		}
		else if (token === WYSIWYG_CLASSES.code) {
			target.code = true
		}
		else if (token === WYSIWYG_CLASSES.italic) {
			target.italic = true
		}
		else if (token === WYSIWYG_CLASSES.strike) {
			target.strike = true
		}
		else if (token === WYSIWYG_CLASSES.underline) {
			target.underline = true
		}
	}
}

/** Parses inline formatting properties from a CSS `style` string and optional `data-br-code` flag. */
export function parseRunStyleFromCss(
	rawStyle: string,
	isCode = false,
	base?: InlineRunStyle
): InlineRunStyle {
	const next: InlineRunStyle = base ? { ...base } : createEmptyRunStyle()
	if (isCode) {
		next.code = true
	}

	if (!rawStyle) {
		return next
	}

	const styles = _parseInlineStyles(rawStyle)

	const fw = (styles.get('font-weight') ?? '').toLowerCase()
	if (fw === 'bold' || fw === 'bolder') {
		next.bold = true
	}
	else if (fw === 'normal') {
		next.bold = false
	}
	else if (/^\d{3}$/.test(fw)) {
		next.bold = Number.parseInt(fw, 10) >= 600
	}

	const fs = (styles.get('font-style') ?? '').toLowerCase()
	if (fs === 'italic' || fs === 'oblique') {
		next.italic = true
	}
	else if (fs === 'normal') {
		next.italic = false
	}

	const td = (styles.get('text-decoration-line') ?? styles.get('text-decoration') ?? '').toLowerCase()
	if (td) {
		if (td.includes('none')) {
			next.underline = false
			next.strike = false
		}
		else {
			if (td.includes('underline')) {
				next.underline = true
			}

			if (td.includes('line-through')) {
				next.strike = true
			}
		}
	}

	const fontSizeRaw = styles.get('font-size')
	if (fontSizeRaw) {
		const safe = sanitizeFontSize(fontSizeRaw)
		if (safe) {
			next.fontSize = safe
		}
	}

	const fontFamilyRaw = styles.get('font-family')
	if (fontFamilyRaw) {
		const safe = sanitizeFontFamily(fontFamilyRaw)
		if (safe) {
			next.fontFamily = safe
		}
	}

	const colorRaw = styles.get('color')
	if (colorRaw) {
		const safe = sanitizeColor(colorRaw)
		if (safe) {
			next.color = safe
		}
	}

	const bgRaw = styles.get('background-color')
	if (bgRaw) {
		const safe = sanitizeColor(bgRaw)
		if (safe) {
			next.background = safe
		}
	}

	return next
}

/** Reads the `InlineRunStyle` of a DOM `Element` (supports flat spans and semantic inline tags). */
export function readElementRunStyle(el: Element, base?: InlineRunStyle): InlineRunStyle {
	const tag = el.tagName.toLowerCase()
	const next: InlineRunStyle = base ? { ...base } : createEmptyRunStyle()

	if (tag === 'strong' || tag === 'b') {
		next.bold = true
	}
	else if (tag === 'em' || tag === 'i') {
		next.italic = true
	}
	else if (tag === 'u') {
		next.underline = true
	}
	else if (tag === 's' || tag === 'del' || tag === 'strike') {
		next.strike = true
	}
	else if (tag === 'code') {
		next.code = true
	}
	else if (tag === 'mark' && !next.background) {
		next.background = '#fef08a'
	}

	_applyRunClasses(el.getAttribute('class') ?? '', next)
	const rawStyle = el.getAttribute('style') ?? ''
	const hasCode = el.hasAttribute('data-br-code')
	return parseRunStyleFromCss(rawStyle, hasCode, next)
}

const STRIP_WITH_CONTENT_TAGS = new Set([
	'script',
	'style',
	'iframe',
	'object',
	'embed',
	'applet',
	'svg',
	'math',
	'meta',
	'link',
	'head',
	'title',
	'template',
	'noscript',
	'form',
	'input',
	'button',
	'select',
	'textarea',
	'option',
])

const INLINE_FORMAT_TAGS = new Set([
	'strong',
	'b',
	'em',
	'i',
	'u',
	's',
	'del',
	'strike',
	'code',
	'mark',
	'span',
])

const ALLOWED_STRUCTURAL_TAGS = new Set([
	'p',
	'h1',
	'h2',
	'h3',
	'blockquote',
	'pre',
	'ul',
	'ol',
	'li',
	'hr',
	'br',
	'div',
	'a',
	'sub',
	'sup',
	'img',
	'table',
	'thead',
	'tbody',
	'tfoot',
	'tr',
	'th',
	'td',
])

const VOID_TAGS = new Set(['br', 'hr', 'img'])

const BLOCK_TAGS = new Set([
	'p',
	'h1',
	'h2',
	'h3',
	'blockquote',
	'pre',
	'ul',
	'ol',
	'li',
	'hr',
	'div',
	'table',
	'thead',
	'tbody',
	'tfoot',
	'tr',
])

const ALIGNABLE_TAGS = new Set([
	'p',
	'h1',
	'h2',
	'h3',
	'blockquote',
	'li',
	'td',
	'th',
])

const MARGINABLE_TAGS = new Set([
	'p',
	'h1',
	'h2',
	'h3',
	'blockquote',
	'pre',
	'ul',
	'ol',
	'li',
	'table',
])

const TEXT_INDENTABLE_TAGS = new Set([
	'p',
	'h1',
	'h2',
	'h3',
	'blockquote',
	'li',
])

const VALID_ALIGNS = new Set(['left', 'center', 'right', 'justify'])
const VALID_IMG_ALIGNS = new Set(['left', 'center', 'right'])
const VALID_IMG_POSITIONS = new Set(['front', 'behind'])
const SAFE_REL_TOKENS = new Set(['noopener', 'noreferrer', 'nofollow'])

const SAFE_COLOR_RE = /^(?:#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\(\s*\d{1,3}%?\s*(?:,\s*|\s+)\d{1,3}%?\s*(?:,\s*|\s+)\d{1,3}%?(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)|hsla?\(\s*\d{1,3}(?:deg|rad|turn)?\s*(?:,\s*|\s+)\d{1,3}%\s*(?:,\s*|\s+)\d{1,3}%(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)|[a-z]{3,20})$/i
const SAFE_FONT_SIZE_RE = /^(\d{1,3}(?:\.\d{1,3})?)(px|rem|em|pt)$/i
const SAFE_MARGIN_RE = /^(\d{1,4}(?:\.\d{1,3})?)(px|rem)$/i
const SAFE_TEXT_INDENT_RE = /^(-?\d{1,4}(?:\.\d{1,3})?)(px|rem)$/i
const SAFE_OFFSET_RE = /^(-?\d{1,4}(?:\.\d{1,2})?)(px|rem)$/i
const SAFE_FONT_PART_RE = /^[a-z0-9 _.-]+$/i
const SAFE_WIDTH_RE = /^(?:100|[1-9]\d?)%$|^\d{1,4}(?:\.\d{1,2})?(?:px|rem)$/i
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i
const BARE_DOMAIN_RE = /^(?:www\.)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z]{2,})+(?:[/?#][^\s]*)?$/i
const HTTP_URL_RE = /^https?:\/\/[^\s]+$/i

/** Escapes HTML special characters for safe text serialization. */
export function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
}

function _escapeAttr(value: string): string {
	return escapeHtml(value)
}

function _decodeEntities(text: string): string {
	return text.replace(
		/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos|nbsp));/gi,
		(match, hex, dec, named) => {
			if (hex) {
				const code = Number.parseInt(hex, 16)
				return Number.isFinite(code) ? String.fromCodePoint(code) : match
			}

			if (dec) {
				const code = Number.parseInt(dec, 10)
				return Number.isFinite(code) ? String.fromCodePoint(code) : match
			}

			switch ((named as string).toLowerCase()) {
				case 'amp': return '&'
				case 'lt': return '<'
				case 'gt': return '>'
				case 'quot': return '"'
				case 'apos': return "'"
				case 'nbsp': return '\u00a0'
				default: return match
			}
		}
	)
}

/** Validates a CSS color token for inline `color` or `background-color` styles. */
export function sanitizeColor(raw: string): string | null {
	const trimmed = raw.trim()
	if (!trimmed || trimmed.length > 64) {
		return null
	}

	if (/url\s*\(|expression\s*\(|;|[<>]/i.test(trimmed)) {
		return null
	}

	if (!SAFE_COLOR_RE.test(trimmed)) {
		return null
	}

	return trimmed
}

/** Validates a CSS `font-size` value within safe document bounds (`8px`–`96px` or equivalent). Bare numbers default to `px`. */
export function sanitizeFontSize(raw: string): string | null {
	const trimmed = raw.trim().toLowerCase()
	if (!trimmed || trimmed.length > 16) {
		return null
	}

	const normalized = /^\d{1,3}(?:\.\d{1,2})?$/.test(trimmed)
		? `${trimmed}px`
		: trimmed

	const match = SAFE_FONT_SIZE_RE.exec(normalized)
	if (!match) {
		return null
	}

	const num = Number.parseFloat(match[1]!)
	const unit = match[2]!
	if (!Number.isFinite(num)) {
		return null
	}

	if (unit === 'px' && (num < 8 || num > 96)) {
		return null
	}

	if ((unit === 'rem' || unit === 'em') && (num < 0.5 || num > 6)) {
		return null
	}

	if (unit === 'pt' && (num < 6 || num > 72)) {
		return null
	}

	return `${num}${unit}`
}

/** Validates a block `margin-left` / `margin-right` length (`1px`–`640px` or equivalent `rem`). */
export function sanitizeMargin(raw: string): string | null {
	const trimmed = raw.trim().toLowerCase()
	if (!trimmed || trimmed.length > 16) {
		return null
	}

	const match = SAFE_MARGIN_RE.exec(trimmed)
	if (!match) {
		return null
	}

	const num = Number.parseFloat(match[1]!)
	const unit = match[2]!
	if (!Number.isFinite(num) || num <= 0) {
		return null
	}

	if (unit === 'px' && num > 640) {
		return null
	}

	if (unit === 'rem' && num > 40) {
		return null
	}

	return `${Math.round(num * 100) / 100}${unit}`
}

/** Validates a signed block `text-indent` length (`-640px`..`640px` or equivalent `rem`, non-zero). */
export function sanitizeTextIndent(raw: string): string | null {
	const trimmed = raw.trim().toLowerCase()
	if (!trimmed || trimmed.length > 16) {
		return null
	}

	const match = SAFE_TEXT_INDENT_RE.exec(trimmed)
	if (!match) {
		return null
	}

	const num = Number.parseFloat(match[1]!)
	const unit = match[2]!
	if (!Number.isFinite(num) || num === 0) {
		return null
	}

	if (unit === 'px' && Math.abs(num) > 640) {
		return null
	}

	if (unit === 'rem' && Math.abs(num) > 40) {
		return null
	}

	return `${Math.round(num * 100) / 100}${unit}`
}

/** Validates a signed `left` / `top` offset for a block-relative positioned image. */
export function sanitizeImageOffset(raw: string): string | null {
	const trimmed = raw.trim().toLowerCase()
	if (!trimmed || trimmed.length > 16) {
		return null
	}

	const match = SAFE_OFFSET_RE.exec(trimmed)
	if (!match) {
		return null
	}

	const num = Number.parseFloat(match[1]!)
	const unit = match[2]!
	if (!Number.isFinite(num)) {
		return null
	}

	if (unit === 'px' && (num < -800 || num > 1200)) {
		return null
	}

	if (unit === 'rem' && (num < -50 || num > 75)) {
		return null
	}

	return `${Math.round(num * 100) / 100}${unit}`
}

/** Validates and normalizes a CSS `font-family` stack, quoting multi-word family names safely. */
export function sanitizeFontFamily(raw: string): string | null {
	const trimmed = raw.trim()
	if (!trimmed || trimmed.length > 160) {
		return null
	}

	if (/url\s*\(|expression\s*\(|[;{}<>\\]/i.test(trimmed)) {
		return null
	}

	const cleanedParts: string[] = []
	for (const seg of trimmed.split(',')) {
		const unquoted = seg.trim().replace(/^['"]+|['"]+$/g, '').trim()
		if (!unquoted || unquoted.length > 64 || !SAFE_FONT_PART_RE.test(unquoted)) {
			continue
		}

		cleanedParts.push(/\s/.test(unquoted) ? `'${unquoted}'` : unquoted)
	}

	if (cleanedParts.length === 0) {
		return null
	}

	return cleanedParts.join(', ')
}

/** Validates a link URL, blocking unsafe schemes such as `javascript:` or `data:`. */
export function sanitizeUrl(raw: string): string | null {
	const trimmed = raw.trim()
	if (!trimmed) {
		return null
	}

	// Strip ASCII control characters and whitespace before protocol inspection
	const compact = trimmed.replace(/[\u0000-\u0020]+/g, '')
	if (!compact) {
		return null
	}

	if (
		compact.startsWith('#')
		|| compact.startsWith('/')
		|| compact.startsWith('./')
		|| compact.startsWith('../')
	) {
		return trimmed
	}

	const colonIdx = compact.indexOf(':')
	if (colonIdx !== -1) {
		const scheme = compact.slice(0, colonIdx).toLowerCase()
		if (scheme === 'http' || scheme === 'https' || scheme === 'mailto' || scheme === 'tel') {
			return trimmed
		}

		return null
	}

	return null
}

/** Normalizes user-entered link input, prefixing `https://` for bare domain strings. */
export function normalizeLinkHref(raw: string): string | null {
	const trimmed = raw.trim()
	if (!trimmed) {
		return null
	}

	const direct = sanitizeUrl(trimmed)
	if (direct) {
		return direct
	}

	if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
		return `mailto:${trimmed}`
	}

	if (BARE_DOMAIN_RE.test(trimmed)) {
		return `https://${trimmed}`
	}

	return null
}

/** Validates an image `src` URL (allows `http(s)`, relative paths, `blob:`, and raster `data:image/*`). */
export function sanitizeImageUrl(raw: string): string | null {
	const trimmed = raw.trim()
	if (!trimmed) {
		return null
	}

	const compact = trimmed.replace(/[\u0000-\u0020]+/g, '')
	if (
		compact.startsWith('/')
		|| compact.startsWith('./')
		|| compact.startsWith('../')
	) {
		return trimmed
	}

	const colonIdx = compact.indexOf(':')
	if (colonIdx === -1) {
		return null
	}

	const scheme = compact.slice(0, colonIdx).toLowerCase()
	if (scheme === 'http' || scheme === 'https' || scheme === 'blob') {
		return trimmed
	}

	if (scheme === 'data' && SAFE_DATA_IMAGE_RE.test(trimmed)) {
		return trimmed
	}

	return null
}

/** Returns whether `text` looks like a standalone `http(s)://` URL suitable for smart paste. */
export function isLikelyUrl(text: string): boolean {
	const trimmed = text.trim()
	return HTTP_URL_RE.test(trimmed) && !/\s/.test(trimmed)
}

/** Converts plain multi-line text into clean sanitized `<p>` HTML paragraphs. */
export function plainTextToHtml(text: string): string {
	const normalized = text.replace(/\r\n?/g, '\n')
	if (!normalized) {
		return ''
	}

	const paragraphs = normalized.split(/\n{2,}/)
	return paragraphs
		.map(block => {
			const lines = block.split('\n').map(line => escapeHtml(line))
			return `<p>${lines.join('<br>')}</p>`
		})
		.join('')
}

function _parseInlineStyles(rawStyle: string): Map<string, string> {
	const map = new Map<string, string>()
	for (const part of rawStyle.split(';')) {
		const colon = part.indexOf(':')
		if (colon === -1) {
			continue
		}

		const prop = part.slice(0, colon).trim().toLowerCase()
		const val = part.slice(colon + 1).trim()
		if (prop && val) {
			map.set(prop, val)
		}
	}

	return map
}

/** Sanitizes a single CSS grid column track (`<N>px` or `<N>fr`, unwrapping `minmax(0, ...)`). */
export function sanitizeColumnTrack(raw: string): string | null {
	let trimmed = raw.trim().toLowerCase()
	if (!trimmed) {
		return null
	}

	const minmaxMatch = /^minmax\(\s*0(?:px)?\s*,\s*([^)]+)\)$/.exec(trimmed)
	if (minmaxMatch) {
		trimmed = minmaxMatch[1].trim()
	}

	const match = /^(\d+(?:\.\d+)?)(px|fr)$/.exec(trimmed)
	if (!match) {
		return null
	}

	const num = Number.parseFloat(match[1])
	const unit = match[2]
	if (!Number.isFinite(num)) {
		return null
	}

	if (unit === 'px') {
		if (num < 1 || num > 4000) {
			return null
		}

		return `${Math.round(num)}px`
	}

	if (num <= 0 || num > 100) {
		return null
	}

	return `${Number(num.toFixed(2))}fr`
}

/** Parses and sanitizes a CSS `grid-template-columns` value into an array of track strings. */
export function parseGridTemplateColumns(raw: string): string[] {
	const trimmed = raw.trim()
	if (!trimmed) {
		return []
	}

	// Split top-level whitespace-separated tokens while keeping parenthesized functions intact
	const tokens: string[] = []
	let depth = 0
	let start = -1
	for (let i = 0; i < trimmed.length; i++) {
		const ch = trimmed[i]
		if (ch === '(') {
			if (start === -1) {
				start = i
			}

			depth++
		}
		else if (ch === ')') {
			depth = Math.max(0, depth - 1)
		}
		else if (/\s/.test(ch) && depth === 0) {
			if (start !== -1) {
				tokens.push(trimmed.slice(start, i))
				start = -1
			}
		}
		else if (start === -1) {
			start = i
		}
	}

	if (start !== -1) {
		tokens.push(trimmed.slice(start))
	}

	const tracks: string[] = []
	for (const token of tokens) {
		if (tracks.length >= 64) {
			break
		}

		const repeatMatch = /^repeat\(\s*(\d+)\s*,\s*(.+)\)$/i.exec(token)
		if (repeatMatch) {
			const count = Math.min(64 - tracks.length, Number.parseInt(repeatMatch[1], 10))
			const track = sanitizeColumnTrack(repeatMatch[2])
			if (track && count > 0) {
				for (let i = 0; i < count; i++) {
					tracks.push(track)
				}
			}

			continue
		}

		const track = sanitizeColumnTrack(token)
		if (track) {
			tracks.push(track)
		}
	}

	return tracks
}

/** Validates a CSS grid `gap` length (`px` or `rem`). */
export function sanitizeGridGap(raw: string): string | null {
	const trimmed = raw.trim().toLowerCase()
	const match = /^(\d+(?:\.\d+)?)(px|rem)$/.exec(trimmed)
	if (!match) {
		return null
	}

	const num = Number.parseFloat(match[1])
	const unit = match[2]
	if (!Number.isFinite(num) || num < 0) {
		return null
	}

	if (unit === 'px' && num > 200) {
		return null
	}

	if (unit === 'rem' && num > 12) {
		return null
	}

	return `${num}${unit}`
}

function _parseColumnCount(raw: string | null): number {
	const n = Number.parseInt(raw ?? '', 10)
	if (!Number.isFinite(n) || n < 1) {
		return 2
	}

	return Math.min(64, n)
}

function _mergeTagRunStyle(
	rawTag: string,
	getAttr: (name: string) => string | null,
	hasAttr: (name: string) => boolean,
	inherited: InlineRunStyle
): InlineRunStyle {
	const tag = rawTag.toLowerCase()
	const next: InlineRunStyle = { ...inherited }
	if (tag === 'strong' || tag === 'b') {
		next.bold = true
	}
	else if (tag === 'em' || tag === 'i') {
		next.italic = true
	}
	else if (tag === 'u') {
		next.underline = true
	}
	else if (tag === 's' || tag === 'del' || tag === 'strike') {
		next.strike = true
	}
	else if (tag === 'code') {
		next.code = true
	}
	else if (tag === 'mark' && !next.background) {
		next.background = '#fef08a'
	}

	_applyRunClasses(getAttr('class') ?? '', next)
	return parseRunStyleFromCss(
		getAttr('style') ?? '',
		hasAttr('data-br-code'),
		next
	)
}

type _SanitizedElement = {
	tag  : string
	attrs: [string, string][]
}

function _sanitizeStructuralMeta(
	rawTag: string,
	getAttr: (name: string) => string | null,
	hasAttr: (name: string) => boolean,
	hasBlockChildren: boolean
): _SanitizedElement | 'unwrap' | 'drop' {
	const lower = rawTag.toLowerCase()
	if (STRIP_WITH_CONTENT_TAGS.has(lower)) {
		return 'drop'
	}

	let tag = lower === 'h4' || lower === 'h5' || lower === 'h6' ? 'h3' : lower
	const styleMap = _parseInlineStyles(getAttr('style') ?? '')

	if (tag === 'div') {
		const divClasses = (getAttr('class') ?? '').split(/\s+/)
		if (divClasses.includes(WYSIWYG_CLASSES.doc)) {
			return 'unwrap'
		}

		const inlineGridTracks = (styleMap.get('display') ?? '').trim().toLowerCase() === 'grid'
			? parseGridTemplateColumns(styleMap.get('grid-template-columns') ?? '')
			: []
		if (hasAttr('data-br-columns') || inlineGridTracks.length > 0) {
			const parsedTracks = inlineGridTracks.length > 0
				? inlineGridTracks
				: parseGridTemplateColumns(styleMap.get('grid-template-columns') ?? '')
			const tracks = parsedTracks.length > 0
				? parsedTracks
				: Array.from(
					{ length: _parseColumnCount(getAttr('data-br-columns')) },
					() => '1fr'
				)
			const divStyles: string[] = [
				'display: grid',
				`grid-template-columns: ${tracks.join(' ')}`,
			]
			const gap = sanitizeGridGap(styleMap.get('gap') ?? '')
			const ml = sanitizeMargin(styleMap.get('margin-left') ?? '')
			const mr = sanitizeMargin(styleMap.get('margin-right') ?? '')
			if (gap) {
				divStyles.push(`gap: ${gap}`)
			}

			if (ml) {
				divStyles.push(`margin-left: ${ml}`)
			}

			if (mr) {
				divStyles.push(`margin-right: ${mr}`)
			}

			return {
				tag: 'div',
				attrs: [
					['data-br-columns', String(tracks.length)],
					['style', divStyles.join('; ')],
				],
			}
		}

		if (hasAttr('data-br-column')) {
			return {
				tag: 'div',
				attrs: [['data-br-column', '']],
			}
		}

		if (hasBlockChildren) {
			return 'unwrap'
		}

		tag = 'p'
	}

	if (!ALLOWED_STRUCTURAL_TAGS.has(tag)) {
		return 'unwrap'
	}

	const attrs: [string, string][] = []

	if (tag === 'a') {
		const href = sanitizeUrl(getAttr('href') ?? '')
		if (!href) {
			return 'unwrap'
		}

		attrs.push(['href', href])
		const target = (getAttr('target') ?? '').trim().toLowerCase()
		if (target === '_blank') {
			attrs.push(['target', '_blank'])
			attrs.push(['rel', 'noopener noreferrer'])
		}
		else {
			const relRaw = getAttr('rel') ?? ''
			const relTokens = relRaw
				.split(/\s+/)
				.map(t => t.trim().toLowerCase())
				.filter(t => SAFE_REL_TOKENS.has(t))
			if (relTokens.length > 0) {
				attrs.push(['rel', Array.from(new Set(relTokens)).join(' ')])
			}
		}
	}
	else if (tag === 'img') {
		const src = sanitizeImageUrl(getAttr('src') ?? '')
		if (!src) {
			return 'drop'
		}

		attrs.push(['src', src])
		const alt = getAttr('alt')
		if (alt !== null) {
			attrs.push(['alt', alt])
		}

		const pos = (getAttr('data-br-position') ?? '').trim().toLowerCase()
		const isPositioned = VALID_IMG_POSITIONS.has(pos)
		if (isPositioned) {
			attrs.push(['data-br-position', pos])
		}
		else {
			const align = (getAttr('data-br-align') ?? '').trim().toLowerCase()
			if (VALID_IMG_ALIGNS.has(align)) {
				attrs.push(['data-br-align', align])
			}
		}

		const imgStyles: string[] = []
		const width = styleMap.get('width')
		if (width && SAFE_WIDTH_RE.test(width)) {
			imgStyles.push(`width: ${width}`)
		}

		if (isPositioned) {
			const left = sanitizeImageOffset(styleMap.get('left') ?? '')
			const top = sanitizeImageOffset(styleMap.get('top') ?? '')
			if (left) {
				imgStyles.push(`left: ${left}`)
			}

			if (top) {
				imgStyles.push(`top: ${top}`)
			}
		}

		if (imgStyles.length > 0) {
			attrs.push(['style', imgStyles.join('; ')])
		}
	}
	else if (tag === 'hr') {
		if (hasAttr('data-br-page-break')) {
			attrs.push(['data-br-page-break', 'true'])
		}
	}
	else {
		if (tag === 'td' || tag === 'th') {
			const colspan = Number.parseInt(getAttr('colspan') ?? '', 10)
			if (Number.isFinite(colspan) && colspan > 1 && colspan <= 20) {
				attrs.push(['colspan', String(colspan)])
			}

			const rowspan = Number.parseInt(getAttr('rowspan') ?? '', 10)
			if (Number.isFinite(rowspan) && rowspan > 1 && rowspan <= 20) {
				attrs.push(['rowspan', String(rowspan)])
			}
		}

		const blockStyles: string[] = []
		if (ALIGNABLE_TAGS.has(tag)) {
			const align = (styleMap.get('text-align') ?? '').trim().toLowerCase()
			if (VALID_ALIGNS.has(align)) {
				blockStyles.push(`text-align: ${align}`)
			}
		}

		if (MARGINABLE_TAGS.has(tag)) {
			const ml = sanitizeMargin(styleMap.get('margin-left') ?? '')
			const mr = sanitizeMargin(styleMap.get('margin-right') ?? '')
			if (ml) {
				blockStyles.push(`margin-left: ${ml}`)
			}

			if (mr) {
				blockStyles.push(`margin-right: ${mr}`)
			}
		}

		if (TEXT_INDENTABLE_TAGS.has(tag)) {
			const ti = sanitizeTextIndent(styleMap.get('text-indent') ?? '')
			if (ti) {
				blockStyles.push(`text-indent: ${ti}`)
			}
		}

		if (blockStyles.length > 0) {
			attrs.push(['style', blockStyles.join('; ')])
		}
	}

	return { tag, attrs }
}

function _serializeElement(tag: string, attrs: [string, string][], inner: string): string {
	const attrStr = attrs.length === 0
		? ''
		: ' ' + attrs
			.map(([k, v]) => v === '' && k === 'data-br-column'
				? k
				: `${k}="${_escapeAttr(v)}"`)
			.join(' ')

	if (VOID_TAGS.has(tag)) {
		return `<${tag}${attrStr}>`
	}

	return `<${tag}${attrStr}>${inner}</${tag}>`
}

function _serializeStyledRun(run: InlineRunStyle, escapedText: string): string {
	if (!escapedText) {
		return ''
	}

	if (isEmptyRunStyle(run)) {
		return escapedText
	}

	const attrs: [string, string][] = []
	const cls = serializeRunClasses(run)
	if (cls) {
		attrs.push(['class', cls])
	}

	const css = serializeRunStyleCss(run)
	if (css) {
		attrs.push(['style', css])
	}

	return _serializeElement('span', attrs, escapedText)
}

/** Accumulates contiguous text runs within a single container and merges identical styles. */
class _RunBuffer {
	#out = ''
	#pendingRun: InlineRunStyle | null = null
	#pendingText = ''

	public pushText(text: string, run: InlineRunStyle): void {
		if (!text) {
			return
		}

		const escaped = escapeHtml(text)
		if (this.#pendingRun && runStyleEquals(this.#pendingRun, run)) {
			this.#pendingText += escaped
			return
		}

		this.flush()
		this.#pendingRun = { ...run }
		this.#pendingText = escaped
	}

	public pushRaw(html: string): void {
		if (!html) {
			return
		}

		this.flush()
		this.#out += html
	}

	public flush(): void {
		if (this.#pendingRun !== null) {
			this.#out += _serializeStyledRun(this.#pendingRun, this.#pendingText)
			this.#pendingRun = null
			this.#pendingText = ''
		}
	}

	public finish(): string {
		this.flush()
		return this.#out
	}
}

function _hasBlockDomChild(el: Element): boolean {
	for (let child = el.firstChild; child; child = child.nextSibling) {
		if (child.nodeType === 1) {
			const name = (child as Element).tagName.toLowerCase()
			if (BLOCK_TAGS.has(name)) {
				return true
			}
		}
	}

	return false
}

function _walkDomChildren(
	parent: Node,
	inheritedRun: InlineRunStyle,
	inPre: boolean,
	buffer: _RunBuffer
): void {
	for (let node = parent.firstChild; node; node = node.nextSibling) {
		if (node.nodeType === 3) {
			const txt = node.nodeValue ?? ''
			if (inPre) {
				buffer.pushRaw(escapeHtml(txt))
			}
			else {
				buffer.pushText(txt, inheritedRun)
			}

			continue
		}

		if (node.nodeType !== 1) {
			continue
		}

		const el = node as Element
		const lower = el.tagName.toLowerCase()

		if (STRIP_WITH_CONTENT_TAGS.has(lower)) {
			continue
		}

		// Preserve <pre><code> verbatim as a code block
		if (inPre) {
			if (lower === 'code') {
				const inner = new _RunBuffer()
				_walkDomChildren(el, createEmptyRunStyle(), true, inner)
				buffer.pushRaw(`<code>${inner.finish()}</code>`)
			}
			else if (lower === 'br') {
				buffer.pushRaw('\n')
			}
			else {
				_walkDomChildren(el, createEmptyRunStyle(), true, buffer)
			}

			continue
		}

		if (INLINE_FORMAT_TAGS.has(lower)) {
			const nextRun = _mergeTagRunStyle(
				lower,
				(name) => el.getAttribute(name),
				(name) => el.hasAttribute(name),
				inheritedRun
			)
			_walkDomChildren(el, nextRun, false, buffer)
			continue
		}

		const meta = _sanitizeStructuralMeta(
			lower,
			(name) => el.getAttribute(name),
			(name) => el.hasAttribute(name),
			_hasBlockDomChild(el)
		)

		if (meta === 'drop') {
			continue
		}

		if (meta === 'unwrap') {
			_walkDomChildren(el, inheritedRun, false, buffer)
			continue
		}

		if (VOID_TAGS.has(meta.tag)) {
			buffer.pushRaw(_serializeElement(meta.tag, meta.attrs, ''))
			continue
		}

		const childBuf = new _RunBuffer()
		const childRun = BLOCK_TAGS.has(meta.tag) ? createEmptyRunStyle() : inheritedRun
		_walkDomChildren(el, childRun, meta.tag === 'pre', childBuf)
		buffer.pushRaw(_serializeElement(meta.tag, meta.attrs, childBuf.finish()))
	}
}

// --- Lightweight fallback parser when DOMParser is unavailable (Node/MockDOM) ---

type _FallbackNode =
	| { type: 'text', value: string }
	| { type: 'element', tag: string, attrs: Map<string, string>, children: _FallbackNode[] }

function _parseFallbackAttrs(raw: string): Map<string, string> {
	const map = new Map<string, string>()
	const attrRe = /([a-z0-9:_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gi
	let match: RegExpExecArray | null
	while ((match = attrRe.exec(raw)) !== null) {
		const name = match[1]!.toLowerCase()
		const val = match[2] ?? match[3] ?? match[4] ?? ''
		map.set(name, _decodeEntities(val))
	}

	return map
}

function _parseFallbackHtml(html: string): _FallbackNode[] {
	const root: _FallbackNode = { type: 'element', tag: 'root', attrs: new Map(), children: [] }
	const stack: (_FallbackNode & { type: 'element' })[] = [root]

	const cleaned = html.replace(/<!--[\s\S]*?-->/g, '')
	let pos = 0
	let skippingTag: string | null = null

	while (pos < cleaned.length) {
		const lt = cleaned.indexOf('<', pos)
		if (lt === -1) {
			if (!skippingTag) {
				stack[stack.length - 1]!.children.push({
					type: 'text',
					value: _decodeEntities(cleaned.slice(pos)),
				})
			}

			break
		}

		if (lt > pos && !skippingTag) {
			stack[stack.length - 1]!.children.push({
				type: 'text',
				value: _decodeEntities(cleaned.slice(pos, lt)),
			})
		}

		const gt = cleaned.indexOf('>', lt + 1)
		if (gt === -1) {
			break
		}

		const token = cleaned.slice(lt + 1, gt).trim()
		pos = gt + 1

		if (!token || token.startsWith('!') || token.startsWith('?')) {
			continue
		}

		if (token.startsWith('/')) {
			const closeTag = token.slice(1).trim().toLowerCase()
			if (skippingTag) {
				if (closeTag === skippingTag) {
					skippingTag = null
				}

				continue
			}

			for (let i = stack.length - 1; i >= 1; i--) {
				if (stack[i]!.tag === closeTag) {
					stack.length = i
					break
				}
			}

			continue
		}

		if (skippingTag) {
			continue
		}

		const selfClosing = token.endsWith('/')
		const body = selfClosing ? token.slice(0, -1).trim() : token
		const spaceIdx = body.search(/[\s/]/)
		const tagName = (spaceIdx === -1 ? body : body.slice(0, spaceIdx)).toLowerCase()
		const attrRaw = spaceIdx === -1 ? '' : body.slice(spaceIdx + 1)

		if (!/^[a-z][a-z0-9:-]*$/i.test(tagName)) {
			continue
		}

		if (STRIP_WITH_CONTENT_TAGS.has(tagName) && !selfClosing && !VOID_TAGS.has(tagName)) {
			skippingTag = tagName
			continue
		}

		const node: _FallbackNode & { type: 'element' } = {
			type: 'element',
			tag: tagName,
			attrs: _parseFallbackAttrs(attrRaw),
			children: [],
		}
		stack[stack.length - 1]!.children.push(node)

		if (!selfClosing && !VOID_TAGS.has(tagName) && tagName !== 'meta' && tagName !== 'link') {
			stack.push(node)
		}
	}

	return root.children
}

function _walkFallbackChildren(
	nodes: _FallbackNode[],
	inheritedRun: InlineRunStyle,
	inPre: boolean,
	buffer: _RunBuffer
): void {
	for (const node of nodes) {
		if (node.type === 'text') {
			if (inPre) {
				buffer.pushRaw(escapeHtml(node.value))
			}
			else {
				buffer.pushText(node.value, inheritedRun)
			}

			continue
		}

		const lower = node.tag.toLowerCase()
		if (STRIP_WITH_CONTENT_TAGS.has(lower)) {
			continue
		}

		if (inPre) {
			if (lower === 'code') {
				const inner = new _RunBuffer()
				_walkFallbackChildren(node.children, createEmptyRunStyle(), true, inner)
				buffer.pushRaw(`<code>${inner.finish()}</code>`)
			}
			else if (lower === 'br') {
				buffer.pushRaw('\n')
			}
			else {
				_walkFallbackChildren(node.children, createEmptyRunStyle(), true, buffer)
			}

			continue
		}

		if (INLINE_FORMAT_TAGS.has(lower)) {
			const nextRun = _mergeTagRunStyle(
				lower,
				(name) => node.attrs.get(name) ?? null,
				(name) => node.attrs.has(name),
				inheritedRun
			)
			_walkFallbackChildren(node.children, nextRun, false, buffer)
			continue
		}

		const hasBlockChild = node.children.some(
			c => c.type === 'element' && BLOCK_TAGS.has(c.tag)
		)
		const meta = _sanitizeStructuralMeta(
			lower,
			(name) => node.attrs.get(name) ?? null,
			(name) => node.attrs.has(name),
			hasBlockChild
		)

		if (meta === 'drop') {
			continue
		}

		if (meta === 'unwrap') {
			_walkFallbackChildren(node.children, inheritedRun, false, buffer)
			continue
		}

		if (VOID_TAGS.has(meta.tag)) {
			buffer.pushRaw(_serializeElement(meta.tag, meta.attrs, ''))
			continue
		}

		const childBuf = new _RunBuffer()
		const childRun = BLOCK_TAGS.has(meta.tag) ? createEmptyRunStyle() : inheritedRun
		_walkFallbackChildren(node.children, childRun, meta.tag === 'pre', childBuf)
		buffer.pushRaw(_serializeElement(meta.tag, meta.attrs, childBuf.finish()))
	}
}

/**
 * Sanitizes and normalizes an HTML string into the canonical `BrWysiwygEditor`
 * semantic HTML subset, flattening inline formatting into canonical `<span>` runs
 * and merging adjacent identical styled runs.
 */
export function sanitizeHtml(html: string): string {
	if (!html) {
		return ''
	}

	let result = ''
	if (typeof DOMParser === 'function') {
		try {
			const parser = new DOMParser()
			const parsed = parser.parseFromString(html, 'text/html')
			const buf = new _RunBuffer()
			_walkDomChildren(parsed.body, createEmptyRunStyle(), false, buf)
			result = buf.finish()
		}
		catch {
			const buf = new _RunBuffer()
			_walkFallbackChildren(_parseFallbackHtml(html), createEmptyRunStyle(), false, buf)
			result = buf.finish()
		}
	}
	else {
		const buf = new _RunBuffer()
		_walkFallbackChildren(_parseFallbackHtml(html), createEmptyRunStyle(), false, buf)
		result = buf.finish()
	}

	const trimmed = result.trim()
	if (trimmed === '<p><br></p>' || trimmed === '<br>' || trimmed === '<p></p>') {
		return ''
	}

	return result
}
