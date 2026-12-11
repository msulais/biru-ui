import { beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrElement } from "../components/element/element"
import { BrSlider } from "../components/slider/slider"
import { State } from "../utils/state"

function getParts(root: MockElement) {
	const input = root.children[0] as MockElement
	const track = root.children[1] as MockElement
	const fill = track.children[0] as MockElement
	const thumb = root.children[2] as MockElement
	const ticks = root.children.find(
		c => c instanceof MockElement && c.getAttribute("br:ticks") !== null
	) as MockElement | undefined
	const tooltip = root.children.find(
		c => c instanceof MockElement && c.getAttribute("br:tooltip") !== null
	) as MockElement | undefined
	return { input, track, fill, thumb, ticks, tooltip }
}

describe("BrSlider", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, CSSVars, Orientation, and TickPlacement constants", () => {
		expect(BrSlider.Classes.Slider).toBe("br:slider")
		expect(BrSlider.Attributes.Ticks).toBe("br:ticks")
		expect(BrSlider.Attributes.Tooltip).toBe("br:tooltip")
		expect(BrSlider.CSSVars.Progress).toBe("--br-slider-progress")
		expect(BrSlider.CSSVars.TrackSize).toBe("--br-slider-track-size")
		expect(BrSlider.CSSVars.ThumbSize).toBe("--br-slider-thumb-size")
		expect(BrSlider.CSSVars.DotSize).toBe("--br-slider-dot-size")
		expect(BrSlider.Orientation).toEqual({ Horizontal: "horizontal", Vertical: "vertical" })
		expect(BrSlider.TickPlacement).toEqual({ Top: "top", Bottom: "bottom", Both: "both" })
	})

	it("renders wrapper structure, overlaid range input, progress CSS var, and defaults", () => {
		const slider = new BrSlider()
		const root = slider.element() as unknown as MockElement
		const { input, track, fill, thumb, ticks, tooltip } = getParts(root)

		expect(root.tagName).toBe("DIV")
		expect(root.classList.contains("br:slider")).toBe(true)
		expect(root.children.length).toBe(3)
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0.5")

		expect(input.tagName).toBe("INPUT")
		expect(input.type).toBe("range")
		expect(input.getAttribute("type")).toBe("range")
		expect(input.getAttribute("min")).toBe("0")
		expect(input.getAttribute("max")).toBe("100")
		expect(input.getAttribute("step")).toBe("1")
		expect(input.getAttribute("aria-orientation")).toBe("horizontal")
		expect(input.value).toBe("50")
		expect(slider.input as unknown).toBe(input)

		expect(track.tagName).toBe("DIV")
		expect(track.getAttribute("aria-hidden")).toBe("true")
		expect(fill.tagName).toBe("SPAN")
		expect(thumb.tagName).toBe("SPAN")
		expect(thumb.getAttribute("aria-hidden")).toBe("true")
		expect(ticks).toBeUndefined()
		expect(tooltip).toBeUndefined()

		expect(slider.min).toBe(0)
		expect(slider.max).toBe(100)
		expect(slider.step).toBe(1)
		expect(slider.orientation).toBe("horizontal")
		expect(slider.value).toBe(50)
		expect(slider.progress).toBe(0.5)
	})

	it("routes id and ARIA/form attrs to inner input, applies bounds before value, decimal precision, step='any', and degenerate bounds", () => {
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
		const root = ranged.element() as unknown as MockElement
		const { input } = getParts(root)

		expect(root.getAttribute("id")).toBeNull()
		expect(input.getAttribute("id")).toBe("vol-id")
		expect(input.getAttribute("min")).toBe("100")
		expect(input.getAttribute("max")).toBe("500")
		expect(input.getAttribute("step")).toBe("50")
		expect(input.value).toBe("300")
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0.5")
		expect(ranged.progress).toBe(0.5)
		expect(input.getAttribute("name")).toBe("volume")
		expect(input.disabled).toBe(true)
		expect(input.getAttribute("aria-label")).toBe("Volume")
		expect(input.getAttribute("aria-labelledby")).toBe("vol-lbl")
		expect(input.getAttribute("aria-describedby")).toBe("vol-desc")
		expect(input.getAttribute("aria-valuetext")).toBe("300 Hz")
		expect(input.getAttribute("aria-invalid")).toBe("true")

		const decimal = new BrSlider({
			min: 0,
			max: 1,
			step: 0.1,
			value: 0.30000000000000004,
		})
		const decRoot = decimal.element() as unknown as MockElement
		const { input: decInput } = getParts(decRoot)
		expect(decimal.value).toBe(0.3)
		expect(decInput.value).toBe("0.3")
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
		const degRoot = degenerate.element() as unknown as MockElement
		const { input: degInput } = getParts(degRoot)
		expect(degenerate.value).toBe(50)
		expect(degInput.value).toBe("50")
		expect(degenerate.progress).toBe(0)
		expect(degRoot.style.getPropertyValue("--br-slider-progress")).toBe("0")
	})

	it("two-way syncs reactive value and progress CSS var on input and change events", () => {
		const value = new State(25)
		const slider = new BrSlider({ min: 0, max: 100, step: 5, value })
		const root = slider.element() as unknown as MockElement
		const { input } = getParts(root)

		expect(input.value).toBe("25")
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0.25")
		expect(slider.progress).toBe(0.25)

		value.set(78)
		expect(slider.value).toBe(80)
		expect(input.value).toBe("80")
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0.8")
		expect(slider.progress).toBe(0.8)

		input.value = "42"
		input.dispatchEvent({ type: "input" })
		expect(value.value).toBe(40)
		expect(input.value).toBe("40")
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0.4")
		expect(slider.progress).toBe(0.4)

		input.value = "63"
		input.dispatchEvent({ type: "change" })
		expect(value.value).toBe(65)
		expect(input.value).toBe("65")
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0.65")
		expect(slider.progress).toBe(0.65)
	})

	it("reacts to min/max/step updates and preserves unmanaged value on attr updates", () => {
		const min = new State(0)
		const max = new State(100)
		const step = new State<number | "any">(5)
		const value = new State(20)
		const slider = new BrSlider({ min, max, step, value })
		const root = slider.element() as unknown as MockElement
		const { input } = getParts(root)

		min.set(30)
		expect(input.getAttribute("min")).toBe("30")
		expect(slider.value).toBe(30)
		expect(value.value).toBe(30)
		expect(input.value).toBe("30")
		expect(slider.progress).toBe(0)
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0")

		max.set(130)
		expect(input.getAttribute("max")).toBe("130")
		expect(slider.value).toBe(30)
		expect(value.value).toBe(30)
		expect(slider.progress).toBe(0)

		value.set(80)
		expect(slider.progress).toBe(0.5)
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0.5")

		step.set(20)
		expect(input.getAttribute("step")).toBe("20")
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
		const unmanagedRoot = unmanaged.element() as unknown as MockElement
		const { input: unmanagedInput } = getParts(unmanagedRoot)

		unmanagedInput.value = "75"
		unmanagedInput.dispatchEvent({ type: "input" })
		disabled.set(true)
		ariaValueText.set("75%")
		ariaInvalid.set(true)

		expect(unmanaged.value).toBe(75)
		expect(unmanagedInput.value).toBe("75")
		expect(unmanagedInput.disabled).toBe(true)
		expect(unmanagedInput.getAttribute("aria-valuetext")).toBe("75%")
		expect(unmanagedInput.getAttribute("aria-invalid")).toBe("true")
	})

	it("supports getters/setters, stepUp()/stepDown(), and focus()/blur() forwarding", () => {
		const pre = new BrSlider({ min: 0, max: 10, step: 2 })
		expect(pre.value).toBe(6)

		pre.value = 15
		expect(pre.value).toBe(10)

		pre.stepDown(2)
		expect(pre.value).toBe(6)

		const root = pre.element() as unknown as MockElement
		const { input } = getParts(root)
		expect(input.value).toBe("6")
		expect(pre.progress).toBe(0.6)
		expect(root.style.getPropertyValue("--br-slider-progress")).toBe("0.6")

		expect(pre.stepUp()).toBe(8)
		expect(pre.stepUp(3)).toBe(10)
		expect(pre.stepDown(10)).toBe(0)
		expect(input.value).toBe("0")
		expect(pre.progress).toBe(0)

		pre.focus()
		pre.blur()
		expect(input.focusCalls).toBe(1)
		expect(input.blurCalls).toBe(1)

		const dec = new BrSlider({ min: 0, max: 1, step: 0.1, value: 0.2 })
		dec.element()
		expect(dec.stepUp()).toBe(0.3)

		const anyStep = new BrSlider({ min: 0, max: 10, step: "any", value: 4.5 })
		anyStep.element()
		expect(anyStep.stepUp(2)).toBe(6.5)
		expect(anyStep.stepDown(3)).toBe(3.5)
	})

	it("supports reactive orientation presets with valid fallback", () => {
		const orientation = new State<any>(BrSlider.Orientation.Vertical)
		const slider = new BrSlider({ orientation })
		const root = slider.element() as unknown as MockElement
		const { input } = getParts(root)

		expect(slider.orientation).toBe("vertical")
		expect(input.getAttribute("aria-orientation")).toBe("vertical")

		orientation.set("diagonal")
		expect(slider.orientation).toBe("horizontal")
		expect(input.getAttribute("aria-orientation")).toBe("horizontal")
	})

	it("renders, updates, and caps tick marks across step, custom intervals, and placements", () => {
		const min = new State(0)
		const max = new State(100)
		const step = new State<number | "any">(25)
		const ticks = new State<boolean | number>(true)
		const tickPlacement = new State<any>(BrSlider.TickPlacement.Top)
		const slider = new BrSlider({ min, max, step, ticks, tickPlacement })
		const root = slider.element() as unknown as MockElement

		let parts = getParts(root)
		expect(parts.ticks).toBeDefined()
		expect(parts.ticks!.getAttribute("aria-hidden")).toBe("true")
		expect(parts.ticks!.getAttribute("br:ticks")).toBe("top")
		expect(parts.ticks!.children.length).toBe(5)
		expect((parts.ticks!.children[0] as MockElement).style.getPropertyValue("--br-slider-tick")).toBe("0")
		expect((parts.ticks!.children[2] as MockElement).style.getPropertyValue("--br-slider-tick")).toBe("0.5")
		expect((parts.ticks!.children[4] as MockElement).style.getPropertyValue("--br-slider-tick")).toBe("1")

		// step='any' suppresses ticks: true, while numeric ticks interval still works
		step.set("any")
		parts = getParts(root)
		expect(parts.ticks).toBeUndefined()

		ticks.set(50)
		tickPlacement.set(BrSlider.TickPlacement.Bottom)
		parts = getParts(root)
		expect(parts.ticks).toBeDefined()
		expect(parts.ticks!.getAttribute("br:ticks")).toBe("bottom")
		expect(parts.ticks!.children.length).toBe(3)

		// Invalid placement falls back to 'both'
		tickPlacement.set("invalid")
		parts = getParts(root)
		expect(parts.ticks!.getAttribute("br:ticks")).toBe("both")

		// Safety cap (> 100 intervals) removes ticks
		ticks.set(0.5)
		parts = getParts(root)
		expect(parts.ticks).toBeUndefined()

		// Bounds change rebuilds ticks
		max.set(10)
		parts = getParts(root)
		expect(parts.ticks).toBeDefined()
		expect(parts.ticks!.children.length).toBe(21)

		ticks.set(false)
		parts = getParts(root)
		expect(parts.ticks).toBeUndefined()
	})

	it("renders optional value tooltip with formatTooltip and keeps it synced", () => {
		const value = new State(40)
		const tooltip = new State(false)
		const slider = new BrSlider({
			value,
			tooltip,
			formatTooltip: (v) => `${v}%`,
		})
		const root = slider.element() as unknown as MockElement
		const { input } = getParts(root)

		expect(getParts(root).tooltip).toBeUndefined()

		tooltip.set(true)
		const tipEl = getParts(root).tooltip
		expect(tipEl).toBeDefined()
		expect(tipEl!.getAttribute("br:tooltip")).toBe("")
		expect(tipEl!.getAttribute("aria-hidden")).toBe("true")
		expect(tipEl!.textContent).toBe("40%")

		value.set(75)
		expect(tipEl!.textContent).toBe("75%")

		input.value = "90"
		input.dispatchEvent({ type: "input" })
		expect(tipEl!.textContent).toBe("90%")

		tooltip.set(false)
		expect(getParts(root).tooltip).toBeUndefined()
	})

	it("supports inputEvents on <input>, events on wrapper, and parts customization", () => {
		const inputEventsLog: { type: string; target: unknown; currentTarget: unknown }[] = []
		const wrapperClicks: unknown[] = []
		const slider = new BrSlider({
			ticks: true,
			step: 25,
			tooltip: true,
			events: {
				click: (ev) => wrapperClicks.push(ev.currentTarget),
			},
			inputEvents: {
				input: (ev) => {
					inputEventsLog.push({
						type: "input",
						target: ev.target,
						currentTarget: ev.currentTarget,
					})
				},
				change: (ev) => {
					inputEventsLog.push({
						type: "change",
						target: ev.target,
						currentTarget: ev.currentTarget,
					})
				},
			},
			parts: {
				input: { attributes: { "data-part": "input" } },
				track: { attributes: { "data-part": "track" } },
				fill: { attributes: { "data-part": "fill" } },
				thumb: { attributes: { "data-part": "thumb" } },
				ticks: { attributes: { "data-part": "ticks" } },
				tooltip: { attributes: { "data-part": "tooltip" } },
			},
		})
		const root = slider.element() as unknown as MockElement
		const { input, track, fill, thumb, ticks, tooltip } = getParts(root)

		expect(input.getAttribute("data-part")).toBe("input")
		expect(track.getAttribute("data-part")).toBe("track")
		expect(fill.getAttribute("data-part")).toBe("fill")
		expect(thumb.getAttribute("data-part")).toBe("thumb")
		expect(ticks!.getAttribute("data-part")).toBe("ticks")
		expect(tooltip!.getAttribute("data-part")).toBe("tooltip")

		input.value = "75"
		input.dispatchEvent({ type: "input" })
		input.dispatchEvent({ type: "change" })

		expect(inputEventsLog).toEqual([
			{ type: "input", target: input, currentTarget: input },
			{ type: "change", target: input, currentTarget: input },
		])

		root.dispatchEvent({ type: "click" })
		expect(wrapperClicks).toEqual([root])
	})

	it("cleans up listeners and subscriptions on remove() and recreates cleanly", () => {
		const min = new State(0)
		const max = new State(100)
		const value = new State(40)
		const disabled = new State(false)
		const ticks = new State<boolean | number>(true)
		const tooltip = new State(true)

		const slider = new BrSlider({ min, max, step: 20, value, disabled, ticks, tooltip })
		const root1 = slider.element() as unknown as MockElement
		const parts1 = getParts(root1)

		slider.remove()
		expect(root1.removed).toBe(true)
		expect(parts1.input.removed).toBe(true)
		expect(parts1.track.removed).toBe(true)
		expect(parts1.fill.removed).toBe(true)
		expect(parts1.thumb.removed).toBe(true)
		expect(parts1.ticks!.removed).toBe(true)
		expect(parts1.tooltip!.removed).toBe(true)
		expect(parts1.input.eventListeners.get("input")?.size ?? 0).toBe(0)
		expect(parts1.input.eventListeners.get("change")?.size ?? 0).toBe(0)

		// Teardown must not overwrite external States
		expect(value.value).toBe(40)

		value.set(80)
		max.set(200)
		disabled.set(true)
		expect(parts1.input.value).toBe("40")
		expect(parts1.input.disabled).toBe(false)

		const root2 = slider.element() as unknown as MockElement
		const parts2 = getParts(root2)
		expect(root2).not.toBe(root1)
		expect(parts2.input.value).toBe("80")
		expect(parts2.input.getAttribute("max")).toBe("200")
		expect(parts2.input.disabled).toBe(true)
		expect(parts2.tooltip?.textContent).toBe("80")
		expect(parts2.ticks?.children.length).toBe(11)
		expect(slider.progress).toBe(0.4)
		expect(root2.style.getPropertyValue("--br-slider-progress")).toBe("0.4")
	})

	it("extends BrElement with reactive id (routed to input), className, and attributes", () => {
		const id = new State<string | undefined>("vol-slider")
		const cls = new State<string | undefined>("accent-slider")
		const attr = new State<string | undefined>("high")
		const slider = new BrSlider({
			id,
			className: cls,
			attributes: { "data-level": attr },
		})

		expect(slider).toBeInstanceOf(BrElement)
		const root = slider.element() as unknown as MockElement
		const { input } = getParts(root)
		expect(root.classList.contains("br:slider")).toBe(true)
		expect(root.classList.contains("accent-slider")).toBe(true)
		expect(root.getAttribute("id")).toBeNull()
		expect(input.getAttribute("id")).toBe("vol-slider")
		expect(root.getAttribute("data-level")).toBe("high")

		cls.set("muted-slider")
		attr.set("low")
		id.set("vol-slider-2")
		expect(root.classList.contains("br:slider")).toBe(true)
		expect(root.classList.contains("accent-slider")).toBe(false)
		expect(root.classList.contains("muted-slider")).toBe(true)
		expect(root.getAttribute("data-level")).toBe("low")
		expect(input.getAttribute("id")).toBe("vol-slider-2")

		slider.remove()
		cls.set("after-remove")
		expect(root.classList.contains("after-remove")).toBe(false)

		const reopened = slider.element() as unknown as MockElement
		expect(reopened.classList.contains("after-remove")).toBe(true)
		slider.remove()
	})
})
