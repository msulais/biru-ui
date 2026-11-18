import { describe, expect, it } from "vitest"
import type { BrComponent as TBrComponent } from "../components/component"
import type { OptionalStateData, StateData } from "../utils/state"

class MockStyle {
	#props = new Map<string, string>()

	public setProperty(name: string, value: string): void {
		this.#props.set(name, value)
	}

	public removeProperty(name: string): string {
		const prev = this.#props.get(name) ?? ""
		this.#props.delete(name)
		return prev
	}

	public getPropertyValue(name: string): string {
		return this.#props.get(name) ?? ""
	}
}

class MockElement {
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

	public setAttribute(name: string, value: string): void {
		this.attributes.set(name, value)
	}

	public getAttribute(name: string): string | null {
		return this.attributes.get(name) ?? null
	}

	public removeAttribute(name: string): void {
		this.attributes.delete(name)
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
		this.removed = true
	}
}

class MockTextNode {
	public nodeValue: string
	public removed = false

	constructor(value: string) {
		this.nodeValue = value
	}

	public remove(): void {
		this.removed = true
	}
}

const mockDocument = {
	createElement: (tag: string) => new MockElement(tag),
	createElementNS: (_ns: string, tag: string) => new MockElement(tag),
	createTextNode: (text: string) => new MockTextNode(text),
}

// Polyfill minimal browser APIs for Vitest Node runner
// @ts-expect-error Mock minimal DOM
globalThis.Element = MockElement
// @ts-expect-error Mock minimal DOM
globalThis.document = mockDocument

// Import after polyfill
const { BrComponent } = await import("../components/component")
const { BrText } = await import("../components/text")
const { BrParagraph } = await import("../components/paragraph")
const { BrHeading } = await import("../components/heading")
const { BrIcon } = await import("../components/icon")
const { BrButton } = await import("../components/button")
const { Add, Check, Close } = await import("../enums/icons.enum")
const { State } = await import("../utils/state")
const { isValidEnumValue } = await import("../utils/enums")
const { Colors, Durations, FontFamilies, FontSizes, Shadows, Transitions } = await import("../enums/css-variables")

