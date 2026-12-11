import { compile } from "sass"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { BrButton } from "../components/button/button"
import { BrElement } from "../components/element/element"
import { BrImage } from "../components/image/image"

function findAll(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement[] {
	const results: MockElement[] = []
	const visit = (node: MockElement) => {
		if (predicate(node)) {
			results.push(node)
		}

		for (const child of node.children) {
			if (child instanceof MockElement) {
				visit(child)
			}
		}
	}

	visit(root)
	return results
}

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	return findAll(root, predicate)[0]
}

describe("BrImage", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	afterEach(() => {
		document.body.replaceChildren()
	})

	it("exports expected static constants", () => {
		expect(BrImage.Classes).toEqual({
			Image: "br:image",
			Preview: "br:image-preview",
		})
		expect(BrImage.Attributes).toEqual({
			State: "br:state",
			Fit: "br:fit",
			Preview: "br:preview",
			Fade: "br:fade",
		})
		expect(BrImage.CSSVars).toEqual({
			AspectRatio: "--br-image-aspect-ratio",
			Position: "--br-image-position",
		})
		expect(BrImage.State).toEqual({
			Idle: "idle",
			Loading: "loading",
			Loaded: "loaded",
			Error: "error",
		})
		expect(BrImage.Fit).toEqual({
			Contain: "contain",
			Cover: "cover",
			Fill: "fill",
			None: "none",
			ScaleDown: "scale-down",
		})
		expect(BrImage.Loading).toEqual({
			Eager: "eager",
			Lazy: "lazy",
		})
		expect(BrImage.Decoding).toEqual({
			Async: "async",
			Sync: "sync",
			Auto: "auto",
		})
		expect(BrImage.FetchPriority).toEqual({
			High: "high",
			Low: "low",
			Auto: "auto",
		})
	})

	it("renders <figure>, <picture>, and <img> with confirmed defaults and zero lightbox overhead", () => {
		const image = new BrImage({
			src: "https://example.com/photo.jpg",
		})
		const root = image.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		expect(root.tagName).toBe("FIGURE")
		expect(root.classList.contains("br:image")).toBe(true)
		expect(root.getAttribute("br:fit")).toBe("contain")
		expect(root.getAttribute("br:state")).toBe("loading")
		expect(root.getAttribute("aria-busy")).toBe("true")
		expect(root.getAttribute("br:preview")).toBeNull()

		const frame = findFirst(root, el => el.getAttribute("br:frame") !== null)
		expect(frame).toBeDefined()
		expect(frame!.getAttribute("role")).toBeNull()
		expect(frame!.getAttribute("tabindex")).toBeNull()

		const picture = findFirst(root, el => el.tagName === "PICTURE")
		expect(picture).toBeDefined()

		const img = image.imageElement as unknown as MockElement
		expect(img.tagName).toBe("IMG")
		expect(img.getAttribute("src")).toBe("https://example.com/photo.jpg")
		expect(img.getAttribute("alt")).toBe("")
		expect(img.getAttribute("loading")).toBe("eager")
		expect(img.getAttribute("decoding")).toBe("async")

		const retryBtn = findFirst(root, el => el.getAttribute("br:action") === "retry")
		expect(retryBtn).toBeDefined()
		expect(retryBtn!.style.getPropertyValue("display")).toBe("")

		expect(findFirst(document.body as unknown as MockElement, el => el.tagName === "DIALOG")).toBeUndefined()

		image.remove()
	})

	it("tracks idle, loading, loaded, cached complete, and error states", () => {
		const src = new State<string | undefined>(undefined)
		const image = new BrImage({ src })
		const root = image.element() as unknown as MockElement
		const img = image.imageElement as unknown as MockElement

		expect(image.state).toBe("idle")
		expect(root.getAttribute("br:state")).toBe("idle")
		expect(root.getAttribute("aria-busy")).toBeNull()

		src.set("https://example.com/1.png")
		expect(image.state).toBe("loading")
		expect(image.isLoading).toBe(true)
		expect(root.getAttribute("br:state")).toBe("loading")
		expect(root.getAttribute("aria-busy")).toBe("true")

		img.naturalWidth = 800
		img.naturalHeight = 600
		img.currentSrc = "https://example.com/1.png"
		img.dispatchEvent({ type: "load" })

		expect(image.state).toBe("loaded")
		expect(image.isLoaded).toBe(true)
		expect(image.naturalWidth).toBe(800)
		expect(image.naturalHeight).toBe(600)
		expect(image.currentSrc).toBe("https://example.com/1.png")
		expect(root.getAttribute("br:state")).toBe("loaded")
		expect(root.getAttribute("aria-busy")).toBeNull()
		expect(root.getAttribute("br:fade")).toBeNull()

		// Instant cached load disables fade transition
		img.complete = true
		img.naturalWidth = 400
		src.set("https://example.com/cached.png")
		expect(image.isLoaded).toBe(true)
		expect(root.getAttribute("br:fade")).toBe("off")

		// Error state
		img.complete = false
		img.naturalWidth = 0
		src.set("https://example.com/broken.png")
		expect(image.isLoading).toBe(true)
		img.dispatchEvent({ type: "error" })
		expect(image.isError).toBe(true)
		expect(root.getAttribute("br:state")).toBe("error")
		expect(root.getAttribute("aria-busy")).toBeNull()

		image.remove()
	})

	it("supports reactive <picture> sources, attributes, layout tokens, and parts", () => {
		const sources = new State([
			{
				srcSet: "https://example.com/hero.avif 1x, https://example.com/hero@2x.avif 2x",
				type: "image/avif",
				media: "(min-width: 640px)",
				sizes: "100vw",
				width: 1200,
				height: 800,
			},
		])
		const fit = new State<(typeof BrImage.Fit)[keyof typeof BrImage.Fit]>(BrImage.Fit.Cover)
		const position = new State("top center")
		const aspectRatio = new State("16 / 9")
		const alt = new State("Mountain sunrise")
		const fade = new State(false)

		const image = new BrImage({
			src: "https://example.com/hero.jpg",
			srcSet: "https://example.com/hero-400.jpg 400w",
			sizes: "50vw",
			sources,
			alt,
			width: 1200,
			height: 800,
			loading: BrImage.Loading.Lazy,
			decoding: BrImage.Decoding.Sync,
			fetchPriority: BrImage.FetchPriority.High,
			crossOrigin: "anonymous",
			referrerPolicy: "no-referrer",
			draggable: false,
			fit,
			position,
			aspectRatio,
			fade,
			ariaLabel: "Hero figure",
			parts: {
				frame: { className: "custom-frame" },
				img: { className: "custom-img" },
			},
		})

		const root = image.element() as unknown as MockElement
		const frame = findFirst(root, el => el.getAttribute("br:frame") !== null)!
		const picture = findFirst(root, el => el.tagName === "PICTURE")!
		const img = image.imageElement as unknown as MockElement

		expect(frame.classList.contains("custom-frame")).toBe(true)
		expect(img.classList.contains("custom-img")).toBe(true)
		expect(root.getAttribute("br:fit")).toBe("cover")
		expect(root.getAttribute("br:fade")).toBe("off")
		expect(root.getAttribute("aria-label")).toBe("Hero figure")
		expect(root.style.getPropertyValue("--br-image-aspect-ratio")).toBe("16 / 9")
		expect(root.style.getPropertyValue("--br-image-position")).toBe("top center")

		expect(img.getAttribute("alt")).toBe("Mountain sunrise")
		expect(img.getAttribute("srcset")).toBe("https://example.com/hero-400.jpg 400w")
		expect(img.getAttribute("sizes")).toBe("50vw")
		expect(img.getAttribute("width")).toBe("1200")
		expect(img.getAttribute("height")).toBe("800")
		expect(img.getAttribute("loading")).toBe("lazy")
		expect(img.getAttribute("decoding")).toBe("sync")
		expect(img.getAttribute("fetchpriority")).toBe("high")
		expect(img.getAttribute("crossorigin")).toBe("anonymous")
		expect(img.getAttribute("referrerpolicy")).toBe("no-referrer")
		expect(img.getAttribute("draggable")).toBe("false")

		let sourceEls = findAll(picture, el => el.tagName === "SOURCE")
		expect(sourceEls.length).toBe(1)
		expect(sourceEls[0]!.getAttribute("type")).toBe("image/avif")
		expect(sourceEls[0]!.getAttribute("media")).toBe("(min-width: 640px)")
		expect(sourceEls[0]!.getAttribute("width")).toBe("1200")

		// Reactive updates
		fit.set(BrImage.Fit.ScaleDown)
		position.set("bottom left")
		aspectRatio.set("4 / 3")
		alt.set("Updated sunrise")
		fade.set(true)
		sources.set([])

		expect(root.getAttribute("br:fit")).toBe("scale-down")
		expect(root.getAttribute("br:fade")).toBeNull()
		expect(root.style.getPropertyValue("--br-image-aspect-ratio")).toBe("4 / 3")
		expect(root.style.getPropertyValue("--br-image-position")).toBe("bottom left")
		expect(img.getAttribute("alt")).toBe("Updated sunrise")
		sourceEls = findAll(picture, el => el.tagName === "SOURCE")
		expect(sourceEls.length).toBe(0)

		image.remove()
	})

	it("retries with fallbackSrc before entering error state and supports reload()", () => {
		const retryable = new State(true)
		const image = new BrImage({
			src: "https://example.com/primary.png",
			sources: [{ srcSet: "https://example.com/primary.webp", type: "image/webp" }],
			fallbackSrc: "https://example.com/fallback.png",
			retryable,
		})

		const root = image.element() as unknown as MockElement
		const img = image.imageElement as unknown as MockElement
		const picture = findFirst(root, el => el.tagName === "PICTURE")!

		expect(findAll(picture, el => el.tagName === "SOURCE").length).toBe(1)

		// First error switches to fallbackSrc
		img.dispatchEvent({ type: "error" })
		expect(image.state).toBe("loading")
		expect(img.getAttribute("src")).toBe("https://example.com/fallback.png")
		expect(findAll(picture, el => el.tagName === "SOURCE").length).toBe(0)

		// Second error enters error state
		img.dispatchEvent({ type: "error" })
		expect(image.state).toBe("error")

		const retryBtn = findFirst(root, el => el.getAttribute("br:action") === "retry")!
		expect(retryBtn.style.getPropertyValue("display")).toBe("")

		// Clicking Retry resets to primary source
		retryBtn.dispatchEvent({ type: "click" })
		expect(image.state).toBe("loading")
		expect(img.getAttribute("src")).toBe("https://example.com/primary.png")
		expect(findAll(picture, el => el.tagName === "SOURCE").length).toBe(1)

		// Hiding Retry reactively
		retryable.set(false)
		expect(retryBtn.style.getPropertyValue("display")).toBe("none")
		expect(retryBtn.getAttribute("aria-hidden")).toBe("true")

		image.remove()
	})

	it("renders placeholderSrc LQIP, custom placeholder/fallback/overlay/caption slots", () => {
		const placeholderSrc = new State("https://example.com/tiny.jpg")
		const image = new BrImage({
			src: "https://example.com/main.jpg",
			placeholderSrc,
			overlay: [new BrElement("span", { className: "badge" }, ["HD"])],
			caption: [new BrElement("span", {}, ["Photo credit"])],
			parts: {
				overlay: { className: "custom-overlay" },
				caption: { className: "custom-caption" },
			},
		})

		const root = image.element() as unknown as MockElement
		const lqip = findFirst(root, el => el.getAttribute("br:lqip") !== null)
		expect(lqip).toBeDefined()
		expect(lqip!.getAttribute("src")).toBe("https://example.com/tiny.jpg")

		const overlay = findFirst(root, el => el.getAttribute("br:slot") === "overlay")
		expect(overlay).toBeDefined()
		expect(overlay!.classList.contains("custom-overlay")).toBe(true)
		expect(overlay!.textContent).toBe("HD")

		const caption = findFirst(root, el => el.tagName === "FIGCAPTION")
		expect(caption).toBeDefined()
		expect(caption!.classList.contains("custom-caption")).toBe(true)
		expect(caption!.textContent).toBe("Photo credit")

		image.remove()

		// Custom placeholder and fallback slots
		const customImage = new BrImage({
			src: "https://example.com/custom.jpg",
			placeholder: [new BrElement("span", { className: "loading-copy" }, ["Loading..."])],
			fallback: [new BrElement("span", { className: "error-copy" }, ["Unavailable"])],
		})

		const customRoot = customImage.element() as unknown as MockElement
		expect(findFirst(customRoot, el => el.classList.contains("loading-copy"))?.textContent)
			.toBe("Loading...")
		expect(findFirst(customRoot, el => el.classList.contains("error-copy"))?.textContent)
			.toBe("Unavailable")
		expect(findFirst(customRoot, el => el.getAttribute("br:skeleton") !== null)).toBeUndefined()

		customImage.remove()
	})

	it("supports opt-in lightbox preview, two-way previewOpen, zoom, download, and clean close", () => {
		const preview = new State(true)
		const previewOpen = new State(false)
		const allowDownload = new State(false)
		const image = new BrImage({
			src: "https://example.com/thumb.jpg",
			previewSrc: "https://example.com/full.jpg",
			alt: "Gallery photo",
			caption: ["Sunset over ocean"],
			preview,
			previewOpen,
			allowDownload,
			overlay: [
				new BrButton({
					attributes: { "br:action": "fav" },
				}, ["Fav"]),
			],
		})

		const root = image.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		const frame = findFirst(root, el => el.getAttribute("br:frame") !== null)!
		const img = image.imageElement as unknown as MockElement

		// Not ready until loaded
		expect(root.getAttribute("br:preview")).toBeNull()
		frame.dispatchEvent({ type: "click" })
		expect(image.isPreviewOpen).toBe(false)

		// Finish loading -> becomes interactive preview trigger
		img.dispatchEvent({ type: "load" })
		expect(root.getAttribute("br:preview")).toBe("ready")
		expect(frame.getAttribute("role")).toBe("button")
		expect(frame.getAttribute("tabindex")).toBe("0")
		expect(frame.getAttribute("aria-label")).toBe("Preview Gallery photo")

		// Clicking overlay button does not open preview
		const favBtn = findFirst(root, el => el.getAttribute("br:action") === "fav")!
		favBtn.dispatchEvent({ type: "click", bubbles: true })
		expect(image.isPreviewOpen).toBe(false)

		// Pressing Enter on frame opens lightbox dialog
		frame.dispatchEvent({ type: "keydown", key: "Enter" })
		expect(image.isPreviewOpen).toBe(true)
		expect(previewOpen.value).toBe(true)

		const dialog = findFirst(
			document.body as unknown as MockElement,
			el => el.classList.contains("br:image-preview")
		)
		expect(dialog).toBeDefined()
		expect(dialog!.open).toBe(true)

		const previewImg = findFirst(dialog!, el => el.getAttribute("br:preview-img") !== null)!
		expect(previewImg.getAttribute("src")).toBe("https://example.com/full.jpg")
		expect(previewImg.getAttribute("alt")).toBe("Gallery photo")

		const captionEl = findFirst(dialog!, el => el.getAttribute("br:caption") !== null)!
		expect(captionEl.textContent).toBe("Sunset over ocean")

		const downloadBtn = findFirst(dialog!, el => el.getAttribute("br:action") === "download")!
		expect(downloadBtn.style.getPropertyValue("display")).toBe("none")
		allowDownload.set(true)
		expect(downloadBtn.style.getPropertyValue("display")).toBe("")

		// Zoom controls and keyboard shortcuts
		expect(image.zoom).toBe(1)
		image.zoomIn()
		expect(image.zoom).toBe(1.5)
		dialog!.dispatchEvent({ type: "keydown", key: "+" })
		expect(image.zoom).toBe(2)
		dialog!.dispatchEvent({ type: "keydown", key: "-" })
		expect(image.zoom).toBe(1.5)
		dialog!.dispatchEvent({ type: "keydown", key: "0" })
		expect(image.zoom).toBe(1)

		// Closing via close button removes dialog and syncs previewOpen
		const closeBtn = findFirst(dialog!, el => el.getAttribute("br:action") === "close")!
		closeBtn.dispatchEvent({ type: "click" })
		expect(image.isPreviewOpen).toBe(false)
		expect(previewOpen.value).toBe(false)
		expect(
			findFirst(document.body as unknown as MockElement, el => el.classList.contains("br:image-preview"))
		).toBeUndefined()

		// Two-way previewOpen State opens and closes lightbox
		previewOpen.set(true)
		expect(image.isPreviewOpen).toBe(true)
		expect(
			findFirst(document.body as unknown as MockElement, el => el.classList.contains("br:image-preview"))
		).toBeDefined()

		previewOpen.set(false)
		expect(image.isPreviewOpen).toBe(false)
		expect(
			findFirst(document.body as unknown as MockElement, el => el.classList.contains("br:image-preview"))
		).toBeUndefined()

		// Disabling preview clears interactive trigger attributes
		preview.set(false)
		expect(root.getAttribute("br:preview")).toBeNull()
		expect(frame.getAttribute("role")).toBeNull()

		image.remove()
	})

	it("respects BrImage.Default and isolates internal chrome from outer defaults", () => {
		const imgA = new BrImage({ src: "https://example.com/a.jpg" })
		const imgB = new BrImage({
			src: "https://example.com/b.jpg",
			fit: BrImage.Fit.Fill,
			fallback: [new BrButton({}, ["Custom Fallback"])],
		})

		const scope = new BrButton.Default({
			size: BrButton.Size.Large,
			variant: [BrButton.Variant.Filled],
		}, {}, [
			new BrImage.Default({
				fit: BrImage.Fit.Cover,
				aspectRatio: "1 / 1",
				loading: BrImage.Loading.Lazy,
				retryable: false,
			}, {}, [
				imgA,
				new BrImage.Default({
					retryable: true,
				}, {}, [imgB]),
			]),
		])

		const host = document.createElement("div")
		host.append(scope.element())

		const rootA = imgA.element() as unknown as MockElement
		const elemA = imgA.imageElement as unknown as MockElement
		expect(rootA.getAttribute("br:fit")).toBe("cover")
		expect(rootA.style.getPropertyValue("--br-image-aspect-ratio")).toBe("1 / 1")
		expect(elemA.getAttribute("loading")).toBe("lazy")
		const retryA = findFirst(rootA, el => el.getAttribute("br:action") === "retry")!
		expect(retryA.style.getPropertyValue("display")).toBe("none")

		// imgB overrides fit, inherits aspectRatio/loading, and custom fallback inherits BrButton.Default
		const rootB = imgB.element() as unknown as MockElement
		const elemB = imgB.imageElement as unknown as MockElement
		expect(rootB.getAttribute("br:fit")).toBe("fill")
		expect(rootB.style.getPropertyValue("--br-image-aspect-ratio")).toBe("1 / 1")
		expect(elemB.getAttribute("loading")).toBe("lazy")

		const customBtn = findFirst(rootB, el => el.tagName === "BUTTON")!
		expect(customBtn.getAttribute("br:size")).toBe("large")
		expect(customBtn.getAttribute("br:variant")).toBe("filled")

		// Internal Retry button on imgA ignores outer BrButton.Default
		expect(retryA.getAttribute("br:size")).toBe("small")
		expect(retryA.getAttribute("br:variant")).toBe("outlined")

		scope.remove()
	})

	it("tears down cleanly on remove() and supports clean reopen", () => {
		const src = new State("https://example.com/reopen.jpg")
		const image = new BrImage({
			src,
			preview: true,
		})

		const el1 = image.element() as unknown as MockElement
		document.body.append(el1 as unknown as Node)
		;(image.imageElement as unknown as MockElement).dispatchEvent({ type: "load" })
		image.openPreview()
		expect(image.isPreviewOpen).toBe(true)

		image.remove()
		expect(image.imageElement).toBeUndefined()
		expect(image.isPreviewOpen).toBe(false)
		expect(
			findFirst(document.body as unknown as MockElement, el => el.classList.contains("br:image-preview"))
		).toBeUndefined()

		// Reopen cleanly
		const el2 = image.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		expect(el2.getAttribute("br:state")).toBe("loading")
		expect(image.imageElement).toBeDefined()

		image.remove()
	})

	it("keeps fallback in normal flow and takes failed img out of flow on error", () => {
		const scssUrl = new URL("../components/image/image.scss", import.meta.url)
		const scssPath = decodeURIComponent(scssUrl.pathname).replace(/^\/([A-Za-z]:)/, "$1")
		const { css } = compile(scssPath)

		const fallbackBlock = css.match(
			/\.br\\:image\s*>\s*\[br\\:frame\]\s*>\s*\[br\\:layer=fallback\]\s*\{[\s\S]*?\}/
		)?.[0]
		expect(fallbackBlock).toBeDefined()
		expect(fallbackBlock).toContain("position: relative;")
		expect(fallbackBlock).not.toContain("position: absolute;")

		const errorImgBlocks = css.match(
			/\.br\\:image\[br\\:state=error\]\s*>\s*\[br\\:frame\]\s*>\s*picture\s*>\s*img\s*\{[\s\S]*?\}/g
		) ?? []
		expect(errorImgBlocks.length).toBeGreaterThan(0)
		expect(errorImgBlocks.some(block => block.includes("position: absolute;"))).toBe(true)

		const comfortableBlock = css.match(
			/\.br\\:config\[br\\:density=comfortable\]\s*\{[\s\S]*?\}/
		)?.[0]
		expect(comfortableBlock).toBeDefined()
		expect(comfortableBlock).toContain("--br-image-border-radius: 1.25rem;")
	})
})