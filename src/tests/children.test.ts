import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildFactory, ComponentChildValue } from "../components/_utils"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrButton } from "../components/button/button"
import { createContext } from "../components/context/context"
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

	it("renders nothing for static and reactive null/undefined children", () => {
		const slot = new State<ComponentChildValue>(null)
		const el = new BrElement("div", {}, [null, "A", undefined, slot, "B"])
		const dom = el.element() as unknown as MockElement

		expect(dom.children.length).toBe(2)
		expect(dom.textContent).toBe("AB")

		slot.set("X")
		expect(dom.children.length).toBe(3)
		expect(dom.textContent).toBe("AXB")

		slot.set(undefined)
		expect(dom.children.length).toBe(2)
		expect(dom.textContent).toBe("AB")

		slot.set(new BrElement("span", {}, ["!"]))
		expect(dom.children.length).toBe(3)
		expect(dom.textContent).toBe("A!B")

		slot.set(null)
		expect(dom.children.length).toBe(2)
		expect(dom.textContent).toBe("AB")

		el.remove()

		// BrInput leading: null omits the slot wrapper element
		const field = new BrInput({ leading: null })
		const fieldEl = field.element() as unknown as MockElement
		expect(fieldEl.children.length).toBe(1)
		field.remove()
	})

	it("mounts run-once function children with State.scope() cleanup and fresh local state", () => {
		const external = new State(0)
		const log: string[] = []
		let comp1Runs = 0
		let comp2Runs = 0

		const Comp1 = () => {
			comp1Runs++
			const state1 = new State(0)
			// Reading external.value inside setup does not re-run Comp1 on change
			const initialExternal = external.value
			State.effect(() => {
				log.push(`c1:${state1.value}:${external.value}`)
			})
			State.onCleanup(() => log.push(`c1:cleanup:${initialExternal}`))
			return new BrButton({
				events: { click: () => state1.set(v => v + 1) },
			}, ["C1:", state1])
		}

		const Comp2 = () => {
			comp2Runs++
			const state2 = new State(10)
			State.onCleanup(() => log.push("c2:cleanup"))
			return new BrButton({
				events: { click: () => state2.set(v => v + 1) },
			}, ["C2:", state2])
		}

		const toggle = new State(false)
		const ifComp = new BrIf(toggle, { fallback: [Comp2] }, () => [Comp1])
		// Lazy: neither factory runs before mount
		expect(comp1Runs).toBe(0)
		expect(comp2Runs).toBe(0)

		const host = document.createElement("div")
		host.append(ifComp.element())
		expect(comp1Runs).toBe(0)
		expect(comp2Runs).toBe(1)
		expect((host as unknown as MockElement).textContent).toBe("C2:10")

		// Click Comp2 button
		const btn2 = (host as unknown as MockElement).children[1] as MockElement
		btn2.dispatchEvent({ type: "click" })
		expect((host as unknown as MockElement).textContent).toBe("C2:11")

		// Switch to Comp1: Comp2 cleans up, Comp1 mounts fresh
		toggle.set(true)
		expect(comp1Runs).toBe(1)
		expect(log).toEqual(["c2:cleanup", "c1:0:0"])
		expect((host as unknown as MockElement).textContent).toBe("C1:0")

		// Mutating external triggers Comp1's effect, NOT a re-run of Comp1 itself
		external.set(5)
		expect(comp1Runs).toBe(1)
		expect(log).toEqual(["c2:cleanup", "c1:0:0", "c1:0:5"])

		// Switch back to Comp2: Comp1's effect & onCleanup dispose, Comp2 mounts fresh at 10
		toggle.set(false)
		expect(comp2Runs).toBe(2)
		expect(log).toEqual(["c2:cleanup", "c1:0:0", "c1:0:5", "c1:cleanup:0"])
		expect((host as unknown as MockElement).textContent).toBe("C2:10")

		// External updates no longer fire Comp1's disposed effect
		external.set(99)
		expect(log).toEqual(["c2:cleanup", "c1:0:0", "c1:0:5", "c1:cleanup:0"])

		ifComp.remove()
		expect(log).toEqual(["c2:cleanup", "c1:0:0", "c1:0:5", "c1:cleanup:0", "c2:cleanup"])
	})

	it("supports function children in State.computed(), headless null factories, State returns, and context", () => {
		const ThemeCtx = createContext("light", "theme")
		const toggle = new State(true)
		const events: string[] = []

		const A: ComponentChildFactory = () => {
			const theme = ThemeCtx.current()
			State.onCleanup(() => events.push(`dispose:A:${theme}`))
			return new BrElement("span", {}, [`A:${theme}`])
		}
		const B: ComponentChildFactory = () => {
			State.onCleanup(() => events.push("dispose:B"))
			return new State("from-state")
		}
		const Headless: ComponentChildFactory = () => {
			State.onCleanup(() => events.push("dispose:headless"))
			return null
		}

		const slot = State.computed<ComponentChildFactory>(() => (toggle.value ? A : B))
		const root = new ThemeCtx.Provider("dark", {}, [
			new BrElement("div", {}, [slot, Headless]),
		])
		const host = document.createElement("div")
		host.append(root.element())

		expect((host as unknown as MockElement).textContent).toBe("A:dark")

		toggle.set(false)
		expect(events).toEqual(["dispose:A:dark"])
		expect((host as unknown as MockElement).textContent).toBe("from-state")

		root.remove()
		expect(events).toEqual(["dispose:A:dark", "dispose:B", "dispose:headless"])
	})

	it("disposes State.scope() cleanups in BrIf, BrFor, and BrContext render callbacks", () => {
		const log: string[] = []

		// BrIf branch + fallback scopes
		const flag = new State(true)
		const brIf = new BrIf(flag, {
			fallback: () => {
				State.onCleanup(() => log.push("if:fallback"))
				return ["off"]
			},
		}, () => {
			State.onCleanup(() => log.push("if:truthy"))
			return ["on"]
		})
		const ifHost = document.createElement("div")
		ifHost.append(brIf.element())
		flag.set(false)
		expect(log).toEqual(["if:truthy"])
		brIf.remove()
		expect(log).toEqual(["if:truthy", "if:fallback"])

		// BrFor row + fallback scopes
		const list = new State(["x", "y"])
		const brFor = new BrFor(list, {
			fallback: () => {
				State.onCleanup(() => log.push("for:fallback"))
				return ["empty"]
			},
		}, (item) => {
			const key = item.value
			State.onCleanup(() => log.push(`for:${key}`))
			return item
		})
		const forHost = document.createElement("div")
		forHost.append(brFor.element())
		list.set(["y"])
		expect(log).toEqual(["if:truthy", "if:fallback", "for:x"])
		list.set([])
		expect(log).toEqual(["if:truthy", "if:fallback", "for:x", "for:y"])
		brFor.remove()
		expect(log).toEqual(["if:truthy", "if:fallback", "for:x", "for:y", "for:fallback"])

		// BrContext Provider lazy factory + Consumer scopes
		const Ctx = createContext("v1", "ctx")
		const provider = new Ctx.Provider("v2", {}, () => {
			State.onCleanup(() => log.push("ctx:provider"))
			return [
				new Ctx.Consumer({}, (val) => {
					State.onCleanup(() => log.push(`ctx:consumer:${val}`))
					return [val]
				}),
			]
		})
		const ctxHost = document.createElement("div")
		ctxHost.append(provider.element())
		expect((ctxHost as unknown as MockElement).textContent).toBe("v2")
		provider.remove()
		expect(log).toContain("ctx:provider")
		expect(log).toContain("ctx:consumer:v2")
	})
})
