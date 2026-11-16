import { beforeEach, describe, expect, it } from "vitest"
import type { BrButtonSize as TBrButtonSize, BrButtonVariant as TBrButtonVariant } from "../components/button"

class MockCSSStyleSheet {
	public cssText = ""
	public replaceSync(content: string): void {
		this.cssText = content
	}
}

class MockElement {
	public tagName: string
	public className = ""
	public dataset: Record<string, string> = {}
	public style: Record<string, string> = {}
	public children: (MockElement | MockTextNode)[] = []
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

	public addEventListener(type: string, listener: EventListener): void {
		let listeners = this.eventListeners.get(type)
		if (!listeners) {
			listeners = new Set()
			this.eventListeners.set(type, listeners)
		}
		listeners.add(listener)
	}

	public removeEventListener(type: string, listener: EventListener): void {
		this.eventListeners.get(type)?.delete(listener)
	}

	public replaceChildren(...nodes: (MockElement | MockTextNode)[]): void {
		this.children = [...nodes]
	}

	public remove(): void {
		this.children = []
	}
}

class MockTextNode {
	public nodeValue: string

	constructor(value: string) {
		this.nodeValue = value
	}

	public remove(): void {
		this.nodeValue = ""
	}
}

const mockDocument = {
	adoptedStyleSheets: [] as MockCSSStyleSheet[],
	createElement: (tag: string) => new MockElement(tag),
	createTextNode: (text: string) => new MockTextNode(text),
}

// Polyfill minimal browser APIs for Vitest Node runner
// @ts-expect-error Mock minimal DOM
globalThis.CSSStyleSheet = MockCSSStyleSheet
// @ts-expect-error Mock minimal DOM
globalThis.document = mockDocument

// Import after polyfill
const { BrButton, BrButtonSize, BrButtonVariant } = await import("../components/button")
const { BrIcon } = await import("../components/component")
const { State } = await import("../utils/state")

describe("BrButton", () => {
	beforeEach(() => {
		mockDocument.adoptedStyleSheets = []
	})

	it("exports BrButtonVariant and BrButtonSize correctly", () => {
		expect(BrButtonVariant.Filled).toBe(1)
		expect(BrButtonVariant.Tonal).toBe(2)
		expect(BrButtonVariant.Colored).toBe(3)
		expect(BrButtonVariant.Transparent).toBe(4)
		expect(BrButtonVariant.Outlined).toBe(5)

		expect(BrButtonSize.Small).toBe(1)
		expect(BrButtonSize.Medium).toBe(2)
		expect(BrButtonSize.Large).toBe(3)

		expect(BrButton.Variant).toBe(BrButtonVariant)
		expect(BrButton.Size).toBe(BrButtonSize)
	})

	it("instantiates button element with default medium size and filled variant", () => {
		const btn = new BrButton("Click me")
		const el = btn.element() as unknown as MockElement

		expect(el.tagName).toBe("BUTTON")
		expect(el.classList.contains("br-btn")).toBe(true)
		expect(el.classList.contains("br-btn--filled")).toBe(true)
		expect(el.classList.contains("br-btn--medium")).toBe(true)
		expect(el.dataset.variant).toBe("filled")
		expect(el.dataset.size).toBe("medium")
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Click me")
	})

	it("updates reactively when State label changes", () => {
		const label = new State("Initial")
		const btn = new BrButton(label)
		const el = btn.element() as unknown as MockElement

		expect((el.children[0] as MockTextNode).nodeValue).toBe("Initial")
		label.set("Updated")
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Updated")
	})

	it("handles custom variant and size options", () => {
		const btn = new BrButton("Action", {
			variant: BrButton.Variant.Colored,
			size: BrButton.Size.Large,
		})
		const el = btn.element() as unknown as MockElement

		expect(el.classList.contains("br-btn--colored")).toBe(true)
		expect(el.classList.contains("br-btn--large")).toBe(true)
		expect(el.dataset.variant).toBe("colored")
		expect(el.dataset.size).toBe("large")
	})

	it("reactively updates variant and size via State", () => {
		const variant = new State<TBrButtonVariant>(BrButton.Variant.Tonal)
		const size = new State<TBrButtonSize>(BrButton.Size.Small)
		const btn = new BrButton("Reactive", { variant, size })
		const el = btn.element() as unknown as MockElement

		expect(el.classList.contains("br-btn--tonal")).toBe(true)
		expect(el.classList.contains("br-btn--small")).toBe(true)
		expect(el.dataset.variant).toBe("tonal")
		expect(el.dataset.size).toBe("small")

		variant.set(BrButton.Variant.Outlined)
		size.set(BrButton.Size.Large)

		expect(el.classList.contains("br-btn--outlined")).toBe(true)
		expect(el.classList.contains("br-btn--tonal")).toBe(false)
		expect(el.classList.contains("br-btn--large")).toBe(true)
		expect(el.classList.contains("br-btn--small")).toBe(false)
		expect(el.dataset.variant).toBe("outlined")
		expect(el.dataset.size).toBe("large")
	})

	it("cleans up subscriptions on remove()", () => {
		const label = new State("Active")
		const btn = new BrButton(label)
		const el = btn.element() as unknown as MockElement
		const textNode = el.children[0] as MockTextNode

		expect(textNode.nodeValue).toBe("Active")
		btn.remove()
		label.set("Changed After Remove")
		expect(textNode.nodeValue).toBe("")
	})

	it("supports multiple simultaneous variants", () => {
		const btn = new BrButton("Multi", {
			variant: [BrButton.Variant.Outlined, BrButton.Variant.Colored],
		})
		const el = btn.element() as unknown as MockElement

		expect(el.classList.contains("br-btn--outlined")).toBe(true)
		expect(el.classList.contains("br-btn--colored")).toBe(true)
		expect(el.dataset.variant).toBe("outlined colored")
	})

	it("supports leading and trailing icons", () => {
		const leading = new BrIcon("arrow-left")
		const trailing = new BrIcon("arrow-right")
		const btn = new BrButton("Navigate", {
			leadingIcon: leading,
			trailingIcon: trailing,
		})
		const el = btn.element() as unknown as MockElement

		expect(el.children.length).toBe(3)
		const leadEl = el.children[0] as MockElement
		const textEl = el.children[1] as MockTextNode
		const trailEl = el.children[2] as MockElement

		expect(leadEl.tagName).toBe("I")
		expect(leadEl.dataset.icon).toBe("arrow-left")
		expect(textEl.nodeValue).toBe("Navigate")
		expect(trailEl.tagName).toBe("I")
		expect(trailEl.dataset.icon).toBe("arrow-right")
	})

	it("binds and cleans up event listeners", () => {
		let clicked = 0
		const btn = new BrButton("Click", {
			onclick: () => {
				clicked++
			},
		})
		const el = btn.element() as unknown as MockElement
		const clickListeners = el.eventListeners.get("click")

		expect(clickListeners?.size).toBe(1)
		btn.remove()
		expect(clickListeners?.size).toBe(0)
	})

	it("adopts default stylesheet to document.adoptedStyleSheets", () => {
		const btn = new BrButton("Style test")
		btn.element()

		expect(mockDocument.adoptedStyleSheets.length).toBeGreaterThan(0)
		const sheet = mockDocument.adoptedStyleSheets[0]
		expect(sheet.cssText).toContain("button.br-btn")
		expect(sheet.cssText).toContain("var(--g-color-primary)")
		expect(sheet.cssText).toContain("--g-duration-transition")
	})
})
