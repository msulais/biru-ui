import { describe, expect, it } from "vitest"
import type { OptionalStateData } from "../utils/state"
import type { MockElement } from "./_mock-dom"
import "./_mock-dom"
import { BrComponent } from "../components/component/component"
import { State } from "../utils/state"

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

	it("returns [element()] lazily from nodes()", () => {
		let creations = 0
		const comp = new BrComponent(() => {
			creations++
			return document.createElement("span")
		})

		expect(creations).toBe(0)
		const nodes = comp.nodes()
		expect(creations).toBe(1)
		expect(nodes).toEqual([comp.element()])
		expect(creations).toBe(1)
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

	it("invokes ref callback with the node on element() and undefined on remove(), including reopen", () => {
		const order: string[] = []
		const calls: (HTMLDivElement | undefined)[] = []
		const refState = new State<HTMLDivElement | undefined>(undefined)
		let effectRuns = 0

		const comp = new BrComponent(() => document.createElement("div"), {
			onCreate: () => {
				order.push("onCreate")
			},
			ref: (e) => {
				order.push(e ? "ref:set" : "ref:clear")
				calls.push(e)
				refState.set(e)
			},
			effect: () => {
				order.push("effect")
				effectRuns++
				void refState.value
			},
			onRemove: () => {
				order.push("onRemove")
			},
		})

		// Lazy before first element(); remove() before mount does not invoke ref(undefined)
		expect(calls).toEqual([])
		comp.remove()
		expect(calls).toEqual([])

		const el1 = comp.element()
		expect(comp.element()).toBe(el1)
		expect(calls).toEqual([el1])
		expect(refState.value).toBe(el1)
		expect(order).toEqual(["onCreate", "ref:set", "effect"])
		expect(effectRuns).toBe(1)

		// remove() clears ref after onRemove and after effect cleanup (no spurious effect rerun)
		comp.remove()
		expect(calls).toEqual([el1, undefined])
		expect(refState.value).toBeUndefined()
		expect(order).toEqual(["onCreate", "ref:set", "effect", "onRemove", "ref:clear"])
		expect(effectRuns).toBe(1)

		// Repeated remove() does not invoke ref(undefined) again
		comp.remove()
		expect(calls).toEqual([el1, undefined])

		// Reopening invokes ref with the newly created node
		const el2 = comp.element()
		expect(el2).not.toBe(el1)
		expect(calls).toEqual([el1, undefined, el2])
		expect(refState.value).toBe(el2)
		expect(effectRuns).toBe(2)

		comp.remove()
		expect(calls).toEqual([el1, undefined, el2, undefined])
		expect(refState.value).toBeUndefined()
		expect(effectRuns).toBe(2)
	})
})
