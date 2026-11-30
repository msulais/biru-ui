import { beforeEach, describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type { MockComment, MockDocumentFragment, MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrButton } from "../components/button"
import { BrComponent } from "../components/component"
import { BrDialog } from "../components/dialog"
import { BrFragment } from "../components/fragment"
import { BrText } from "../components/text"
import { el } from "../demo/helpers"
import { State } from "../utils/state"

describe("BrFragment", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("creates comment markers lazily with default or custom label and empty children", () => {
		let childCreations = 0
		const child = new BrComponent(() => {
			childCreations++
			return document.createElement("span")
		})
		const fragment = new BrFragment({}, [child])

		expect(childCreations).toBe(0)
		expect(fragment.startMarker).toBeUndefined()
		expect(fragment.endMarker).toBeUndefined()

		const docFrag = fragment.element() as unknown as MockDocumentFragment
		expect(childCreations).toBe(1)
		expect(fragment.startMarker).toBeDefined()
		expect(fragment.endMarker).toBeDefined()

		const start = fragment.startMarker as unknown as MockComment
		const end = fragment.endMarker as unknown as MockComment
		expect(start.data).toBe("br:fragment")
		expect(end.data).toBe("/br:fragment")
		expect(docFrag.children.length).toBe(3)
		expect(docFrag.children[0]).toBe(start)
		expect((docFrag.children[1] as MockElement).tagName).toBe("SPAN")
		expect(docFrag.children[2]).toBe(end)

		const empty = new BrFragment({ label: "  custom:view  " })
		const emptyNodes = empty.nodes()
		expect(emptyNodes.length).toBe(2)
		expect((empty.startMarker as unknown as MockComment).data).toBe("custom:view")
		expect((empty.endMarker as unknown as MockComment).data).toBe("/custom:view")
	})

	it("mounts synchronously via element() or nodes() without adding wrapper elements", () => {
		const fragViaElement = new BrFragment({}, [
			new BrText("One"),
			new BrComponent(() => document.createElement("strong")),
		])
		const hostElA = document.createElement("div")
		const hostA = hostElA as unknown as MockElement
		const docFrag = fragViaElement.element() as unknown as MockDocumentFragment

		hostElA.append(fragViaElement.element())
		expect(docFrag.children.length).toBe(0)
		expect(hostA.children.length).toBe(4)
		expect(hostA.children[0]).toBe(fragViaElement.startMarker)
		expect((hostA.children[1] as MockTextNode).nodeValue).toBe("One")
		expect((hostA.children[2] as MockElement).tagName).toBe("STRONG")
		expect(hostA.children[3]).toBe(fragViaElement.endMarker)

		const fragViaNodes = new BrFragment({}, [new BrText("Two")])
		const hostElB = document.createElement("div")
		const hostB = hostElB as unknown as MockElement
		hostElB.append(...fragViaNodes.nodes())
		expect(hostB.children.length).toBe(3)
		expect(hostB.children[0]).toBe(fragViaNodes.startMarker)
		expect((hostB.children[1] as MockTextNode).nodeValue).toBe("Two")
		expect(hostB.children[2]).toBe(fragViaNodes.endMarker)
	})

	it("updates reactive children arrays before and after mounting while preserving siblings", () => {
		const list = new State<StateData<BrComponent<any>>[] | undefined>([
			new BrText("Initial"),
		])
		const fragment = new BrFragment({}, list)

		// Update before mounting while nodes still live inside DocumentFragment
		const docFrag = fragment.element() as unknown as MockDocumentFragment
		list.set([new BrText("BeforeMountA"), new BrText("BeforeMountB")])
		expect(docFrag.children.length).toBe(4)
		expect((docFrag.children[1] as MockTextNode).nodeValue).toBe("BeforeMountA")
		expect((docFrag.children[2] as MockTextNode).nodeValue).toBe("BeforeMountB")

		// Mount between external sibling nodes
		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		const beforeSibling = document.createTextNode("Lead|")
		const afterSibling = document.createTextNode("|Trail")
		hostEl.append(beforeSibling, fragment.element(), afterSibling)

		expect(host.textContent).toBe("Lead|BeforeMountABeforeMountB|Trail")
		expect(host.children.length).toBe(6)

		// Update after mounting
		list.set([new BrText("Live")])
		expect(host.textContent).toBe("Lead|Live|Trail")
		expect(host.children[0]).toBe(beforeSibling)
		expect(host.children[1]).toBe(fragment.startMarker)
		expect(host.children[3]).toBe(fragment.endMarker)
		expect(host.children[4]).toBe(afterSibling)

		// Clear to undefined
		list.set(undefined)
		expect(host.textContent).toBe("Lead||Trail")
		expect(host.children.length).toBe(4)
		expect(host.children[1]).toBe(fragment.startMarker)
		expect(host.children[2]).toBe(fragment.endMarker)

		// Repopulate after undefined
		list.set([new BrText("Restored")])
		expect(host.textContent).toBe("Lead|Restored|Trail")
	})

	it("replaces individual State<BrComponent> slots without detaching unchanged siblings", () => {
		let oldMidRemoved = false
		const first = new BrText("First")
		const oldMid = new BrText("OldMid", {
			onRemove: () => {
				oldMidRemoved = true
			},
		})
		const newMid = new BrText("NewMid")
		const last = new BrText("Last")

		const midSlot = new State<BrComponent<any>>(oldMid)
		const fragment = new BrFragment({}, [first, midSlot, last])
		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(...fragment.nodes())

		const firstNode = first.element() as unknown as MockTextNode
		const lastNode = last.element() as unknown as MockTextNode
		const insertedNodes: unknown[] = []
		const origInsertBefore = host.insertBefore.bind(host)
		host.insertBefore = ((node: any, ref: any) => {
			insertedNodes.push(node)
			return origInsertBefore(node, ref)
		}) as typeof host.insertBefore

		midSlot.set(newMid)

		expect(oldMidRemoved).toBe(true)
		expect(host.textContent).toBe("FirstNewMidLast")
		expect(host.children[1]).toBe(firstNode)
		expect(host.children[2]).toBe(newMid.element())
		expect(host.children[3]).toBe(lastNode)
		expect(insertedNodes).toEqual([newMid.element()])
	})

	it("supports nested BrFragments with reactive updates and cascading remove()", () => {
		const innerList = new State<StateData<BrComponent<any>>[]>([new BrText("Inner1")])
		const inner = new BrFragment({ label: "inner" }, innerList)
		let innerRemoved = false
		inner.onRemove(() => {
			innerRemoved = true
		})

		const middleSlot = new State<BrComponent<any>>(inner)
		const outer = new BrFragment({ label: "outer" }, [
			new BrText("["),
			middleSlot,
			new BrText("]"),
		])

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(...outer.nodes())
		expect(host.textContent).toBe("[Inner1]")

		innerList.set([new BrText("InnerA"), new BrText("InnerB")])
		expect(host.textContent).toBe("[InnerAInnerB]")

		const replacement = new BrFragment({ label: "inner2" }, [new BrText("Swapped")])
		middleSlot.set(replacement)
		expect(innerRemoved).toBe(true)
		expect(host.textContent).toBe("[Swapped]")

		let replacementRemoved = false
		replacement.onRemove(() => {
			replacementRemoved = true
		})

		outer.remove()
		expect(replacementRemoved).toBe(true)
		expect(host.children.length).toBe(0)
	})

	it("renders inside Biru UI containers and stays intact across sibling re-renders", () => {
		const fragList = new State<StateData<BrComponent<any>>[]>([new BrText("FragA")])
		const fragment = new BrFragment({ label: "btn-frag" }, fragList)
		const siblingSlot = new State<BrComponent<any>>(new BrText("|Sib1"))
		const button = new BrButton({}, [fragment, siblingSlot])

		const btnEl = button.element() as unknown as MockElement
		expect(btnEl.textContent).toBe("FragA|Sib1")

		// Parent container re-renders via renderChildren when siblingSlot updates
		siblingSlot.set(new BrText("|Sib2"))
		expect(btnEl.textContent).toBe("FragA|Sib2")
		expect(btnEl.children[0]).toBe(fragment.startMarker)
		expect(btnEl.children[2]).toBe(fragment.endMarker)

		// Fragment still updates reactively in place afterwards
		fragList.set([new BrText("FragB"), new BrText("!")])
		expect(btnEl.textContent).toBe("FragB!|Sib2")

		// Works inside BrDialog and el()
		const dialogFrag = new BrFragment({}, [new BrText("BodyFrag")])
		const dialog = new BrDialog({
			header: [new BrFragment({}, [new BrText("HeaderFrag")])],
		}, [dialogFrag])
		const dialogEl = dialog.element() as unknown as MockElement
		expect(dialogEl.textContent).toBe("HeaderFragBodyFrag")

		const box = el("div", {}, [new BrFragment({}, [new BrText("ElFrag")])])
		expect((box.element() as unknown as MockElement).textContent).toBe("ElFrag")

		button.remove()
		dialog.remove()
		box.remove()
	})

	it("cleans up children, markers, effect, and subscriptions on remove() and reopens cleanly", () => {
		const label = new State("Initial")
		const list = new State<StateData<BrComponent<any>>[]>([new BrText(label)])
		let effectRuns = 0
		const active = new State(true)
		const fragment = new BrFragment({
			effect: () => {
				effectRuns++
				void active.value
			},
		}, list)

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(fragment.element())

		const firstStart = fragment.startMarker as unknown as MockComment
		const firstEnd = fragment.endMarker as unknown as MockComment
		expect(effectRuns).toBe(1)
		expect(host.textContent).toBe("Initial")

		// Also verify remove() when still unmounted in DocumentFragment never throws
		const unmounted = new BrFragment({}, [new BrText("Detached")])
		unmounted.element()
		expect(() => unmounted.remove()).not.toThrow()
		expect((unmounted.startMarker as unknown as MockComment | undefined)).toBeUndefined()

		fragment.remove()
		expect(firstStart.removed).toBe(true)
		expect(firstEnd.removed).toBe(true)
		expect(fragment.startMarker).toBeUndefined()
		expect(fragment.endMarker).toBeUndefined()
		expect(host.children.length).toBe(0)

		// Subscriptions and effect must be stopped
		active.set(false)
		label.set("UpdatedWhileRemoved")
		list.set([new BrText("Reopened")])
		expect(effectRuns).toBe(1)
		expect(host.children.length).toBe(0)

		// Reopening creates fresh markers and subscribes again
		hostEl.append(...fragment.nodes())
		expect(effectRuns).toBe(2)
		expect(fragment.startMarker).not.toBe(firstStart)
		expect(fragment.endMarker).not.toBe(firstEnd)
		expect(host.textContent).toBe("Reopened")

		fragment.remove()
	})
})
