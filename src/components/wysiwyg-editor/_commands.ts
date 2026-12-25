import type { InlineRunStyle } from "./_sanitizer.ts"
import {
	captureSelectionBookmark,
	restoreSelectionBookmark,
} from "./_history.ts"
import {
	applyRunStyleToSpan,
	createEmptyRunStyle,
	isEmptyRunStyle,
	normalizeLinkHref,
	parseGridTemplateColumns,
	readElementRunStyle,
	runStyleEquals,
	sanitizeColor,
	sanitizeColumnTrack,
	sanitizeFontFamily,
	sanitizeFontSize,
	sanitizeGridGap,
	sanitizeHtml,
	sanitizeImageUrl,
	sanitizeMargin,
} from "./_sanitizer.ts"

/** Supported block element presets in `BrWysiwygEditor`. */
export type BrWysiwygBlockType = 'p' | 'h1' | 'h2' | 'h3' | 'blockquote' | 'pre'

/** Supported text alignment presets in `BrWysiwygEditor`. */
export type BrWysiwygAlign = 'left' | 'center' | 'right' | 'justify'

/** Supported image alignment presets in `BrWysiwygEditor`. */
export type BrWysiwygImageAlign = 'left' | 'center' | 'right'

/** Supported image positioning modes (`inline` flow, or block-relative `front` / `behind` text). */
export type BrWysiwygImagePosition = 'inline' | 'front' | 'behind'

/** Arguments accepted by the `link` editor command. */
export type BrWysiwygLinkPayload = {
	href  : string
	text ?: string
	target?: '_blank' | '_self'
}

/** Arguments accepted by the `image` editor command. */
export type BrWysiwygImagePayload = {
	src      : string
	alt     ?: string
	width   ?: string
	align   ?: BrWysiwygImageAlign
	position?: BrWysiwygImagePosition
	left    ?: number
	top     ?: number
}

/** Arguments accepted by the `table` editor command. */
export type BrWysiwygTablePayload = {
	rows   : number
	cols   : number
	header?: boolean
}

/** Supported CSS grid track units for multi-column blocks. */
export type BrWysiwygColumnUnit = '1fr' | 'px'

/** Single column track configuration for multi-column grid blocks. */
export type BrWysiwygColumnTrack = {
	unit  : BrWysiwygColumnUnit
	value?: number
}

/** Arguments accepted by `columns` / `columnsSetTracks` editor commands. */
export type BrWysiwygColumnsPayload = {
	tracks: (string | BrWysiwygColumnTrack)[]
}

/** Atomic block indentation patch for ruler handles (`margin-left`, `margin-right`, `text-indent`). */
export type BrWysiwygBlockIndentPayload = {
	marginLeft ?: number
	marginRight?: number
	textIndent ?: number
}

/** All executable command names accepted by `BrWysiwygEditor.exec()`. */
export type BrWysiwygCommand =
	| 'bold'
	| 'italic'
	| 'underline'
	| 'strike'
	| 'code'
	| 'fontSize'
	| 'fontFamily'
	| 'color'
	| 'background'
	| 'clearFormat'
	| 'paragraph'
	| 'h1'
	| 'h2'
	| 'h3'
	| 'blockquote'
	| 'codeBlock'
	| 'alignLeft'
	| 'alignCenter'
	| 'alignRight'
	| 'alignJustify'
	| 'marginLeft'
	| 'marginRight'
	| 'textIndent'
	| 'blockIndent'
	| 'bulletList'
	| 'orderedList'
	| 'indent'
	| 'outdent'
	| 'link'
	| 'unlink'
	| 'image'
	| 'horizontalRule'
	| 'pageBreak'
	| 'table'
	| 'tableAddRowAbove'
	| 'tableAddRowBelow'
	| 'tableDeleteRow'
	| 'tableAddColumnLeft'
	| 'tableAddColumnRight'
	| 'tableDeleteColumn'
	| 'tableToggleHeader'
	| 'tableDelete'
	| 'columns'
	| 'columnsSetCount'
	| 'columnsSetTracks'
	| 'columnsAdd'
	| 'columnsRemove'
	| 'columnsUnwrap'
	| 'insertHtml'
	| 'source'
	| 'undo'
	| 'redo'
	| 'print'

/** Reactive formatting & structural context snapshot at the active caret/selection. */
export type EditorFormatState = {
	bold       : boolean
	italic     : boolean
	underline  : boolean
	strike     : boolean
	code       : boolean
	block      : BrWysiwygBlockType
	align      : BrWysiwygAlign
	marginLeft : number
	marginRight: number
	textIndent : number
	bulletList : boolean
	orderedList: boolean
	link       : boolean
	linkHref   : string
	linkTarget : string
	fontSize   : string
	fontFamily : string
	textColor  : string
	bgColor    : string
	inTable    : boolean
	tableHeader: boolean
	inColumns   : boolean
	columnCount : number
	columnTracks: string[]
}

/** Returns a neutral default `EditorFormatState`. */
export function createDefaultFormatState(): EditorFormatState {
	return {
		bold: false,
		italic: false,
		underline: false,
		strike: false,
		code: false,
		block: 'p',
		align: 'left',
		marginLeft: 0,
		marginRight: 0,
		textIndent: 0,
		bulletList: false,
		orderedList: false,
		link: false,
		linkHref: '',
		linkTarget: '',
		fontSize: '',
		fontFamily: '',
		textColor: '',
		bgColor: '',
		inTable: false,
		tableHeader: false,
		inColumns: false,
		columnCount: 0,
		columnTracks: [],
	}
}

const BLOCK_ELEMENT_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'BLOCKQUOTE', 'PRE', 'LI', 'TD', 'TH'])
const INLINE_FORMAT_TAGS = new Set([
	'STRONG',
	'B',
	'EM',
	'I',
	'U',
	'S',
	'DEL',
	'STRIKE',
	'CODE',
	'MARK',
	'SPAN',
])

/** Boolean inline formatting flag keys stored on flat `<span>` runs. */
export type BrWysiwygInlineFlag = 'bold' | 'italic' | 'underline' | 'strike' | 'code'

/** Safely returns the active `Selection` if available. */
export function getSelectionSafe(): Selection | null {
	if (typeof window === 'undefined' || typeof window.getSelection !== 'function') {
		return null
	}

	return window.getSelection()
}

/** Returns the active `Range` if it lies inside `root`, otherwise `null`. */
export function getActiveRange(root: HTMLElement): Range | null {
	const sel = getSelectionSafe()
	if (!sel || sel.rangeCount === 0) {
		return null
	}

	const range = sel.getRangeAt(0)
	if (
		typeof root.contains === 'function'
		&& (!root.contains(range.startContainer) || !root.contains(range.endContainer))
	) {
		return null
	}

	return range
}

/** Restores `range` onto the active `Selection` if still inside `root`. */
export function restoreRange(root: HTMLElement, range: Range | null | undefined): Range | null {
	if (!range) {
		return getActiveRange(root)
	}

	const sel = getSelectionSafe()
	if (!sel) {
		return range
	}

	if (
		typeof root.contains === 'function'
		&& (!root.contains(range.startContainer) || !root.contains(range.endContainer))
	) {
		return getActiveRange(root)
	}

	try {
		sel.removeAllRanges()
		sel.addRange(range)
		return range
	}
	catch {
		return getActiveRange(root)
	}
}

