import { describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { injectStyle as barrelInjectStyle } from "../index"
import { injectStyle } from "../utils/styles"

function _createIsolatedDoc() {
	const head = new MockElement("head")
	head.isConnected = true
	return {
		head,
		documentElement: new MockElement("html"),
		createElement: (tag: string) => new MockElement(tag),
	} as unknown as Document
}

function _styleIds(head: MockElement): string[] {
	return head.children
		.filter((n): n is MockElement => n instanceof MockElement)
		.map((el) => el.getAttribute("data-br-style") ?? el.tagName)
}

describe("injectStyle & generated style modules", () => {
	it("injects once per document and skips duplicate calls with identical CSS", () => {
		const doc = _createIsolatedDoc()
		const head = doc.head as unknown as MockElement

		expect(injectStyle("br:test:a", ".a{color:red}", { doc })).toBe(true)
		expect(injectStyle("br:test:a", ".a{color:red}", { doc })).toBe(false)
		expect(head.children.length).toBe(1)

		const styleEl = head.children[0] as MockElement
		expect(styleEl.tagName).toBe("STYLE")
		expect(styleEl.getAttribute("data-br-style")).toBe("br:test:a")
		expect(styleEl.getAttribute("data-br-style-layer")).toBe("component")
		expect(styleEl.textContent).toBe(".a{color:red}")
	})

	it("updates an existing <style data-br-style> element when CSS changes", () => {
		const doc = _createIsolatedDoc()
		const head = doc.head as unknown as MockElement

		expect(injectStyle("br:test:up", ".u{opacity:0}", { doc })).toBe(true)
		expect(injectStyle("br:test:up", ".u{opacity:1}", { doc })).toBe(false)
		expect(head.children.length).toBe(1)
		expect((head.children[0] as MockElement).textContent).toBe(".u{opacity:1}")
	})

	it("orders base before component and both before user stylesheets", () => {
		const doc = _createIsolatedDoc()
		const head = doc.head as unknown as MockElement

		const userLink = new MockElement("link")
		userLink.setAttribute("rel", "stylesheet")
		const userStyle = new MockElement("style")
		head.append(userLink, userStyle)

		expect(injectStyle("br:test:comp1", ".c1{}", { doc, layer: "component" })).toBe(true)
		expect(injectStyle("br:test:base1", ":root{}", { doc, layer: "base" })).toBe(true)
		expect(injectStyle("br:test:comp2", ".c2{}", { doc, layer: "component" })).toBe(true)
		expect(injectStyle("br:test:base2", "*{}", { doc, layer: "base" })).toBe(true)

		expect(_styleIds(head)).toEqual([
			"br:test:base1",
			"br:test:base2",
			"br:test:comp1",
			"br:test:comp2",
			"LINK",
			"STYLE",
		])
	})

	it("is a no-op when document is unavailable and isolates separate documents", () => {
		vi.stubGlobal("document", undefined)
		try {
			expect(injectStyle("br:test:ssr", ".ssr{}")).toBe(false)
		}
		finally {
			vi.unstubAllGlobals()
		}

		const docA = _createIsolatedDoc()
		const docB = _createIsolatedDoc()
		expect(injectStyle("br:test:iso", ".iso{}", { doc: docA })).toBe(true)
		expect(injectStyle("br:test:iso", ".iso{}", { doc: docB })).toBe(true)
		expect((docA.head as unknown as MockElement).children.length).toBe(1)
		expect((docB.head as unknown as MockElement).children.length).toBe(1)
	})

	it("injects base and component stylesheets into document.head via src/index", () => {
		expect(barrelInjectStyle).toBe(injectStyle)
		const head = document.head as unknown as MockElement
		const ids = _styleIds(head)

		expect(ids).toContain("br:components:config")
		expect(ids).toContain("br:components:button")

		const configIdx = ids.indexOf("br:components:config")
		const btnIdx = ids.indexOf("br:components:button")
		expect(configIdx).toBeLessThan(btnIdx)

		const configStyle = head.children.find(
			(n): n is MockElement =>
				n instanceof MockElement && n.getAttribute("data-br-style") === "br:components:config"
		)
		expect(configStyle?.getAttribute("data-br-style-layer")).toBe("base")
	})
})
