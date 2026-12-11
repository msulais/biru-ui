import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import {
	BrPagination,
	type BrPaginationSize,
	type BrPaginationVariant,
} from "../components/pagination/pagination"
import { css as paginationCss } from "../components/pagination/pagination.css"
import { State } from "../utils/state"

function _pageButtons(nav: MockElement): MockElement[] {
	const ol = nav.children.find(
		c => c instanceof MockElement && c.tagName === "OL"
	) as MockElement | undefined
	if (!ol) {
		return []
	}

	return ol.children
		.filter((li): li is MockElement => li instanceof MockElement)
		.map(li => li.children[0] as MockElement)
}

describe("BrPagination", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, Variant, and Size constants", () => {
		expect(BrPagination.Classes.Pagination).toBe("br:pagination")
		expect(BrPagination.Attributes.Variant).toBe("br:variant")
		expect(BrPagination.Attributes.Size).toBe("br:size")
		expect(BrPagination.Attributes.Summary).toBe("br:summary")
		expect(BrPagination.Attributes.Ellipsis).toBe("br:ellipsis")
		expect(BrPagination.Attributes.PageSize).toBe("br:page-size")
		expect(BrPagination.Variant.Outlined).toBe("outlined")
		expect(BrPagination.Variant.Tonal).toBe("tonal")
		expect(BrPagination.Variant.Transparent).toBe("transparent")
		expect(BrPagination.Size.Small).toBe("small")
		expect(BrPagination.Size.Medium).toBe("medium")
		expect(paginationCss).toContain("br\\:pagination")
		expect(paginationCss).toContain("aria-current")
	})

	it("renders page buttons, ellipsis truncation, and syncs reactive page state", () => {
		const page = new State(5)
		const onChange = vi.fn()
		const pager = new BrPagination({
			page,
			totalPages: 12,
			showFirstLast: true,
			onChange,
		})
		const nav = pager.element() as unknown as MockElement

		expect(nav.tagName).toBe("NAV")
		expect(nav.classList.contains("br:pagination")).toBe(true)
		expect(nav.getAttribute("aria-label")).toBe("Pagination")
		expect(nav.getAttribute("br:variant")).toBe("outlined")
		expect(nav.getAttribute("br:size")).toBe("medium")

		// first, prev, 1, ..., 4, [5], 6, ..., 12, next, last
		const items = _pageButtons(nav)
		expect(items.length).toBe(11)
		expect(items[3]!.getAttribute("br:ellipsis")).toBe("")
		expect(items[7]!.getAttribute("br:ellipsis")).toBe("")
		expect(items[5]!.textContent).toBe("5")
		expect(items[5]!.getAttribute("aria-current")).toBe("page")

		// Click page 6
		items[6]!.dispatchEvent({ type: "click" })
		expect(page.value).toBe(6)
		expect(pager.page).toBe(6)
		expect(onChange).toHaveBeenCalledWith(6)

		// Programmatic navigation
		pager.last()
		expect(page.value).toBe(12)
		pager.first()
		expect(page.value).toBe(1)
		pager.next()
		expect(page.value).toBe(2)
		pager.previous()
		expect(page.value).toBe(1)

		pager.remove()
	})

	it("computes totalPages and item ranges from totalItems + pageSize", () => {
		const page = new State(1)
		const pageSize = new State(20)
		const onPageSizeChange = vi.fn()
		const onChange = vi.fn()

		const pager = new BrPagination({
			page,
			totalItems: 95,
			pageSize,
			pageSizeOptions: [10, 20, 50],
			showSummary: true,
			onPageSizeChange,
			onChange,
		})
		const nav = pager.element() as unknown as MockElement

		expect(pager.totalPages).toBe(5)
		expect(pager.rangeStart).toBe(1)
		expect(pager.rangeEnd).toBe(20)

		const summary = nav.children.find(
			c => c instanceof MockElement && c.getAttribute("br:summary") !== null
		) as MockElement
		expect(summary.textContent).toBe("Showing 1–20 of 95")

		// Go to last page (page 5: items 81-95)
		pager.goTo(5)
		expect(pager.rangeStart).toBe(81)
		expect(pager.rangeEnd).toBe(95)
		expect(summary.textContent).toBe("Showing 81–95 of 95")

		// Change pageSize to 50 -> totalPages becomes 2, page clamps from 5 to 2
		pager.setPageSize(50)
		expect(pageSize.value).toBe(50)
		expect(pager.totalPages).toBe(2)
		expect(page.value).toBe(2)
		expect(pager.rangeStart).toBe(51)
		expect(pager.rangeEnd).toBe(95)
		expect(onPageSizeChange).toHaveBeenCalledWith(50)
		expect(onChange).toHaveBeenLastCalledWith(2)

		// Page size select element exists
		const pageSizeLabel = nav.children.find(
			c => c instanceof MockElement && c.getAttribute("br:page-size") !== null
		) as MockElement
		const select = pageSizeLabel.children.find(
			c => c instanceof MockElement && c.tagName === "SELECT"
		) as MockElement
		expect(select).toBeDefined()
		expect(select.children.length).toBe(3)

		pager.remove()
	})

	it("handles zero totalItems, hideOnSinglePage, and disabled state", () => {
		const totalItems = new State(0)
		const disabled = new State(false)
		const pager = new BrPagination({
			totalItems,
			pageSize: 10,
			showSummary: true,
			hideOnSinglePage: true,
			disabled,
		})
		const nav = pager.element() as unknown as MockElement

		expect(pager.totalPages).toBe(0)
		expect(pager.rangeStart).toBe(0)
		expect(pager.rangeEnd).toBe(0)
		expect(nav.getAttribute("hidden")).toBe("")

		const summary = nav.children.find(
			c => c instanceof MockElement && c.getAttribute("br:summary") !== null
		) as MockElement
		expect(summary.textContent).toBe("0 items")

		totalItems.set(30)
		expect(pager.totalPages).toBe(3)
		expect(nav.getAttribute("hidden")).toBeNull()

		disabled.set(true)
		expect(nav.getAttribute("aria-disabled")).toBe("true")
		pager.next()
		expect(pager.page).toBe(1)

		pager.remove()
	})

	it("supports scoped BrPagination.Default for variant and size", () => {
		const def = new BrPagination.Default({
			variant: BrPagination.Variant.Tonal as BrPaginationVariant,
			size: BrPagination.Size.Small as BrPaginationSize,
		}, {}, [
			new BrPagination({ totalPages: 4 }),
		])
		const host = document.createElement("div")
		host.append(...def.nodes())

		const nav = (host as unknown as MockElement).children.find(
			c => c instanceof MockElement && c.tagName === "NAV"
		) as MockElement
		expect(nav.getAttribute("br:variant")).toBe("tonal")
		expect(nav.getAttribute("br:size")).toBe("small")

		def.remove()
	})
})
