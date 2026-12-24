/** Union of mock DOM child node types. */
export type MockNode = MockElement | MockTextNode | MockComment

/** Union of mock DOM parent container types. */
export type MockParent = MockElement | MockDocumentFragment

/** Minimal `CSSStyleDeclaration` mock for node-based component tests. */
export class MockStyle {
	#props = new Map<string, string>()

	/** Sets an inline style property value. */
	public setProperty(name: string, value: string): void {
		this.#props.set(name, value)
	}

	/** Removes an inline style property and returns its previous value. */
	public removeProperty(name: string): string {
		const prev = this.#props.get(name) ?? ""
		this.#props.delete(name)
		return prev
	}

	/** Returns the current value of an inline style property. */
	public getPropertyValue(name: string): string {
		return this.#props.get(name) ?? ""
	}
}

/** Minimal `Element` mock supporting attributes, classes, styles, events, and children. */
export class MockElement {
	public tagName: string
	public readonly nodeType = 1
	public className = ""
	public attributes = new Map<string, string>()
	public disabled = false
	public readOnly = false
	public required = false
	public checked = false
	public indeterminate = false
	public type = ""
	public scrollLeft = 0
	public scrollTop = 0
	public scrollWidth = 0
	public scrollHeight = 0
	public clientWidth = 0
	public clientHeight = 0
	public focusCalls = 0
	public blurCalls = 0
	public selectCalls = 0
	public valid = true
	public style = new MockStyle()
	public children: MockNode[] = []
	public removed = false
	public isConnected = false
	public parentNode: MockParent | null = null
	public animations: { finished: Promise<unknown> }[] = []
	public popoverOpen = false
	public focusVisible = false
	public lastPopoverSource: MockElement | undefined
	public open = false
	public isModal = false
	public returnValue = ""
	public showModalCalls = 0
	public offsetWidth = 0
	public offsetHeight = 0
	public rect = { left: 100, right: 300, top: 100, bottom: 300 }
	public paused = true
	public ended = false
	public muted = false
	public volume = 1
	public currentTime = 0
	public duration = Number.NaN
	public playbackRate = 1
	public readyState = 0
	public loop = false
	public autoplay = false
	public controls = false
	public playsInline = false
	public poster = ""
	public preload = ""
	public src = ""
	public complete = false
	public naturalWidth = 0
	public naturalHeight = 0
	public currentSrc = ""
	public crossOrigin: string | null = null
	public buffered = {
		length: 0,
		start: (_index: number) => 0,
		end: (_index: number) => 0,
	}
	public textTracks: { mode: string }[] = []
	public playCalls = 0
	public pauseCalls = 0
	public loadCalls = 0
	public playResult: Promise<void> | undefined
	public classList = {
		_classes: new Set<string>(),
		add: (...tokens: string[]): void => {
			for (const t of tokens) {
				if (t) {
					this.classList._classes.add(t)
				}
			}
			this.className = Array.from(this.classList._classes).join(" ")
		},
		remove: (...tokens: string[]): void => {
			for (const t of tokens) {
				this.classList._classes.delete(t)
			}
			this.className = Array.from(this.classList._classes).join(" ")
		},
		contains: (token: string): boolean => {
			return this.classList._classes.has(token)
		},
	}
	public eventListeners = new Map<string, Set<EventListener>>()

	constructor(tagName: string) {
		this.tagName = tagName.toUpperCase()
	}

	/** Concatenated text content of descendant nodes. */
	public get textContent(): string {
		return _readTextContent(this.children)
	}

	/** Replaces child nodes with a single text node, or clears children when empty. */
	public set textContent(value: string | null) {
		const str = value ?? ""
		if (str === "") {
			this.replaceChildren()
		}
		else {
			this.replaceChildren(new MockTextNode(str))
		}
	}

	/** Control `name` reflected by the `name` attribute. */
	public get name(): string {
		return this.attributes.get("name") ?? ""
	}

	/** Sets the `name` attribute. */
	public set name(value: string) {
		this.attributes.set("name", value)
	}

	/** Control `value` reflected by the `value` attribute (defaults to `'on'` for check/radio). */
	public get value(): string {
		const attr = this.attributes.get("value")
		if (attr !== undefined) {
			return attr
		}
		if (this.type === "checkbox" || this.type === "radio") {
			return "on"
		}
		return ""
	}

