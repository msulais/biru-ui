import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildValue } from "../components/_utils"
import type { MockComment, MockElement } from "./_mock-dom"
import "./_mock-dom"
import { BrButton } from "../components/button/button"
import { BrComponent } from "../components/component/component"
import { BrDialog } from "../components/dialog/dialog"
import { BrFor } from "../components/for/for"
import { BrFragment } from "../components/fragment/fragment"
import { BrIf } from "../components/if/if"
import { el } from "../demo/helpers"
import { State } from "../utils/state"

type _User = {
	id  : number
	name: string
}

type _Entry = {
	term: string
	def : string
}

describe("BrFor", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders static single and multi-node lists with default or custom markers", () => {
		const single = new BrFor(["A", "B"] as const, {}, (item, index) => (
			el("li", {}, [
				(State.computed(() => `${index.value}:${item.value}`)),
			])
		))
		const hostElA = document.createElement("ul")
		const hostA = hostElA as unknown as MockElement
		hostElA.append(single.element())

		expect((single.startMarker as unknown as MockComment).data).toBe("br:for")
		expect((single.endMarker as unknown as MockComment).data).toBe("/br:for")
		expect(hostA.children.length).toBe(4)
		expect(hostA.textContent).toBe("0:A1:B")
		single.remove()

		const defs: _Entry[] = [
			{ term: "HTML", def: "Markup" },
			{ term: "CSS", def: "Styles" },
		]
		const multi = new BrFor(defs, {
			label: "  glossary  ",
		}, (entry) => [
			el("dt", {}, [(State.computed(() => entry.value.term))]),
			el("dd", {}, [(State.computed(() => entry.value.def))]),
		])
		const hostElB = document.createElement("dl")
		const hostB = hostElB as unknown as MockElement
		hostElB.append(...multi.nodes())

		expect((multi.startMarker as unknown as MockComment).data).toBe("glossary")
		expect((multi.endMarker as unknown as MockComment).data).toBe("/glossary")
		expect(hostB.children.length).toBe(6)
		expect(hostB.textContent).toBe("HTMLMarkupCSSStyles")
		multi.remove()

		// Also accepts State<readonly T[]>
		const readonlyItems = new State<readonly string[]>(["R1", "R2"])
		const readonlyList = new BrFor(readonlyItems, {}, (item) => (item))
		const hostElC = document.createElement("div")
		const hostC = hostElC as unknown as MockElement
		hostElC.append(readonlyList.element())
		expect(hostC.textContent).toBe("R1R2")
		readonlyItems.set(["R3"])
		expect(hostC.textContent).toBe("R3")
		readonlyList.remove()
	})

	it("renders fallback on empty/undefined without remounting across empty transitions", () => {
		const items = new State<string[] | undefined>([])
		let fallbackCreates = 0
		let fallbackRemoves = 0

		const list = new BrFor(items, {
			fallback: () => {
				fallbackCreates++
				return [
					new BrComponent(() => document.createTextNode("Empty"), {
						onRemove: () => {
							fallbackRemoves++
						},
					}),
				]
			},
		}, (item) => item)

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		expect(fallbackCreates).toBe(1)
		expect(fallbackRemoves).toBe(0)
		expect(host.textContent).toBe("Empty")

		// Empty -> undefined -> [] must keep the existing fallback mounted
		items.set(undefined)
		items.set([])
		expect(fallbackCreates).toBe(1)
		expect(fallbackRemoves).toBe(0)
		expect(host.textContent).toBe("Empty")

		// Adding items unmounts fallback
		items.set(["First"])
		expect(fallbackRemoves).toBe(1)
		expect(host.textContent).toBe("First")

		// Emptying again mounts a fresh fallback
		items.set([])
		expect(fallbackCreates).toBe(2)
		expect(host.textContent).toBe("Empty")
		list.remove()

		// Without fallback renders only start/end comment markers
		const bare = new BrFor<string>(undefined, {}, (item) => (item))
		const bareHostEl = document.createElement("div")
		const bareHost = bareHostEl as unknown as MockElement
		bareHostEl.append(...bare.nodes())
		expect(bareHost.children.length).toBe(2)
		expect(bareHost.textContent).toBe("")
		bare.remove()
	})

	it("evaluates lazily and wakes/sleeps State.computed() sources on mount/remove", () => {
		const multiplier = new State(1)
		let sourceComputes = 0
		const derived = State.computed(() => {
			sourceComputes++
			return multiplier.value > 0 ? [multiplier.value, multiplier.value * 10] : []
		})

		let renderCalls = 0
		let fallbackCalls = 0
		const list = new BrFor(derived, {
			fallback: () => {
				fallbackCalls++
				return ["None"]
			},
		}, (n) => {
			renderCalls++
			return (State.computed(() => `${n.value}`))
		})

		multiplier.set(2)
		expect(sourceComputes).toBe(0)
		expect(renderCalls).toBe(0)
		expect(fallbackCalls).toBe(0)

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		expect(sourceComputes).toBe(1)
		expect(renderCalls).toBe(2)
		expect(fallbackCalls).toBe(0)
		expect(host.textContent).toBe("220")

		multiplier.set(0)
		expect(sourceComputes).toBe(2)
		expect(fallbackCalls).toBe(1)
		expect(host.textContent).toBe("None")

		list.remove()
		multiplier.set(3)
		expect(sourceComputes).toBe(2)
	})

	it("reconciles keyed additions, removals, prepends, and reorders while reusing nodes", () => {
		const items = new State(["A", "B"])
		const created: string[] = []
		const removed: string[] = []
		const renderedNodes = new Map<string, Node>()

		const list = new BrFor(items, {}, (item, index) => {
			const initial = item.value
			created.push(initial)
			const span = el("span", {
				onRemove: () => {
					removed.push(initial)
				},
			}, [
				(State.computed(() => `${index.value}:${item.value}`)),
			])
			renderedNodes.set(initial, span.element())
			return span
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(...list.nodes())
		expect(created).toEqual(["A", "B"])
		expect(host.textContent).toBe("0:A1:B")

		const insertedNodes: unknown[] = []
		const origInsertBefore = host.insertBefore.bind(host)
		host.insertBefore = ((node: any, ref: any) => {
			insertedNodes.push(node)
			return origInsertBefore(node, ref)
		}) as typeof host.insertBefore

		// Append "C": only C is inserted, A and B stay untouched in place
		items.set(["A", "B", "C"])
		expect(created).toEqual(["A", "B", "C"])
		expect(host.textContent).toBe("0:A1:B2:C")
		expect(insertedNodes).toEqual([renderedNodes.get("C")])

		// Prepend "Z": only Z is inserted, A/B/C stay untouched, indices shift reactively
		insertedNodes.length = 0
		items.set(["Z", "A", "B", "C"])
		expect(host.textContent).toBe("0:Z1:A2:B3:C")
		expect(insertedNodes).toEqual([renderedNodes.get("Z")])

		// Remove middle "A"
		items.set(["Z", "B", "C"])
		expect(removed).toEqual(["A"])
		expect(host.textContent).toBe("0:Z1:B2:C")

		// Reverse without recreating or removing remaining entries
		const nodeZ = renderedNodes.get("Z")
		const nodeB = renderedNodes.get("B")
		const nodeC = renderedNodes.get("C")
		items.set(["C", "B", "Z"])
		expect(removed).toEqual(["A"])
		expect(created).toEqual(["A", "B", "C", "Z"])
		expect(host.textContent).toBe("0:C1:B2:Z")
		expect(host.children[1]).toBe(nodeC)
		expect(host.children[2]).toBe(nodeB)
		expect(host.children[3]).toBe(nodeZ)

		list.remove()
	})

	it("handles duplicate primitive values safely via FIFO key reuse", () => {
		const items = new State(["a", "b", "a"])
		let renderCount = 0
		let removeCount = 0
		const rowRefs: Node[] = []

		const list = new BrFor(items, {}, (item, index) => {
			renderCount++
			const row = el("span", {
				onRemove: () => {
					removeCount++
				},
			}, [
				(State.computed(() => `${index.value}:${item.value}`)),
			])
			rowRefs.push(row.element())
			return row
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		expect(renderCount).toBe(3)
		expect(host.textContent).toBe("0:a1:b2:a")

		// Dropping one duplicate keeps the first "a" and drops the second
		items.set(["a", "b"])
		expect(renderCount).toBe(3)
		expect(removeCount).toBe(1)
		expect(host.textContent).toBe("0:a1:b")
		expect(host.children[1]).toBe(rowRefs[0])
		expect(host.children[2]).toBe(rowRefs[1])

		// Adding another duplicate creates a fresh entry without colliding
		items.set(["a", "b", "a", "a"])
		expect(renderCount).toBe(5)
		expect(host.textContent).toBe("0:a1:b2:a3:a")

		list.remove()
		expect(removeCount).toBe(5)
		expect(host.children.length).toBe(0)
	})

	it("supports custom key(item) with batched reactive item and index updates", () => {
		const users = new State<_User[]>([
			{ id: 1, name: "Alice" },
			{ id: 2, name: "Bob" },
		])
		let rowCreations = 0
		let rowRemovals = 0
		const labelEmissions = new Map<number, string[]>()
		const rowNodes = new Map<number, Node>()

		const list = new BrFor(users, {
			key: (u) => u.id,
		}, (user, index) => {
			rowCreations++
			const id = user.value.id
			const seen: string[] = []
			labelEmissions.set(id, seen)
			const label = State.computed(() => `#${index.value}:${user.value.name}`)
			const stop = label.subscribe(v => seen.push(v), true)
			const row = el("div", {
				onRemove: () => {
					rowRemovals++
					stop()
				},
			}, [label])
			rowNodes.set(id, row.element())
			return row
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		expect(rowCreations).toBe(2)
		expect(host.textContent).toBe("#0:Alice#1:Bob")
		expect(labelEmissions.get(1)).toEqual(["#0:Alice"])
		expect(labelEmissions.get(2)).toEqual(["#1:Bob"])

		// Reorder AND replace objects simultaneously:
		// Both rows reuse DOM and each derived label emits once with no torn intermediate state
		const aliceEl = rowNodes.get(1)
		const bobEl = rowNodes.get(2)
		users.set([
			{ id: 2, name: "Bobby" },
			{ id: 1, name: "Alicia" },
		])

		expect(rowCreations).toBe(2)
		expect(rowRemovals).toBe(0)
		expect(host.textContent).toBe("#0:Bobby#1:Alicia")
		expect(host.children[1]).toBe(bobEl)
		expect(host.children[2]).toBe(aliceEl)
		expect(labelEmissions.get(1)).toEqual(["#0:Alice", "#1:Alicia"])
		expect(labelEmissions.get(2)).toEqual(["#1:Bob", "#0:Bobby"])

		list.remove()
	})

	it("supports index-keyed updates via key(_, i) => i without remounting rows", () => {
		const values = new State(["one", "two"])
		let creates = 0
		let removes = 0

		const list = new BrFor(values, {
			key: (_, i) => i,
		}, (item) => {
			creates++
			return new BrComponent(() => document.createTextNode(item.value), {
				effect: (ref) => {
					ref.nodeValue = item.value
				},
				onRemove: () => {
					removes++
				},
			})
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		const firstNode = host.children[1]
		const secondNode = host.children[2]
		expect(host.textContent).toBe("onetwo")

		values.set(["ONE", "TWO"])
		expect(creates).toBe(2)
		expect(removes).toBe(0)
		expect(host.children[1]).toBe(firstNode)
		expect(host.children[2]).toBe(secondNode)
		expect(host.textContent).toBe("ONETWO")

		list.remove()
	})

	it("supports reactive State<BrComponent> slots and nested control flow inside items", () => {
		const items = new State([
			{ id: 1, showDetail: new State(false) },
		])
		const fallbackSlot = new State<ComponentChildValue>("EmptyA")
		const list = new BrFor(items, {
			key: (item) => item.id,
			fallback: [fallbackSlot],
		}, (entry) => {
			const badgeSlot = new State<ComponentChildValue>("B1")
			return [
				State.computed(() => `${entry.value.id}:`),
				badgeSlot,
				new BrIf(State.computed(() => entry.value.showDetail.value), {}, [
					"(Detail)",
				]),
				new BrFragment({}, [
					new BrButton({
						events: {
							click: () => {
								badgeSlot.set("B2")
							},
						},
					}, ["Swap"]),
				]),
			]
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		expect(host.textContent).toBe("1:B1Swap")

		const btn = host.children.find(
			c => c instanceof Object && "tagName" in c && c.tagName === "BUTTON"
		) as unknown as MockElement
		btn.dispatchEvent({ type: "click" })
		expect(host.textContent).toBe("1:B2Swap")

		items.value[0]!.showDetail.set(true)
		expect(host.textContent).toBe("1:B2(Detail)Swap")

		// Reactive slot inside fallback also updates in place
		items.set([])
		expect(host.textContent).toBe("EmptyA")
		fallbackSlot.set("EmptyB")
		expect(host.textContent).toBe("EmptyB")

		list.remove()
	})

	it("nests BrFor inside BrFor and integrates cleanly with Biru UI containers", () => {
		const matrix = new State([
			{ id: "r1", cells: new State(["a", "b"]) },
			{ id: "r2", cells: new State(["c"]) },
		])

		const nested = new BrFor(matrix, {
			key: (r) => r.id,
		}, (row) => (
			el("div", {}, [
				(State.computed(() => `${row.value.id}[`)),
				new BrFor(State.computed(() => row.value.cells.value), {}, (cell) => (
					cell
				)),
				"]",
			])
		))

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(...nested.nodes())
		expect(host.textContent).toBe("r1[ab]r2[c]")

		matrix.value[0]!.cells.set(["x", "y", "z"])
		expect(host.textContent).toBe("r1[xyz]r2[c]")
		nested.remove()

		// Works inside BrButton (surviving sibling re-renders), BrDialog, BrFragment, BrIf, el()
		const tags = new State(["t1", "t2"])
		const sibling = new State<ComponentChildValue>("|End1")
		const button = new BrButton({}, [
			new BrFor(tags, {}, (t) => t),
			sibling,
		])
		const btnEl = button.element() as unknown as MockElement
		expect(btnEl.textContent).toBe("t1t2|End1")

		sibling.set("|End2")
		expect(btnEl.textContent).toBe("t1t2|End2")
		tags.set(["t1", "t3"])
		expect(btnEl.textContent).toBe("t1t3|End2")

		const dialog = new BrDialog({}, [
			new BrIf(true, {}, () => [
				new BrFragment({}, [
					new BrFor(["D1", "D2"], {}, (d) => (d)),
				]),
			]),
		])
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		void dialog.open()
		expect((dialog.dialogElement as unknown as MockElement).textContent).toBe("D1D2")

		button.remove()
		dialog.remove()
	})

	it("cleans up entries, subscriptions, effect, guards re-entrancy, and reopens", () => {
		const items = new State(["one"])
		const watched = new State(10)
		let effectRuns = 0
		let creates = 0

		const list = new BrFor(items, {
			fallback: ["Fallback"],
			effect: () => {
				effectRuns++
				void watched.value
			},
		}, (item) => {
			creates++
			return new BrComponent(() => document.createTextNode(item.value), {
				effect: (ref) => {
					ref.nodeValue = item.value
				},
				onRemove: () => {
					// Re-entrant mutation during removal must not recreate entries
					items.set([])
					items.set(["re-entrant"])
				},
			})
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		expect(creates).toBe(1)
		expect(effectRuns).toBe(1)
		expect(host.textContent).toBe("one")

		list.remove()
		expect(host.children.length).toBe(0)
		expect(list.startMarker).toBeUndefined()
		expect(list.endMarker).toBeUndefined()
		expect(creates).toBe(1)

		watched.set(20)
		items.set(["two", "three"])
		expect(effectRuns).toBe(1)
		expect(creates).toBe(1)
		expect(host.children.length).toBe(0)

		// Reopening creates fresh markers and subscribes again
		hostEl.append(...list.nodes())
		expect(effectRuns).toBe(2)
		expect(creates).toBe(3)
		expect(host.textContent).toBe("twothree")

		list.remove()
	})

	it("propagates explicit State.notify() to reused object entries without remounting", () => {
		const users = new State<_User[]>([
			{ id: 1, name: "Alice" },
			{ id: 2, name: "Bob" },
		])
		let creates = 0
		let removes = 0
		const nameEmissions = new Map<number, string[]>()
		const itemSubCalls = new Map<number, number>()
		const rowNodes = new Map<number, Node>()

		const list = new BrFor(users, {
			key: (u) => u.id,
		}, (user) => {
			creates++
			const id = user.value.id
			const seen: string[] = []
			nameEmissions.set(id, seen)
			itemSubCalls.set(id, 0)
			const stopItem = user.subscribe(() => {
				itemSubCalls.set(id, (itemSubCalls.get(id) ?? 0) + 1)
			})
			const name = State.computed(() => user.value.name)
			const stopName = name.subscribe(v => seen.push(v), true)
			const row = el("li", {
				onRemove: () => {
					removes++
					stopItem()
					stopName()
				},
			}, [name])
			rowNodes.set(id, row.element())
			return row
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		const aliceEl = rowNodes.get(1)
		const bobEl = rowNodes.get(2)
		expect(host.textContent).toBe("AliceBob")
		expect(nameEmissions.get(1)).toEqual(["Alice"])
		expect(nameEmissions.get(2)).toEqual(["Bob"])

		// In-place property mutation + notify() updates changed row without remounting
		// and deduplicates unchanged primitive State.computed() outputs
		users.value[0]!.name = "Alicia"
		users.notify()

		expect(creates).toBe(2)
		expect(removes).toBe(0)
		expect(host.children[1]).toBe(aliceEl)
		expect(host.children[2]).toBe(bobEl)
		expect(host.textContent).toBe("AliciaBob")
		expect(nameEmissions.get(1)).toEqual(["Alice", "Alicia"])
		expect(nameEmissions.get(2)).toEqual(["Bob"])

		// Non-forced set() with unchanged object references does not spuriously notify items
		const beforeItemCalls = itemSubCalls.get(2) ?? 0
		users.set([...users.value, { id: 3, name: "Cara" }])
		expect(host.textContent).toBe("AliciaBobCara")
		expect(itemSubCalls.get(2)).toBe(beforeItemCalls)

		list.remove()
	})

	it("propagates State.notify() into nested BrFor lists on in-place array mutation", () => {
		const groups = new State([
			{ id: "g1", tags: ["a", "b"] },
			{ id: "g2", tags: ["c"] },
		])
		let outerCreates = 0

		const list = new BrFor(groups, {
			key: (g) => g.id,
		}, (group) => {
			outerCreates++
			return el("div", {}, [
				new BrFor(State.computed(() => group.value.tags), {}, (tag) => tag),
			])
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(list.element())
		expect(host.textContent).toBe("abc")

		groups.value[0]!.tags.push("z")
		groups.notify()

		expect(outerCreates).toBe(2)
		expect(host.textContent).toBe("abzc")

		list.remove()
	})
})
