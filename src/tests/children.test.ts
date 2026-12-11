import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildValue } from "../components/_utils"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrElement } from "../components/element/element"
import { BrFor } from "../components/for/for"
import { BrIf } from "../components/if/if"
import { BrInput } from "../components/input/input"
import { Router, BrView, BrViews } from "../router"
import { State } from "../utils/state"

describe("Primitive and reactive text/number children", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders static string and number children including 0 and empty string", () => {
		const el = new BrElement("div", {}, ["Count: ", 0, "", 42])
		const dom = el.element() as unknown as MockElement

		expect(dom.children.length).toBe(4)
		expect((dom.children[0] as MockTextNode).nodeValue).toBe("Count: ")
		expect((dom.children[1] as MockTextNode).nodeValue).toBe("0")
		expect((dom.children[2] as MockTextNode).nodeValue).toBe("")
		expect((dom.children[3] as MockTextNode).nodeValue).toBe("42")
		expect(dom.textContent).toBe("Count: 042")

		el.remove()
	})

	it("updates State<string>, State<number>, and State.computed() in place and wakes/sleeps on mount/remove", () => {
		const count = new State(0)
		const suffix = new State(" items")
		let computeCalls = 0
		const label = State.computed(() => {
			computeCalls++
			return `${count.value}${suffix.value}`
		})
		const sibling = new BrElement("span", {}, ["|"])

		const el = new BrElement("div", {}, [count, sibling, label])
		expect(computeCalls).toBe(0)

		const dom = el.element() as unknown as MockElement
		const countNode = dom.children[0] as MockTextNode
		const siblingEl = dom.children[1] as MockElement
		const labelNode = dom.children[2] as MockTextNode

		expect(computeCalls).toBe(1)
		expect(countNode.nodeValue).toBe("0")
		expect(labelNode.nodeValue).toBe("0 items")

		count.set(3)
		suffix.set(" cats")
		expect(computeCalls).toBe(3)
		expect(dom.children[0]).toBe(countNode)
		expect(dom.children[1]).toBe(siblingEl)
		expect(dom.children[2]).toBe(labelNode)
		expect(countNode.nodeValue).toBe("3")
		expect(labelNode.nodeValue).toBe("3 cats")

		el.remove()
		count.set(99)
		suffix.set(" dogs")
		expect(computeCalls).toBe(3)
		expect(countNode.nodeValue).toBe("3")
		expect(labelNode.nodeValue).toBe("3 cats")
	})

	it("transitions State<ComponentChildValue> across string, BrComponent, and number", () => {
		const slot = new State<ComponentChildValue>("init")
		let badgeRemoved = false
		const badge = new BrElement("strong", {
			onRemove: () => {
				badgeRemoved = true
			},
		}, ["BOLD"])

		const el = new BrElement("div", {}, ["[", slot, "]"])
		const dom = el.element() as unknown as MockElement
		expect(dom.textContent).toBe("[init]")

		// string -> BrComponent
		slot.set(badge)
		expect(dom.textContent).toBe("[BOLD]")
		expect((dom.children[1] as MockElement).tagName).toBe("STRONG")

		// BrComponent -> number
		slot.set(0)
		expect(badgeRemoved).toBe(true)
		expect(dom.textContent).toBe("[0]")

		// number -> string updates Text node in place
		const numNode = dom.children[1] as MockTextNode
		slot.set("done")
		expect(dom.children[1]).toBe(numNode)
		expect(numNode.nodeValue).toBe("done")

		el.remove()
	})

	it("handles duplicate State references in the same child list and cleans up all subscriptions", () => {
		const shared = new State("A")
		const el = new BrElement("div", {}, [shared, "-", shared])
		const dom = el.element() as unknown as MockElement

		const firstNode = dom.children[0] as MockTextNode
		const secondNode = dom.children[2] as MockTextNode
		expect(firstNode).not.toBe(secondNode)
		expect(dom.textContent).toBe("A-A")

		shared.set("B")
		expect(firstNode.nodeValue).toBe("B")
		expect(secondNode.nodeValue).toBe("B")
		expect(dom.textContent).toBe("B-B")

		el.remove()
		shared.set("C")
		expect(firstNode.nodeValue).toBe("B")
		expect(secondNode.nodeValue).toBe("B")
	})

	it("supports primitive and reactive text children in BrInput slots, BrFor, BrIf, BrView, and BrViews", () => {
		const currency = new State("$")
		const unit = new State("USD")
		const field = new BrInput({
			leading: currency,
			trailing: [0, " ", unit],
		})
		const fieldEl = field.element() as unknown as MockElement
		expect((fieldEl.children[0] as MockElement).textContent).toBe("$")
		expect((fieldEl.children[2] as MockElement).textContent).toBe("0 USD")

		currency.set("EUR ")
		unit.set("net")
		expect((fieldEl.children[0] as MockElement).textContent).toBe("EUR ")
		expect((fieldEl.children[2] as MockElement).textContent).toBe("0 net")
		field.remove()

		const greeting = new State<string | undefined>("yes")
		const ifComp = new BrIf(greeting, { fallback: ["empty", 0] }, (v) => [v, "!"])
		const ifHost = document.createElement("div")
		ifHost.append(ifComp.element())
		expect((ifHost as unknown as MockElement).textContent).toBe("yes!")
		greeting.set(undefined)
		expect((ifHost as unknown as MockElement).textContent).toBe("empty0")
		ifComp.remove()

		const items = new State([1, 2])
		const forComp = new BrFor(items, { fallback: [0] }, (item) => item)
		const forHost = document.createElement("div")
		forHost.append(forComp.element())
		expect((forHost as unknown as MockElement).textContent).toBe("12")
		items.set([])
		expect((forHost as unknown as MockElement).textContent).toBe("0")
		forComp.remove()

		const router = new Router({ mode: Router.Mode.Memory, initialEntries: ["/a"] })
		const views = new BrViews({ router }, [
			new BrView("/a", {}, () => ["Page ", 1]),
			new BrView("/b", {}, () => ["Page ", 2]),
		])
		const viewHost = document.createElement("div")
		viewHost.append(views.element())
		expect((viewHost as unknown as MockElement).textContent).toBe("Page 1")
		router.navigate("/b")
		expect((viewHost as unknown as MockElement).textContent).toBe("Page 2")
		views.remove()
		router.destroy()
	})
})