describe("BrComponent", () => {
	it("creates the element lazily, caches it, and runs onCreate/onRemove hooks", () => {
		let creations = 0
		const events: string[] = []
		const comp = new BrComponent(() => {
			creations++
			return document.createElement("div")
		}, {
			onCreate: () => events.push("arg:create"),
			onRemove: () => events.push("arg:remove"),
		})

		const unsubCreate = comp.onCreate(() => events.push("hook:create"))
		comp.onRemove(() => events.push("hook:remove"))
		unsubCreate()

		expect(creations).toBe(0)
		const el1 = comp.element()
		const el2 = comp.element()
		expect(creations).toBe(1)
		expect(el1).toBe(el2)
		expect(events).toEqual(["arg:create"])

		comp.remove()
		expect((el1 as unknown as MockElement).removed).toBe(true)
		expect(events).toEqual(["arg:create", "arg:remove", "hook:remove"])

		const el3 = comp.element()
		expect(creations).toBe(2)
		expect(el3).not.toBe(el1)
	})

	it("applies static and reactive inline styles and cleans up on remove()", () => {
		const color = new State<string | undefined>("red")
		const styleObj = new State<Record<string, OptionalStateData<string>> | undefined>({
			color,
			"font-size": "12px",
		})

		const comp = new BrComponent(() => document.createElement("div"), {
			style: styleObj,
		})
		const el = comp.element() as unknown as MockElement

		expect(el.style.getPropertyValue("color")).toBe("red")
		expect(el.style.getPropertyValue("font-size")).toBe("12px")

		color.set("blue")
		expect(el.style.getPropertyValue("color")).toBe("blue")

		color.set(undefined)
		expect(el.style.getPropertyValue("color")).toBe("")

		styleObj.set({ padding: "8px" })
		expect(el.style.getPropertyValue("font-size")).toBe("")
		expect(el.style.getPropertyValue("padding")).toBe("8px")

		// Old property State should be unsubscribed after outer style replacement
		color.set("green")
		expect(el.style.getPropertyValue("color")).toBe("")

		styleObj.set(undefined)
		expect(el.style.getPropertyValue("padding")).toBe("")

		styleObj.set({ margin: "4px" })
		expect(el.style.getPropertyValue("margin")).toBe("4px")

		comp.remove()
		expect(el.style.getPropertyValue("margin")).toBe("")

		styleObj.set({ margin: "10px" })
		expect(el.style.getPropertyValue("margin")).toBe("")
	})

	it("binds and cleans up events listeners", () => {
		let clicks = 0
		const comp = new BrComponent(() => document.createElement("button"), {
			events: {
				click: () => {
					clicks++
				},
			},
		})

		const el = comp.element() as unknown as MockElement
		const listeners = el.eventListeners.get("click")
		expect(listeners?.size).toBe(1)

		for (const listener of listeners ?? []) {
			listener({ type: "click" } as unknown as Event)
		}
		expect(clicks).toBe(1)

		comp.remove()
		expect(listeners?.size).toBe(0)
	})

	it("runs auto-tracked effect lazily, tracks reactive dependencies, and cleans up on remove()", () => {
		const enabled = new State(false)
		const label = new State("A")
		const fallback = new State("Off")
		let runs = 0
		let lastRef: Element | undefined

		const comp = new BrComponent(() => document.createElement("div"), {
			effect: (ref) => {
				runs++
				lastRef = ref
				ref.setAttribute("data-text", enabled.value ? label.value : fallback.value)
			},
		})

		expect(runs).toBe(0)

		const el = comp.element() as unknown as MockElement
		expect(runs).toBe(1)
		expect(lastRef).toBe(el as unknown as Element)
		expect(el.getAttribute("data-text")).toBe("Off")

		fallback.set("Idle")
		expect(runs).toBe(2)
		expect(el.getAttribute("data-text")).toBe("Idle")

		// Conditional branch: label is not tracked while enabled is false
		label.set("B")
		expect(runs).toBe(2)

		enabled.set(true)
		expect(runs).toBe(3)
		expect(el.getAttribute("data-text")).toBe("B")

		label.set("C")
		expect(runs).toBe(4)
		expect(el.getAttribute("data-text")).toBe("C")

		comp.remove()
		label.set("D")
		enabled.set(false)
		expect(runs).toBe(4)
		expect(el.getAttribute("data-text")).toBe("C")

		// Re-creating the element re-subscribes effect on the new DOM node
		const el2 = comp.element() as unknown as MockElement
		expect(el2).not.toBe(el)
		expect(runs).toBe(5)
		expect(lastRef).toBe(el2 as unknown as Element)
		expect(el2.getAttribute("data-text")).toBe("Idle")

		fallback.set("Ready")
		expect(runs).toBe(6)
		expect(el2.getAttribute("data-text")).toBe("Ready")
		expect(el.getAttribute("data-text")).toBe("C")
	})
})

describe("BrText", () => {
	it("renders static text", () => {
		const text = new BrText("Hello")
		const node = text.element() as unknown as MockTextNode

		expect(node.nodeValue).toBe("Hello")
	})

	it("updates reactively with State and unsubscribes on remove()", () => {
		const label = new State("Initial")
		const text = new BrText(label)
		const node = text.element() as unknown as MockTextNode

		expect(node.nodeValue).toBe("Initial")
		label.set("Updated")
		expect(node.nodeValue).toBe("Updated")

		text.remove()
		expect(node.removed).toBe(true)
		label.set("After remove")
		expect(node.nodeValue).toBe("Updated")
	})
})

