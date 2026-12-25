import { beforeEach, describe, expect, it } from "vitest"
import type { MockElement } from "./_mock-dom"
import "./_mock-dom"
import { State } from "../utils/state"
import { BrConfig } from "../components/config/config"
import { BrBreadcrumb, BrBreadcrumbItem } from "../components/breadcrumb/breadcrumb"
import { BrComboBox, BrComboBoxItem } from "../components/combobox/combobox"
import { BrDatePickerView } from "../components/date-picker-view/date-picker-view"
import { BrFilePickerArea } from "../components/file-picker-area/file-picker-area"
import { BrImage } from "../components/image/image"
import { BrPagination } from "../components/pagination/pagination"
import { BrTable } from "../components/table/table"
import { BrTimePicker } from "../components/time-picker/time-picker"
import { BrVideo } from "../components/video/video"
import { BrWysiwygEditor } from "../components/wysiwyg-editor/wysiwyg-editor"
import {
	arSA,
	deDE,
	enUS,
	esES,
	formatLocaleTemplate,
	frFR,
	hiIN,
	idID,
	itIT,
	jaJP,
	koKR,
	mergeLocale,
	msMY,
	nlNL,
	ptBR,
	ruRU,
	thTH,
	trTR,
	viVN,
	zhCN,
	zhTW,
	type Locale,
	type LocaleInput,
} from "../locales/index"

