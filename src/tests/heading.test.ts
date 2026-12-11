import { describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrComponent } from "../components/component/component"
import { BrHeading } from "../components/heading/heading"
import { State } from "../utils/state"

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
		const heading = new BrHeading({}, ["Title"])
		const el = heading.element() as unknown as MockElement

		expect(el.tagName).toBe("H1")
		expect(el.classList.contains("br:heading")).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Title")
	})

	it("renders h1 through h6 for numeric levels and BrHeading.Level constants", () => {
		const numericLevels = [1, 2, 3, 4, 5, 6] as const
		for (const level of numericLevels) {
			const heading = new BrHeading({ level }, [`Heading ${level}`])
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
			const heading = new BrHeading({ level }, ["Enum"])
			const el = heading.element() as unknown as MockElement
			expect(el.tagName).toBe(`H${level}`)
		}
	})

	it("updates reactive children and cleans up on remove()", () => {
		const title = new State("Section")
		const child = new BrComponent(() => document.createTextNode(title.value), {
			effect: (ref) => {
				ref.nodeValue = title.value
			},
		})
		const list = new State<ComponentChildren>([child])
		const heading = new BrHeading({ level: BrHeading.Level.H3 }, list)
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
		expect(el.children.length).toBe(0)

		title.set("After remove")
		expect(textNode.nodeValue).toBe("Updated Section")

		list.set(["Ignored"])
		expect(el.children.length).toBe(0)
	})
})
