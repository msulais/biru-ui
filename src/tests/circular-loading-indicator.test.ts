import { beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { BrCircularLoadingIndicator } from "../components/circular-loading-indicator"

describe("BrCircularLoadingIndicator", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrCircularLoadingIndicator.Classes.CircularLoadingIndicator).toBe(
			"br:circular-loading-indicator"
		)
		expect(BrCircularLoadingIndicator.Attributes).toEqual({
			Size: "br:size",
			Indeterminate: "br:indeterminate",
		})
		expect(BrCircularLoadingIndicator.CSSVars).toEqual({
			Progress: "--br-circular-loading-progress",
			Size: "--br-circular-loading-size",
			Thickness: "--br-circular-loading-thickness",
		})
		expect(BrCircularLoadingIndicator.Size).toEqual({
			Small: "small",
			Medium: "medium",
			Large: "large",
		})
	})

	it("renders indeterminate progressbar with SVG circles by default", () => {
		const indicator = new BrCircularLoadingIndicator()
		const el = indicator.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:circular-loading-indicator")).toBe(true)
		expect(el.getAttribute("role")).toBe("progressbar")
		expect(el.getAttribute("aria-label")).toBe("Loading")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:indeterminate")).toBe("")
		expect(el.getAttribute("aria-valuenow")).toBeNull()
		expect(indicator.isIndeterminate).toBe(true)
		expect(indicator.value).toBeUndefined()
		expect(indicator.progress).toBe(0)

		const svg = el.children[0] as MockElement
		expect(svg.tagName).toBe("SVG")
		expect(svg.getAttribute("viewBox")).toBe("0 0 36 36")
		expect(svg.children.length).toBe(2)

		indicator.remove()
	})

	it("supports reactive transition between indeterminate and clamped determinate progress", () => {
		const value = new State<number | undefined>(undefined)
		const min = new State(10)
		const max = new State(50)
		const size = new State<"small" | "medium" | "large">(
			BrCircularLoadingIndicator.Size.Small
		)
		const valueText = new State<string | undefined>(undefined)

		const indicator = new BrCircularLoadingIndicator({
			value,
			min,
			max,
			size,
			ariaLabel: "Syncing",
			ariaValueText: valueText,
		})
		const el = indicator.element() as unknown as MockElement

		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("aria-label")).toBe("Syncing")
		expect(el.getAttribute("br:indeterminate")).toBe("")

		value.set(30)
		expect(indicator.isIndeterminate).toBe(false)
		expect(indicator.value).toBe(30)
		expect(indicator.progress).toBe(0.5)
		expect(el.getAttribute("br:indeterminate")).toBeNull()
		expect(el.getAttribute("aria-valuemin")).toBe("10")
		expect(el.getAttribute("aria-valuemax")).toBe("50")
		expect(el.getAttribute("aria-valuenow")).toBe("30")
		expect(el.style.getPropertyValue("--br-circular-loading-progress")).toBe("0.5")

		// Clamping outside [min, max]
		value.set(999)
		expect(indicator.value).toBe(50)
		expect(indicator.progress).toBe(1)
		expect(el.getAttribute("aria-valuenow")).toBe("50")

		valueText.set("100%")
		expect(el.getAttribute("aria-valuetext")).toBe("100%")

		size.set(BrCircularLoadingIndicator.Size.Large)
		expect(el.getAttribute("br:size")).toBe("large")

		// Return to indeterminate
		value.set(undefined)
		expect(indicator.isIndeterminate).toBe(true)
		expect(el.getAttribute("br:indeterminate")).toBe("")
		expect(el.getAttribute("aria-valuenow")).toBeNull()
		expect(el.style.getPropertyValue("--br-circular-loading-progress")).toBe("")

		indicator.remove()
	})

	it("supports BrCircularLoadingIndicator.Default and clean remove/reopen", () => {
		const indicator = new BrCircularLoadingIndicator({ value: 25 })
		const scope = new BrCircularLoadingIndicator.Default({
			size: BrCircularLoadingIndicator.Size.Large,
			min: 0,
			max: 50,
			ariaLabel: "Downloading",
		}, {}, [indicator])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(...(scope.nodes() as unknown as Node[]))

		const el = indicator.element() as unknown as MockElement
		expect(el.getAttribute("br:size")).toBe("large")
		expect(el.getAttribute("aria-label")).toBe("Downloading")
		expect(indicator.progress).toBe(0.5)

		scope.remove()
		expect(el.removed).toBe(true)

		const reopened = indicator.element() as unknown as MockElement
		expect(reopened).not.toBe(el)
		expect(reopened.classList.contains("br:circular-loading-indicator")).toBe(true)
		indicator.remove()
	})
})