describe("Localization", () => {
	beforeEach(() => {
		document.body.replaceChildren()
		;(document as unknown as { activeElement?: Element | null }).activeElement = null
	})

	it("ships 19 complete, unique built-in locale packs", () => {
		const allLocales: Locale[] = [
			arSA, deDE, enUS, esES, frFR, hiIN, idID, itIT, jaJP,
			koKR, msMY, nlNL, ptBR, ruRU, thTH, trTR, viVN, zhCN, zhTW,
		]
		const codes = new Set(allLocales.map(l => l.code))
		expect(codes.size).toBe(19)

		for (const loc of allLocales) {
			expect(loc.code.length).toBeGreaterThanOrEqual(5)
			expect(loc.common.cancel.length).toBeGreaterThan(0)
			expect(loc.list.dragHandle.length).toBeGreaterThan(0)
			expect(loc.list.cancelled.length).toBeGreaterThan(0)
			expect(
				formatLocaleTemplate(loc.list.moved, { position: 2, total: 5 }, 2, 5)
			).toContain("2")
			expect(loc.datePicker.today.length).toBeGreaterThan(0)
			expect(loc.table.empty.length).toBeGreaterThan(0)
			expect(loc.video.error.length).toBeGreaterThan(0)
			expect(formatLocaleTemplate(loc.filePickerArea.fileCount, { count: 1 }, 1)).toContain("1")
			expect(formatLocaleTemplate(loc.filePickerArea.fileCount, { count: 5 }, 5)).toContain("5")
			expect(
				formatLocaleTemplate(loc.pagination.summary, { start: 1, end: 10, total: 50 }, 1, 10, 50)
			).toContain("50")
			expect(loc.wysiwygEditor.editorAriaLabel.length).toBeGreaterThan(0)
			expect(loc.wysiwygEditor.bold.length).toBeGreaterThan(0)
			expect(loc.wysiwygEditor.pageBreak.length).toBeGreaterThan(0)
			expect(loc.wysiwygEditor.htmlSource.length).toBeGreaterThan(0)
			expect(formatLocaleTemplate(loc.wysiwygEditor.columnShort, { index: 2 }, 2)).toContain("2")
			expect(
				formatLocaleTemplate(loc.wysiwygEditor.columnUnit, { index: 1, unit: "px" }, 1, "px")
			).toContain("px")
			expect(formatLocaleTemplate(loc.wysiwygEditor.columnWidthPx, { index: 3 }, 3)).toContain("3")
		}
	})

	it("formats string templates and function templates via formatLocaleTemplate", () => {
		expect(
			formatLocaleTemplate("Showing {start}–{end} of {total}", { start: 1, end: 10, total: 42 })
		).toBe("Showing 1–10 of 42")

		expect(
			formatLocaleTemplate((count: number) => `${count} items`, { count: 3 }, 3)
		).toBe("3 items")

		expect(
			formatLocaleTemplate("Page {page} ({missing})", { page: 2 })
		).toBe("Page 2 ({missing})")
	})

	it("deep-merges partial overrides and cascades common values in mergeLocale", () => {
		const merged = mergeLocale(enUS, {
			code: "id-ID",
			common: {
				retry: "Coba lagi",
				cancel: "Batalkan",
			},
			image: {
				retry: "Muat ulang gambar",
			},
		})

		expect(merged.code).toBe("id-ID")
		// common.retry cascades to video.retry
		expect(merged.video.retry).toBe("Coba lagi")
		// explicit image.retry wins over common.retry
		expect(merged.image.retry).toBe("Muat ulang gambar")
		// common.cancel cascades to table.cancel, timePicker.cancel, and wysiwygEditor.cancel
		expect(merged.table.cancel).toBe("Batalkan")
		expect(merged.timePicker.cancel).toBe("Batalkan")
		expect(merged.wysiwygEditor.cancel).toBe("Batalkan")
		// untouched sections fall back to base
		expect(merged.datePicker.today).toBe("Today")
	})

	it("provides reactive BrConfig.currentLocale and inherits in nested BrConfig scopes", () => {
		const localeState = new State<LocaleInput>(idID)
		const inner = new BrConfig({
			locale: {
				datePicker: { today: "Sekarang" },
			},
		}, [])
		const outer = new BrConfig({ locale: localeState }, [inner])

		outer.element()

		expect(outer.currentLocale.code).toBe("id-ID")
		expect(outer.currentLocale.datePicker.today).toBe("Hari ini")
		expect(inner.currentLocale.code).toBe("id-ID")
		expect(inner.currentLocale.datePicker.today).toBe("Sekarang")
		expect(inner.currentLocale.datePicker.clear).toBe("Hapus")

		localeState.set(enUS)
		expect(outer.currentLocale.code).toBe("en-US")
		expect(inner.currentLocale.code).toBe("en-US")
		expect(inner.currentLocale.datePicker.today).toBe("Sekarang")
		expect(inner.currentLocale.datePicker.clear).toBe("Clear")

		outer.remove()
	})

	it("localizes BrDatePickerView footer buttons and updates live when locale State changes", () => {
		const locale = new State<LocaleInput>(idID)
		const picker = new BrDatePickerView({
			showTodayButton: true,
			showClearButton: true,
		})
		const cfg = new BrConfig({ locale }, [picker])
		const root = cfg.element() as unknown as MockElement

		expect(root.textContent).toContain("Hari ini")
		expect(root.textContent).toContain("Hapus")

		locale.set(enUS)
		expect(root.textContent).toContain("Today")
		expect(root.textContent).toContain("Clear")

		cfg.remove()
	})

	it("localizes BrPagination summary, nav aria-label, and respects explicit component labels", () => {
		const locale = new State<LocaleInput>(idID)
		const pg = new BrPagination({ totalItems: 25, pageSize: 10, showSummary: true })
		const pgCustom = new BrPagination({
			totalItems: 25,
			pageSize: 10,
			showSummary: true,
			labels: {
				summary: (s, e, t) => `${s}-${e}/${t}`,
			},
		})
		const cfg = new BrConfig({ locale }, [pg, pgCustom])
		cfg.element()

		const pgEl = pg.element() as unknown as MockElement
		const pgCustomEl = pgCustom.element() as unknown as MockElement

		expect(pgEl.getAttribute("aria-label")).toBe("Paginasi")
		expect(pgEl.textContent).toContain("Menampilkan 1–10 dari 25")
		expect(pgCustomEl.textContent).toContain("1-10/25")

		locale.set(enUS)
		expect(pgEl.getAttribute("aria-label")).toBe("Pagination")
		expect(pgEl.textContent).toContain("Showing 1–10 of 25")
		expect(pgCustomEl.textContent).toContain("1-10/25")

		cfg.remove()
	})

	it("localizes BrTable empty state and respects component-level labels override", () => {
		const locale = new State<LocaleInput>(idID)
		const table = new BrTable<{ name: string }>({
			columns: [{ id: "name", label: "Name" }],
			data: [],
		})
		const customTable = new BrTable<{ name: string }>({
			columns: [{ id: "name", label: "Name" }],
			data: [],
			labels: { empty: "Custom empty" },
		})
		const cfg = new BrConfig({ locale }, [table, customTable])
		cfg.element()

		expect((table.element() as unknown as MockElement).textContent).toContain("Tidak ada data")
		expect((customTable.element() as unknown as MockElement).textContent).toContain("Custom empty")

		locale.set(enUS)
		expect((table.element() as unknown as MockElement).textContent).toContain("No data")

		cfg.remove()
	})

	it("localizes BrFilePickerArea prompt text and updates reactively", () => {
		const locale = new State<LocaleInput>(idID)
		const area = new BrFilePickerArea({ directory: true })
		const cfg = new BrConfig({ locale }, [area])
		cfg.element()

		expect((area.element() as unknown as MockElement).textContent).toContain(
			"Letakkan folder di sini atau klik untuk memilih"
		)

		locale.set(enUS)
		expect((area.element() as unknown as MockElement).textContent).toContain(
			"Drop a folder here or click to browse"
		)

		cfg.remove()
	})

	it("localizes BrComboBox emptyText and searchPlaceholder", () => {
		const locale = new State<LocaleInput>(idID)
		const combo = new BrComboBox({ searchable: true }, [
			new BrComboBoxItem({ value: "a" }, ["Alpha"]),
		])
		const cfg = new BrConfig({ locale }, [combo])
		document.body.append(cfg.element())
		combo.open()

		const walk = (n: unknown): MockElement[] => {
			if (!n || typeof n !== "object" || !("children" in n)) {
				return []
			}

			const el = n as MockElement
			return [el, ...el.children.flatMap(walk)]
		}
		const emptyEl = Array.from(document.body.children)
			.flatMap(walk)
			.find((el) => el.getAttribute("role") === "status")
		expect(emptyEl?.textContent).toBe("Tidak ada hasil ditemukan")

		locale.set(enUS)
		expect(emptyEl?.textContent).toBe("No results found")

		cfg.remove()
	})

	it("localizes BrBreadcrumb nav and BrImage / BrVideo / BrTimePicker labels", () => {
		const locale = new State<LocaleInput>(idID)
		const bc = new BrBreadcrumb({}, [new BrBreadcrumbItem({}, ["Home"])])
		const img = new BrImage({ src: "broken.png" })
		const vid = new BrVideo({ src: "video.mp4" })
		const tp = new BrTimePicker({
			hourCycle: BrTimePicker.HourCycle.H12,
			liveUpdate: false,
		})
		const cfg = new BrConfig({ locale }, [bc, img, vid, tp])
		document.body.append(cfg.element())

		expect((bc.element() as unknown as MockElement).getAttribute("aria-label")).toBe(
			"Navigasi halaman"
		)
		expect((vid.element() as unknown as MockElement).textContent).toContain(
			"Tidak dapat memutar video."
		)
		expect((vid.element() as unknown as MockElement).textContent).toContain("Coba lagi")

		const findAttr = (node: MockElement, attr: string, val: string): MockElement | undefined => {
			if (node.getAttribute(attr) === val) {
				return node
			}

			for (const child of node.children) {
				if (child && typeof child === "object" && "getAttribute" in child) {
					const found = findAttr(child as MockElement, attr, val)
					if (found) {
						return found
					}
				}
			}

			return undefined
		}

		void tp.open()
		const tpEl = tp.popoverElement as unknown as MockElement
		expect(findAttr(tpEl, "aria-label", "Batal")).toBeDefined()
		expect(findAttr(tpEl, "aria-label", "Konfirmasi")).toBeDefined()

		locale.set(enUS)
		expect((bc.element() as unknown as MockElement).getAttribute("aria-label")).toBe("Breadcrumb")
		expect((vid.element() as unknown as MockElement).textContent).toContain(
			"Unable to play video."
		)
		expect((vid.element() as unknown as MockElement).textContent).toContain("Retry")

		cfg.remove()
	})

	it("localizes BrWysiwygEditor labels reactively and respects component labels override", () => {
		const locale = new State<LocaleInput>(idID)
		const editor = new BrWysiwygEditor({ value: "<p>Halo</p>" })
		const customEditor = new BrWysiwygEditor({
			value: "<p>Halo</p>",
			labels: {
				editorAriaLabel: "Editor khusus",
				pageBreak: "Pecah Halaman",
			},
		})
		const cfg = new BrConfig({ locale }, [editor, customEditor])
		document.body.append(cfg.element())

		const root = editor.element() as unknown as MockElement
		const content = editor.content as unknown as MockElement
		const customRoot = customEditor.element() as unknown as MockElement
		const customContent = customEditor.content as unknown as MockElement

		expect(content.getAttribute("aria-label")).toBe("Editor teks kaya")
		expect(root.style.getPropertyValue("--br-wysiwyg-page-break-label")).toBe('"Pemisah Halaman"')
		expect(customContent.getAttribute("aria-label")).toBe("Editor khusus")
		expect(customRoot.style.getPropertyValue("--br-wysiwyg-page-break-label")).toBe('"Pecah Halaman"')

		const findByAttr = (node: MockElement, attr: string, val: string): MockElement | undefined => {
			if (node.getAttribute(attr) === val) {
				return node
			}

			for (const child of node.children) {
				if (child && typeof child === "object" && "getAttribute" in child) {
					const found = findByAttr(child as MockElement, attr, val)
					if (found) {
						return found
					}
				}
			}

			return undefined
		}

		const toolbar = findByAttr(root, "data-br-toolbar", "")
		expect(toolbar?.getAttribute("aria-label")).toBe("Pemformatan teks")
		const ruler = findByAttr(root, "data-br-ruler", "")
		expect(ruler?.getAttribute("aria-label")).toBe("Penggaris indentasi dan margin pilihan")

		locale.set(enUS)
		expect(content.getAttribute("aria-label")).toBe("Rich text editor")
		expect(root.style.getPropertyValue("--br-wysiwyg-page-break-label")).toBe('"Page Break"')
		expect(toolbar?.getAttribute("aria-label")).toBe("Text formatting")
		expect(ruler?.getAttribute("aria-label")).toBe("Selection indent and margin ruler")
		// Explicit component-level overrides remain intact after locale switches
		expect(customContent.getAttribute("aria-label")).toBe("Editor khusus")

		cfg.remove()
	})
})
