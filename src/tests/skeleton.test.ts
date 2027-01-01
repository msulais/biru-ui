import { compile } from "sass"
import { beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { BrElement } from "../components/element/element"
import { BrSkeleton } from "../components/skeleton/skeleton"

describe("BrSkeleton", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrSkeleton.Classes.Skeleton).toBe("br:skeleton")
		expect(BrSkeleton.Attributes).toEqual({
			Variant: "br:variant",
			Animation: "br:animation",
			Loading: "br:loading",
			Lines: "br:lines",
			Inline: "br:inline",
			HasChildren: "br:has-children",
			AspectRatio: "br:aspect-ratio",
		})
		expect(BrSkeleton.CSSVars).toEqual({
			Width: "--br-skeleton-width",
			Height: "--br-skeleton-height",
			AspectRatio: "--br-skeleton-aspect-ratio",
			BorderRadius: "--br-skeleton-border-radius",
			LineGap: "--br-skeleton-line-gap",
			LastLineWidth: "--br-skeleton-last-line-width",
			BaseColor: "--br-skeleton-color",
			HighlightColor: "--br-skeleton-highlight-color",
		})
		expect(BrSkeleton.Variant).toEqual({
			Text: "text",
			Rectangular: "rectangular",
			Rounded: "rounded",
			Circular: "circular",
		})
		expect(BrSkeleton.Animation).toEqual({
			Shimmer: "shimmer",
			Pulse: "pulse",
			None: "none",
		})
	})

	it("renders a decorative standalone text shimmer skeleton by default", () => {
		const skeleton = new BrSkeleton()
		const el = skeleton.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:skeleton")).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("text")
		expect(el.getAttribute("br:animation")).toBe("shimmer")
		expect(el.getAttribute("br:loading")).toBe("")
		expect(el.getAttribute("br:lines")).toBeNull()
		expect(el.getAttribute("br:inline")).toBeNull()
		expect(el.getAttribute("br:has-children")).toBeNull()
		expect(el.getAttribute("aria-hidden")).toBe("true")
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-busy")).toBeNull()
		expect(el.children.length).toBe(0)

		expect(skeleton.variant).toBe("text")
		expect(skeleton.animation).toBe("shimmer")
		expect(skeleton.loading).toBe(true)
		expect(skeleton.lines).toBe(1)
		expect(skeleton.inline).toBe(false)
		expect(skeleton.hasChildren).toBe(false)

		skeleton.remove()
	})

	it("updates variant, animation, loading, inline, and sizing CSS vars reactively", () => {
		const variant = new State<"text" | "rectangular" | "rounded" | "circular">(
			BrSkeleton.Variant.Rounded
		)
		const animation = new State<"shimmer" | "pulse" | "none">(
			BrSkeleton.Animation.Pulse
		)
		const loading = new State(true)
		const width = new State<number | string | undefined>(160)
		const height = new State<number | string | undefined>("4rem")
		const aspectRatio = new State<string | undefined>("16 / 9")
		const radius = new State<number | string | undefined>(12)
		const inline = new State(true)

		const skeleton = new BrSkeleton({
			variant,
			animation,
			loading,
			width,
			height,
			aspectRatio,
			radius,
			inline,
		})
		const el = skeleton.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("rounded")
		expect(el.getAttribute("br:animation")).toBe("pulse")
		expect(el.getAttribute("br:loading")).toBe("")
		expect(el.getAttribute("br:inline")).toBe("")
		expect(el.getAttribute("br:aspect-ratio")).toBe("")
		expect(el.style.getPropertyValue("--br-skeleton-width")).toBe("160px")
		expect(el.style.getPropertyValue("--br-skeleton-height")).toBe("4rem")
		expect(el.style.getPropertyValue("--br-skeleton-aspect-ratio")).toBe("16 / 9")
		expect(el.style.getPropertyValue("--br-skeleton-border-radius")).toBe("12px")

		variant.set(BrSkeleton.Variant.Circular)
		animation.set(BrSkeleton.Animation.None)
		width.set("3rem")
		height.set(undefined)
		aspectRatio.set(undefined)
		radius.set(undefined)
		inline.set(false)

		expect(el.getAttribute("br:variant")).toBe("circular")
		expect(el.getAttribute("br:animation")).toBe("none")
		expect(el.getAttribute("br:inline")).toBeNull()
		expect(el.getAttribute("br:aspect-ratio")).toBeNull()
		expect(el.style.getPropertyValue("--br-skeleton-width")).toBe("3rem")
		expect(el.style.getPropertyValue("--br-skeleton-height")).toBe("")
		expect(el.style.getPropertyValue("--br-skeleton-aspect-ratio")).toBe("")
		expect(el.style.getPropertyValue("--br-skeleton-border-radius")).toBe("")

		loading.set(false)
		expect(skeleton.loading).toBe(false)
		expect(el.getAttribute("br:loading")).toBeNull()

		skeleton.remove()
	})

	it("preserves user style CSS variables when dedicated sizing options are omitted", () => {
		const skeleton = new BrSkeleton({
			style: {
				"--br-skeleton-width": "12rem",
				"--br-skeleton-last-line-width": "50%",
			},
			lines: 2,
		})
		const el = skeleton.element() as unknown as MockElement

		expect(el.style.getPropertyValue("--br-skeleton-width")).toBe("12rem")
		expect(el.style.getPropertyValue("--br-skeleton-last-line-width")).toBe("50%")

		skeleton.remove()
	})

	it("renders and updates multi-line text stacks with lastLineWidth", () => {
		const lines = new State(3)
		const lastLineWidth = new State<number | string | undefined>("45%")
		const skeleton = new BrSkeleton({ lines, lastLineWidth })
		const el = skeleton.element() as unknown as MockElement

		expect(el.getAttribute("br:lines")).toBe("3")
		expect(el.style.getPropertyValue("--br-skeleton-last-line-width")).toBe("45%")
		expect(el.children.length).toBe(3)
		for (const child of el.children) {
			const span = child as MockElement
			expect(span.tagName).toBe("SPAN")
			expect(span.getAttribute("br:line")).toBe("")
			expect(span.getAttribute("aria-hidden")).toBe("true")
		}

		const firstLine = el.children[0]
		lines.set(4)
		expect(el.getAttribute("br:lines")).toBe("4")
		expect(el.children.length).toBe(4)
		expect(el.children[0]).toBe(firstLine)

		lines.set(1)
		expect(el.getAttribute("br:lines")).toBeNull()
		expect(el.children.length).toBe(0)

		lastLineWidth.set(undefined)
		expect(el.style.getPropertyValue("--br-skeleton-last-line-width")).toBe("")

		skeleton.remove()
	})

	it("wraps children with inert and aria-hidden while loading and reveals them when loaded", () => {
		const loading = new State(true)
		const skeleton = new BrSkeleton(
			{ loading, ariaLabel: "Loading action" },
			[new BrElement("button", {}, ["Save"])]
		)
		const el = skeleton.element() as unknown as MockElement

		expect(skeleton.hasChildren).toBe(true)
		expect(el.getAttribute("br:has-children")).toBe("")
		expect(el.getAttribute("br:loading")).toBe("")
		expect(el.getAttribute("role")).toBe("status")
		expect(el.getAttribute("aria-busy")).toBe("true")
		expect(el.getAttribute("aria-label")).toBe("Loading action")
		expect(el.getAttribute("aria-hidden")).toBeNull()

		const content = el.children[0] as MockElement
		expect(content.getAttribute("br:content")).toBe("")
		expect(content.getAttribute("aria-hidden")).toBe("true")
		expect(content.getAttribute("inert")).toBe("")
		expect(content.textContent).toBe("Save")

		loading.set(false)
		expect(el.getAttribute("br:loading")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-busy")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(content.getAttribute("aria-hidden")).toBeNull()
		expect(content.getAttribute("inert")).toBeNull()

		loading.set(true)
		expect(el.getAttribute("br:loading")).toBe("")
		expect(el.getAttribute("role")).toBe("status")
		expect(el.getAttribute("aria-busy")).toBe("true")
		expect(content.getAttribute("aria-hidden")).toBe("true")
		expect(content.getAttribute("inert")).toBe("")

		skeleton.remove()
	})

	it("promotes standalone skeletons with ariaLabel to role=status and preserves custom roles", () => {
		const ariaLabel = new State<string | undefined>("Loading profile")
		const announced = new BrSkeleton({ ariaLabel })
		const el = announced.element() as unknown as MockElement

		expect(el.getAttribute("role")).toBe("status")
		expect(el.getAttribute("aria-busy")).toBe("true")
		expect(el.getAttribute("aria-label")).toBe("Loading profile")
		expect(el.getAttribute("aria-hidden")).toBeNull()

		ariaLabel.set("")
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-busy")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-hidden")).toBe("true")
		announced.remove()

		const customRole = new BrSkeleton({
			attributes: { role: "region" },
			ariaLabel: "Loading feed",
		})
		const customEl = customRole.element() as unknown as MockElement
		expect(customEl.getAttribute("role")).toBe("region")
		expect(customEl.getAttribute("aria-busy")).toBe("true")
		customRole.remove()
	})

	it("supports BrSkeleton.Default and clean remove/reopen", () => {
		const skeleton = new BrSkeleton()
		const scope = new BrSkeleton.Default({
			variant: BrSkeleton.Variant.Rounded,
			animation: BrSkeleton.Animation.Pulse,
			width: "10rem",
			height: "4rem",
		}, {}, [skeleton])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(...(scope.nodes() as unknown as Node[]))

		const el = skeleton.element() as unknown as MockElement
		expect(el.getAttribute("br:variant")).toBe("rounded")
		expect(el.getAttribute("br:animation")).toBe("pulse")
		expect(el.style.getPropertyValue("--br-skeleton-width")).toBe("10rem")
		expect(el.style.getPropertyValue("--br-skeleton-height")).toBe("4rem")

		scope.remove()
		expect(el.removed).toBe(true)

		const reopened = skeleton.element() as unknown as MockElement
		expect(reopened).not.toBe(el)
		expect(reopened.getAttribute("br:variant")).toBe("text")
		skeleton.remove()
	})

	it("compiles shimmer, pulse, RTL, and reduced-motion rules in skeleton.scss", () => {
		const scssUrl = new URL(
			"../components/skeleton/skeleton.scss",
			import.meta.url
		)
		const scssPath = decodeURIComponent(scssUrl.pathname).replace(
			/^\/([A-Za-z]:)/,
			"$1"
		)
		const { css } = compile(scssPath)

		expect(css).toContain("@keyframes br-skeleton-shimmer")
		expect(css).toContain("@keyframes br-skeleton-pulse")
		expect(css).toContain("animation-direction: reverse;")
		expect(css).toContain("prefers-reduced-motion: reduce")
		expect(css).toContain('.br\\:config[br\\:animation=off]')
		expect(css).toContain("display: none;")
	})
})
