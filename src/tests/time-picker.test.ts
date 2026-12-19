import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrPopover } from "../components/popover/popover"
import { BrTimePicker } from "../components/time-picker/time-picker"
import { State } from "../utils/state"

function findAll(root: MockElement, pred: (el: MockElement) => boolean): MockElement[] {
	const out: MockElement[] = []
	const visit = (node: MockElement) => {
		if (pred(node)) {
			out.push(node)
		}
		for (const child of node.children) {
			if (child instanceof MockElement) {
				visit(child)
			}
		}
	}
	visit(root)
	return out
}

function findFirst(root: MockElement, pred: (el: MockElement) => boolean): MockElement | undefined {
	return findAll(root, pred)[0]
}

describe("BrTimePicker", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders 24h columns, buffers edits until Confirm, and restores on Cancel", () => {
		const value = new State<string | undefined>("09:30")
		const onConfirm = vi.fn()
		const onCancel = vi.fn()
		const anchor = new MockElement("button")
		document.body.append(anchor as unknown as Node)

		const picker = new BrTimePicker({
			anchor: anchor as unknown as Element,
			value,
			minuteStep: 15,
			onConfirm,
			onCancel,
		})
		document.body.append(...(picker.nodes() as unknown as Node[]))
		expect(picker.popoverElement).toBeUndefined()

		void picker.open()
		let el = picker.popoverElement as unknown as MockElement

		expect(el.classList.contains(BrPopover.Classes.Popover)).toBe(true)
		expect(el.classList.contains(BrTimePicker.Classes.TimePicker)).toBe(true)

		let cols = findAll(el, n => n.getAttribute("br:column") !== null)
		expect(cols.map(c => c.getAttribute("br:column"))).toEqual(["hour", "minute"])

		let minOptions = findAll(cols[1]!, n => n.getAttribute("role") === "option")
		expect(minOptions.map(o => o.textContent)).toEqual(["00", "15", "30", "45"])

		let hour14 = findAll(cols[0]!, n => n.getAttribute("role") === "option")
			.find(o => o.textContent === "14")!
		hour14.dispatchEvent({ type: "click" })
		expect(value.value).toBe("09:30")

		const cancelBtn = findFirst(el, n => n.tagName === "BUTTON" && n.getAttribute("aria-label") === "Cancel")!
		cancelBtn.dispatchEvent({ type: "click" })
		expect(onCancel).toHaveBeenCalledTimes(1)
		expect(value.value).toBe("09:30")
		expect(picker.isOpen).toBe(false)

		void picker.open()
		el = picker.popoverElement as unknown as MockElement
		cols = findAll(el, n => n.getAttribute("br:column") !== null)
		minOptions = findAll(cols[1]!, n => n.getAttribute("role") === "option")
		hour14 = findAll(cols[0]!, n => n.getAttribute("role") === "option")
			.find(o => o.textContent === "14")!
		hour14.dispatchEvent({ type: "click" })
		minOptions[3]!.dispatchEvent({ type: "click" }) // 45
		const confirmBtn = findFirst(el, n => n.tagName === "BUTTON" && n.getAttribute("aria-label") === "Confirm")!
		confirmBtn.dispatchEvent({ type: "click" })

		expect(value.value).toBe("14:45")
		expect(onConfirm).toHaveBeenCalledWith("14:45")
		expect(picker.isOpen).toBe(false)

		picker.remove()
	})

	it("supports 12h cycle with seconds, min/max constraints, keyboard nav, and liveUpdate", async () => {
		const value = new State<string | undefined>("13:05:10")
		const onChange = vi.fn()
		const picker = new BrTimePicker({
			value,
			hourCycle: BrTimePicker.HourCycle.H12,
			showSeconds: true,
			secondStep: 10,
			min: "12:00:00",
			max: "18:00:00",
			liveUpdate: true,
			onChange,
		})
		document.body.append(...(picker.nodes() as unknown as Node[]))
		const openPromise = picker.open()
		const el = picker.popoverElement as unknown as MockElement

		const cols = findAll(el, n => n.getAttribute("br:column") !== null)
		expect(cols.map(c => c.getAttribute("br:column"))).toEqual(["hour", "minute", "second", "period"])
		expect(findFirst(el, n => n.getAttribute("br:footer") !== null)).toBeUndefined()

		// AM period should be disabled by min: 12:00:00
		const amBtn = findAll(cols[3]!, n => n.getAttribute("role") === "option")
			.find(o => o.textContent === "AM")!
		expect(amBtn.disabled).toBe(true)

		const hourListbox = findFirst(cols[0]!, n => n.getAttribute("role") === "listbox")!
		hourListbox.dispatchEvent({ type: "keydown", key: "ArrowDown" })
		expect(value.value).toBe("14:05:10")
		expect(onChange).toHaveBeenCalledWith("14:05:10")

		hourListbox.dispatchEvent({ type: "keydown", key: "Escape" })
		await openPromise
		picker.remove()
	})

	it("inherits BrTimePicker.Default", () => {
		const picker = new BrTimePicker({ value: "08:00:00" })
		const scoped = new BrTimePicker.Default({
			hourCycle: BrTimePicker.HourCycle.H12,
			showSeconds: true,
		}, {}, [picker])
		document.body.append(...(scoped.nodes() as unknown as Node[]))
		void picker.open()
		const el = picker.popoverElement as unknown as MockElement
		const cols = findAll(el, n => n.getAttribute("br:column") !== null)
		expect(cols.length).toBe(4)
		scoped.remove()
	})

	it("scrolls columns on click/step, loops time columns seamlessly, and bounds period", () => {
		vi.useFakeTimers()
		try {
			const value = new State<string | undefined>("00:00:00")
			const onChange = vi.fn()
			const picker = new BrTimePicker({
				value,
				hourCycle: BrTimePicker.HourCycle.H12,
				showSeconds: true,
				liveUpdate: true,
				onChange,
			})
			document.body.append(...(picker.nodes() as unknown as Node[]))
			void picker.open()
			const el = picker.popoverElement as unknown as MockElement

			const cols = findAll(el, n => n.getAttribute("br:column") !== null)
			const [hourCol, minCol, secCol, periodCol] = cols as [
				MockElement,
				MockElement,
				MockElement,
				MockElement,
			]

			// Looping columns have 3x visual slots while keeping canonical role="option" counts
			expect(findAll(hourCol, n => n.getAttribute("role") === "option").length).toBe(12)
			expect(findAll(hourCol, n => n.tagName === "BUTTON").length).toBe(36 + 2)
			expect(findAll(minCol, n => n.getAttribute("role") === "option").length).toBe(60)
			expect(findAll(secCol, n => n.getAttribute("role") === "option").length).toBe(60)
			expect(findAll(periodCol, n => n.tagName === "BUTTON").length).toBe(2 + 2)

			const hourListbox = findFirst(hourCol, n => n.getAttribute("role") === "listbox")!
			const minListbox = findFirst(minCol, n => n.getAttribute("role") === "listbox")!
			const secListbox = findFirst(secCol, n => n.getAttribute("role") === "listbox")!
			const periodListbox = findFirst(periodCol, n => n.getAttribute("role") === "listbox")!

			// Clicking an option scrolls its column to center it
			const min25 = findAll(minCol, n => n.getAttribute("role") === "option")
				.find(o => o.textContent === "25")!
			min25.dispatchEvent({ type: "click" })
			expect(value.value).toBe("00:25:00")
			expect((minListbox as unknown as { scrollTop: number }).scrollTop).toBe((60 + 25) * 32)

			// Stepping up from 00 seconds wraps smoothly to 59 without clamping
			const secUpBtn = findFirst(secCol, n => n.getAttribute("aria-label") === "Previous seconds")!
			secUpBtn.dispatchEvent({ type: "click" })
			expect(value.value).toBe("00:25:59")
			expect((secListbox as unknown as { scrollTop: number }).scrollTop).toBe(59 * 32)

			// Advancing timers normalizes back into the middle copy cleanly
			vi.advanceTimersByTime(500)
			expect((secListbox as unknown as { scrollTop: number }).scrollTop).toBe((60 + 59) * 32)

			// Stepping down from 59 seconds wraps smoothly to 00
			const secDownBtn = findFirst(secCol, n => n.getAttribute("aria-label") === "Next seconds")!
			secDownBtn.dispatchEvent({ type: "click" })
			expect(value.value).toBe("00:25:00")

			// Period column is bounded (AM disables Prev, does not wrap past AM)
			const periodUpBtn = findFirst(
				periodCol,
				n => n.getAttribute("aria-label") === "Previous period"
			)!
			const periodDownBtn = findFirst(
				periodCol,
				n => n.getAttribute("aria-label") === "Next period"
			)!
			expect(periodUpBtn.disabled).toBe(true)
			expect(periodDownBtn.disabled).toBe(false)

			periodListbox.dispatchEvent({ type: "keydown", key: "ArrowUp" })
			expect(value.value).toBe("00:25:00")

			periodDownBtn.dispatchEvent({ type: "click" })
			expect(value.value).toBe("12:25:00")
			expect(periodUpBtn.disabled).toBe(false)
			expect(periodDownBtn.disabled).toBe(true)

			// Manual scroll updates selection and emits change once settled
			;(hourListbox as unknown as { scrollTop: number }).scrollTop = (12 + 4) * 32
			hourListbox.dispatchEvent({ type: "scroll" })
			expect(value.value).toBe("12:25:00")
			vi.advanceTimersByTime(120)
			expect(value.value).toBe("16:25:00")
			expect(onChange).toHaveBeenLastCalledWith("16:25:00")

			picker.remove()
		}
		finally {
			vi.useRealTimers()
		}
	})
})
