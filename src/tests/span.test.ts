import { describe, expect, it } from "vitest"
import type { MockElement } from "./_mock-dom"
import "./_mock-dom"
import { BrSpan } from "../components/span"
import { State } from "../utils/state"

describe("BrSpan", () => {
	it("exports Classes constants", () => {
		expect(BrSpan.Classes.Span).toBe("br:span")
	})

	it("renders a span element with class br:span and static or empty text", () => {
		const span = new BrSpan("Hello")
		const el = span.element() as unknown as MockElement

		expect(el.tagName).toBe("SPAN")
		expect(el.classList.contains("br:span")).toBe(true)
		expect(el.textContent).toBe("Hello")

		const empty = new BrSpan("")
		const emptyEl = empty.element() as unknown as MockElement

		expect(emptyEl.tagName).toBe("SPAN")
		expect(emptyEl.classList.contains("br:span")).toBe(true)
		expect(emptyEl.textContent).toBe("")
		expect(emptyEl.children.length).toBe(0)
	})

	it("applies static and reactive inline styles and events, cleaning up on remove()", () => {
		const color = new State<string | undefined>("red")
		let clicks = 0
		const span = new BrSpan("Styled", {
			style: {
				color,
				"font-weight": "700",
			},
			events: {
				click: () => {
					clicks++
				},
			},
		})

		const el = span.element() as unknown as MockElement
		expect(el.style.getPropertyValue("color")).toBe("red")
		expect(el.style.getPropertyValue("font-weight")).toBe("700")

		color.set("blue")
		expect(el.style.getPropertyValue("color")).toBe("blue")

		el.dispatchEvent({ type: "click" })
		expect(clicks).toBe(1)

		span.remove()
		expect(el.removed).toBe(true)
		expect(el.style.getPropertyValue("color")).toBe("")
		expect(el.style.getPropertyValue("font-weight")).toBe("")
		expect(el.eventListeners.get("click")?.size ?? 0).toBe(0)

		color.set("green")
		expect(el.style.getPropertyValue("color")).toBe("")

		el.dispatchEvent({ type: "click" })
		expect(clicks).toBe(1)
	})

	it("updates reactively with State and State.computed(), unsubscribes, and re-creates", () => {
		const count = new State(1)
		const label = State.computed(() => `Count: ${count.value}`)
		const span = new BrSpan(label)
		const el1 = span.element() as unknown as MockElement

		expect(el1.textContent).toBe("Count: 1")

		count.set(2)
		expect(el1.textContent).toBe("Count: 2")

		span.remove()
		expect(el1.removed).toBe(true)

		count.set(3)
		expect(el1.textContent).toBe("Count: 2")

		const el2 = span.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		expect(el2.textContent).toBe("Count: 3")

		count.set(4)
		expect(el2.textContent).toBe("Count: 4")
		expect(el1.textContent).toBe("Count: 2")
	})
})