	/** Sets the `value` attribute. */
	public set value(val: string) {
		this.attributes.set("value", val)
	}

	/** Next sibling node within the parent's child list, or `null`. */
	public get nextSibling(): MockNode | null {
		return _nextSibling(this)
	}

	/** Nearest ancestor `<form>` element, or `null` if none. */
	public get form(): MockElement | null {
		let curr = this.parentNode
		while (curr) {
			if (curr instanceof MockElement && curr.tagName === "FORM") {
				return curr
			}

			curr = curr instanceof MockElement ? curr.parentNode : null
		}
		return null
	}

	/** Topmost ancestor node in this element's tree. */
	public getRootNode(): MockParent {
		let curr: MockParent = this
		while (curr instanceof MockElement && curr.parentNode) {
			curr = curr.parentNode
		}
		return curr
	}

	/** Sets an element attribute value. */
	public setAttribute(name: string, value: string): void {
		this.attributes.set(name, value)
	}

	/** Returns an element attribute value or `null` if unset. */
	public getAttribute(name: string): string | null {
		return this.attributes.get(name) ?? null
	}

	/** Removes an element attribute. */
	public removeAttribute(name: string): void {
		this.attributes.delete(name)
	}

	/** Registers an event listener for `type`. */
	public addEventListener(type: string, listener: EventListener, _options?: unknown): void {
		let listeners = this.eventListeners.get(type)
		if (!listeners) {
			listeners = new Set()
			this.eventListeners.set(type, listeners)
		}
		listeners.add(listener)
	}

	/** Unregisters an event listener for `type`. */
	public removeEventListener(type: string, listener: EventListener, _options?: unknown): void {
		this.eventListeners.get(type)?.delete(listener)
	}

	/** Dispatches a mock event object to listeners registered for `ev.type`. */
	public dispatchEvent(ev: Record<string, unknown> & { type: string }): boolean {
		if (ev.defaultPrevented === undefined) {
			ev.defaultPrevented = false
		}
		if (typeof ev.preventDefault !== "function") {
			ev.preventDefault = () => {
				ev.defaultPrevented = true
			}
		}
		if (ev.target === undefined) {
			ev.target = this
		}

		let stopped = false
		if (typeof ev.stopPropagation !== "function") {
			ev.stopPropagation = () => {
				stopped = true
			}
		}

		let current: MockParent | null = this
		while (current && !stopped) {
			ev.currentTarget = current
			const listeners = current.eventListeners.get(ev.type)
			if (listeners) {
				for (const listener of [...listeners]) {
					listener(ev as unknown as Event)
				}
			}
			current = ev.bubbles === true && current instanceof MockElement
				? current.parentNode
				: null
		}

		if (ev.bubbles === true && !stopped && this.isConnected) {
			ev.currentTarget = mockDocument
			const docListeners = mockDocument.eventListeners.get(ev.type)
			if (docListeners) {
				for (const listener of [...docListeners]) {
					listener(ev as unknown as Event)
				}
			}
		}

		return !ev.defaultPrevented
	}

	/** Simulates a native `click()` invocation dispatching a bubbling `click` event. */
	public click(): void {
		this.dispatchEvent({ type: "click", bubbles: true })
	}

	/** Simulates native `showPopover()`. */
	public showPopover(options?: { source?: MockElement }): void {
		if (!this.isConnected) {
			throw new Error("Disconnected popover")
		}
		if (!this.popoverOpen) {
			const source = options?.source ?? null
			this.dispatchEvent({
				type: "beforetoggle",
				oldState: "closed",
				newState: "open",
				source,
			})
			this.popoverOpen = true
			this.lastPopoverSource = options?.source
			this.dispatchEvent({
				type: "toggle",
				oldState: "closed",
				newState: "open",
				source,
			})
		}
	}

	/** Simulates native `hidePopover()`. */
	public hidePopover(): void {
		if (this.popoverOpen) {
			this.dispatchEvent({
				type: "beforetoggle",
				oldState: "open",
				newState: "closed",
				source: null,
			})
			this.popoverOpen = false
			this.dispatchEvent({
				type: "toggle",
				oldState: "open",
				newState: "closed",
				source: null,
			})
		}
	}

