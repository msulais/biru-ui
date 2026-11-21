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
	public className = ""
	public attributes = new Map<string, string>()
	public disabled = false
	public required = false
	public checked = false
	public indeterminate = false
	public type = ""
	public style = new MockStyle()
	public children: (MockElement | MockTextNode)[] = []
	public removed = false
	public isConnected = false
	public parentNode: MockElement | null = null
	public animations: { finished: Promise<unknown> }[] = []
	public popoverOpen = false
	public lastPopoverSource: MockElement | undefined
	public open = false
	public returnValue = ""
	public showModalCalls = 0
	public offsetWidth = 0
	public offsetHeight = 0
	public rect = { left: 100, right: 300, top: 100, bottom: 300 }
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
		return this.children
			.map(child => child instanceof MockTextNode ? child.nodeValue : child.textContent)
			.join("")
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

	/** Nearest ancestor `<form>` element, or `null` if none. */
	public get form(): MockElement | null {
		let curr = this.parentNode
		while (curr) {
			if (curr.tagName === "FORM") {
				return curr
			}
			curr = curr.parentNode
		}
		return null
	}

	/** Topmost ancestor node in this element's tree. */
	public getRootNode(): MockElement {
		let curr: MockElement = this
		while (curr.parentNode) {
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

		let current: MockElement | null = this
		while (current && !stopped) {
			ev.currentTarget = current
			const listeners = current.eventListeners.get(ev.type)
			if (listeners) {
				for (const listener of [...listeners]) {
					listener(ev as unknown as Event)
				}
			}
			current = ev.bubbles === true ? current.parentNode : null
		}

		return !ev.defaultPrevented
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
		this.showModalCalls++
	}

	/** Simulates native `HTMLDialogElement.close()`. */
	public close(returnValue?: string): void {
		if (returnValue !== undefined) {
			this.returnValue = returnValue
		}
		if (this.open) {
			this.open = false
			this.dispatchEvent({ type: "close" })
		}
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

	/** Returns whether this element matches `selector` (supports `:popover-open`). */
	public matches(selector: string): boolean {
		if (selector === ":popover-open") {
			return this.popoverOpen
		}

		return false
	}

	/** Returns active mock animations on this element. */
	public getAnimations(): { finished: Promise<unknown> }[] {
		return [...this.animations]
	}

	/** Appends child nodes and propagates connection state. */
	public append(...nodes: (MockElement | MockTextNode)[]): void {
		for (const node of nodes) {
			if (node instanceof MockElement) {
				node.parentNode = this
				node.removed = false
				node.#setConnected(this.isConnected)
			}
			this.children.push(node)
		}
	}

	/** Replaces child nodes with `nodes`. */
	public replaceChildren(...nodes: (MockElement | MockTextNode)[]): void {
		for (const old of this.children) {
			if (old instanceof MockElement) {
				old.parentNode = null
				old.#setConnected(false)
			}
		}
		this.children = [...nodes]
		for (const node of nodes) {
			if (node instanceof MockElement) {
				node.parentNode = this
				node.#setConnected(this.isConnected)
			}
		}
	}

	/** Marks this element as removed and detaches it from its parent node. */
	public remove(): void {
		this.removed = true
		this.#setConnected(false)
		if (this.parentNode) {
			const idx = this.parentNode.children.indexOf(this)
			if (idx !== -1) {
				this.parentNode.children.splice(idx, 1)
			}
			this.parentNode = null
		}
	}

	#setConnected(connected: boolean): void {
		this.isConnected = connected
		for (const child of this.children) {
			if (child instanceof MockElement) {
				child.#setConnected(connected)
			}
		}
	}
}

/** Minimal `Text` node mock for node-based component tests. */
export class MockTextNode {
	public nodeValue: string
	public removed = false

	constructor(value: string) {
		this.nodeValue = value
	}

	/** Marks this text node as removed from the DOM. */
	public remove(): void {
		this.removed = true
	}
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

const mockBody = new MockElement("body")
mockBody.isConnected = true

const mockDocument = {
	..._createEventTarget(),
	body: mockBody,
	documentElement: Object.assign(new MockElement("html"), {
		clientWidth: 1024,
		clientHeight: 768,
	}),
	createElement: (tag: string) => new MockElement(tag),
	createElementNS: (_ns: string, tag: string) => new MockElement(tag),
	createTextNode: (text: string) => new MockTextNode(text),
}

const mockWindow = {
	..._createEventTarget(),
	innerWidth: 1024,
	innerHeight: 768,
}

globalThis.Element = MockElement as unknown as typeof Element
globalThis.document = mockDocument as unknown as Document
globalThis.window = mockWindow as unknown as Window & typeof globalThis
