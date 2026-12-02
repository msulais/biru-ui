import { beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { BrLinearLoadingIndicator } from "../components/linear-loading-indicator"

describe("BrLinearLoadingIndicator", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrLinearLoadingIndicator.Classes.LinearLoadingIndicator).toBe(
			"br:linear-loading-indicator"
		)
		expect(BrLinearLoadingIndicator.Attributes).toEqual({
			Size: "br:size",
			Indeterminate: "br:indeterminate",
		})
		expect(BrLinearLoadingIndicator.CSSVars).toEqual({
			Progress: "--br-linear-loading-progress",
			Buffer: "--br-linear-loading-buffer",
			Height: "--br-linear-loading-height",
		})
		expect(BrLinearLoadingIndicator.Size).toEqual({
			Small: "small",
			Medium: "medium",
			Large: "large",
		})
	})

	it("renders indeterminate linear progressbar with buffer and primary bars", () => {
		const indicator = new BrLinearLoadingIndicator()
		const el = indicator.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:linear-loading-indicator")).toBe(true)
		expect(el.getAttribute("role")).toBe("progressbar")
		expect(el.getAttribute("aria-label")).toBe("Loading")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:indeterminate")).toBe("")
		expect(el.children.length).toBe(2)
		expect((el.children[0] as MockElement).tagName).toBe("SPAN")
		expect((el.children[1] as MockElement).tagName).toBe("SPAN")
		expect(indicator.isIndeterminate).toBe(true)

		indicator.remove()
	})

	it("supports reactive value, buffer, min/max clamping, and size", () => {
		const value = new State<number | undefined>(25)
		const buffer = new State<number | undefined>(75)
		const min = new State(0)
		const max = new State(100)
		const size = new State<"small" | "medium" | "large">(
			BrLinearLoadingIndicator.Size.Small
		)

		const indicator = new BrLinearLoadingIndicator({
			value,
			buffer,
			min,
			max,
			size,
			ariaLabel: "Upload",
		})
		const el = indicator.element() as unknown as MockElement

		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("br:indeterminate")).toBeNull()
		expect(el.getAttribute("aria-valuenow")).toBe("25")
		expect(el.style.getPropertyValue("--br-linear-loading-progress")).toBe("0.25")
		expect(el.style.getPropertyValue("--br-linear-loading-buffer")).toBe("0.75")
		expect(indicator.progress).toBe(0.25)
		expect(indicator.bufferProgress).toBe(0.75)

		max.set(50)
		expect(indicator.value).toBe(25)
		expect(indicator.progress).toBe(0.5)
		expect(indicator.buffer).toBe(50)
		expect(indicator.bufferProgress).toBe(1)

		size.set(BrLinearLoadingIndicator.Size.Large)
		expect(el.getAttribute("br:size")).toBe("large")

		value.set(undefined)
		expect(indicator.isIndeterminate).toBe(true)
		expect(el.getAttribute("br:indeterminate")).toBe("")
		expect(el.getAttribute("aria-valuenow")).toBeNull()
		expect(el.style.getPropertyValue("--br-linear-loading-progress")).toBe("")
		expect(el.style.getPropertyValue("--br-linear-loading-buffer")).toBe("1")

		buffer.set(undefined)
		expect(el.style.getPropertyValue("--br-linear-loading-buffer")).toBe("")

		indicator.remove()
	})

	it("supports BrLinearLoadingIndicator.Default and clean remove/reopen", () => {
		const indicator = new BrLinearLoadingIndicator({ value: 40 })
		const scope = new BrLinearLoadingIndicator.Default({
			size: BrLinearLoadingIndicator.Size.Small,
			min: 0,
			max: 80,
		}, {}, [indicator])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(...(scope.nodes() as unknown as Node[]))

		const el = indicator.element() as unknown as MockElement
		expect(el.getAttribute("br:size")).toBe("small")
		expect(indicator.progress).toBe(0.5)

		scope.remove()
		expect(el.removed).toBe(true)

		const reopened = indicator.element() as unknown as MockElement
		expect(reopened).not.toBe(el)
		indicator.remove()
	})
})
