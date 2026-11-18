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
	public type = ""
	public style = new MockStyle()
	public children: (MockElement | MockTextNode)[] = []
	public removed = false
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
	public addEventListener(type: string, listener: EventListener): void {
		let listeners = this.eventListeners.get(type)
		if (!listeners) {
			listeners = new Set()
			this.eventListeners.set(type, listeners)
		}
		listeners.add(listener)
	}

	/** Unregisters an event listener for `type`. */
	public removeEventListener(type: string, listener: EventListener): void {
		this.eventListeners.get(type)?.delete(listener)
	}

	/** Replaces child nodes with `nodes`. */
	public replaceChildren(...nodes: (MockElement | MockTextNode)[]): void {
		this.children = [...nodes]
	}

	/** Marks this element as removed from the DOM. */
	public remove(): void {
		this.removed = true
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

const mockDocument = {
	createElement: (tag: string) => new MockElement(tag),
	createElementNS: (_ns: string, tag: string) => new MockElement(tag),
	createTextNode: (text: string) => new MockTextNode(text),
}

globalThis.Element = MockElement as unknown as typeof Element
globalThis.document = mockDocument as unknown as Document
