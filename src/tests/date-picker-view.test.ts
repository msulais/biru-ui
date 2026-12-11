import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import {
	addDays,
	addMonths,
	compareDate,
	createDate,
	dateToParts,
	daysInMonth,
	getMonthGrid,
	isLeapYear,
	isSameDate,
	isValidDate,
	normalizeDate,
	parseIsoDate,
	todayDate,
} from "../components/_datetime"
import { BrDatePickerView } from "../components/date-picker-view/date-picker-view"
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

describe("BrDatePickerView", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("handles civil calendar math, leap years, Date helpers, and 6x7 month grids accurately", () => {
		expect(isLeapYear(2024)).toBe(true)
		expect(isLeapYear(1900)).toBe(false)
		expect(isLeapYear(2000)).toBe(true)
		expect(daysInMonth(2024, 2)).toBe(29)
		expect(daysInMonth(2025, 2)).toBe(28)
		expect(parseIsoDate("2026-02-29")).toBeUndefined()
		expect(parseIsoDate("2024-02-29")).toEqual({ year: 2024, month: 2, day: 29 })
		expect(addMonths({ year: 2026, month: 1, day: 31 }, 1)).toEqual({ year: 2026, month: 2, day: 28 })
		expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({ year: 2027, month: 1, day: 1 })

		const grid = getMonthGrid(2026, 12, 1)
		expect(grid.length).toBe(42)
		expect(grid[0]!.date).toBeInstanceOf(Date)
		expect(grid[0]!.date.getHours()).toBe(0)

		const early = createDate({ year: 42, month: 3, day: 7 })
		expect(early.getFullYear()).toBe(42)
		expect(early.getHours()).toBe(0)
		expect(dateToParts(early)).toEqual({ year: 42, month: 3, day: 7 })

		expect(isValidDate(new Date("invalid"))).toBe(false)
		expect(dateToParts(new Date("invalid"))).toBeUndefined()
		expect(normalizeDate(new Date("invalid"))).toBeUndefined()

		const afternoon = new Date(2026, 11, 15, 14, 30, 45, 500)
		const midnight = new Date(2026, 11, 15, 0, 0, 0, 0)
		expect(normalizeDate(afternoon)).toEqual(midnight)
		expect(compareDate(afternoon, midnight)).toBe(0)
		expect(isSameDate(afternoon, midnight)).toBe(true)
		expect(isSameDate(undefined, new Date("invalid"))).toBe(true)
		expect(isSameDate(midnight, undefined)).toBe(false)

		const today = todayDate()
		expect(today.getHours()).toBe(0)
		expect(today.getMinutes()).toBe(0)
	})

	it("renders calendar, selects dates, enforces min/max/isDateDisabled, and navigates months/years", () => {
		const value = new State<Date | undefined>(new Date(2026, 11, 15, 14, 30))
		const onSelect = vi.fn()
		const cal = new BrDatePickerView({
			value,
			min: new Date(2026, 11, 5, 23, 59),
			max: new Date(2026, 11, 25, 0, 0),
			isDateDisabled: (d) => isSameDate(d, new Date(2026, 11, 10)),
			showTodayButton: true,
			showClearButton: true,
			onSelect,
		})
		const root = cal.element() as unknown as MockElement

		expect(root.classList.contains(BrDatePickerView.Classes.DatePickerView)).toBe(true)
		expect(cal.displayYear).toBe(2026)
		expect(cal.displayMonth).toBe(12)
		expect(cal.value).toEqual(new Date(2026, 11, 15))

		const cells = findAll(root, el => el.getAttribute("role") === "gridcell")
		expect(cells.length).toBe(42)

		const cell15 = cells.find(c => c.getAttribute("data-date") === "2026-12-15")!
		expect(cell15.getAttribute("aria-selected")).toBe("true")

		const cell03 = cells.find(c => c.getAttribute("data-date") === "2026-12-03")!
		expect(cell03.disabled).toBe(true)

		const cell05 = cells.find(c => c.getAttribute("data-date") === "2026-12-05")!
		expect(cell05.disabled).toBe(false)

		const cell10 = cells.find(c => c.getAttribute("data-date") === "2026-12-10")!
		expect(cell10.disabled).toBe(true)

		const cell20 = cells.find(c => c.getAttribute("data-date") === "2026-12-20")!
		cell20.dispatchEvent({ type: "click" })
		expect(value.value).toEqual(new Date(2026, 11, 20))
		expect(onSelect).toHaveBeenCalledWith(new Date(2026, 11, 20), undefined)

		// Programmatic goToDate and .value setter with non-midnight/invalid Date
		cal.goToDate(new Date(2026, 10, 5, 16, 0))
		expect(cal.displayYear).toBe(2026)
		expect(cal.displayMonth).toBe(11)

		cal.value = new Date(2026, 11, 22, 18, 45)
		expect(value.value).toEqual(new Date(2026, 11, 22))
		expect(cal.displayYear).toBe(2026)
		expect(cal.displayMonth).toBe(12)

		// Drill up: days -> months -> years -> months -> days
		const titleBtn = findFirst(root, el => el.getAttribute("aria-label") === "Switch to month view")!
		titleBtn.dispatchEvent({ type: "click" })
		expect(cal.view).toBe("months")
		const monthCells = findAll(root, el => el.getAttribute("role") === "gridcell")
		expect(monthCells.length).toBe(12)

		const titleBtn2 = findFirst(root, el => el.getAttribute("aria-label") === "Switch to year view")!
		titleBtn2.dispatchEvent({ type: "click" })
		expect(cal.view).toBe("years")
		const yearCells = findAll(root, el => el.getAttribute("role") === "gridcell")
		expect(yearCells.length).toBe(12)
		yearCells[0]!.dispatchEvent({ type: "click" })
		expect(cal.view).toBe("months")

		const marBtn = findAll(root, el => el.getAttribute("role") === "gridcell")[2]!
		marBtn.dispatchEvent({ type: "click" })
		expect(cal.view).toBe("days")
		expect(cal.displayMonth).toBe(3)

		// Clear button
		const clearBtn = findFirst(root, el => el.tagName === "BUTTON" && el.textContent === "Clear")!
		clearBtn.dispatchEvent({ type: "click" })
		expect(value.value).toBeUndefined()

		// Invalid Date resets value cleanly
		cal.value = new Date("invalid")
		expect(cal.value).toBeUndefined()

		cal.remove()
	})

	it("supports range selection and hover preview", () => {
		const range = new State<readonly [Date | undefined, Date | undefined]>([undefined, undefined])
		const cal = new BrDatePickerView({
			selectionMode: BrDatePickerView.SelectionMode.Range,
			focusedDate: new Date(2026, 11, 1),
			range,
		})
		const root = cal.element() as unknown as MockElement

		const getCell = (d: string) => findFirst(root, el => el.getAttribute("data-date") === d)!

		getCell("2026-12-10").dispatchEvent({ type: "click" })
		expect(range.value).toEqual([new Date(2026, 11, 10), undefined])

		// Hover preview earlier than start normalizes visual range
		getCell("2026-12-07").dispatchEvent({ type: "pointerenter" })
		expect(getCell("2026-12-08").getAttribute("br:in-range")).toBe("")
		expect(getCell("2026-12-07").getAttribute("br:range-start")).toBe("")
		expect(getCell("2026-12-10").getAttribute("br:range-end")).toBe("")

		getCell("2026-12-06").dispatchEvent({ type: "click" })
		expect(range.value).toEqual([new Date(2026, 11, 6), new Date(2026, 11, 10)])
		expect(getCell("2026-12-08").getAttribute("br:in-range")).toBe("")

		// Programmatic range setter reverses out-of-order range and normalizes time
		cal.range = [new Date(2026, 11, 18, 20, 0), new Date(2026, 11, 12, 8, 0)]
		expect(cal.range).toEqual([new Date(2026, 11, 12), new Date(2026, 11, 18)])

		cal.remove()
	})

	it("supports view-only mode (selectable: false) allowing navigation while blocking selection", () => {
		const initial = new Date(2026, 11, 12)
		const value = new State<Date | undefined>(initial)
		const onSelect = vi.fn()
		const cal = new BrDatePickerView({
			value,
			selectable: false,
			showClearButton: true,
			onSelect,
		})
		const root = cal.element() as unknown as MockElement

		expect(root.getAttribute("br:readonly")).toBe("")
		const grid = findFirst(root, el => el.getAttribute("role") === "grid")!
		expect(grid.getAttribute("aria-readonly")).toBe("true")
		expect(findFirst(root, el => el.tagName === "BUTTON" && el.textContent === "Clear")).toBeUndefined()

		const cell18 = findFirst(root, el => el.getAttribute("data-date") === "2026-12-18")!
		expect(cell18.getAttribute("br:readonly")).toBe("")
		cell18.dispatchEvent({ type: "click" })
		expect(value.value).toEqual(new Date(2026, 11, 12))
		expect(onSelect).not.toHaveBeenCalled()

		// Keyboard navigation still navigates without selecting on Enter
		grid.dispatchEvent({ type: "keydown", key: "ArrowRight" })
		grid.dispatchEvent({ type: "keydown", key: "Enter" })
		expect(value.value).toEqual(new Date(2026, 11, 12))
		expect(onSelect).not.toHaveBeenCalled()

		// Next month navigation still works
		const nextBtn = findFirst(root, el => el.getAttribute("aria-label") === "Next")!
		nextBtn.dispatchEvent({ type: "click" })
		expect(cal.displayYear).toBe(2027)
		expect(cal.displayMonth).toBe(1)

		cal.remove()
	})

	it("supports keyboard navigation across days and months", () => {
		const value = new State<Date | undefined>(new Date(2026, 11, 30))
		const cal = new BrDatePickerView({ value })
		const root = cal.element() as unknown as MockElement
		const grid = findFirst(root, el => el.getAttribute("role") === "grid")!

		grid.dispatchEvent({ type: "keydown", key: "ArrowRight" })
		grid.dispatchEvent({ type: "keydown", key: "ArrowRight" })
		expect(cal.displayYear).toBe(2027)
		expect(cal.displayMonth).toBe(1)

		grid.dispatchEvent({ type: "keydown", key: "Enter" })
		expect(value.value).toEqual(new Date(2027, 0, 1))

		cal.remove()
	})
})
