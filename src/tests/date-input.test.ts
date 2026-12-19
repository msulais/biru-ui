import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { isSameDate } from "../components/_datetime"
import { BrDateInput } from "../components/date-input/date-input"
import { BrIcon } from "../components/icon/icon"
import { CalendarMonth } from "../enums/icons.enum"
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

describe("BrDateInput", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders segmented spinbuttons, hidden input, variant/size attrs, and slots", () => {
		const value = new State<Date | undefined>(new Date(2026, 11, 3, 11, 20))
		const input = new BrDateInput({
			id: "dob",
			name: "birthdate",
			value,
			locale: "en-US",
			variant: BrDateInput.Variant.Tonal,
			size: BrDateInput.Size.Small,
			leading: new BrIcon(CalendarMonth),
			ariaLabel: "Birth date",
		})
		const root = input.element() as unknown as MockElement

		expect(root.classList.contains(BrDateInput.Classes.DateInput)).toBe(true)
		expect(root.getAttribute("br:variant")).toBe("tonal")
		expect(root.getAttribute("br:size")).toBe("small")
		expect(root.getAttribute("id")).toBeNull()
		expect(input.value).toEqual(new Date(2026, 11, 3))

		const group = findFirst(root, el => el.getAttribute("role") === "group")!
		expect(group.getAttribute("id")).toBe("dob")
		expect(group.getAttribute("aria-label")).toBe("Birth date")

		const segments = findAll(root, el => el.getAttribute("role") === "spinbutton")
		expect(segments.map(s => s.getAttribute("br:segment"))).toEqual(["day", "month", "year"])
		expect(segments.map(s => s.textContent)).toEqual(["03", "Dec", "2026"])
		expect(segments[1]!.getAttribute("aria-valuenow")).toBe("12")
		expect(segments[1]!.getAttribute("aria-valuetext")).toBe("December")
		expect(group.textContent).toBe("03 Dec 2026")

		const hidden = findFirst(root, el => el.tagName === "INPUT" && el.getAttribute("type") === "hidden")!
		expect(hidden.getAttribute("name")).toBe("birthdate")
		expect(hidden.value).toBe("2026-12-03")

		input.value = new Date(2026, 4, 9, 15, 0)
		expect(value.value).toEqual(new Date(2026, 4, 9))
		expect(hidden.value).toBe("2026-05-09")

		input.value = new Date("invalid")
		expect(value.value).toBeUndefined()
		expect(hidden.value).toBe("")

		input.remove()
	})

	it("supports digit auto-advance, month type-ahead, arrow stepping, leap-year clamping, backspace, and paste", () => {
		const value = new State<Date | undefined>(undefined)
		const onChange = vi.fn()
		const input = new BrDateInput({
			value,
			locale: "en-US",
			min: new Date(2024, 0, 1),
			max: new Date(2026, 11, 31),
			isDateDisabled: (d) => isSameDate(d, new Date(2025, 11, 28)),
			required: true,
			onChange,
		})
		const root = input.element() as unknown as MockElement
		const segments = findAll(root, el => el.getAttribute("role") === "spinbutton")
		const [daySeg, monthSeg, yearSeg] = segments as [MockElement, MockElement, MockElement]

		expect(input.checkValidity()).toBe(false)
		expect(segments.map(s => s.textContent)).toEqual(["DD", "MMM", "YYYY"])

		// Type day "2", "9" -> auto-advances to month
		daySeg.dispatchEvent({ type: "focus" })
		daySeg.dispatchEvent({ type: "keydown", key: "2" })
		daySeg.dispatchEvent({ type: "keydown", key: "9" })
		expect(daySeg.textContent).toBe("29")
		expect(monthSeg.focusCalls).toBe(1)

		// Type month "2" -> displays "Feb" and auto-advances to year
		monthSeg.dispatchEvent({ type: "focus" })
		monthSeg.dispatchEvent({ type: "keydown", key: "2" })
		expect(monthSeg.textContent).toBe("Feb")
		expect(yearSeg.focusCalls).toBe(1)

		// Type non-leap year "2025" -> clamps Feb 29 -> Feb 28!
		yearSeg.dispatchEvent({ type: "focus" })
		for (const d of ["2", "0", "2", "5"]) {
			yearSeg.dispatchEvent({ type: "keydown", key: d })
		}
		expect(value.value).toEqual(new Date(2025, 1, 28))
		expect(value.value!.getHours()).toBe(0)
		expect(input.checkValidity()).toBe(true)

		// ArrowUp on month wraps Feb -> Mar
		monthSeg.dispatchEvent({ type: "focus" })
		monthSeg.dispatchEvent({ type: "keydown", key: "ArrowUp" })
		expect(value.value).toEqual(new Date(2025, 2, 28))
		expect(monthSeg.textContent).toBe("Mar")

		// Alphabetic type-ahead on month: "j" -> Jan, "u" -> Jun, "l" -> Jul, "d" -> Dec
		monthSeg.dispatchEvent({ type: "keydown", key: "j" })
		expect(monthSeg.textContent).toBe("Jan")
		monthSeg.dispatchEvent({ type: "keydown", key: "u" })
		expect(monthSeg.textContent).toBe("Jun")
		monthSeg.dispatchEvent({ type: "keydown", key: "l" })
		expect(monthSeg.textContent).toBe("Jul")
		monthSeg.dispatchEvent({ type: "keydown", key: "d" })
		expect(monthSeg.textContent).toBe("Dec")
		expect(value.value).toEqual(new Date(2025, 11, 28))
		expect(input.checkValidity()).toBe(false)

		// Backspace clears segment & sets value to undefined
		monthSeg.dispatchEvent({ type: "keydown", key: "Backspace" })
		expect(value.value).toBeUndefined()
		expect(monthSeg.textContent).toBe("MMM")

		// Paste ISO date
		monthSeg.dispatchEvent({
			type: "paste",
			clipboardData: { getData: () => "2026-12-03" },
		})
		expect(value.value).toEqual(new Date(2026, 11, 3))
		expect(segments.map(s => s.textContent)).toEqual(["03", "Dec", "2026"])

		// Paste named DD MMM YYYY date
		monthSeg.dispatchEvent({
			type: "paste",
			clipboardData: { getData: () => "15 Mar 2026" },
		})
		expect(value.value).toEqual(new Date(2026, 2, 15))
		expect(segments.map(s => s.textContent)).toEqual(["15", "Mar", "2026"])

		// Paste numeric DD/MM/YYYY date
		monthSeg.dispatchEvent({
			type: "paste",
			clipboardData: { getData: () => "04/11/2025" },
		})
		expect(value.value).toEqual(new Date(2025, 10, 4))
		expect(segments.map(s => s.textContent)).toEqual(["04", "Nov", "2025"])
		expect(onChange).toHaveBeenCalled()

		// Out of bounds min/max fails checkValidity()
		input.value = new Date(2023, 11, 31)
		expect(input.checkValidity()).toBe(false)
		input.value = new Date(2027, 0, 1)
		expect(input.checkValidity()).toBe(false)

		input.remove()
	})

	it("opens integrated BrDatePicker on calendar button click and syncs selection", () => {
		const value = new State<Date | undefined>(new Date(2026, 11, 3))
		const input = new BrDateInput({ value })
		const root = input.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		const calBtn = findFirst(
			root,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Open calendar"
		)!
		expect(calBtn).toBeDefined()
		calBtn.dispatchEvent({ type: "click" })
		expect(input.isPickerOpen).toBe(true)

		const pickerEl = input.picker!.popoverElement as unknown as MockElement
		const cell20 = findFirst(pickerEl, el => el.getAttribute("data-date") === "2026-12-20")!
		cell20.dispatchEvent({ type: "click" })

		expect(value.value).toBeInstanceOf(Date)
		expect(value.value).toEqual(new Date(2026, 11, 20))
		expect(input.isPickerOpen).toBe(false)

		// Updating bound State updates picker and segments
		value.set(new Date(2026, 11, 25, 17, 0))
		expect(input.value).toEqual(new Date(2026, 11, 25))

		input.remove()
	})

	it("respects disabled, readOnly, picker: false, and BrDateInput.Default", () => {
		const scoped = new BrDateInput.Default({
			variant: BrDateInput.Variant.Transparent,
			locale: "en-US",
			picker: false,
			readOnly: true,
		}, {}, [
			new BrDateInput({ value: new Date(2026, 11, 3) }),
		])
		const nodes = scoped.nodes()
		const el = nodes.find(
			n => n instanceof MockElement && n.classList.contains("br:date-input")
		) as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("transparent")
		expect(el.getAttribute("aria-readonly")).toBe("true")
		expect(
			findFirst(el, n => n.tagName === "BUTTON" && n.getAttribute("aria-label") === "Open calendar")
		).toBeUndefined()

		const seg = findFirst(el, n => n.getAttribute("role") === "spinbutton")!
		seg.dispatchEvent({ type: "keydown", key: "ArrowUp" })
		expect(seg.textContent).toBe("03")

		scoped.remove()
	})
})