/** Places a collapsed caret at the end of `node` (or start if `atStart` is true). */
export function placeCaretIn(node: Node, atStart = false): void {
	const sel = getSelectionSafe()
	if (!sel || typeof document.createRange !== 'function') {
		return
	}

	try {
		const range = document.createRange()
		if (node.nodeType === 3) {
			const len = (node.nodeValue ?? '').length
			range.setStart(node, atStart ? 0 : len)
		}
		else {
			const count = node.childNodes ? node.childNodes.length : 0
			range.setStart(node, atStart ? 0 : count)
		}

		range.collapse(true)
		sel.removeAllRanges()
		sel.addRange(range)
	}
	catch {
		// Ignore selection errors in non-interactive DOM
	}
}

/** Finds the closest ancestor matching `predicate` within `root` (exclusive of `root`). */
export function findAncestor(
	node: Node | null,
	root: HTMLElement,
	predicate: (el: HTMLElement) => boolean
): HTMLElement | null {
	let cur: Node | null = node
	while (cur && cur !== root) {
		if (cur.nodeType === 1 && predicate(cur as HTMLElement)) {
			return cur as HTMLElement
		}

		cur = cur.parentNode
	}

	return null
}

/** Finds the closest ancestor with one of `tags` (uppercase) within `root`. */
export function findAncestorTag(
	node: Node | null,
	root: HTMLElement,
	...tags: string[]
): HTMLElement | null {
	const set = new Set(tags.map(t => t.toUpperCase()))
	return findAncestor(node, root, el => set.has(el.tagName))
}

function _readNodeRunStyle(node: Node | null, root: HTMLElement): InlineRunStyle {
	const chain: Element[] = []
	let cur: Node | null = node
	while (cur && cur !== root) {
		if (cur.nodeType === 1) {
			const el = cur as HTMLElement
			if (BLOCK_ELEMENT_TAGS.has(el.tagName)) {
				break
			}

			if (INLINE_FORMAT_TAGS.has(el.tagName)) {
				chain.push(el)
			}
		}

		cur = cur.parentNode
	}

	let style = createEmptyRunStyle()
	for (let i = chain.length - 1; i >= 0; i--) {
		style = readElementRunStyle(chain[i]!, style)
	}

	return style
}

function _parseSignedPx(raw: string | undefined): number {
	if (!raw) {
		return 0
	}

	const trimmed = raw.trim().toLowerCase()
	if (trimmed.endsWith('rem')) {
		const n = Number.parseFloat(trimmed)
		return Number.isFinite(n) ? Math.round(n * 16) : 0
	}

	if (trimmed.endsWith('px')) {
		const n = Number.parseFloat(trimmed)
		return Number.isFinite(n) ? Math.round(n) : 0
	}

	return 0
}

function _parseMarginPx(raw: string | undefined): number {
	return Math.max(0, _parseSignedPx(raw))
}

/** Computes the active `EditorFormatState` at the current selection inside `root`. */
export function queryFormatState(root: HTMLElement): EditorFormatState {
	const state = createDefaultFormatState()
	const range = getActiveRange(root)
	if (!range) {
		return state
	}

	let cur: Node | null = range.startContainer
	if (cur === root && range.startOffset < root.childNodes.length) {
		cur = root.childNodes[range.startOffset] ?? cur
	}

	let readMargins = false

	while (cur && cur !== root) {
		if (cur.nodeType === 1) {
			const el = cur as HTMLElement
			const tag = el.tagName

			if (tag === 'A' && !state.link) {
				state.link = true
				state.linkHref = el.getAttribute('href') ?? ''
				state.linkTarget = el.getAttribute('target') ?? ''
			}
			else if (tag === 'UL' && !state.orderedList) {
				state.bulletList = true
			}
			else if (tag === 'OL' && !state.bulletList) {
				state.orderedList = true
			}
			else if (
				(tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'BLOCKQUOTE' || tag === 'PRE')
				&& state.block === 'p'
			) {
				state.block = tag.toLowerCase() as BrWysiwygBlockType
			}
			else if (tag === 'TABLE') {
				state.inTable = true
				state.tableHeader = el.querySelector('thead') !== null
			}
			else if (tag === 'DIV' && el.hasAttribute('data-br-columns')) {
				state.inColumns = true
				const tracks = _readContainerColumnTracks(el)
				state.columnCount = tracks.length
				state.columnTracks = tracks
			}

			if (BLOCK_ELEMENT_TAGS.has(tag) && state.align === 'left') {
				const ta = (el.style?.textAlign ?? '').toLowerCase()
				if (ta === 'center' || ta === 'right' || ta === 'justify' || ta === 'left') {
					state.align = ta
				}
			}

			if (
				!readMargins
				&& (
					BLOCK_ELEMENT_TAGS.has(tag)
					|| tag === 'TABLE'
					|| (tag === 'DIV' && el.hasAttribute('data-br-columns'))
				)
			) {
				readMargins = true
				if (tag !== 'TD' && tag !== 'TH') {
					state.marginLeft = _parseMarginPx(
						el.style?.getPropertyValue?.('margin-left') || el.style?.marginLeft
					)
					state.marginRight = _parseMarginPx(
						el.style?.getPropertyValue?.('margin-right') || el.style?.marginRight
					)
				}

				state.textIndent = _parseSignedPx(
					el.style?.getPropertyValue?.('text-indent') || el.style?.textIndent
				)
			}
		}

		cur = cur.parentNode
	}

	if (state.block === 'pre') {
		return state
	}

	if (range.collapsed) {
		const run = _readNodeRunStyle(cur === root ? range.startContainer : range.startContainer, root)
		state.bold = run.bold
		state.italic = run.italic
		state.underline = run.underline
		state.strike = run.strike
		state.code = run.code
		state.fontSize = run.fontSize
		state.fontFamily = run.fontFamily
		state.textColor = run.color
		state.bgColor = run.background
		return state
	}

	const textNodes = _getSelectedTextNodes(root, range)
	if (textNodes.length > 0) {
		const runs = textNodes.map(tn => _readNodeRunStyle(tn, root))
		state.bold = runs.every(r => r.bold)
		state.italic = runs.every(r => r.italic)
		state.underline = runs.every(r => r.underline)
		state.strike = runs.every(r => r.strike)
		state.code = runs.every(r => r.code)
		const firstSize = runs[0]?.fontSize ?? ''
		const firstFamily = runs[0]?.fontFamily ?? ''
		state.fontSize = runs.every(r => r.fontSize === firstSize) ? firstSize : ''
		state.fontFamily = runs.every(r => r.fontFamily === firstFamily) ? firstFamily : ''
		state.textColor = runs[0]?.color ?? ''
		state.bgColor = runs[0]?.background ?? ''
	}

	return state
}

function _isBlockElement(el: HTMLElement): boolean {
	if (BLOCK_ELEMENT_TAGS.has(el.tagName)) {
		return true
	}

	return el.tagName === 'DIV'
		&& !el.hasAttribute('data-br-columns')
		&& !el.hasAttribute('data-br-column')
}
function _unwrapElement(el: HTMLElement): void {
	const parent = el.parentNode
	if (!parent) {
		return
	}

	while (el.firstChild) {
		parent.insertBefore(el.firstChild, el)
	}

	parent.removeChild(el)
}

function _ensureBlockParagraph(root: HTMLElement): HTMLElement {
	if (!root.firstChild) {
		const p = document.createElement('p')
		p.appendChild(document.createElement('br'))
		root.appendChild(p)
		return p
	}

	const first = root.firstChild
	if (first.nodeType === 1) {
		return first as HTMLElement
	}

	const p = document.createElement('p')
	root.insertBefore(p, first)
	p.appendChild(first)
	return p
}

