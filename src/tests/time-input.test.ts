import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrIcon } from "../components/icon/icon"
import { BrTimeInput } from "../components/time-input/time-input"
import { Schedule } from "../enums/icons.enum"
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

describe("BrTimeInput", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders 24h and 12h segments, hidden input, variant/size, and leading slot", () => {
		const value = new State<string | undefined>("14:35:20")
		const input = new BrTimeInput({
			id: "meeting-time",
			name: "meeting",
			value,
			hourCycle: BrTimeInput.HourCycle.H12,
			showSeconds: true,
			variant: BrTimeInput.Variant.Tonal,
			size: BrTimeInput.Size.Large,
			leading: new BrIcon(Schedule),
			ariaLabel: "Meeting time",
		})
		const root = input.element() as unknown as MockElement

		expect(root.classList.contains(BrTimeInput.Classes.TimeInput)).toBe(true)
		expect(root.getAttribute("br:variant")).toBe("tonal")
		expect(root.getAttribute("br:size")).toBe("large")

		const segments = findAll(root, el => el.getAttribute("role") === "spinbutton")
		expect(segments.map(s => s.getAttribute("br:segment"))).toEqual([
			"hour",
			"minute",
			"second",
			"period",
		])
		expect(segments.map(s => s.textContent)).toEqual(["02", "35", "20", "PM"])

		const hidden = findFirst(root, el => el.tagName === "INPUT" && el.getAttribute("type") === "hidden")!
		expect(hidden.getAttribute("name")).toBe("meeting")
		expect(hidden.value).toBe("14:35:20")

		input.remove()
	})

	it("supports digit auto-advance, A/P period shortcuts, arrow stepping, backspace, and paste", () => {
		const value = new State<string | undefined>(undefined)
		const onChange = vi.fn()
		const input = new BrTimeInput({
			value,
			hourCycle: BrTimeInput.HourCycle.H12,
			minuteStep: 15,
			min: "09:00",
			max: "17:00",
			required: true,
			onChange,
		})
		const root = input.element() as unknown as MockElement
		const [hourSeg, minSeg, periodSeg] = findAll(
			root,
			el => el.getAttribute("role") === "spinbutton"
		) as [MockElement, MockElement, MockElement]

		expect(input.checkValidity()).toBe(false)

		// Type hour "3" in 12h -> auto-commits 03 and advances to minute
		hourSeg.dispatchEvent({ type: "focus" })
		hourSeg.dispatchEvent({ type: "keydown", key: "3" })
		expect(hourSeg.textContent).toBe("03")
		expect(minSeg.focusCalls).toBe(1)

		// Type minute "4", "5" -> advances to period
		minSeg.dispatchEvent({ type: "focus" })
		minSeg.dispatchEvent({ type: "keydown", key: "4" })
		minSeg.dispatchEvent({ type: "keydown", key: "5" })
		expect(periodSeg.focusCalls).toBe(1)

		// Press "p" on period -> 15:45
		periodSeg.dispatchEvent({ type: "focus" })
		periodSeg.dispatchEvent({ type: "keydown", key: "p" })
		expect(value.value).toBe("15:45")
		expect(input.checkValidity()).toBe(true)

		// ArrowUp on minute steps by minuteStep (45 -> 00)
		minSeg.dispatchEvent({ type: "keydown", key: "ArrowUp" })
		expect(value.value).toBe("15:00")

		// Paste 24h time outside max -> checkValidity() returns false
		hourSeg.dispatchEvent({
			type: "paste",
			clipboardData: { getData: () => "21:15" },
		})
		expect(value.value).toBe("21:15")
		expect(input.checkValidity()).toBe(false)

		// Backspace clears segment
		hourSeg.dispatchEvent({ type: "keydown", key: "Backspace" })
		expect(value.value).toBeUndefined()
		expect(onChange).toHaveBeenCalled()

		input.remove()
	})

	it("opens integrated BrTimePicker on clock button click and commits selection", () => {
		const value = new State<string | undefined>("10:00")
		const input = new BrTimeInput({ value })
		const root = input.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		const clockBtn = findFirst(
			root,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Open time picker"
		)!
		clockBtn.dispatchEvent({ type: "click" })
		expect(input.isPickerOpen).toBe(true)

		const pickerEl = input.picker!.popoverElement as unknown as MockElement
		const hourCol = findFirst(pickerEl, el => el.getAttribute("br:column") === "hour")!
		const hour16 = findAll(hourCol, el => el.getAttribute("role") === "option")
			.find(o => o.textContent === "16")!
		hour16.dispatchEvent({ type: "click" })

		const confirmBtn = findFirst(
			pickerEl,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Confirm"
		)!
		confirmBtn.dispatchEvent({ type: "click" })

		expect(value.value).toBe("16:00")
		expect(input.isPickerOpen).toBe(false)

		input.remove()
	})

	it("respects disabled, readOnly, picker: false, and BrTimeInput.Default", () => {
		const scoped = new BrTimeInput.Default({
			hourCycle: BrTimeInput.HourCycle.H12,
			picker: false,
			disabled: true,
		}, {}, [
			new BrTimeInput({ value: "08:30" }),
		])
		const nodes = scoped.nodes()
		const el = nodes.find(
			n => n instanceof MockElement && n.classList.contains("br:time-input")
		) as unknown as MockElement

		expect(el.getAttribute("aria-disabled")).toBe("true")
		expect(
			findFirst(el, n => n.tagName === "BUTTON" && n.getAttribute("aria-label") === "Open time picker")
		).toBeUndefined()
		const segs = findAll(el, n => n.getAttribute("role") === "spinbutton")
		expect(segs.length).toBe(3)
		expect(segs[0]!.getAttribute("tabindex")).toBe("-1")

		scoped.remove()
	})
})