describe("BrIcon", () => {
	it("exports Classes constants", () => {
		expect(BrIcon.Classes.Icon).toBe("br:icon")
	})

	it("renders 16x16 svg and path from icons.enum.ts or custom SVG path string", () => {
		const builtIn = new BrIcon(Add)
		const builtInEl = builtIn.element() as unknown as MockElement
		const builtInPath = builtInEl.children[0] as MockElement

		expect(builtInEl.tagName).toBe("SVG")
		expect(builtInEl.classList.contains("br:icon")).toBe(true)
		expect(builtInEl.getAttribute("viewBox")).toBe("0 0 16 16")
		expect(builtInEl.children.length).toBe(1)
		expect(builtInPath.tagName).toBe("PATH")
		expect(builtInPath.getAttribute("d")).toBe(Add)

		const customPath = "M2 2h12v12H2z"
		const custom = new BrIcon(customPath)
		const customEl = custom.element() as unknown as MockElement
		expect((customEl.children[0] as MockElement).getAttribute("d")).toBe(customPath)
	})

	it("updates path reactively with State and unsubscribes on remove()", () => {
		const pathState = new State<string>(Add)
		const icon = new BrIcon(pathState)
		const el = icon.element() as unknown as MockElement
		const pathEl = el.children[0] as MockElement

		expect(pathEl.getAttribute("d")).toBe(Add)

		pathState.set(Check)
		expect(pathEl.getAttribute("d")).toBe(Check)

		icon.remove()
		expect(el.removed).toBe(true)
		expect(pathEl.removed).toBe(true)

		pathState.set(Close)
		expect(pathEl.getAttribute("d")).toBe(Check)
	})
})

describe("BrButton", () => {
	it("exports Variant, Size, Type, Attributes, and Classes constants", () => {
		expect(BrButton.Attributes.Variant).toBe("br:variant")
		expect(BrButton.Attributes.Size).toBe("br:size")
		expect(BrButton.Classes.Button).toBe("br:button")

		expect(BrButton.Variant.Filled).toBe("filled")
		expect(BrButton.Variant.Tonal).toBe("tonal")
		expect(BrButton.Variant.Colored).toBe("colored")
		expect(BrButton.Variant.Transparent).toBe("transparent")
		expect(BrButton.Variant.Outlined).toBe("outlined")

		expect(BrButton.Size.Small).toBe("small")
		expect(BrButton.Size.Medium).toBe("medium")
		expect(BrButton.Size.Large).toBe("large")

		expect(BrButton.Type.Button).toBe("button")
		expect(BrButton.Type.Submit).toBe("submit")
		expect(BrButton.Type.Reset).toBe("reset")
	})

	it("renders button element with class br:button and child components", () => {
		const btn = new BrButton([new BrText("Click me")])
		const el = btn.element() as unknown as MockElement

		expect(el.tagName).toBe("BUTTON")
		expect(el.type).toBe("button")
		expect(el.classList.contains("br:button")).toBe(true)
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:size")).toBeNull()
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Click me")
	})

	it("applies static variant array, size, and type options", () => {
		const btn = new BrButton([new BrText("Multi")], {
			variant: [BrButton.Variant.Outlined, BrButton.Variant.Colored],
			size: BrButton.Size.Large,
			type: BrButton.Type.Submit,
		})
		const el = btn.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("outlined colored")
		expect(el.getAttribute("br:size")).toBe("large")
		expect(el.type).toBe("submit")
	})

	it("reactively updates type via State and cleans up on remove()", () => {
		type ButtonType = (typeof BrButton.Type)[keyof typeof BrButton.Type]
		const type = new State<ButtonType | undefined>(BrButton.Type.Submit)
		const btn = new BrButton([new BrText("Submit")], { type })
		const el = btn.element() as unknown as MockElement

		expect(el.type).toBe("submit")

		type.set(BrButton.Type.Reset)
		expect(el.type).toBe("reset")

		type.set(undefined)
		expect(el.type).toBe("button")

		btn.remove()
		type.set(BrButton.Type.Submit)
		expect(el.type).toBe("button")
	})

	it("reactively updates variant and size attributes via State", () => {
		const variant = new State<(typeof BrButton.Variant)[keyof typeof BrButton.Variant][]>([BrButton.Variant.Tonal])
		const size = new State<(typeof BrButton.Size)[keyof typeof BrButton.Size] | undefined>(BrButton.Size.Small)
		const btn = new BrButton([new BrText("Reactive")], { variant, size })
		const el = btn.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("tonal")
		expect(el.getAttribute("br:size")).toBe("small")

		variant.set([BrButton.Variant.Outlined, BrButton.Variant.Filled])
		size.set(BrButton.Size.Medium)
		expect(el.getAttribute("br:variant")).toBe("outlined filled")
		expect(el.getAttribute("br:size")).toBe("medium")

		variant.set([])
		size.set(undefined)
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:size")).toBeNull()
	})

	it("replaces and cleans up an individual reactive child State", () => {
		let firstRemoved = false
		const first = new BrText("First", {
			onRemove: () => {
				firstRemoved = true
			},
		})
		const second = new BrText("Second")
		const childState = new State<TBrComponent<any>>(first)
		const btn = new BrButton([childState])
		const el = btn.element() as unknown as MockElement

		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("First")

		childState.set(second)
		expect(firstRemoved).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Second")
	})

	it("subscribes to initial State children inside a State children array, replaces arrays cleanly, and clears on undefined", () => {
		let oldChildRemoved = false
		const oldLabel = new State("One")
		const oldChild = new BrText(oldLabel, {
			onRemove: () => {
				oldChildRemoved = true
			},
		})
		const dynamicSlot = new State<TBrComponent<any>>(oldChild)
		const childrenState = new State<StateData<TBrComponent<any>>[] | undefined>([dynamicSlot])

		const btn = new BrButton(childrenState)
		const el = btn.element() as unknown as MockElement

		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("One")

		// Verify initial child State inside the outer State array is subscribed
		const replacement = new BrText("Two")
		dynamicSlot.set(replacement)
		expect(oldChildRemoved).toBe(true)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Two")

		// Replace outer array; old dynamicSlot subscription must be cleared
		let replacementRemoved = false
		replacement.onRemove(() => {
			replacementRemoved = true
		})
		const finalChild = new BrText("Three")
		childrenState.set([finalChild])
		expect(replacementRemoved).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Three")

		// Old dynamicSlot updates must not overwrite current children
		dynamicSlot.set(new BrText("Stale"))
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Three")

		// Clearing to undefined removes children and empties DOM
		let finalRemoved = false
		finalChild.onRemove(() => {
			finalRemoved = true
		})
		childrenState.set(undefined)
		expect(finalRemoved).toBe(true)
		expect(el.children.length).toBe(0)
	})

	it("cleans up children and subscriptions on remove()", () => {
		const label = new State("Active")
		const variant = new State<(typeof BrButton.Variant)[keyof typeof BrButton.Variant][]>([BrButton.Variant.Filled])
		const child = new BrText(label)
		const btn = new BrButton([child], { variant })
		const el = btn.element() as unknown as MockElement
		const textNode = el.children[0] as MockTextNode

		expect(textNode.nodeValue).toBe("Active")
		btn.remove()

		expect(el.removed).toBe(true)
		expect(textNode.removed).toBe(true)

		label.set("After remove")
		expect(textNode.nodeValue).toBe("Active")

		variant.set([BrButton.Variant.Outlined])
		expect(el.getAttribute("br:variant")).toBe("filled")
	})
})

