/** Character-offset selection snapshot inside an editable root element. */
export type SelectionBookmark = {
	start: number
	end  : number
}

/** Single entry stored in the `EditorHistory` undo/redo stack. */
export type HistoryEntry = {
	html     : string
	selection?: SelectionBookmark
}

const DEFAULT_MAX_ENTRIES = 100
const DEFAULT_COALESCE_MS = 400

function _getTextNodes(root: Node): Text[] {
	const nodes: Text[] = []
	const visit = (node: Node) => {
		if (node.nodeType === 3) {
			nodes.push(node as Text)
			return
		}

		for (let child = node.firstChild; child; child = child.nextSibling) {
			visit(child)
		}
	}

	visit(root)
	return nodes
}

function _offsetOfPoint(root: Node, target: Node, offset: number): number {
	let total = 0
	let found = false

	const visit = (node: Node) => {
		if (found) {
			return
		}

		if (node === target) {
			if (node.nodeType === 3) {
				total += Math.min(offset, (node.nodeValue ?? '').length)
			}
			else {
				let i = 0
				for (let child = node.firstChild; child && i < offset; child = child.nextSibling) {
					visit(child)
					i++
				}
			}

			found = true
			return
		}

		if (node.nodeType === 3) {
			total += (node.nodeValue ?? '').length
			return
		}

		for (let child = node.firstChild; child; child = child.nextSibling) {
			visit(child)
			if (found) {
				return
			}
		}
	}

	visit(root)
	return total
}

function _pointAtOffset(root: Node, targetOffset: number): { node: Node, offset: number } {
	const textNodes = _getTextNodes(root)
	let remaining = Math.max(0, targetOffset)

	for (const tn of textNodes) {
		const len = (tn.nodeValue ?? '').length
		if (remaining <= len) {
			return { node: tn, offset: remaining }
		}

		remaining -= len
	}

	if (textNodes.length > 0) {
		const last = textNodes[textNodes.length - 1]!
		return { node: last, offset: (last.nodeValue ?? '').length }
	}

	return { node: root, offset: root.childNodes ? root.childNodes.length : 0 }
}

/** Captures the current `Selection` inside `root` as a character-offset bookmark. */
export function captureSelectionBookmark(root: HTMLElement): SelectionBookmark | undefined {
	if (typeof window === 'undefined' || typeof window.getSelection !== 'function') {
		return undefined
	}

	const sel = window.getSelection()
	if (!sel || sel.rangeCount === 0) {
		return undefined
	}

	const range = sel.getRangeAt(0)
	if (
		typeof root.contains === 'function'
		&& (!root.contains(range.startContainer) || !root.contains(range.endContainer))
	) {
		return undefined
	}

	return {
		start: _offsetOfPoint(root, range.startContainer, range.startOffset),
		end  : _offsetOfPoint(root, range.endContainer, range.endOffset),
	}
}

/** Restores a previously captured `SelectionBookmark` inside `root`. */
export function restoreSelectionBookmark(
	root: HTMLElement,
	bookmark?: SelectionBookmark
): void {
	if (
		!bookmark
		|| typeof window === 'undefined'
		|| typeof window.getSelection !== 'function'
		|| typeof document.createRange !== 'function'
	) {
		return
	}

	const sel = window.getSelection()
	if (!sel) {
		return
	}

	const start = _pointAtOffset(root, bookmark.start)
	const end = _pointAtOffset(root, bookmark.end)

	try {
		const range = document.createRange()
		range.setStart(start.node, start.offset)
		range.setEnd(end.node, end.offset)
		sel.removeAllRanges()
		sel.addRange(range)
	}
	catch {
		// Ignore range errors if DOM changed concurrently
	}
}

/** Bounded undo/redo history stack with optional typing-burst coalescing. */
export class EditorHistory {
	#entries    : HistoryEntry[] = []
	#index      = -1
	#maxEntries : number
	#coalesceMs : number
	#lastPushAt = 0

	constructor(maxEntries = DEFAULT_MAX_ENTRIES, coalesceMs = DEFAULT_COALESCE_MS) {
		this.#maxEntries = Math.max(10, maxEntries)
		this.#coalesceMs = Math.max(0, coalesceMs)
	}

	/** Whether an earlier snapshot is available to undo. */
	public get canUndo(): boolean {
		return this.#index > 0
	}

	/** Whether a newer snapshot is available to redo. */
	public get canRedo(): boolean {
		return this.#index >= 0 && this.#index < this.#entries.length - 1
	}

	/** Current active history entry, if initialized. */
	public current(): HistoryEntry | undefined {
		return this.#index >= 0 ? this.#entries[this.#index] : undefined
	}

	/** Resets the stack to a single initial entry. */
	public reset(html: string, selection?: SelectionBookmark): void {
		this.#entries = [{ html, selection }]
		this.#index = 0
		this.#lastPushAt = 0
	}

	/** Records a new snapshot, coalescing rapid non-immediate typing edits. */
	public push(
		html: string,
		selection?: SelectionBookmark,
		options?: { immediate?: boolean }
	): boolean {
		const cur = this.current()
		if (cur && cur.html === html) {
			cur.selection = selection
			return false
		}

		const now = Date.now()
		const shouldCoalesce = !options?.immediate
			&& this.#index > 0
			&& this.#index === this.#entries.length - 1
			&& now - this.#lastPushAt < this.#coalesceMs

		if (shouldCoalesce) {
			this.#entries[this.#index] = { html, selection }
			this.#lastPushAt = now
			return true
		}

		if (this.#index < this.#entries.length - 1) {
			this.#entries.length = this.#index + 1
		}

		this.#entries.push({ html, selection })
		if (this.#entries.length > this.#maxEntries) {
			this.#entries.shift()
		}

		this.#index = this.#entries.length - 1
		this.#lastPushAt = options?.immediate ? 0 : now
		return true
	}

	/** Steps backward and returns the restored entry, or `undefined` if unavailable. */
	public undo(): HistoryEntry | undefined {
		if (!this.canUndo) {
			return undefined
		}

		this.#index--
		this.#lastPushAt = 0
		return this.#entries[this.#index]
	}

	/** Steps forward and returns the restored entry, or `undefined` if unavailable. */
	public redo(): HistoryEntry | undefined {
		if (!this.canRedo) {
			return undefined
		}

		this.#index++
		this.#lastPushAt = 0
		return this.#entries[this.#index]
	}
}