	/** Simulates native `togglePopover()`. */
	public togglePopover(
		options?: boolean | { force?: boolean; source?: MockElement }
	): boolean {
		const force = typeof options === "boolean" ? options : options?.force
		const showOpts = typeof options === "object" ? options : undefined
		if (force === true || (force === undefined && !this.popoverOpen)) {
			this.showPopover(showOpts)
		}
		else {
			this.hidePopover()
		}
		return this.popoverOpen
	}

	/** Simulates native `HTMLDialogElement.showModal()`. */
	public showModal(): void {
		if (!this.isConnected) {
			throw new Error("Disconnected dialog")
		}
		this.open = true
		this.isModal = true
		this.showModalCalls++
	}

	/** Simulates native `HTMLDialogElement.close()`. */
	public close(returnValue?: string): void {
		if (returnValue !== undefined) {
			this.returnValue = returnValue
		}
		if (this.open) {
			this.open = false
			this.isModal = false
			this.dispatchEvent({ type: "close" })
		}
	}

	/** Simulates native `HTMLMediaElement.play()`. */
	public play(): Promise<void> {
		this.playCalls++
		if (this.playResult) {
			return this.playResult
		}

		this.paused = false
		this.ended = false
		this.dispatchEvent({ type: "play" })
		this.dispatchEvent({ type: "playing" })
		return Promise.resolve()
	}

	/** Simulates native `HTMLMediaElement.pause()`. */
	public pause(): void {
		this.pauseCalls++
		if (!this.paused) {
			this.paused = true
			this.dispatchEvent({ type: "pause" })
		}
	}

	/** Simulates native `HTMLMediaElement.load()`. */
	public load(): void {
		this.loadCalls++
	}

	/** Simulates native `Element.requestFullscreen()`. */
	public requestFullscreen(): Promise<void> {
		mockDocument.fullscreenElement = this
		mockDocument.dispatchEvent({ type: "fullscreenchange" })
		return Promise.resolve()
	}

	/** Simulates native `HTMLVideoElement.requestPictureInPicture()`. */
	public requestPictureInPicture(): Promise<Record<string, unknown>> {
		mockDocument.pictureInPictureElement = this
		this.dispatchEvent({ type: "enterpictureinpicture" })
		return Promise.resolve({})
	}

	/** Records a mock `focus()` invocation. */
	public focus(_options?: unknown): void {
		this.focusCalls++
	}

	/** Records a mock `blur()` invocation. */
	public blur(): void {
		this.blurCalls++
	}

	/** Records a mock `select()` invocation. */
	public select(): void {
		this.selectCalls++
	}

	/** Returns mock constraint validity state. */
	public checkValidity(): boolean {
		return this.valid
	}

	/** Returns mock constraint validity state for reportValidity(). */
	public reportValidity(): boolean {
		return this.valid
	}

	/** Returns the mock bounding client rect. */
	public getBoundingClientRect() {
		return {
			...this.rect,
			x: this.rect.left,
			y: this.rect.top,
			width: this.rect.right - this.rect.left,
			height: this.rect.bottom - this.rect.top,
		}
	}

	/** Returns whether `node` is this element or one of its descendants. */
	public contains(node: unknown): boolean {
		if (node === this) {
			return true
		}

		for (const child of this.children) {
			if (child === node) {
				return true
			}

			if (child instanceof MockElement && child.contains(node)) {
				return true
			}
		}

		return false
	}

	/** Returns whether this element matches `selector` (supports `:modal`, `:popover-open`, `:fullscreen`, and `:focus-visible`). */
	public matches(selector: string): boolean {
		if (selector === ":modal") {
			return this.open && this.isModal
		}

		if (selector === ":popover-open") {
			return this.popoverOpen
		}

		if (selector === ":fullscreen") {
			return (document as unknown as { fullscreenElement?: unknown }).fullscreenElement === this
		}

		if (selector === ":focus-visible") {
			return this.focusVisible
		}

		return false
	}

	/** Returns active mock animations on this element. */
	public getAnimations(): { finished: Promise<unknown> }[] {
		return [...this.animations]
	}

	/** First child node within this element's child list, or `null`. */
	public get firstChild(): MockNode | null {
		return this.children[0] ?? null
	}

	/** Last child node within this element's child list, or `null`. */
	public get lastChild(): MockNode | null {
		return this.children[this.children.length - 1] ?? null
	}