function _ensureRange(root: HTMLElement, savedRange?: Range | null): Range | null {
	const restored = restoreRange(root, savedRange)
	if (restored) {
		return restored
	}

	const p = _ensureBlockParagraph(root)
	placeCaretIn(p, false)
	return getActiveRange(root)
}

function _getSelectedBlocks(root: HTMLElement, range: Range): HTMLElement[] {
	const blocks: HTMLElement[] = []
	const seen = new Set<HTMLElement>()

	const addBlock = (node: Node | null) => {
		const block = findAncestor(node, root, el => _isBlockElement(el))
		if (block && !seen.has(block)) {
			seen.add(block)
			blocks.push(block)
		}
	}

	if (range.collapsed) {
		addBlock(range.startContainer)
		if (blocks.length === 0) {
			const p = _ensureBlockParagraph(root)
			blocks.push(p)
		}

		return blocks
	}

	const visit = (node: Node) => {
		if (node.nodeType === 1) {
			const el = node as HTMLElement
			const intersects = typeof range.intersectsNode === 'function'
				? range.intersectsNode(el)
				: true
			if (!intersects) {
				return
			}

			if (BLOCK_ELEMENT_TAGS.has(el.tagName)) {
				// Prefer leaf blocks (e.g. <p> inside <td>) over containers when they contain block children
				const hasInnerBlock = Array.from(el.children).some(
					c => BLOCK_ELEMENT_TAGS.has(c.tagName)
				)
				if (!hasInnerBlock && !seen.has(el)) {
					seen.add(el)
					blocks.push(el)
					return
				}
			}

			for (let child = el.firstChild; child; child = child.nextSibling) {
				visit(child)
			}
		}
	}

	visit(root)

	if (blocks.length === 0) {
		addBlock(range.startContainer)
		addBlock(range.endContainer)
	}

	if (blocks.length === 0) {
		blocks.push(_ensureBlockParagraph(root))
	}

	return blocks
}

function _getSelectedTextNodes(root: HTMLElement, range: Range): Text[] {
	const nodes: Text[] = []
	const visit = (node: Node) => {
		if (node.nodeType === 3) {
			const intersects = typeof range.intersectsNode === 'function'
				? range.intersectsNode(node)
				: true
			if (intersects && (node.nodeValue ?? '').length > 0) {
				nodes.push(node as Text)
			}

			return
		}

		if (node.nodeType === 1) {
			for (let child = node.firstChild; child; child = child.nextSibling) {
				visit(child)
			}
		}
	}

	visit(root)
	return nodes
}

function _createRunNode(text: string, run: InlineRunStyle): Node {
	const textNode = document.createTextNode(text)
	if (isEmptyRunStyle(run)) {
		return textNode
	}

	const span = document.createElement('span')
	applyRunStyleToSpan(span, run)
	span.appendChild(textNode)
	return span
}

function _isFlatFormatSpan(node: Node | null): node is HTMLSpanElement {
	return Boolean(
		node
		&& node.nodeType === 1
		&& (node as Element).tagName === 'SPAN'
	)
}

/** Flattens nested inline formatting tags within `container` into single-level `<span>` runs. */
function _flattenInlineContainer(container: HTMLElement): void {
	if (container.tagName === 'PRE') {
		return
	}

	const output: Node[] = []
	const visit = (parent: Node, inherited: InlineRunStyle) => {
		for (const child of Array.from(parent.childNodes)) {
			if (child.nodeType === 3) {
				const txt = child.nodeValue ?? ''
				if (txt.length > 0) {
					output.push(_createRunNode(txt, inherited))
				}

				continue
			}

			if (child.nodeType !== 1) {
				continue
			}

			const el = child as HTMLElement
			if (INLINE_FORMAT_TAGS.has(el.tagName)) {
				const next = readElementRunStyle(el, inherited)
				visit(el, next)
				continue
			}

			if (el.tagName === 'A') {
				_flattenInlineContainer(el)
				output.push(el)
				continue
			}

			output.push(el)
		}
	}

	visit(container, createEmptyRunStyle())
	while (container.firstChild) {
		container.removeChild(container.firstChild)
	}

	for (const node of output) {
		container.appendChild(node)
	}

	_mergeAdjacentRuns(container)
}

/** Merges consecutive plain text nodes and adjacent `<span>` runs sharing identical styles. */
function _mergeAdjacentRuns(container: Node): void {
	let cur = container.firstChild
	while (cur) {
		const next = cur.nextSibling
		if (!next) {
			break
		}

		if (cur.nodeType === 3 && next.nodeType === 3) {
			cur.nodeValue = `${cur.nodeValue ?? ''}${next.nodeValue ?? ''}`
			container.removeChild(next)
			continue
		}

		if (
			_isFlatFormatSpan(cur)
			&& _isFlatFormatSpan(next)
			&& cur.firstChild?.nodeType === 3
			&& cur.childNodes.length === 1
			&& next.firstChild?.nodeType === 3
			&& next.childNodes.length === 1
		) {
			const curStyle = readElementRunStyle(cur)
			const nextStyle = readElementRunStyle(next)
			if (runStyleEquals(curStyle, nextStyle)) {
				cur.firstChild.nodeValue = `${cur.firstChild.nodeValue ?? ''}${next.firstChild.nodeValue ?? ''}`
				container.removeChild(next)
				continue
			}
		}

		cur = next
	}
}

function _mutateInlineRuns(
	root: HTMLElement,
	computeNext: (allRuns: InlineRunStyle[], current: InlineRunStyle) => InlineRunStyle,
	savedRange?: Range | null
): boolean {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	// Collapsed caret: insert a zero-width-space styled run for subsequent typing
	if (range.collapsed) {
		const curStyle = _readNodeRunStyle(range.startContainer, root)
		const nextStyle = computeNext([curStyle], curStyle)
		const zwsp = document.createTextNode('\u200B')
		const runNode = isEmptyRunStyle(nextStyle)
			? zwsp
			: (() => {
				const span = document.createElement('span')
				applyRunStyleToSpan(span, nextStyle)
				span.appendChild(zwsp)
				return span
			})()

		const container = range.startContainer
		const parentSpan = container.nodeType === 3 && _isFlatFormatSpan(container.parentNode)
			? container.parentNode
			: null

		if (parentSpan && parentSpan.parentNode) {
			const raw = container.nodeValue ?? ''
			const offset = Math.max(0, Math.min(range.startOffset, raw.length))
			const before = raw.slice(0, offset)
			const after = raw.slice(offset)
			const parent = parentSpan.parentNode
			const origStyle = readElementRunStyle(parentSpan)

			if (before) {
				parent.insertBefore(_createRunNode(before, origStyle), parentSpan)
			}

			parent.insertBefore(runNode, parentSpan)

			if (after) {
				parent.insertBefore(_createRunNode(after, origStyle), parentSpan)
			}

			parent.removeChild(parentSpan)
			placeCaretIn(zwsp, false)
			return true
		}

		range.insertNode(runNode)
		placeCaretIn(zwsp, false)
		return true
	}

	const bookmark = captureSelectionBookmark(root)
	const blocks = _getSelectedBlocks(root, range)
	for (const block of blocks) {
		_flattenInlineContainer(block)
	}

	if (bookmark) {
		restoreSelectionBookmark(root, bookmark)
	}

	const normalizedRange = getActiveRange(root)
	if (!normalizedRange) {
		return false
	}

	const textNodes = _getSelectedTextNodes(root, normalizedRange)
	if (textNodes.length === 0) {
		return false
	}

	type _Slice = {
		textNode: Text
		start   : number
		end     : number
		style   : InlineRunStyle
	}

	const slices: _Slice[] = []
	for (const tn of textNodes) {
		if (findAncestorTag(tn, root, 'PRE')) {
			continue
		}

		const len = (tn.nodeValue ?? '').length
		const start = tn === normalizedRange.startContainer ? normalizedRange.startOffset : 0
		const end = tn === normalizedRange.endContainer ? normalizedRange.endOffset : len
		if (end <= start) {
			continue
		}

		slices.push({
			textNode: tn,
			start,
			end,
			style: _readNodeRunStyle(tn, root),
		})
	}

	if (slices.length === 0) {
		return false
	}

	const allStyles = slices.map(s => s.style)
	const touchedParents = new Set<Node>()

	for (const slice of slices) {
		const raw = slice.textNode.nodeValue ?? ''
		const before = raw.slice(0, slice.start)
		const mid = raw.slice(slice.start, slice.end)
		const after = raw.slice(slice.end)
		const nextStyle = computeNext(allStyles, slice.style)

		const parent = slice.textNode.parentNode
		if (!parent) {
			continue
		}

		if (_isFlatFormatSpan(parent) && parent.parentNode) {
			const container = parent.parentNode
			if (before) {
				container.insertBefore(_createRunNode(before, slice.style), parent)
			}

			container.insertBefore(_createRunNode(mid, nextStyle), parent)

			if (after) {
				container.insertBefore(_createRunNode(after, slice.style), parent)
			}

			container.removeChild(parent)
			touchedParents.add(container)
			continue
		}

		if (before) {
			parent.insertBefore(document.createTextNode(before), slice.textNode)
		}

		parent.insertBefore(_createRunNode(mid, nextStyle), slice.textNode)

		if (after) {
			parent.insertBefore(document.createTextNode(after), slice.textNode)
		}

		parent.removeChild(slice.textNode)
		touchedParents.add(parent)
	}

	for (const parent of touchedParents) {
		_mergeAdjacentRuns(parent)
	}

	if (bookmark) {
		restoreSelectionBookmark(root, bookmark)
	}

	return true
}

