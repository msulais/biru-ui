import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildValue } from "../components/_utils"
import type { MockComment, MockElement } from "./_mock-dom"
import "./_mock-dom"
import { BrButton } from "../components/button/button"
import { BrComponent } from "../components/component/component"
import { BrDialog } from "../components/dialog/dialog"
import { BrFragment } from "../components/fragment/fragment"
import { BrIf } from "../components/if/if"
import { el } from "../demo/helpers"
import { State } from "../utils/state"

type _User = {
	id: number
	name: string
}

describe("BrIf", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders static truthy/falsy values with optional fallback and custom markers", () => {
		const truthyValues = [true, 1, "yes", {}, []] as const
		for (const val of truthyValues) {
			const comp = new BrIf(val, {
				fallback: ["Hidden"],
			}, ["Shown"])
			const hostEl = document.createElement("div")
			const host = hostEl as unknown as MockElement
			hostEl.append(comp.element())
			expect(host.textContent).toBe("Shown")
			expect((comp.startMarker as unknown as MockComment).data).toBe("br:if")
			expect((comp.endMarker as unknown as MockComment).data).toBe("/br:if")
			comp.remove()
		}

		const falsyValues = [false, 0, "", null, undefined, Number.NaN] as const
		for (const val of falsyValues) {
			const withFallback = new BrIf(val, {
				fallback: ["Fallback"],
				label: "  auth-gate  ",
			}, ["Shown"])
			const hostElA = document.createElement("div")
			const hostA = hostElA as unknown as MockElement
			hostElA.append(...withFallback.nodes())
			expect(hostA.textContent).toBe("Fallback")
			expect((withFallback.startMarker as unknown as MockComment).data).toBe("auth-gate")
			expect((withFallback.endMarker as unknown as MockComment).data).toBe("/auth-gate")
			withFallback.remove()

			const noFallback = new BrIf(val, {}, ["Shown"])
			const hostElB = document.createElement("div")
			const hostB = hostElB as unknown as MockElement
			hostElB.append(...noFallback.nodes())
			expect(hostB.textContent).toBe("")
			expect(hostB.children.length).toBe(2)
			noFallback.remove()
		}
	})

	it("evaluates branch factories lazily only when mounted and active", () => {
		let truthyCalls = 0
		let fallbackCalls = 0
		const show = new State(false)

		const comp = new BrIf(show, {
			fallback: () => {
				fallbackCalls++
				return ["Fallback"]
			},
		}, () => {
			truthyCalls++
			return ["Truthy"]
		})

		expect(truthyCalls).toBe(0)
		expect(fallbackCalls).toBe(0)

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(comp.element())
		expect(truthyCalls).toBe(0)
		expect(fallbackCalls).toBe(1)
		expect(host.textContent).toBe("Fallback")

		show.set(true)
		expect(truthyCalls).toBe(1)
		expect(fallbackCalls).toBe(1)
		expect(host.textContent).toBe("Truthy")

		comp.remove()
	})

	it("toggles reactive boolean branches cleanly while preserving external siblings", () => {
		const show = new State(true)
		let truthyCreates = 0
		let truthyRemoves = 0
		let fallbackRemoves = 0

		const comp = new BrIf(show, {
			fallback: () => [
				new BrComponent(() => document.createTextNode("Empty"), {
					onRemove: () => {
						fallbackRemoves++
					},
				}),
			],
		}, () => {
			truthyCreates++
			const label = new State(`Mount#${truthyCreates}`)
			return [
				new BrComponent(() => document.createTextNode(label.value), {
					effect: (ref) => {
						ref.nodeValue = label.value
					},
					onRemove: () => {
						truthyRemoves++
					},
				}),
			]
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		const lead = document.createTextNode("[")
		const trail = document.createTextNode("]")
		hostEl.append(lead, comp.element(), trail)

		expect(host.textContent).toBe("[Mount#1]")
		expect(host.children[0]).toBe(lead)
		expect(host.children[1]).toBe(comp.startMarker)
		expect(host.children[3]).toBe(comp.endMarker)
		expect(host.children[4]).toBe(trail)

		show.set(false)
		expect(truthyRemoves).toBe(1)
		expect(host.textContent).toBe("[Empty]")
		expect(host.children[0]).toBe(lead)
		expect(host.children[4]).toBe(trail)

		show.set(true)
		expect(fallbackRemoves).toBe(1)
		expect(truthyCreates).toBe(2)
		expect(host.textContent).toBe("[Mount#2]")

		comp.remove()
		expect(truthyRemoves).toBe(2)
		expect(host.textContent).toBe("[]")
	})

	it("narrows truthy values into reactive State without remounting in non-keyed mode", () => {
		const user = new State<_User | undefined | null | "" | 0 | false>(undefined)
		let truthyFactoryRuns = 0
		let fallbackFactoryRuns = 0
		let truthyRemoved = 0
		let observedName: string | undefined
		const capturedStates: State<_User>[] = []

		const comp = new BrIf(user, {
			fallback: () => {
				fallbackFactoryRuns++
				return ["Guest"]
			},
		}, (currentUser) => {
			truthyFactoryRuns++
			capturedStates.push(currentUser)
			const label = State.computed(() => {
				observedName = currentUser.value.name
				return `Hi, ${currentUser.value.name}`
			})
			return [
				new BrComponent(() => document.createTextNode(label.value), {
					effect: (ref) => {
						ref.nodeValue = label.value
					},
					onRemove: () => {
						truthyRemoved++
					},
				}),
			]
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(comp.element())
		expect(fallbackFactoryRuns).toBe(1)
		expect(truthyFactoryRuns).toBe(0)
		expect(host.textContent).toBe("Guest")

		// Switching between distinct falsy values does not remount fallback
		user.set(null)
		user.set("")
		user.set(0)
		user.set(false)
		expect(fallbackFactoryRuns).toBe(1)
		expect(host.textContent).toBe("Guest")

		// Falsy -> Alice mounts truthy branch with narrowed State<_User>
		user.set({ id: 1, name: "Alice" })
		expect(truthyFactoryRuns).toBe(1)
		expect(host.textContent).toBe("Hi, Alice")
		expect(observedName).toBe("Alice")
		const textNodeAlice = host.children[1]

		// Alice -> Bob updates narrowed State reactively without remounting
		user.set({ id: 2, name: "Bob" })
		expect(truthyFactoryRuns).toBe(1)
		expect(truthyRemoved).toBe(0)
		expect(host.textContent).toBe("Hi, Bob")
		expect(observedName).toBe("Bob")
		expect(host.children[1]).toBe(textNodeAlice)

		// Bob -> undefined unmounts truthy branch and stops derived state
		user.set(undefined)
		expect(truthyRemoved).toBe(1)
		expect(fallbackFactoryRuns).toBe(2)
		expect(host.textContent).toBe("Guest")

		// Mutating old narrowed State is isolated from future mounts
		capturedStates[0]!.set({ id: 99, name: "Stale" })
		expect(observedName).toBe("Bob")

		// Re-entering truthy creates a fresh narrowed State
		user.set({ id: 3, name: "Charlie" })
		expect(truthyFactoryRuns).toBe(2)
		expect(capturedStates[1]).not.toBe(capturedStates[0])
		expect(host.textContent).toBe("Hi, Charlie")

		comp.remove()
	})

	it("remounts on truthy changes when keyed is true", () => {
		const alice: _User = { id: 1, name: "Alice" }
		const bob: _User = { id: 2, name: "Bob" }
		const user = new State<_User | undefined>(alice)
		let factoryRuns = 0
		let removals = 0
		const receivedUsers: _User[] = []

		const comp = new BrIf(user, {
			keyed: true,
		}, (u) => {
			factoryRuns++
			receivedUsers.push(u)
			return [
				new BrComponent(() => document.createTextNode(u.name), {
					onRemove: () => {
						removals++
					},
				}),
			]
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(comp.element())
		expect(factoryRuns).toBe(1)
		expect(receivedUsers).toEqual([alice])
		expect(host.textContent).toBe("Alice")

		// Same reference does not remount
		user.set(alice)
		expect(factoryRuns).toBe(1)
		expect(removals).toBe(0)

		// Different truthy value remounts cleanly
		user.set(bob)
		expect(removals).toBe(1)
		expect(factoryRuns).toBe(2)
		expect(receivedUsers).toEqual([alice, bob])
		expect(host.textContent).toBe("Bob")
		comp.remove()

		// Static array branch with keyed: true also remounts on truthy change
		const count = new State(1)
		let staticCreates = 0
		let staticRemoves = 0
		const staticChild = new BrComponent(() => document.createTextNode("Static"), {
			onCreate: () => {
				staticCreates++
			},
			onRemove: () => {
				staticRemoves++
			},
		})
		const keyedStatic = new BrIf(count, { keyed: true }, [staticChild])
		const hostElB = document.createElement("div")
		hostElB.append(...keyedStatic.nodes())
		expect(staticCreates).toBe(1)
		expect(staticRemoves).toBe(0)

		count.set(2)
		expect(staticRemoves).toBe(1)
		expect(staticCreates).toBe(2)
		keyedStatic.remove()
	})

	it("wakes a sleeping State.computed condition on mount and sleeps it on remove()", () => {
		const base = new State(0)
		let computeCount = 0
		const isPositive = State.computed(() => {
			computeCount++
			return base.value > 0
		})

		const comp = new BrIf(isPositive, {}, ["Positive"])
		expect(computeCount).toBe(0)

		base.set(1)
		base.set(2)
		expect(computeCount).toBe(0)

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(comp.element())
		expect(computeCount).toBe(1)
		expect(host.textContent).toBe("Positive")

		base.set(-1)
		expect(computeCount).toBe(2)
		expect(host.textContent).toBe("")

		comp.remove()
		base.set(5)
		expect(computeCount).toBe(2)
	})

	it("nests inside BrIf and renders cleanly inside Biru UI containers", () => {
		const outer = new State(true)
		const inner = new State(false)

		const nested = new BrIf(outer, {}, () => [
			"Outer:",
			new BrIf(inner, {
				fallback: ["Off"],
				label: "inner-if",
			}, ["On"]),
		])

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(...nested.nodes())
		expect(host.textContent).toBe("Outer:Off")

		inner.set(true)
		expect(host.textContent).toBe("Outer:On")

		outer.set(false)
		expect(host.textContent).toBe("")

		// Inner condition changes while outer is unmounted do nothing
		inner.set(false)
		outer.set(true)
		expect(host.textContent).toBe("Outer:Off")
		nested.remove()

		// Integrates with BrButton, BrFragment, BrDialog, and el()
		const showBadge = new State(true)
		const sibling = new State<ComponentChildValue>("Btn1")
		const button = new BrButton({}, [
			new BrIf(showBadge, { label: "btn-if" }, ["*"]),
			sibling,
		])
		const btnEl = button.element() as unknown as MockElement
		expect(btnEl.textContent).toBe("*Btn1")

		sibling.set("Btn2")
		expect(btnEl.textContent).toBe("*Btn2")
		showBadge.set(false)
		expect(btnEl.textContent).toBe("Btn2")

		const frag = new BrFragment({}, [
			new BrIf(true, {}, ["FragIf"]),
		])
		const dialog = new BrDialog({}, [
			new BrIf(true, {}, ["DialogIf"]),
		])
		const box = el("div", {}, [frag])

		expect((box.element() as unknown as MockElement).textContent).toBe("FragIf")
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		void dialog.open()
		expect((dialog.dialogElement as unknown as MockElement).textContent).toBe("DialogIf")

		button.remove()
		dialog.remove()
		box.remove()
	})

	it("stops subscriptions, guards re-entrant removal, and reopens cleanly", () => {
		const when = new State(true)
		const watched = new State("A")
		let effectRuns = 0
		let childCreates = 0

		const comp = new BrIf(when, {
			fallback: ["Fallback"],
			effect: () => {
				effectRuns++
				void watched.value
			},
		}, () => {
			childCreates++
			return [
				new BrComponent(() => document.createTextNode("Active"), {
					onRemove: () => {
						// Re-entrant mutation of `when` during removal must not remount
						when.set(false)
						when.set(true)
					},
				}),
			]
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(comp.element())
		expect(childCreates).toBe(1)
		expect(effectRuns).toBe(1)
		expect(host.textContent).toBe("Active")

		comp.remove()
		expect(host.children.length).toBe(0)
		expect(comp.startMarker).toBeUndefined()
		expect(comp.endMarker).toBeUndefined()

		// Updates while removed do nothing
		watched.set("B")
		when.set(false)
		when.set(true)
		expect(effectRuns).toBe(1)
		expect(childCreates).toBe(1)
		expect(host.children.length).toBe(0)

		// Reopening mounts fresh nodes even when `when` stayed truthy
		hostEl.append(...comp.nodes())
		expect(effectRuns).toBe(2)
		expect(childCreates).toBe(2)
		expect(host.textContent).toBe("Active")

		comp.remove()
	})
})