	/** Live child node list alias matching standard `Node.childNodes`. */
	public get childNodes(): MockNode[] {
		return this.children
	}

	/** Parent element when parent is a `MockElement`, otherwise `null`. */
	public get parentElement(): MockElement | null {
		return this.parentNode instanceof MockElement ? this.parentNode : null
	}

	/** First child element, or `null`. */
	public get firstElementChild(): MockElement | null {
		for (const child of this.children) {
			if (child instanceof MockElement) {
				return child
			}
		}

		return null
	}

	/** Last child element, or `null`. */
	public get lastElementChild(): MockElement | null {
		for (let i = this.children.length - 1; i >= 0; i--) {
			const child = this.children[i]
			if (child instanceof MockElement) {
				return child
			}
		}

		return null
	}

	/** Next sibling element, or `null`. */
	public get nextElementSibling(): MockElement | null {
		let cur = _nextSibling(this)
		while (cur) {
			if (cur instanceof MockElement) {
				return cur
			}

			cur = _nextSibling(cur)
		}

		return null
	}

	/** Previous sibling element, or `null`. */
	public get previousElementSibling(): MockElement | null {
		if (!this.parentNode) {
			return null
		}

		const siblings = this.parentNode.children
		for (let i = siblings.indexOf(this) - 1; i >= 0; i--) {
			const sib = siblings[i]
			if (sib instanceof MockElement) {
				return sib
			}
		}

		return null
	}

	/** Returns whether an attribute named `name` is present on this element. */
	public hasAttribute(name: string): boolean {
		return this.attributes.has(name)
	}

	/** Serializes descendant nodes to an HTML string. */
	public get innerHTML(): string {
		return _serializeMockChildren(this.children)
	}

	/** Parses a basic HTML fragment into child `MockElement` and `MockTextNode` nodes. */
	public set innerHTML(html: string) {
		this.replaceChildren(..._parseMockHtml(html ?? ""))
	}

	/** Replaces `oldChild` with `newChild` inside this element. */
	public replaceChild<T extends MockNode>(newChild: T, oldChild: MockNode): MockNode {
		this.insertBefore(newChild, oldChild)
		this.removeChild(oldChild)
		return oldChild
	}

	/** Returns descendant elements matching a simple tag/attribute selector list. */
	public querySelectorAll(selector: string): MockElement[] {
		const parts = selector.split(",").map(s => s.trim()).filter(Boolean)
		const results: MockElement[] = []
		const visit = (node: MockElement) => {
			for (const child of node.children) {
				if (child instanceof MockElement) {
					if (parts.some(p => _matchesSimpleSelector(child, p))) {
						results.push(child)
					}

					visit(child)
				}
			}
		}

		visit(this)
		return results
	}

	/** Returns the first descendant element matching `selector`, or `null`. */
	public querySelector(selector: string): MockElement | null {
		return this.querySelectorAll(selector)[0] ?? null
	}

	/** Appends child nodes and propagates connection state. */
	public append(...nodes: (MockNode | MockDocumentFragment)[]): void {
		_appendToParent(this, this.isConnected, nodes)
	}

	/** Appends a single child node and returns it. */
	public appendChild<T extends MockNode | MockDocumentFragment>(node: T): T {
		return this.insertBefore(node, null)
	}

	/** Replaces child nodes with `nodes`. */
	public replaceChildren(...nodes: (MockNode | MockDocumentFragment)[]): void {
		_replaceChildrenInParent(this, this.isConnected, nodes)
	}

	/** Inserts `node` before `referenceNode` (or appends when `referenceNode` is `null`). */
	public insertBefore<T extends MockNode | MockDocumentFragment>(
		node: T,
		referenceNode: MockNode | null
	): T {
		return _insertBeforeInParent(this, this.isConnected, node, referenceNode)
	}

	/** Detaches `child` from this element's children. */
	public removeChild(child: MockNode): MockNode {
		return _removeChildFromParent(this, child)
	}

	/** Marks this element as removed and detaches it from its parent node. */
	public remove(): void {
		this.removed = true
		_setConnected(this, false)
		_detachNode(this)
	}
}

/** Minimal `Text` node mock for node-based component tests. */
export class MockTextNode {
	public readonly nodeType = 3
	public nodeValue: string
	public removed = false
	public isConnected = false
	public parentNode: MockParent | null = null