/** Toggles a boolean inline formatting property (`bold`, `italic`, `underline`, `strike`, `code`) using flat `<span>` runs. */
export function toggleInlineFormat(
	root: HTMLElement,
	flag: BrWysiwygInlineFlag,
	savedRange?: Range | null
): boolean {
	return _mutateInlineRuns(
		root,
		(allRuns, current) => {
			const allHave = allRuns.every(r => r[flag])
			return { ...current, [flag]: !allHave }
		},
		savedRange
	)
}

/** Applies or clears an inline `font-size` on flat `<span>` runs. */
export function applyInlineFontSize(
	root: HTMLElement,
	size: string | null | undefined,
	savedRange?: Range | null
): boolean {
	const safe = size ? (sanitizeFontSize(size) ?? '') : ''
	return _mutateInlineRuns(
		root,
		(_allRuns, current) => ({ ...current, fontSize: safe }),
		savedRange
	)
}

/** Applies or clears an inline `font-family` on flat `<span>` runs. */
export function applyInlineFontFamily(
	root: HTMLElement,
	family: string | null | undefined,
	savedRange?: Range | null
): boolean {
	const safe = family ? (sanitizeFontFamily(family) ?? '') : ''
	return _mutateInlineRuns(
		root,
		(_allRuns, current) => ({ ...current, fontFamily: safe }),
		savedRange
	)
}

/** Applies or clears an inline `color` or `background-color` property on flat `<span>` runs. */
export function applyInlineColor(
	root: HTMLElement,
	prop: 'color' | 'background-color',
	value: string | null | undefined,
	savedRange?: Range | null
): boolean {
	const safeColor = value ? (sanitizeColor(value) ?? '') : ''
	const key = prop === 'color' ? 'color' : 'background'
	return _mutateInlineRuns(
		root,
		(_allRuns, current) => ({ ...current, [key]: safeColor }),
		savedRange
	)
}

/** Clears inline formatting on the selected slice (or active block when collapsed) and resets alignment. */
export function clearFormatting(root: HTMLElement, savedRange?: Range | null): boolean {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	const blocks = _getSelectedBlocks(root, range)
	for (const block of blocks) {
		block.style.removeProperty('text-align')
		block.style.removeProperty('margin-left')
		block.style.removeProperty('margin-right')
		block.style.removeProperty('text-indent')
	}

	if (!range.collapsed) {
		return _mutateInlineRuns(root, () => createEmptyRunStyle(), range)
	}

	for (const block of blocks) {
		const descendants = Array.from(block.querySelectorAll('*'))
		for (const el of descendants) {
			if (INLINE_FORMAT_TAGS.has(el.tagName)) {
				_unwrapElement(el as HTMLElement)
			}
		}

		_mergeAdjacentRuns(block)
	}

	return blocks.length > 0
}

/** Converts the selected block(s) to `blockType` (reverts to `<p>` when already active). */
export function setBlockType(
	root: HTMLElement,
	blockType: BrWysiwygBlockType,
	savedRange?: Range | null
): boolean {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	const blocks = _getSelectedBlocks(root, range)
	const targetTag = blockType.toUpperCase()
	const allMatch = blocks.every(b => b.tagName === targetTag)
	const nextTag = allMatch && blockType !== 'p' ? 'p' : blockType
	let lastCreated: HTMLElement | null = null

	for (const block of blocks) {
		if (block.tagName === 'TD' || block.tagName === 'TH') {
			continue
		}

		// Lift list items when switching to a heading/quote/code block
		if (block.tagName === 'LI') {
			const list = block.parentElement
			if (list && (list.tagName === 'UL' || list.tagName === 'OL')) {
				const replacement = _createBlockFrom(block, nextTag)
				list.parentNode?.insertBefore(replacement, list.nextSibling)
				block.remove()
				if (list.children.length === 0) {
					list.remove()
				}

				lastCreated = replacement
				continue
			}
		}

		const replacement = _createBlockFrom(block, nextTag)
		block.parentNode?.replaceChild(replacement, block)
		lastCreated = replacement
	}

	if (lastCreated) {
		placeCaretIn(lastCreated, false)
		return true
	}

	return false
}

function _createBlockFrom(source: HTMLElement, nextTag: BrWysiwygBlockType): HTMLElement {
	const el = document.createElement(nextTag)
	const align = source.style?.textAlign
	if (align && nextTag !== 'pre') {
		el.style.textAlign = align
	}

	if (nextTag === 'pre') {
		const code = document.createElement('code')
		code.textContent = source.textContent ?? ''
		el.appendChild(code)
		return el
	}

	if (source.tagName === 'PRE') {
		el.textContent = source.textContent ?? ''
		if (!el.firstChild) {
			el.appendChild(document.createElement('br'))
		}

		return el
	}

	while (source.firstChild) {
		el.appendChild(source.firstChild)
	}

	if (!el.firstChild) {
		el.appendChild(document.createElement('br'))
	}

	return el
}