describe("BrParagraph", () => {
	it("exports Classes constants", () => {
		expect(BrParagraph.Classes.Paragraph).toBe("br:paragraph")
	})

	it("renders p element with class br:paragraph and child components", () => {
		const paragraph = new BrParagraph([new BrText("Hello world")])
		const el = paragraph.element() as unknown as MockElement

		expect(el.tagName).toBe("P")
		expect(el.classList.contains("br:paragraph")).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Hello world")
	})

	it("updates reactive children and cleans up on remove()", () => {
		const label = new State("Initial")
		let oldRemoved = false
		const slot = new State<TBrComponent<any>>(new BrText(label, {
			onRemove: () => {
				oldRemoved = true
			},
		}))
		const list = new State<StateData<TBrComponent<any>>[] | undefined>([slot])

		const paragraph = new BrParagraph(list)
		const el = paragraph.element() as unknown as MockElement

		expect((el.children[0] as MockTextNode).nodeValue).toBe("Initial")

		label.set("Edited")
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Edited")

		slot.set(new BrText("Replaced"))
		expect(oldRemoved).toBe(true)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Replaced")

		const extra = new BrText("Array item")
		list.set([extra])
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Array item")

		let extraRemoved = false
		extra.onRemove(() => {
			extraRemoved = true
		})

		paragraph.remove()
		expect(el.removed).toBe(true)
		expect(extraRemoved).toBe(true)

		list.set([new BrText("After remove")])
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Array item")
	})
})

