import { beforeEach, describe, expect, it, vi } from "vitest"
import type { BrColorFormat } from "../components/color-picker-view"
import { MockElement } from "./_mock-dom"
import {
	BrColorPickerView,
	ColorFormat,
	formatColor,
	hslToRgb,
	hsvToRgb,
	isLightColor,
	parseColor,
	rgbToHex,
	rgbToHsl,
	rgbToHsv,
} from "../components/color-picker-view"
import { BrButton } from "../components/button"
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

describe("BrColorPickerView", () => {
	beforeEach(() => {
		document.body.replaceChildren()
		vi.unstubAllGlobals()
		vi.useRealTimers()
	})

	it("exports pure color parsing, conversion, formatting, and luminance helpers", () => {
		expect(parseColor("#abc")).toEqual({ r: 170, g: 187, b: 204, a: 1 })
		expect(parseColor("#ff000080")).toEqual({ r: 255, g: 0, b: 0, a: 0.5 })
		expect(parseColor("rgb(10, 20, 30)")).toEqual({ r: 10, g: 20, b: 30, a: 1 })
		expect(parseColor("rgba(10 20 30 / 25%)")).toEqual({ r: 10, g: 20, b: 30, a: 0.25 })
		expect(parseColor("hsl(120, 100%, 50%)")).toEqual({ r: 0, g: 255, b: 0, a: 1 })
		expect(parseColor("not-a-color")).toBeUndefined()

		const hsv = rgbToHsv({ r: 1, g: 66, b: 127, a: 1 })
		expect(hsvToRgb(hsv)).toEqual({ r: 1, g: 66, b: 127, a: 1 })

		const hsl = rgbToHsl({ r: 0, g: 255, b: 0, a: 1 })
		expect(hsl).toEqual({ h: 120, s: 100, l: 50, a: 1 })
		expect(hslToRgb(hsl)).toEqual({ r: 0, g: 255, b: 0, a: 1 })

		expect(rgbToHex({ r: 1, g: 66, b: 127, a: 0.5 }, true)).toBe("#01427f80")
		expect(formatColor({ r: 1, g: 66, b: 127, a: 1 }, ColorFormat.Rgb)).toBe("rgb(1, 66, 127)")
		expect(formatColor({ r: 0, g: 255, b: 0, a: 0.5 }, ColorFormat.Hsl, true))
			.toBe("hsla(120, 100%, 50%, 0.5)")
		expect(isLightColor({ r: 255, g: 255, b: 255, a: 1 })).toBe(true)
		expect(isLightColor({ r: 1, g: 66, b: 127, a: 1 })).toBe(false)
	})

	it("renders spectrum, hue slider, controls, and syncs reactive value", () => {
		const color = new State("#ff0000")
		const onChange = vi.fn()
		const view = new BrColorPickerView({ value: color, onChange })
		const root = view.element() as unknown as MockElement

		expect(root.classList.contains(BrColorPickerView.Classes.ColorPickerView)).toBe(true)
		expect(view.value).toBe("#ff0000")
		expect(view.rgba).toEqual({ r: 255, g: 0, b: 0, a: 1 })

		const spectrum = findFirst(root, el => el.getAttribute("br:spectrum") !== null)!
		expect(spectrum).toBeDefined()
		spectrum.rect = { left: 0, top: 0, right: 100, bottom: 100 }
		spectrum.dispatchEvent({ type: "pointerdown", button: 0, clientX: 50, clientY: 50, pointerId: 1 })
		spectrum.dispatchEvent({ type: "pointerup", pointerId: 1 })

		expect(view.hsv.s).toBe(50)
		expect(view.hsv.v).toBe(50)
		expect(onChange).toHaveBeenCalledTimes(1)

		// Keyboard navigation on spectrum
		spectrum.dispatchEvent({ type: "keydown", key: "ArrowRight", shiftKey: true })
		expect(view.hsv.s).toBe(60)
		spectrum.dispatchEvent({ type: "keydown", key: "ArrowUp" })
		expect(view.hsv.v).toBe(51)

		// Hue slider
		const hueInput = findFirst(
			root,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Hue"
		)!
		hueInput.value = "120"
		hueInput.dispatchEvent({ type: "input" })
		expect(view.hsv.h).toBe(120)
		expect(color.value).toBe(view.value)

		// External state update
		color.set("#0000ff")
		expect(view.rgba).toEqual({ r: 0, g: 0, b: 255, a: 1 })

		view.remove()
	})

	it("preserves Hue 360 on the slider without jumping to 0", () => {
		const view = new BrColorPickerView({ value: "#ff0000" })
		const root = view.element() as unknown as MockElement

		const hueWrap = findFirst(root, el => el.getAttribute("br:channel") === "hue")!
		const hueInput = findFirst(
			hueWrap,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Hue"
		)!
		const spectrum = findFirst(root, el => el.getAttribute("br:spectrum") !== null)!
		spectrum.rect = { left: 0, top: 0, right: 100, bottom: 100 }

		// Dragging Hue slider to 360 stays at 360 instead of jumping back to 0
		hueInput.value = "360"
		hueInput.dispatchEvent({ type: "input" })
		expect(hueInput.value).toBe("360")
		expect(hueWrap.style.getPropertyValue("--br-color-progress")).toBe("1")
		expect(view.rgba).toEqual({ r: 255, g: 0, b: 0, a: 1 })

		// Dragging inside the spectrum preserves Hue 360 on the slider
		spectrum.dispatchEvent({ type: "pointerdown", button: 0, clientX: 80, clientY: 20, pointerId: 1 })
		spectrum.dispatchEvent({ type: "pointerup", pointerId: 1 })
		expect(hueInput.value).toBe("360")
		expect(hueWrap.style.getPropertyValue("--br-color-progress")).toBe("1")

		view.remove()
	})

	it("supports alpha channel, format cycling, and single color input across HEX, RGB, and HSL", () => {
		const color = new State("#ff0000")
		const fmt = new State<BrColorFormat>(BrColorPickerView.Format.Hex)
		const view = new BrColorPickerView({
			value: color,
			format: fmt,
			alpha: true,
		})
		const root = view.element() as unknown as MockElement

		const alphaInput = findFirst(
			root,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Alpha"
		)!
		expect(alphaInput).toBeDefined()
		alphaInput.value = "50"
		alphaInput.dispatchEvent({ type: "input" })
		expect(view.rgba.a).toBe(0.5)
		expect(view.value).toBe("#ff000080")

		const controls = findFirst(root, el => el.getAttribute("br:controls") !== null)!
		const getColorInput = () => {
			const inputs = findAll(controls, el => el.tagName === "INPUT")
			expect(inputs.length).toBe(1)
			return inputs[0]!
		}

		expect(getColorInput().value).toBe("#ff000080")

		// Cycle format Hex -> Rgb -> Hsl
		const formatBtn = findFirst(
			root,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Switch color format"
		)!
		formatBtn.dispatchEvent({ type: "click" })
		expect(fmt.value).toBe("rgb")
		expect(color.value).toBe("rgba(255, 0, 0, 0.5)")
		expect(getColorInput().value).toBe("255, 0, 0, 0.5")

		// Shorthand RGB edit
		const rgbInput = getColorInput()
		rgbInput.value = "255, 128, 0, 0.25"
		rgbInput.dispatchEvent({ type: "change" })
		expect(view.rgba).toEqual({ r: 255, g: 128, b: 0, a: 0.25 })

		formatBtn.dispatchEvent({ type: "click" })
		expect(fmt.value).toBe("hsl")

		// Shorthand HSL edit (including L = 0 preserving H and S)
		const hslInput = getColorInput()
		hslInput.value = "120°, 100%, 50%, 0.5"
		hslInput.dispatchEvent({ type: "change" })
		expect(view.rgba).toEqual({ r: 0, g: 255, b: 0, a: 0.5 })

		hslInput.value = "210, 75%, 0%"
		hslInput.dispatchEvent({ type: "change" })
		expect(Math.round(view.hsl.h)).toBe(210)
		expect(Math.round(view.hsl.s)).toBe(75)
		expect(Math.round(view.hsl.l)).toBe(0)

		// Invalid input reverts cleanly
		hslInput.value = "not valid"
		hslInput.dispatchEvent({ type: "change" })
		expect(hslInput.value).toBe("210°, 75%, 0%")

		view.remove()
	})

	it("supports preset swatches, copy action with timer cleanup, eyedropper, disabled, and readOnly", async () => {
		vi.useFakeTimers()
		const writeText = vi.fn(() => Promise.resolve())
		vi.stubGlobal("navigator", { clipboard: { writeText } })
		vi.stubGlobal("window", {
			EyeDropper: class {
				public open() {
					return Promise.resolve({ sRGBHex: "#112233" })
				}
			},
		})

		const disabled = new State(false)
		const readOnly = new State(false)
		const view = new BrColorPickerView({
			value: "#01427f",
			swatches: ["#01427f", "#ffffff"],
			disabled,
			readOnly,
		})
		const root = view.element() as unknown as MockElement

		const swatches = findAll(root, el => el.getAttribute("br:swatches") !== null)[0]!
		const swatchBtns = findAll(swatches, el => el.tagName === "BUTTON")
		expect(swatchBtns.length).toBe(2)
		expect(swatchBtns[0]!.getAttribute("aria-pressed")).toBe("true")
		expect(swatchBtns[1]!.getAttribute("br:light")).toBe("")

		swatchBtns[1]!.dispatchEvent({ type: "click" })
		expect(view.value).toBe("#ffffff")
		expect(swatchBtns[1]!.getAttribute("aria-pressed")).toBe("true")

		const copyBtn = findFirst(
			root,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Copy color value"
		)!
		copyBtn.dispatchEvent({ type: "click" })
		await Promise.resolve()
		expect(writeText).toHaveBeenCalledWith("#ffffff")

		const eyeBtn = findFirst(
			root,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Pick color from screen"
		)!
		expect(eyeBtn).toBeDefined()
		eyeBtn.dispatchEvent({ type: "click" })
		await Promise.resolve()
		expect(view.value).toBe("#112233")

		readOnly.set(true)
		expect(root.getAttribute("br:readonly")).toBe("")
		swatchBtns[0]!.dispatchEvent({ type: "click" })
		expect(view.value).toBe("#112233")

		disabled.set(true)
		expect(root.getAttribute("br:disabled")).toBe("")

		view.remove()
		vi.advanceTimersByTime(2000)
	})

	it("isolates internal buttons from outer BrButton.Default and respects BrColorPickerView.Default", () => {
		const scoped = new BrColorPickerView.Default({
			alpha: true,
			format: BrColorPickerView.Format.Rgb,
		}, {}, [
			new BrButton.Default({ size: BrButton.Size.Large }, {}, [
				new BrColorPickerView({ value: "#336699" }),
			]),
		])
		const nodes = scoped.nodes()
		const viewEl = nodes.find(
			n => n instanceof MockElement && n.classList.contains("br:color-picker-view")
		) as unknown as MockElement
		expect(viewEl).toBeDefined()

		const alphaInput = findFirst(
			viewEl,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Alpha"
		)
		expect(alphaInput).toBeDefined()

		const formatBtn = findFirst(
			viewEl,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Switch color format"
		)!
		expect(formatBtn.getAttribute("br:size")).toBeNull()

		scoped.remove()
	})

	it("keeps indicator smooth and stutter-free at L < 50, L = 0, and hue changes at L = 0", () => {
		const value = new State("hsl(210, 80%, 50%)")
		const format = new State<BrColorFormat>(BrColorPickerView.Format.Hsl)
		const view = new BrColorPickerView({ value, format })
		const root = view.element() as unknown as MockElement

		expect(root.getAttribute("br:format")).toBe("hsl")

		const spectrum = findFirst(root, el => el.getAttribute("br:spectrum") !== null)!
		spectrum.rect = { left: 0, top: 0, right: 200, bottom: 100 }

		// Drag into L < 50 dark region (x = 73.5%, y = 74% -> S = 73.5, L = 26)
		spectrum.dispatchEvent({ type: "pointerdown", button: 0, clientX: 147, clientY: 74, pointerId: 1 })
		expect(root.style.getPropertyValue("--br-color-x")).toBe("73.5%")
		expect(root.style.getPropertyValue("--br-color-y")).toBe("74%")
		expect(Math.round(view.hsv.h)).toBe(210)

		// Drag along bottom edge where L = 0 (y = 100%)
		spectrum.dispatchEvent({ type: "pointermove", clientX: 120, clientY: 100, pointerId: 1 })
		expect(root.style.getPropertyValue("--br-color-x")).toBe("60%")
		expect(root.style.getPropertyValue("--br-color-y")).toBe("100%")
		expect(Math.round(view.hsv.h)).toBe(210)

		spectrum.dispatchEvent({ type: "pointermove", clientX: 40, clientY: 100, pointerId: 1 })
		expect(root.style.getPropertyValue("--br-color-x")).toBe("20%")
		expect(root.style.getPropertyValue("--br-color-y")).toBe("100%")
		expect(Math.round(view.hsv.h)).toBe(210)
		spectrum.dispatchEvent({ type: "pointerup", pointerId: 1 })

		// Adjust hue slider while L = 0: must preserve X and Y without jumping to 0%
		const hueInput = findFirst(
			root,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Hue"
		)!
		hueInput.value = "135"
		hueInput.dispatchEvent({ type: "input" })
		expect(root.style.getPropertyValue("--br-color-x")).toBe("20%")
		expect(root.style.getPropertyValue("--br-color-y")).toBe("100%")
		expect(Math.round(view.hsv.h)).toBe(135)

		// Same stutter-free check in HEX mode at V < 50 and V = 0
		format.set(BrColorPickerView.Format.Hex)
		expect(root.getAttribute("br:format")).toBe("hex")
		spectrum.dispatchEvent({ type: "pointerdown", button: 0, clientX: 150, clientY: 80, pointerId: 2 })
		expect(root.style.getPropertyValue("--br-color-x")).toBe("75%")
		expect(root.style.getPropertyValue("--br-color-y")).toBe("80%")
		spectrum.dispatchEvent({ type: "pointermove", clientX: 90, clientY: 100, pointerId: 2 })
		expect(root.style.getPropertyValue("--br-color-x")).toBe("45%")
		expect(root.style.getPropertyValue("--br-color-y")).toBe("100%")
		expect(Math.round(view.hsv.h)).toBe(135)
		spectrum.dispatchEvent({ type: "pointerup", pointerId: 2 })

		view.remove()
	})
})