/** Applies any combination of `margin-left`, `margin-right`, and `text-indent` (in px) to the selected block(s). */
export function setBlockIndent(
	root: HTMLElement,
	patch: BrWysiwygBlockIndentPayload,
	savedRange?: Range | null
): boolean {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	const rawBlocks = _getSelectedBlocks(root, range)
	const bookmark = rawBlocks.some(b => b.tagName === 'TD' || b.tagName === 'TH')
		? captureSelectionBookmark(root)
		: null
	let wrappedCell = false
	const targets: HTMLElement[] = []
	const seen = new Set<HTMLElement>()

	for (const block of rawBlocks) {
		let target = block
		if (block.tagName === 'TD' || block.tagName === 'TH') {
			// Table cells ignore CSS margin-left/margin-right; wrap direct inline content in <p>
			const p = document.createElement('p')
			while (block.firstChild) {
				p.appendChild(block.firstChild)
			}

			if (!p.firstChild) {
				p.appendChild(document.createElement('br'))
			}

			block.appendChild(p)
			target = p
			wrappedCell = true
		}

		if (!seen.has(target)) {
			seen.add(target)
			targets.push(target)
		}
	}

	for (const target of targets) {
		if (patch.marginLeft !== undefined) {
			const ml = Math.max(0, Math.min(640, Math.round(Number.isFinite(patch.marginLeft) ? patch.marginLeft : 0)))
			if (ml > 0) {
				target.style.setProperty('margin-left', `${ml}px`)
			}
			else {
				target.style.removeProperty('margin-left')
			}
		}

		if (patch.marginRight !== undefined) {
			const mr = Math.max(0, Math.min(640, Math.round(Number.isFinite(patch.marginRight) ? patch.marginRight : 0)))
			if (mr > 0) {
				target.style.setProperty('margin-right', `${mr}px`)
			}
			else {
				target.style.removeProperty('margin-right')
			}
		}

		if (patch.textIndent !== undefined && target.tagName !== 'TABLE' && target.tagName !== 'PRE') {
			const ti = Math.max(-640, Math.min(640, Math.round(Number.isFinite(patch.textIndent) ? patch.textIndent : 0)))
			if (ti !== 0) {
				target.style.setProperty('text-indent', `${ti}px`)
			}
			else {
				target.style.removeProperty('text-indent')
			}
		}
	}

	if (wrappedCell && bookmark) {
		restoreSelectionBookmark(root, bookmark)
	}

	return targets.length > 0
}

/** Sets `margin-left` or `margin-right` (in pixels) on the currently selected block(s). */
export function setBlockMargin(
	root: HTMLElement,
	side: 'left' | 'right',
	px: number,
	savedRange?: Range | null
): boolean {
	return setBlockIndent(
		root,
		side === 'left' ? { marginLeft: px } : { marginRight: px },
		savedRange
	)
}

/** Sets `text-indent` (in pixels, positive for first-line or negative for hanging indent) on the selected block(s). */
export function setBlockTextIndent(
	root: HTMLElement,
	px: number,
	savedRange?: Range | null
): boolean {
	return setBlockIndent(root, { textIndent: px }, savedRange)
}

/** Sets text alignment on all selected blocks. */
export function setBlockAlign(
	root: HTMLElement,
	align: BrWysiwygAlign,
	savedRange?: Range | null
): boolean {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	const blocks = _getSelectedBlocks(root, range)
	for (const block of blocks) {
		if (align === 'left') {
			block.style.removeProperty('text-align')
		}
		else {
			block.style.textAlign = align
		}
	}

	return blocks.length > 0
}

/** Toggles a bullet (`ul`) or numbered (`ol`) list for the selected block(s). */
export function toggleList(
	root: HTMLElement,
	listTag: 'ul' | 'ol',
	savedRange?: Range | null
): boolean {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	const upperList = listTag.toUpperCase()
	const existingList = findAncestorTag(range.startContainer, root, 'UL', 'OL')

	if (existingList) {
		if (existingList.tagName === upperList) {
			// Unwrap list back into <p> blocks
			const parent = existingList.parentNode
			if (!parent) {
				return false
			}

			let lastP: HTMLElement | null = null
			for (const item of Array.from(existingList.children)) {
				const p = document.createElement('p')
				while (item.firstChild) {
					p.appendChild(item.firstChild)
				}

				if (!p.firstChild) {
					p.appendChild(document.createElement('br'))
				}

				parent.insertBefore(p, existingList)
				lastP = p
			}

			parent.removeChild(existingList)
			if (lastP) {
				placeCaretIn(lastP, false)
			}

			return true
		}

		// Switch between <ul> and <ol>
		const nextList = document.createElement(listTag)
		while (existingList.firstChild) {
			nextList.appendChild(existingList.firstChild)
		}

		existingList.parentNode?.replaceChild(nextList, existingList)
		const lastLi = nextList.lastElementChild ?? nextList
		placeCaretIn(lastLi, false)
		return true
	}

	const blocks = _getSelectedBlocks(root, range).filter(
		b => b.tagName !== 'TD' && b.tagName !== 'TH'
	)
	if (blocks.length === 0) {
		return false
	}

	const list = document.createElement(listTag)
	const first = blocks[0]!
	first.parentNode?.insertBefore(list, first)

	let lastLi: HTMLElement | null = null
	for (const block of blocks) {
		const li = document.createElement('li')
		while (block.firstChild) {
			li.appendChild(block.firstChild)
		}

		if (!li.firstChild) {
			li.appendChild(document.createElement('br'))
		}

		list.appendChild(li)
		block.remove()
		lastLi = li
	}

	if (lastLi) {
		placeCaretIn(lastLi, false)
	}

	return true
}

/** Indents or outdents the active list item (`<li>`). */
export function indentList(
	root: HTMLElement,
	direction: 'in' | 'out',
	savedRange?: Range | null
): boolean {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	const li = findAncestorTag(range.startContainer, root, 'LI')
	if (!li) {
		return false
	}

	const parentList = li.parentElement
	if (!parentList || (parentList.tagName !== 'UL' && parentList.tagName !== 'OL')) {
		return false
	}

	if (direction === 'in') {
		const prevLi = li.previousElementSibling
		if (!prevLi || prevLi.tagName !== 'LI') {
			return false
		}

		const listTag = parentList.tagName.toLowerCase()
		let subList = Array.from(prevLi.children).find(
			c => c.tagName === 'UL' || c.tagName === 'OL'
		) as HTMLElement | undefined
		if (!subList) {
			subList = document.createElement(listTag)
			prevLi.appendChild(subList)
		}

		subList.appendChild(li)
		placeCaretIn(li, false)
		return true
	}

	// Outdent
	const grandparentLi = parentList.parentElement
	if (grandparentLi && grandparentLi.tagName === 'LI' && grandparentLi.parentElement) {
		grandparentLi.parentElement.insertBefore(li, grandparentLi.nextSibling)
		if (parentList.children.length === 0) {
			parentList.remove()
		}

		placeCaretIn(li, false)
		return true
	}

	// Lift top-level <li> out to a <p>
	const p = document.createElement('p')
	while (li.firstChild) {
		p.appendChild(li.firstChild)
	}

	if (!p.firstChild) {
		p.appendChild(document.createElement('br'))
	}

	parentList.parentNode?.insertBefore(p, parentList.nextSibling)
	li.remove()
	if (parentList.children.length === 0) {
		parentList.remove()
	}

	placeCaretIn(p, false)
	return true
}