	constructor(value: string) {
		this.nodeValue = value
	}

	/** Next sibling node within the parent's child list, or `null`. */
	public get nextSibling(): MockNode | null {
		return _nextSibling(this)
	}

	/** Marks this text node as removed and detaches it from its parent node. */
	public remove(): void {
		this.removed = true
		this.isConnected = false
		_detachNode(this)
	}
}

/** Minimal `Comment` node mock for node-based component tests. */
export class MockComment {
	public readonly nodeType = 8
	public data: string
	public removed = false
	public isConnected = false
	public parentNode: MockParent | null = null

	constructor(data = "") {
		this.data = data
	}

	/** Comment text reflected via `nodeValue`. */
	public get nodeValue(): string {
		return this.data
	}

	/** Updates the comment text via `nodeValue`. */
	public set nodeValue(value: string | null) {
		this.data = value ?? ""
	}

	/** Next sibling node within the parent's child list, or `null`. */
	public get nextSibling(): MockNode | null {
		return _nextSibling(this)
	}

	/** Marks this comment node as removed and detaches it from its parent node. */
	public remove(): void {
		this.removed = true
		this.isConnected = false
		_detachNode(this)
	}
}

/** Minimal `DocumentFragment` mock for node-based component tests. */
export class MockDocumentFragment {
	public children: MockNode[] = []
	public eventListeners: Map<string, Set<EventListener>>
	public addEventListener: (
		type: string,
		listener: EventListener,
		options?: unknown
	) => void
	public removeEventListener: (
		type: string,
		listener: EventListener,
		options?: unknown
	) => void
	public dispatchEvent: (ev: Record<string, unknown> & { type: string }) => boolean

	constructor() {
		const target = _createEventTarget()
		this.eventListeners = target.eventListeners
		this.addEventListener = target.addEventListener
		this.removeEventListener = target.removeEventListener
		this.dispatchEvent = target.dispatchEvent
	}

	/** Concatenated text content of descendant nodes. */
	public get textContent(): string {
		return _readTextContent(this.children)
	}

	/** Appends child nodes into this fragment. */
	public append(...nodes: (MockNode | MockDocumentFragment)[]): void {
		_appendToParent(this, false, nodes)
	}

	/** Replaces child nodes in this fragment with `nodes`. */
	public replaceChildren(...nodes: (MockNode | MockDocumentFragment)[]): void {
		_replaceChildrenInParent(this, false, nodes)
	}

	/** Inserts `node` before `referenceNode` inside this fragment. */
	public insertBefore<T extends MockNode | MockDocumentFragment>(
		node: T,
		referenceNode: MockNode | null
	): T {
		return _insertBeforeInParent(this, false, node, referenceNode)
	}

	/** Detaches `child` from this fragment's children. */
	public removeChild(child: MockNode): MockNode {
		return _removeChildFromParent(this, child)
	}
}

function _readTextContent(children: MockNode[]): string {
	return children
		.map(child => {
			if (child instanceof MockTextNode) {
				return child.nodeValue
			}
			else if (child instanceof MockElement) {
				return child.textContent
			}

			return ""
		})
		.join("")
}

function _nextSibling(node: MockNode): MockNode | null {
	if (!node.parentNode) {
		return null
	}

	const siblings = node.parentNode.children
	const idx = siblings.indexOf(node)
	if (idx === -1 || idx + 1 >= siblings.length) {
		return null
	}

	return siblings[idx + 1] ?? null
}

function _detachNode(node: MockNode): void {
	if (node.parentNode) {
		const idx = node.parentNode.children.indexOf(node)
		if (idx !== -1) {
			node.parentNode.children.splice(idx, 1)
		}

		node.parentNode = null
	}
}

function _setConnected(node: MockNode, connected: boolean): void {
	node.isConnected = connected
	if (node instanceof MockElement) {
		for (const child of node.children) {
			_setConnected(child, connected)
		}
	}
}

const _MOCK_VOID_TAGS = new Set(["BR", "HR", "IMG", "INPUT", "META", "LINK"])

