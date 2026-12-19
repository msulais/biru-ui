import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrColorPicker } from "../components/color-picker/color-picker"
import { BrPopover } from "../components/popover/popover"
import { State } from "../utils/state"

describe("BrColorPicker", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("extends BrPopover, mounts BrColorPickerView lazily on open, and syncs value and open state", () => {
		const value = new State("#01427f")
		const open = new State(false)
		const onClose = vi.fn()
		const anchor = new MockElement("button")
		document.body.append(anchor as unknown as Node)

		const picker = new BrColorPicker({
			anchor: anchor as unknown as Element,
			value,
			open,
			alpha: true,
			onClose,
		})
		document.body.append(...(picker.nodes() as unknown as Node[]))

		// Not loaded until open
		expect(picker.popoverElement).toBeUndefined()
		expect(picker.view).toBeUndefined()

		void picker.open()
		const el = picker.popoverElement as unknown as MockElement
		expect(el).toBeDefined()
		expect(el.classList.contains(BrPopover.Classes.Popover)).toBe(true)
		expect(el.classList.contains(BrColorPicker.Classes.ColorPicker)).toBe(true)
		expect(el.getAttribute("role")).toBe("dialog")
		expect(picker.view).toBeDefined()
		expect(picker.isOpen).toBe(true)
		expect(open.value).toBe(true)

		picker.value = "#22aa44"
		expect(value.value).toBe("#22aa44")
		expect(picker.rgba).toEqual({ r: 34, g: 170, b: 68, a: 1 })

		picker.close()
		expect(picker.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(picker.popoverElement).toBeUndefined()
		expect(onClose).toHaveBeenCalledTimes(1)

		picker.remove()
	})

	it("supports picker.open() promise resolution and lazy cleanup on close", async () => {
		const picker = new BrColorPicker({ value: "#123456" })
		document.body.append(...(picker.nodes() as unknown as Node[]))

		const body = document.body as unknown as MockElement
		expect(body.children.filter(c => c instanceof MockElement).length).toBe(0)

		const openPromise = picker.open()
		expect(body.children.filter(c => c instanceof MockElement).length).toBe(1)
		expect(picker.isOpen).toBe(true)

		picker.close()
		await openPromise
		expect(body.children.filter(c => c instanceof MockElement).length).toBe(0)
		picker.remove()
	})

	it("inherits BrColorPicker.Default options when opened", () => {
		const picker = new BrColorPicker({ value: "#102030" })
		const scoped = new BrColorPicker.Default({
			alpha: true,
			format: BrColorPicker.Format.Rgb,
		}, {}, [picker])

		document.body.append(...(scoped.nodes() as unknown as Node[]))
		expect(picker.popoverElement).toBeUndefined()

		void picker.open()
		const el = picker.popoverElement as unknown as MockElement
		expect(el).toBeDefined()
		expect(el.textContent).toContain("RGB")

		scoped.remove()
	})
})