/** Inserts or updates a sanitized `<a>` link at the current selection or `savedRange`. */
export function applyLink(
	root: HTMLElement,
	payload: BrWysiwygLinkPayload,
	savedRange?: Range | null
): boolean {
	const safeHref = normalizeLinkHref(payload.href)
	if (!safeHref) {
		return false
	}

	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	const existingLink = findAncestorTag(range.commonAncestorContainer, root, 'A') as
		| HTMLAnchorElement
		| null

	const setLinkAttrs = (a: HTMLAnchorElement) => {
		a.setAttribute('href', safeHref)
		if (payload.target === '_blank') {
			a.setAttribute('target', '_blank')
			a.setAttribute('rel', 'noopener noreferrer')
		}
		else {
			a.removeAttribute('target')
			a.removeAttribute('rel')
		}
	}

	if (existingLink) {
		setLinkAttrs(existingLink)
		if (payload.text !== undefined && payload.text.trim()) {
			existingLink.textContent = payload.text.trim()
		}

		placeCaretIn(existingLink, false)
		return true
	}

	const a = document.createElement('a')
	setLinkAttrs(a)

	if (range.collapsed) {
		const label = (payload.text ?? '').trim() || safeHref
		a.textContent = label
		range.insertNode(a)
		const space = document.createTextNode(' ')
		a.parentNode?.insertBefore(space, a.nextSibling)
		placeCaretIn(space, false)
		return true
	}

	const selectedFrag = range.extractContents()
	const labelOverride = (payload.text ?? '').trim()
	if (labelOverride) {
		a.textContent = labelOverride
	}
	else {
		a.appendChild(selectedFrag)
	}

	range.insertNode(a)
	placeCaretIn(a, false)
	return true
}

/** Removes the enclosing `<a>` while preserving its text content. */
export function removeLink(root: HTMLElement, savedRange?: Range | null): boolean {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return false
	}

	const link = findAncestorTag(range.startContainer, root, 'A')
		?? findAncestorTag(range.endContainer, root, 'A')
	if (!link) {
		return false
	}

	const first = link.firstChild
	_unwrapElement(link)
	if (first) {
		placeCaretIn(first, false)
	}

	return true
}

function _insertBlockNodeAfterActive(root: HTMLElement, node: HTMLElement, range: Range | null): HTMLElement {
	const trailing = document.createElement('p')
	trailing.appendChild(document.createElement('br'))

	const anchorBlock = range
		? findAncestor(range.startContainer, root, el => el.parentNode === root)
		: null

	if (anchorBlock && anchorBlock.parentNode === root) {
		root.insertBefore(node, anchorBlock.nextSibling)
		root.insertBefore(trailing, node.nextSibling)
	}
	else {
		root.appendChild(node)
		root.appendChild(trailing)
	}

	return trailing
}

/** Inserts a sanitized `<img>` element into the editor surface (inline or anchored to the active block). */
export function insertImage(
	root: HTMLElement,
	payload: BrWysiwygImagePayload,
	savedRange?: Range | null
): boolean {
	const safeSrc = sanitizeImageUrl(payload.src)
	if (!safeSrc) {
		return false
	}

	const range = _ensureRange(root, savedRange)
	const img = document.createElement('img')
	img.setAttribute('src', safeSrc)
	img.setAttribute('alt', (payload.alt ?? '').trim())

	const isPositioned = payload.position === 'front' || payload.position === 'behind'
	if (isPositioned) {
		img.setAttribute('data-br-position', payload.position!)
		img.style.width = payload.width ?? '160px'
		img.style.left = `${Math.round(payload.left ?? 0)}px`
		img.style.top = `${Math.round(payload.top ?? 0)}px`

		const anchorBlock = range
			? _getSelectedBlocks(root, range)[0] ?? _ensureBlockParagraph(root)
			: _ensureBlockParagraph(root)
		anchorBlock.appendChild(img)
		return true
	}

	if (payload.align) {
		img.setAttribute('data-br-align', payload.align)
	}

	if (payload.width) {
		img.style.width = payload.width
	}

	const p = document.createElement('p')
	p.appendChild(img)
	const trailing = _insertBlockNodeAfterActive(root, p, range)
	placeCaretIn(trailing, true)
	return true
}

/** Inserts a horizontal rule `<hr>` followed by an editable paragraph. */
export function insertHorizontalRule(root: HTMLElement, savedRange?: Range | null): boolean {
	const range = _ensureRange(root, savedRange)
	const hr = document.createElement('hr')
	const trailing = _insertBlockNodeAfterActive(root, hr, range)
	placeCaretIn(trailing, true)
	return true
}

/** Inserts a printable page break `<hr data-br-page-break="true">` followed by a paragraph. */
export function insertPageBreak(root: HTMLElement, savedRange?: Range | null): boolean {
	const range = _ensureRange(root, savedRange)
	const hr = document.createElement('hr')
	hr.setAttribute('data-br-page-break', 'true')
	hr.setAttribute('contenteditable', 'false')
	const trailing = _insertBlockNodeAfterActive(root, hr, range)
	placeCaretIn(trailing, true)
	return true
}

/** Inserts a semantic `<table>` with configurable rows, columns, and optional header row. */
export function insertTable(
	root: HTMLElement,
	payload: BrWysiwygTablePayload,
	savedRange?: Range | null
): boolean {
	const rows = Math.max(1, Math.min(20, Math.floor(payload.rows || 3)))
	const cols = Math.max(1, Math.min(12, Math.floor(payload.cols || 3)))
	const hasHeader = payload.header !== false

	const range = _ensureRange(root, savedRange)
	const table = document.createElement('table')
	let firstCell: HTMLElement | null = null

	if (hasHeader) {
		const thead = document.createElement('thead')
		const tr = document.createElement('tr')
		for (let c = 0; c < cols; c++) {
			const th = document.createElement('th')
			th.textContent = `Header ${c + 1}`
			tr.appendChild(th)
			if (!firstCell) {
				firstCell = th
			}
		}

		thead.appendChild(tr)
		table.appendChild(thead)
	}

	const tbody = document.createElement('tbody')
	const bodyRows = hasHeader ? Math.max(1, rows - 1) : rows
	for (let r = 0; r < bodyRows; r++) {
		const tr = document.createElement('tr')
		for (let c = 0; c < cols; c++) {
			const td = document.createElement('td')
			td.appendChild(document.createElement('br'))
			tr.appendChild(td)
			if (!firstCell) {
				firstCell = td
			}
		}

		tbody.appendChild(tr)
	}

	table.appendChild(tbody)
	_insertBlockNodeAfterActive(root, table, range)

	if (firstCell) {
		placeCaretIn(firstCell, false)
	}

	return true
}

function _getActiveTableCell(root: HTMLElement, savedRange?: Range | null): HTMLTableCellElement | null {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return null
	}

	return findAncestorTag(range.startContainer, root, 'TD', 'TH') as HTMLTableCellElement | null
}

function _cellIndex(cell: HTMLTableCellElement): number {
	const row = cell.parentElement
	if (!row) {
		return 0
	}

	return Array.from(row.children).indexOf(cell)
}

function _allTableRows(table: HTMLTableElement): HTMLTableRowElement[] {
	return Array.from(table.querySelectorAll('tr')) as HTMLTableRowElement[]
}

/** Inserts a row above or below the active table cell. */
export function tableAddRow(
	root: HTMLElement,
	position: 'above' | 'below',
	savedRange?: Range | null
): boolean {
	const cell = _getActiveTableCell(root, savedRange)
	if (!cell) {
		return false
	}

	const row = cell.parentElement as HTMLTableRowElement | null
	const section = row?.parentElement
	const table = findAncestorTag(cell, root, 'TABLE') as HTMLTableElement | null
	if (!row || !section || !table) {
		return false
	}

	const colCount = Math.max(1, row.children.length)
	const newRow = document.createElement('tr')
	const isHead = section.tagName === 'THEAD' && position === 'above'
	const cellTag = isHead ? 'th' : 'td'
	let firstNewCell: HTMLElement | null = null

	for (let i = 0; i < colCount; i++) {
		const nextCell = document.createElement(cellTag)
		nextCell.appendChild(document.createElement('br'))
		newRow.appendChild(nextCell)
		if (!firstNewCell) {
			firstNewCell = nextCell
		}
	}

	if (section.tagName === 'THEAD' && position === 'below') {
		let tbody = table.querySelector('tbody')
		if (!tbody) {
			tbody = document.createElement('tbody')
			table.appendChild(tbody)
		}

		tbody.insertBefore(newRow, tbody.firstChild)
	}
	else if (position === 'above') {
		section.insertBefore(newRow, row)
	}
	else {
		section.insertBefore(newRow, row.nextSibling)
	}

	if (firstNewCell) {
		placeCaretIn(firstNewCell, true)
	}

	return true
}

