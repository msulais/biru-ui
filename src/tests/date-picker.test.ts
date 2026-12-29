import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrDatePicker } from "../components/date-picker/date-picker"
import { BrPopover } from "../components/popover/popover"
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

	it("wraps BrDatePickerView in BrPopover lazily on open and auto-closes on selection by default", () => {
		const value = new State<Date | undefined>(new Date(2026, 11, 3, 10, 15))
		const onClose = vi.fn()
		const anchor = new MockElement("button")
		anchor.rect = { left: 40, right: 440, top: 60, bottom: 100 }
		anchor.offsetWidth = 400
		anchor.offsetHeight = 40
		document.body.append(anchor as unknown as Node)

		const picker = new BrDatePicker({
			anchor: anchor as unknown as Element,
			value,
			onClose,
		})
		expect(picker.value).toEqual(new Date(2026, 11, 3))

		document.body.append(...(picker.nodes() as unknown as Node[]))
		expect(picker.popoverElement).toBeUndefined()
		expect(picker.view).toBeUndefined()

		void picker.open()
		const el = picker.popoverElement as unknown as MockElement
		expect(el.classList.contains(BrPopover.Classes.Popover)).toBe(true)
		expect(el.classList.contains(BrDatePicker.Classes.DatePicker)).toBe(true)
		expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("")
		expect(picker.view).toBeDefined()
		expect(picker.isOpen).toBe(true)

		const cell15 = findFirst(el, c => c.getAttribute("data-date") === "2026-12-15")!
		cell15.dispatchEvent({ type: "click" })
		expect(value.value).toBeInstanceOf(Date)
		expect(value.value).toEqual(new Date(2026, 11, 15))
		expect(picker.isOpen).toBe(false)
		expect(picker.popoverElement).toBeUndefined()
		expect(onClose).toHaveBeenCalledTimes(1)

		picker.remove()
	})

	it("keeps range picker open until range end is chosen, and resolves picker.open()", async () => {
		const range = new State<readonly [Date | undefined, Date | undefined]>([undefined, undefined])
		const picker = new BrDatePicker({
			selectionMode: BrDatePicker.SelectionMode.Range,
			focusedDate: new Date(2026, 11, 1),
			range,
		})
		document.body.append(...(picker.nodes() as unknown as Node[]))

		const openPromise = picker.open()
		const el = picker.popoverElement as unknown as MockElement
		expect(picker.isOpen).toBe(true)

		findFirst(el, c => c.getAttribute("data-date") === "2026-12-05")!.dispatchEvent({ type: "click" })
		expect(range.value).toEqual([new Date(2026, 11, 5), undefined])
		expect(picker.isOpen).toBe(true)

		findFirst(el, c => c.getAttribute("data-date") === "2026-12-10")!.dispatchEvent({ type: "click" })
		expect(range.value).toEqual([new Date(2026, 11, 5), new Date(2026, 11, 10)])
		expect(picker.isOpen).toBe(false)

		await openPromise
		expect((document.body as unknown as MockElement).children.filter(c => c instanceof MockElement).length).toBe(0)
		picker.remove()
	})

	it("supports pre-mount value/range getters and setters and BrDatePicker.Default", () => {
		const picker = new BrDatePicker()
		picker.value = new Date(2026, 11, 8, 9, 30)
		expect(picker.value).toEqual(new Date(2026, 11, 8))

		picker.range = [new Date(2026, 11, 20, 15, 0), new Date(2026, 11, 10, 12, 0)]
		expect(picker.range).toEqual([new Date(2026, 11, 10), new Date(2026, 11, 20)])
		picker.remove()

		const scopedPicker = new BrDatePicker({ value: new Date(2026, 11, 3) })
		const scoped = new BrDatePicker.Default({
			selectable: false,
			firstDayOfWeek: 1,
		}, {}, [scopedPicker])
		document.body.append(...(scoped.nodes() as unknown as Node[]))
		void scopedPicker.open()
		const el = scopedPicker.popoverElement as unknown as MockElement
		expect(findFirst(el, n => n.getAttribute("br:readonly") !== null)).toBeDefined()
		scoped.remove()
	})
})
