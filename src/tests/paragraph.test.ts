import { describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrComponent } from "../components/component"
import { BrText } from "../components/text"
import { BrParagraph } from "../components/paragraph"
import { State } from "../utils/state"

describe("BrParagraph", () => {
	it("exports Classes constants", () => {
		expect(BrParagraph.Classes.Paragraph).toBe("br:paragraph")
	})

	it("renders p element with class br:paragraph and child components", () => {
		const paragraph = new BrParagraph({}, [new BrText("Hello world")])
		const el = paragraph.element() as unknown as MockElement

		expect(el.tagName).toBe("P")
		expect(el.classList.contains("br:paragraph")).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Hello world")
	})

	it("updates reactive children and cleans up on remove()", () => {
		const label = new State("Initial")
		let oldRemoved = false
		const slot = new State<BrComponent<any>>(new BrText(label, {
			onRemove: () => {
				oldRemoved = true
			},
		}))
		const list = new State<StateData<BrComponent<any>>[] | undefined>([slot])

		const paragraph = new BrParagraph({}, list)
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
		expect(el.children.length).toBe(0)

		list.set([new BrText("After remove")])
		expect(el.children.length).toBe(0)
	})
})