function _matchesSimpleSelector(el: MockElement, sel: string): boolean {
	if (sel === "*") {
		return true
	}

	const match = /^([a-z0-9-]*)?(?:\[([a-z0-9:_-]+)(?:=["']?([^"'\]]*)["']?)?\])?$/i.exec(sel)
	if (!match) {
		return false
	}

	const [, tag, attr, val] = match
	if (tag && el.tagName !== tag.toUpperCase()) {
		return false
	}

	if (attr) {
		if (!el.attributes.has(attr)) {
			return false
		}

		if (val !== undefined && el.attributes.get(attr) !== val) {
			return false
		}
	}

	return Boolean(tag || attr)
}

function _serializeMockChildren(nodes: MockNode[]): string {
	let out = ""
	for (const node of nodes) {
		if (node instanceof MockTextNode) {
			out += node.nodeValue
				.replace(/&/g, "&amp;")
				.replace(/</g, "&lt;")
				.replace(/>/g, "&gt;")
		}
		else if (node instanceof MockElement) {
			const tag = node.tagName.toLowerCase()
			let attrs = ""
			for (const [k, v] of node.attributes.entries()) {
				attrs += v === "" && k === "data-br-column"
					? ` ${k}`
					: ` ${k}="${v.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`
			}

			if (_MOCK_VOID_TAGS.has(node.tagName)) {
				out += `<${tag}${attrs}>`
			}
			else {
				out += `<${tag}${attrs}>${_serializeMockChildren(node.children)}</${tag}>`
			}
		}
	}

	return out
}