/** Deletes the active table row (or the entire table if it was the last row). */
export function tableDeleteRow(root: HTMLElement, savedRange?: Range | null): boolean {
	const cell = _getActiveTableCell(root, savedRange)
	if (!cell) {
		return false
	}

	const row = cell.parentElement as HTMLTableRowElement | null
	const table = findAncestorTag(cell, root, 'TABLE') as HTMLTableElement | null
	if (!row || !table) {
		return false
	}

	const rows = _allTableRows(table)
	if (rows.length <= 1) {
		return tableDelete(root, savedRange)
	}

	const nextFocusRow = row.nextElementSibling ?? row.previousElementSibling
	const section = row.parentElement
	row.remove()
	if (section && section.children.length === 0) {
		section.remove()
	}

	const focusCell = nextFocusRow?.firstElementChild ?? table.querySelector('td, th')
	if (focusCell) {
		placeCaretIn(focusCell, true)
	}

	return true
}

/** Inserts a column left or right of the active table cell. */
export function tableAddColumn(
	root: HTMLElement,
	side: 'left' | 'right',
	savedRange?: Range | null
): boolean {
	const cell = _getActiveTableCell(root, savedRange)
	if (!cell) {
		return false
	}

	const table = findAncestorTag(cell, root, 'TABLE') as HTMLTableElement | null
	if (!table) {
		return false
	}

	const idx = _cellIndex(cell)
	const rows = _allTableRows(table)
	let createdFocus: HTMLElement | null = null

	for (const row of rows) {
		const isHeaderRow = row.parentElement?.tagName === 'THEAD'
		const newCell = document.createElement(isHeaderRow ? 'th' : 'td')
		newCell.appendChild(document.createElement('br'))
		const refCell = side === 'left'
			? row.children[idx] ?? null
			: row.children[idx + 1] ?? null
		row.insertBefore(newCell, refCell)
		if (row === cell.parentElement) {
			createdFocus = newCell
		}
	}

	if (createdFocus) {
		placeCaretIn(createdFocus, true)
	}

	return true
}

/** Deletes the active table column (or the entire table if it was the last column). */
export function tableDeleteColumn(root: HTMLElement, savedRange?: Range | null): boolean {
	const cell = _getActiveTableCell(root, savedRange)
	if (!cell) {
		return false
	}

	const table = findAncestorTag(cell, root, 'TABLE') as HTMLTableElement | null
	const activeRow = cell.parentElement as HTMLTableRowElement | null
	if (!table || !activeRow) {
		return false
	}

	if (activeRow.children.length <= 1) {
		return tableDelete(root, savedRange)
	}

	const idx = _cellIndex(cell)
	for (const row of _allTableRows(table)) {
		const target = row.children[idx]
		if (target) {
			target.remove()
		}
	}

	const focusCell = activeRow.children[Math.min(idx, activeRow.children.length - 1)]
	if (focusCell) {
		placeCaretIn(focusCell, true)
	}

	return true
}

/** Toggles a `<thead>` header row on the active table. */
export function tableToggleHeader(root: HTMLElement, savedRange?: Range | null): boolean {
	const cell = _getActiveTableCell(root, savedRange)
	if (!cell) {
		return false
	}

	const table = findAncestorTag(cell, root, 'TABLE') as HTMLTableElement | null
	if (!table) {
		return false
	}

	const thead = table.querySelector('thead')
	let tbody = table.querySelector('tbody')

	if (thead) {
		if (!tbody) {
			tbody = document.createElement('tbody')
			table.appendChild(tbody)
		}

		const headerRow = thead.querySelector('tr')
		if (headerRow) {
			const bodyRow = document.createElement('tr')
			for (const th of Array.from(headerRow.children)) {
				const td = document.createElement('td')
				while (th.firstChild) {
					td.appendChild(th.firstChild)
				}

				if (!td.firstChild) {
					td.appendChild(document.createElement('br'))
				}

				bodyRow.appendChild(td)
			}

			tbody.insertBefore(bodyRow, tbody.firstChild)
		}

		thead.remove()
		return true
	}

	const firstRow = tbody?.querySelector('tr') ?? table.querySelector('tr')
	if (!firstRow) {
		return false
	}

	const nextHead = document.createElement('thead')
	const headerRow = document.createElement('tr')
	for (const td of Array.from(firstRow.children)) {
		const th = document.createElement('th')
		while (td.firstChild) {
			th.appendChild(td.firstChild)
		}

		if (!th.firstChild) {
			th.appendChild(document.createElement('br'))
		}

		headerRow.appendChild(th)
	}

	nextHead.appendChild(headerRow)
	firstRow.remove()
	table.insertBefore(nextHead, table.firstChild)
	return true
}

/** Removes the active `<table>` from the editor. */
export function tableDelete(root: HTMLElement, savedRange?: Range | null): boolean {
	const cell = _getActiveTableCell(root, savedRange)
	if (!cell) {
		return false
	}

	const table = findAncestorTag(cell, root, 'TABLE')
	if (!table) {
		return false
	}

	const next = table.nextElementSibling as HTMLElement | null
	table.remove()
	const target = next ?? _ensureBlockParagraph(root)
	placeCaretIn(target, true)
	return true
}

/** Navigates to the next or previous table cell on `Tab` / `Shift+Tab`, appending a row at the end. */
export function navigateTableCell(root: HTMLElement, reverse: boolean): boolean {
	const cell = _getActiveTableCell(root)
	if (!cell) {
		return false
	}

	const table = findAncestorTag(cell, root, 'TABLE') as HTMLTableElement | null
	if (!table) {
		return false
	}

	const cells = Array.from(table.querySelectorAll('th, td')) as HTMLTableCellElement[]
	const idx = cells.indexOf(cell)
	if (idx === -1) {
		return false
	}

	const targetIdx = reverse ? idx - 1 : idx + 1
	if (targetIdx >= 0 && targetIdx < cells.length) {
		placeCaretIn(cells[targetIdx]!, false)
		return true
	}

	if (!reverse && targetIdx === cells.length) {
		return tableAddRow(root, 'below')
	}

	return false
}

function _readInlineStyleProp(rawStyle: string, propName: string): string {
	const target = propName.toLowerCase()
	for (const part of rawStyle.split(';')) {
		const idx = part.indexOf(':')
		if (idx === -1) {
			continue
		}

		if (part.slice(0, idx).trim().toLowerCase() === target) {
			return part.slice(idx + 1).trim()
		}
	}

	return ''
}

function _readContainerColumnTracks(container: HTMLElement): string[] {
	const rawStyle = container.getAttribute('style') ?? ''
	const rawGrid = container.style?.getPropertyValue?.('grid-template-columns')
		|| _readInlineStyleProp(rawStyle, 'grid-template-columns')
	const parsed = parseGridTemplateColumns(rawGrid)
	if (parsed.length > 0) {
		return parsed
	}

	const childCols = Array.from(container.children).filter(c => c.hasAttribute('data-br-column')).length
	const attrCols = Number.parseInt(container.getAttribute('data-br-columns') ?? '', 10)
	const count = Math.max(1, Math.min(64, Number.isFinite(attrCols) ? attrCols : (childCols || 2)))
	return Array.from({ length: count }, () => '1fr')
}

