import { describe, expect, it } from "vitest"
import type { MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrText } from "../components/text"
import { State } from "../utils/state"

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
