import { beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrElement } from "../components/element"
import { BrSlider } from "../components/slider"
import { State } from "../utils/state"

describe("BrSlider", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes constants", () => {
		expect(BrSlider.Classes.Slider).toBe("br:slider")
	})

	it("renders range input element with class br:slider and defaults", () => {
		const slider = new BrSlider()
		const el = slider.element() as unknown as MockElement

		expect(el.tagName).toBe("INPUT")
		expect(el.type).toBe("range")
		expect(el.getAttribute("type")).toBe("range")
		expect(el.classList.contains("br:slider")).toBe(true)
		expect(el.children.length).toBe(0)
		expect(el.getAttribute("min")).toBe("0")
		expect(el.getAttribute("max")).toBe("100")
		expect(el.getAttribute("step")).toBe("1")
		expect(el.value).toBe("50")

		expect(slider.min).toBe(0)
		expect(slider.max).toBe(100)
		expect(slider.step).toBe(1)
		expect(slider.value).toBe(50)
		expect(slider.progress).toBe(0.5)
	})

	it("applies bounds before value, decimal precision, step='any', and degenerate bounds", () => {
		const ranged = new BrSlider({
			min: 100,
			max: 500,
			step: 50,
			value: 300,
			id: "vol-id",
			name: "volume",
			disabled: true,
			ariaLabel: "Volume",
			ariaLabelledBy: "vol-lbl",
			ariaDescribedBy: "vol-desc",
			ariaValueText: "300 Hz",
			ariaInvalid: true,
		})
		const rangedEl = ranged.element() as unknown as MockElement

		expect(rangedEl.getAttribute("min")).toBe("100")
		expect(rangedEl.getAttribute("max")).toBe("500")
		expect(rangedEl.getAttribute("step")).toBe("50")
		expect(rangedEl.value).toBe("300")
		expect(ranged.progress).toBe(0.5)
		expect(rangedEl.getAttribute("id")).toBe("vol-id")
		expect(rangedEl.getAttribute("name")).toBe("volume")
		expect(rangedEl.disabled).toBe(true)
		expect(rangedEl.getAttribute("aria-label")).toBe("Volume")
		expect(rangedEl.getAttribute("aria-labelledby")).toBe("vol-lbl")
		expect(rangedEl.getAttribute("aria-describedby")).toBe("vol-desc")
		expect(rangedEl.getAttribute("aria-valuetext")).toBe("300 Hz")
		expect(rangedEl.getAttribute("aria-invalid")).toBe("true")

		const decimal = new BrSlider({
			min: 0,
			max: 1,
			step: 0.1,
			value: 0.30000000000000004,
		})
		const decimalEl = decimal.element() as unknown as MockElement
		expect(decimal.value).toBe(0.3)
		expect(decimalEl.value).toBe("0.3")
		expect(decimal.progress).toBeCloseTo(0.3)

		const continuous = new BrSlider({
			min: 0,
			max: 10,
			step: "any",
			value: 3.1415,
		})
		continuous.element()
		expect(continuous.step).toBe("any")
		expect(continuous.value).toBe(3.1415)
		expect(continuous.progress).toBeCloseTo(0.31415)

		const degenerate = new BrSlider({ min: 50, max: 20, value: 80 })
		const degEl = degenerate.element() as unknown as MockElement
		expect(degenerate.value).toBe(50)
		expect(degEl.value).toBe("50")
		expect(degenerate.progress).toBe(0)
	})

	it("two-way syncs reactive value on input and change events", () => {
		const value = new State(25)
		const slider = new BrSlider({ min: 0, max: 100, step: 5, value })
		const el = slider.element() as unknown as MockElement

		expect(el.value).toBe("25")
		expect(slider.progress).toBe(0.25)

		value.set(78)
		expect(slider.value).toBe(80)
		expect(el.value).toBe("80")
		expect(slider.progress).toBe(0.8)

		el.value = "42"
		el.dispatchEvent({ type: "input" })
		expect(value.value).toBe(40)
		expect(el.value).toBe("40")
		expect(slider.progress).toBe(0.4)

		el.value = "63"
		el.dispatchEvent({ type: "change" })
		expect(value.value).toBe(65)
		expect(el.value).toBe("65")
		expect(slider.progress).toBe(0.65)
	})

	it("reacts to min/max/step updates and preserves unmanaged value on attr updates", () => {
		const min = new State(0)
		const max = new State(100)
		const step = new State<number | "any">(5)
		const value = new State(20)
		const slider = new BrSlider({ min, max, step, value })
		const el = slider.element() as unknown as MockElement

		min.set(30)
		expect(el.getAttribute("min")).toBe("30")
		expect(slider.value).toBe(30)
		expect(value.value).toBe(30)
		expect(el.value).toBe("30")
		expect(slider.progress).toBe(0)

		max.set(130)
		expect(el.getAttribute("max")).toBe("130")
		expect(slider.value).toBe(30)
		expect(value.value).toBe(30)
		expect(slider.progress).toBe(0)

		value.set(80)
		expect(slider.progress).toBe(0.5)

		step.set(20)
		expect(el.getAttribute("step")).toBe("20")
		expect(slider.value).toBe(90)
		expect(value.value).toBe(90)
		expect(slider.progress).toBe(0.6)

		max.set(60)
		expect(slider.value).toBe(50)
		expect(value.value).toBe(50)

		// Unmanaged value must survive unrelated reactive attribute updates
		const disabled = new State(false)
		const ariaValueText = new State<string | undefined>("20%")
		const ariaInvalid = new State(false)
		const unmanaged = new BrSlider({
			value: 20,
			disabled,
			ariaValueText,
			ariaInvalid,
		})
		const unmanagedEl = unmanaged.element() as unknown as MockElement

		unmanagedEl.value = "75"
		unmanagedEl.dispatchEvent({ type: "input" })
		disabled.set(true)
		ariaValueText.set("75%")
		ariaInvalid.set(true)

		expect(unmanaged.value).toBe(75)
		expect(unmanagedEl.value).toBe("75")
		expect(unmanagedEl.disabled).toBe(true)
		expect(unmanagedEl.getAttribute("aria-valuetext")).toBe("75%")
		expect(unmanagedEl.getAttribute("aria-invalid")).toBe("true")
	})

	it("supports getters/setters and stepUp()/stepDown() before and after mount", () => {
		const pre = new BrSlider({ min: 0, max: 10, step: 2 })
		expect(pre.value).toBe(6)

		pre.value = 15
		expect(pre.value).toBe(10)

		pre.stepDown(2)
		expect(pre.value).toBe(6)

		const el = pre.element() as unknown as MockElement
		expect(el.value).toBe("6")
		expect(pre.progress).toBe(0.6)

		expect(pre.stepUp()).toBe(8)
		expect(pre.stepUp(3)).toBe(10)
		expect(pre.stepDown(10)).toBe(0)
		expect(el.value).toBe("0")
		expect(pre.progress).toBe(0)

		const dec = new BrSlider({ min: 0, max: 1, step: 0.1, value: 0.2 })
		dec.element()
		expect(dec.stepUp()).toBe(0.3)

		const anyStep = new BrSlider({ min: 0, max: 10, step: "any", value: 4.5 })
		anyStep.element()
		expect(anyStep.stepUp(2)).toBe(6.5)
		expect(anyStep.stepDown(3)).toBe(3.5)
	})

	it("fires input and change events directly on the range input element", () => {
		const events: { type: string; target: unknown; currentTarget: unknown }[] = []
		const slider = new BrSlider({
			events: {
				input: (ev) => {
					events.push({
						type: "input",
						target: ev.target,
						currentTarget: ev.currentTarget,
					})
				},
				change: (ev) => {
					events.push({
						type: "change",
						target: ev.target,
						currentTarget: ev.currentTarget,
					})
				},
			},
		})
		const el = slider.element() as unknown as MockElement

		el.value = "70"
		el.dispatchEvent({ type: "input" })
		el.dispatchEvent({ type: "change" })

		expect(events).toEqual([
			{ type: "input", target: el, currentTarget: el },
			{ type: "change", target: el, currentTarget: el },
		])
	})

	it("cleans up listeners and subscriptions on remove() and recreates cleanly", () => {
		const min = new State(0)
		const max = new State(100)
		const value = new State(40)
		const disabled = new State(false)

		const slider = new BrSlider({ min, max, value, disabled })
		const el1 = slider.element() as unknown as MockElement

		slider.remove()
		expect(el1.removed).toBe(true)
		expect(el1.eventListeners.get("input")?.size ?? 0).toBe(0)
		expect(el1.eventListeners.get("change")?.size ?? 0).toBe(0)

		// Teardown must not overwrite external States
		expect(value.value).toBe(40)

		value.set(80)
		max.set(200)
		disabled.set(true)
		expect(el1.value).toBe("40")
		expect(el1.disabled).toBe(false)

		const el2 = slider.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		expect(el2.value).toBe("80")
		expect(el2.getAttribute("max")).toBe("200")
		expect(el2.disabled).toBe(true)
		expect(slider.progress).toBe(0.4)
	})

	it("extends BrElement with reactive id, className, and attributes", () => {
		const id = new State<string | undefined>("vol-slider")
		const cls = new State<string | undefined>("accent-slider")
		const attr = new State<string | undefined>("high")
		const slider = new BrSlider({
			id,
			className: cls,
			attributes: { "data-level": attr },
		})

		expect(slider).toBeInstanceOf(BrElement)
		const el = slider.element() as unknown as MockElement
		expect(el.classList.contains("br:slider")).toBe(true)
		expect(el.classList.contains("accent-slider")).toBe(true)
		expect(el.getAttribute("id")).toBe("vol-slider")
		expect(el.getAttribute("data-level")).toBe("high")

		cls.set("muted-slider")
		attr.set("low")
		id.set("vol-slider-2")
		expect(el.classList.contains("br:slider")).toBe(true)
		expect(el.classList.contains("accent-slider")).toBe(false)
		expect(el.classList.contains("muted-slider")).toBe(true)
		expect(el.getAttribute("data-level")).toBe("low")
		expect(el.getAttribute("id")).toBe("vol-slider-2")

		slider.remove()
		cls.set("after-remove")
		expect(el.classList.contains("after-remove")).toBe(false)

		const reopened = slider.element() as unknown as MockElement
		expect(reopened.classList.contains("after-remove")).toBe(true)
		slider.remove()
	})
})