function _normalizeColumnTracksInput(
	input: number | (string | BrWysiwygColumnTrack)[] | BrWysiwygColumnsPayload | undefined
): string[] {
	if (typeof input === 'number') {
		const count = Math.max(1, Math.min(64, Math.floor(input || 2)))
		return Array.from({ length: count }, () => '1fr')
	}

	const list = Array.isArray(input)
		? input
		: (input && Array.isArray(input.tracks) ? input.tracks : null)
	if (!list || list.length === 0) {
		return ['1fr', '1fr']
	}

	const tracks: string[] = []
	for (const item of list.slice(0, 64)) {
		if (typeof item === 'string') {
			tracks.push(sanitizeColumnTrack(item) ?? '1fr')
		}
		else if (item && item.unit === 'px') {
			const px = Math.max(1, Math.min(4000, Math.round(item.value ?? 200)))
			tracks.push(`${px}px`)
		}
		else {
			tracks.push('1fr')
		}
	}

	return tracks.length > 0 ? tracks : ['1fr', '1fr']
}

function _applyGridTracksToContainer(container: HTMLElement, tracks: string[]): void {
	const existingStyle = container.getAttribute('style') ?? ''
	const template = tracks.join(' ')
	const parts: string[] = [
		'display: grid',
		`grid-template-columns: ${template}`,
	]
	const gap = sanitizeGridGap(
		container.style?.getPropertyValue?.('gap')
		|| _readInlineStyleProp(existingStyle, 'gap')
	)
	const ml = sanitizeMargin(
		container.style?.getPropertyValue?.('margin-left')
		|| _readInlineStyleProp(existingStyle, 'margin-left')
	)
	const mr = sanitizeMargin(
		container.style?.getPropertyValue?.('margin-right')
		|| _readInlineStyleProp(existingStyle, 'margin-right')
	)
	if (gap) {
		parts.push(`gap: ${gap}`)
	}

	if (ml) {
		parts.push(`margin-left: ${ml}`)
	}

	if (mr) {
		parts.push(`margin-right: ${mr}`)
	}

	container.setAttribute('data-br-columns', String(tracks.length))
	container.setAttribute('style', parts.join('; '))
	container.style?.setProperty?.('display', 'grid')
	container.style?.setProperty?.('grid-template-columns', template)
}

/** Inserts an inline CSS-grid multi-column layout block with any column count and `1fr`/`px` tracks. */
export function insertColumns(
	root: HTMLElement,
	countOrTracks: number | (string | BrWysiwygColumnTrack)[] | BrWysiwygColumnsPayload = 2,
	savedRange?: Range | null
): boolean {
	const tracks = _normalizeColumnTracksInput(countOrTracks)
	const range = _ensureRange(root, savedRange)

	const container = document.createElement('div')
	_applyGridTracksToContainer(container, tracks)

	let firstParagraph: HTMLElement | null = null
	for (let i = 0; i < tracks.length; i++) {
		const col = document.createElement('div')
		col.setAttribute('data-br-column', '')
		const p = document.createElement('p')
		p.textContent = `Column ${i + 1}`
		col.appendChild(p)
		container.appendChild(col)
		if (!firstParagraph) {
			firstParagraph = p
		}
	}

	_insertBlockNodeAfterActive(root, container, range)
	if (firstParagraph) {
		placeCaretIn(firstParagraph, false)
	}

	return true
}

function _getActiveColumnsContainer(
	root: HTMLElement,
	savedRange?: Range | null
): HTMLElement | null {
	const range = _ensureRange(root, savedRange)
	if (!range) {
		return null
	}

	return findAncestor(range.startContainer, root, el => el.hasAttribute('data-br-columns'))
}

/** Updates column tracks (`1fr` / `<N>px`) and column count on the active multi-column block. */
export function setColumnsTracks(
	root: HTMLElement,
	tracksInput: (string | BrWysiwygColumnTrack)[] | BrWysiwygColumnsPayload,
	savedRange?: Range | null
): boolean {
	const container = _getActiveColumnsContainer(root, savedRange)
	if (!container) {
		return false
	}

	const tracks = _normalizeColumnTracksInput(tracksInput)
	const cols = Array.from(container.children).filter(c => c.hasAttribute('data-br-column'))

	while (cols.length < tracks.length) {
		const col = document.createElement('div')
		col.setAttribute('data-br-column', '')
		const p = document.createElement('p')
		p.appendChild(document.createElement('br'))
		col.appendChild(p)
		container.appendChild(col)
		cols.push(col)
	}

	while (cols.length > tracks.length) {
		const extra = cols.pop()!
		const prev = cols[cols.length - 1]
		if (prev) {
			while (extra.firstChild) {
				prev.appendChild(extra.firstChild)
			}
		}

		extra.remove()
	}

	_applyGridTracksToContainer(container, tracks)
	return true
}

/** Sets the column count of the active multi-column block while preserving existing track units. */
export function setColumnsCount(
	root: HTMLElement,
	count: number,
	savedRange?: Range | null
): boolean {
	const container = _getActiveColumnsContainer(root, savedRange)
	if (!container) {
		return false
	}

	const clamped = Math.max(1, Math.min(64, Math.floor(count)))
	const current = _readContainerColumnTracks(container)
	const nextTracks = current.slice(0, clamped)
	while (nextTracks.length < clamped) {
		nextTracks.push('1fr')
	}

	return setColumnsTracks(root, nextTracks, savedRange)
}

/** Adds one column or removes one column (unwrapping below 1) on the active columns block. */
export function adjustColumnsCount(
	root: HTMLElement,
	delta: 1 | -1,
	savedRange?: Range | null
): boolean {
	const container = _getActiveColumnsContainer(root, savedRange)
	if (!container) {
		return false
	}

	const cur = _readContainerColumnTracks(container).length
	const next = cur + delta
	if (next < 1) {
		return unwrapColumns(root, savedRange)
	}

	return setColumnsCount(root, next, savedRange)
}

/** Unwraps the active columns container, flattening column contents back into normal blocks. */
export function unwrapColumns(root: HTMLElement, savedRange?: Range | null): boolean {
	const container = _getActiveColumnsContainer(root, savedRange)
	if (!container || !container.parentNode) {
		return false
	}

	let firstMoved: Node | null = null
	for (const col of Array.from(container.children)) {
		while (col.firstChild) {
			if (!firstMoved) {
				firstMoved = col.firstChild
			}

			container.parentNode.insertBefore(col.firstChild, container)
		}
	}

	container.remove()
	if (firstMoved) {
		placeCaretIn(firstMoved, true)
	}

	return true
}

/** Inserts sanitized HTML at the active selection inside `root`. */
export function insertSanitizedHtml(
	root: HTMLElement,
	rawHtml: string,
	savedRange?: Range | null
): boolean {
	const clean = sanitizeHtml(rawHtml)
	if (!clean) {
		return false
	}

	const range = _ensureRange(root, savedRange)
	const tpl = document.createElement('div')
	tpl.innerHTML = clean

	if (!range) {
		while (tpl.firstChild) {
			root.appendChild(tpl.firstChild)
		}

		return true
	}

	range.deleteContents()
	const frag = document.createDocumentFragment()
	let lastNode: Node | null = null
	while (tpl.firstChild) {
		lastNode = tpl.firstChild
		frag.appendChild(lastNode)
	}

	range.insertNode(frag)
	if (lastNode) {
		placeCaretIn(lastNode, false)
	}

	return true
}
