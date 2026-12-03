import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrDatePicker } from "../components/date-picker"
import { BrPopover } from "../components/popover"
import { State } from "../utils/state"

function findFirst(root: MockElement, pred: (el: MockElement) => boolean): MockElement | undefined {
	if (pred(root)) {
		return root
	}
	for (const child of root.children) {
		if (child instanceof MockElement) {
			const hit = findFirst(child, pred)
			if (hit) {
				return hit
			}
		}
	}
	return undefined
}

describe("BrDatePicker", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("wraps BrDatePickerView in BrPopover and auto-closes on selection by default", () => {
		const value = new State<string | undefined>("2026-12-03")
		const onClose = vi.fn()
		const anchor = new MockElement("button")
		document.body.append(anchor as unknown as Node)

		const picker = new BrDatePicker({
			anchor: anchor as unknown as Element,
			value,
			onClose,
		})
		const el = picker.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(el.classList.contains(BrPopover.Classes.Popover)).toBe(true)
		expect(el.classList.contains(BrDatePicker.Classes.DatePicker)).toBe(true)
		expect(picker.view).toBeDefined()

		picker.show()
		expect(picker.isOpen).toBe(true)

		const cell15 = findFirst(el, c => c.getAttribute("data-date") === "2026-12-15")!
		cell15.dispatchEvent({ type: "click" })
		expect(value.value).toBe("2026-12-15")
		expect(picker.isOpen).toBe(false)
		expect(onClose).toHaveBeenCalledTimes(1)

		picker.remove()
	})

	it("keeps range picker open until range end is chosen, and supports BrDatePicker.open()", async () => {
		const range = new State<readonly [string | undefined, string | undefined]>([undefined, undefined])
		const picker = new BrDatePicker({
			selectionMode: BrDatePicker.SelectionMode.Range,
			focusedDate: "2026-12-01",
			range,
		})
		const openPromise = BrDatePicker.open(picker)
		const el = picker.element() as unknown as MockElement
		expect(picker.isOpen).toBe(true)

		findFirst(el, c => c.getAttribute("data-date") === "2026-12-05")!.dispatchEvent({ type: "click" })
		expect(range.value).toEqual(["2026-12-05", undefined])
		expect(picker.isOpen).toBe(true)

		findFirst(el, c => c.getAttribute("data-date") === "2026-12-10")!.dispatchEvent({ type: "click" })
		expect(range.value).toEqual(["2026-12-05", "2026-12-10"])
		expect(picker.isOpen).toBe(false)

		await openPromise
		expect((document.body as unknown as MockElement).children.length).toBe(0)
	})

	it("respects BrDatePicker.Default", () => {
		const scoped = new BrDatePicker.Default({
			selectable: false,
			firstDayOfWeek: 1,
		}, {}, [
			new BrDatePicker({ value: "2026-12-03" }),
		])
		const nodes = scoped.nodes()
		const el = nodes.find(
			n => n instanceof MockElement && n.classList.contains("br:date-picker")
		) as unknown as MockElement
		expect(findFirst(el, n => n.getAttribute("br:readonly") !== null)).toBeDefined()
		scoped.remove()
	})
})