describe("BrHeading", () => {
	it("exports Classes and Level constants", () => {
		expect(BrHeading.Classes.Heading).toBe("br:heading")
		expect(BrHeading.Level.H1).toBe(1)
		expect(BrHeading.Level.H2).toBe(2)
		expect(BrHeading.Level.H3).toBe(3)
		expect(BrHeading.Level.H4).toBe(4)
		expect(BrHeading.Level.H5).toBe(5)
		expect(BrHeading.Level.H6).toBe(6)
	})

	it("defaults to h1 with class br:heading when level is omitted", () => {
		const heading = new BrHeading([new BrText("Title")])
		const el = heading.element() as unknown as MockElement

		expect(el.tagName).toBe("H1")
		expect(el.classList.contains("br:heading")).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Title")
	})

	it("renders h1 through h6 for numeric levels and BrHeading.Level constants", () => {
		const numericLevels = [1, 2, 3, 4, 5, 6] as const
		for (const level of numericLevels) {
			const heading = new BrHeading([new BrText(`Heading ${level}`)], { level })
			const el = heading.element() as unknown as MockElement
			expect(el.tagName).toBe(`H${level}`)
			expect(el.classList.contains("br:heading")).toBe(true)
		}

		const enumLevels = [
			BrHeading.Level.H1,
			BrHeading.Level.H2,
			BrHeading.Level.H3,
			BrHeading.Level.H4,
			BrHeading.Level.H5,
			BrHeading.Level.H6,
		] as const
		for (const level of enumLevels) {
			const heading = new BrHeading([new BrText("Enum")], { level })
			const el = heading.element() as unknown as MockElement
			expect(el.tagName).toBe(`H${level}`)
		}
	})

	it("updates reactive children and cleans up on remove()", () => {
		const title = new State("Section")
		const child = new BrText(title)
		const list = new State<StateData<TBrComponent<any>>[]>([child])
		const heading = new BrHeading(list, { level: BrHeading.Level.H3 })
		const el = heading.element() as unknown as MockElement
		const textNode = el.children[0] as MockTextNode

		expect(el.tagName).toBe("H3")
		expect(textNode.nodeValue).toBe("Section")

		title.set("Updated Section")
		expect(textNode.nodeValue).toBe("Updated Section")

		let childRemoved = false
		child.onRemove(() => {
			childRemoved = true
		})

		heading.remove()
		expect(el.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode.removed).toBe(true)

		title.set("After remove")
		expect(textNode.nodeValue).toBe("Updated Section")

		list.set([new BrText("Ignored")])
		expect(el.children.length).toBe(1)
	})
})

describe("enum and CSS variable utilities", () => {
	it("validates enum values for as-const objects and arrays", () => {
		expect(isValidEnumValue("filled", BrButton.Variant)).toBe(true)
		expect(isValidEnumValue("unknown", BrButton.Variant)).toBe(false)

		const tuple = ["small", "medium"] as const
		expect(isValidEnumValue("small", tuple)).toBe(true)
		expect(isValidEnumValue("large", tuple)).toBe(false)

		const list = ["a", 1]
		expect(isValidEnumValue(1, list)).toBe(true)
		expect(isValidEnumValue("b", list)).toBe(false)
	})

	it("exports expected CSS variable token references", () => {
		expect(Colors.Accent).toBe("var(--g-color-accent)")
		expect(Colors.OnAccent).toBe("var(--g-color-on-accent)")
		expect(Durations.Transition).toBe("var(--g-duration-transition)")
		expect(FontFamilies.SansSerif).toBe("var(--g-font-family-sans-serif)")
		expect(FontFamilies.Monospace).toBe("var(--g-font-family-monospace)")
		expect(FontSizes.XS).toBe("var(--g-font-size-xs)")
		expect(Shadows.Shadow1).toBe("var(--g-shadow-1)")
		expect(Transitions.Spring).toBe("var(--g-transition-spring)")
	})
})