function _parseMockHtml(html: string): MockNode[] {
	const root = new MockElement("div")
	const stack: MockElement[] = [root]
	let pos = 0

	while (pos < html.length) {
		const lt = html.indexOf("<", pos)
		if (lt === -1) {
			const txt = html.slice(pos)
			if (txt) {
				stack[stack.length - 1]!.appendChild(new MockTextNode(txt))
			}

			break
		}

		if (lt > pos) {
			stack[stack.length - 1]!.appendChild(new MockTextNode(html.slice(pos, lt)))
		}

		const gt = html.indexOf(">", lt + 1)
		if (gt === -1) {
			break
		}

		const token = html.slice(lt + 1, gt).trim()
		pos = gt + 1
		if (!token || token.startsWith("!")) {
			continue
		}

		if (token.startsWith("/")) {
			const closeTag = token.slice(1).trim().toUpperCase()
			for (let i = stack.length - 1; i >= 1; i--) {
				if (stack[i]!.tagName === closeTag) {
					stack.length = i
					break
				}
			}

			continue
		}

		const selfClosing = token.endsWith("/")
		const body = selfClosing ? token.slice(0, -1).trim() : token
		const sp = body.search(/[\s/]/)
		const tag = (sp === -1 ? body : body.slice(0, sp)).toLowerCase()
		const attrRaw = sp === -1 ? "" : body.slice(sp + 1)
		const el = new MockElement(tag)
		const attrRe = /([a-z0-9:_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gi
		let m: RegExpExecArray | null
		while ((m = attrRe.exec(attrRaw)) !== null) {
			const val = (m[2] ?? m[3] ?? m[4] ?? "")
				.replace(/&quot;/g, '"')
				.replace(/&lt;/g, "<")
				.replace(/&gt;/g, ">")
				.replace(/&amp;/g, "&")
			el.setAttribute(m[1]!, val)
		}

		stack[stack.length - 1]!.appendChild(el)
		if (!selfClosing && !_MOCK_VOID_TAGS.has(el.tagName)) {
			stack.push(el)
		}
	}

	return [...root.children]
}

function _expandNodes(nodes: (MockNode | MockDocumentFragment)[]): MockNode[] {
	const result: MockNode[] = []
	for (const node of nodes) {
		if (node instanceof MockDocumentFragment) {
			const moved = [...node.children]
			node.children.length = 0
			for (const child of moved) {
				child.parentNode = null
				_setConnected(child, false)
				result.push(child)
			}
		}
		else {
			result.push(node)
		}
	}

	return result
}

function _appendToParent(
	parent: MockParent,
	connected: boolean,
	nodes: (MockNode | MockDocumentFragment)[]
): void {
	for (const node of _expandNodes(nodes)) {
		_detachNode(node)
		node.parentNode = parent
		node.removed = false
		_setConnected(node, connected)
		parent.children.push(node)
	}
}

function _replaceChildrenInParent(
	parent: MockParent,
	connected: boolean,
	nodes: (MockNode | MockDocumentFragment)[]
): void {
	const expanded = _expandNodes(nodes)
	for (const old of parent.children) {
		old.parentNode = null
		_setConnected(old, false)
	}

	for (const node of expanded) {
		_detachNode(node)
		node.parentNode = parent
		node.removed = false
		_setConnected(node, connected)
	}

	parent.children = expanded
}

function _insertBeforeInParent<T extends MockNode | MockDocumentFragment>(
	parent: MockParent,
	connected: boolean,
	node: T,
	referenceNode: MockNode | null
): T {
	if (node instanceof MockDocumentFragment) {
		for (const child of _expandNodes([node])) {
			_insertBeforeInParent(parent, connected, child, referenceNode)
		}

		return node
	}

	if (node === referenceNode) {
		return node
	}

	if (referenceNode !== null && referenceNode.parentNode !== parent) {
		throw new Error("Reference node is not a child of this parent.")
	}

	_detachNode(node)
	const idx = referenceNode === null
		? parent.children.length
		: parent.children.indexOf(referenceNode)
	parent.children.splice(idx, 0, node)
	node.parentNode = parent
	node.removed = false
	_setConnected(node, connected)
	return node
}

function _removeChildFromParent(parent: MockParent, child: MockNode): MockNode {
	const idx = parent.children.indexOf(child)
	if (idx === -1) {
		throw new Error("Node to remove is not a child of this parent.")
	}

	parent.children.splice(idx, 1)
	child.parentNode = null
	_setConnected(child, false)
	return child
}

function _createEventTarget() {
	const eventListeners = new Map<string, Set<EventListener>>()
	return {
		eventListeners,
		addEventListener(type: string, listener: EventListener, _options?: unknown): void {
			let listeners = eventListeners.get(type)
			if (!listeners) {
				listeners = new Set()
				eventListeners.set(type, listeners)
			}
			listeners.add(listener)
		},
		removeEventListener(type: string, listener: EventListener, _options?: unknown): void {
			eventListeners.get(type)?.delete(listener)
		},
		dispatchEvent(ev: Record<string, unknown> & { type: string }): boolean {
			if (ev.defaultPrevented === undefined) {
				ev.defaultPrevented = false
			}
			if (typeof ev.preventDefault !== "function") {
				ev.preventDefault = () => {
					ev.defaultPrevented = true
				}
			}
			const listeners = eventListeners.get(ev.type)
			if (listeners) {
				for (const listener of [...listeners]) {
					listener(ev as unknown as Event)
				}
			}
			return !ev.defaultPrevented
		},
	}
}

const mockHead = new MockElement("head")
mockHead.isConnected = true

const mockBody = new MockElement("body")
mockBody.isConnected = true

const mockDocument = {
	..._createEventTarget(),
	head: mockHead,
	body: mockBody,
	documentElement: Object.assign(new MockElement("html"), {
		clientWidth: 1024,
		clientHeight: 768,
	}),
	fullscreenElement: null as MockElement | null,
	fullscreenEnabled: true,
	pictureInPictureElement: null as MockElement | null,
	pictureInPictureEnabled: true,
	exitFullscreen: (): Promise<void> => {
		mockDocument.fullscreenElement = null
		mockDocument.dispatchEvent({ type: "fullscreenchange" })
		return Promise.resolve()
	},
	exitPictureInPicture: (): Promise<void> => {
		const prev = mockDocument.pictureInPictureElement
		mockDocument.pictureInPictureElement = null
		prev?.dispatchEvent({ type: "leavepictureinpicture" })
		return Promise.resolve()
	},
	createElement: (tag: string) => new MockElement(tag),
	createElementNS: (_ns: string, tag: string) => new MockElement(tag),
	createTextNode: (text: string) => new MockTextNode(text),
	createComment: (data = "") => new MockComment(data),
	createDocumentFragment: () => new MockDocumentFragment(),
}

const mockWindow = {
	..._createEventTarget(),
	innerWidth: 1024,
	innerHeight: 768,
}

globalThis.Element = MockElement as unknown as typeof Element
globalThis.Comment = MockComment as unknown as typeof Comment
globalThis.DocumentFragment = MockDocumentFragment as unknown as typeof DocumentFragment
globalThis.document = mockDocument as unknown as Document
globalThis.window = mockWindow as unknown as Window & typeof globalThis
