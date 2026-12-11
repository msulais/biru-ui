import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import {
	BrFilePickerArea,
	type BrFilePickerRejection,
} from "../components/file-picker-area/file-picker-area"
import { BrElement } from "../components/element/element"
import { css as filePickerCss } from "../components/file-picker-area/file-picker-area.css"
import { State } from "../utils/state"

function _makeFile(name: string, size: number, type = "text/plain", relativePath = ""): File {
	const file = new File([new Uint8Array(size)], name, { type })
	if (relativePath) {
		Object.defineProperty(file, "webkitRelativePath", {
			value       : relativePath,
			configurable: true,
		})
	}

	return file
}

describe("BrFilePickerArea", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, and Variant constants", () => {
		expect(BrFilePickerArea.Classes.Area).toBe("br:file-picker-area")
		expect(BrFilePickerArea.Attributes.Variant).toBe("br:variant")
		expect(BrFilePickerArea.Attributes.Directory).toBe("br:directory")
		expect(BrFilePickerArea.Attributes.Dragging).toBe("br:dragging")
		expect(BrFilePickerArea.Attributes.Children).toBe("br:children")
		expect(BrFilePickerArea.Variant.Outlined).toBe("outlined")
		expect(BrFilePickerArea.Variant.Tonal).toBe("tonal")
		expect(filePickerCss).toContain(".br\\:file-picker-area")
	})

	it("renders hidden file input, dropzone, and directory attributes", () => {
		const directory = new State(false)
		const picker = new BrFilePickerArea({
			directory,
			multiple: true,
			accept  : ".png,.jpg",
			labels  : { description: "Images only" },
		})
		const el = picker.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:file-picker-area")).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("outlined")
		expect(el.getAttribute("br:size")).toBeNull()
		expect(el.getAttribute("br:directory")).toBeNull()

		const input = el.children[0] as MockElement
		const dropzone = el.children[1] as MockElement
		expect(input.tagName).toBe("INPUT")
		expect(input.getAttribute("type")).toBe("file")
		expect(input.getAttribute("multiple")).toBe("")
		expect(input.getAttribute("accept")).toBe(".png,.jpg")
		expect(input.getAttribute("webkitdirectory")).toBeNull()
		expect(dropzone.getAttribute("role")).toBe("button")
		expect(dropzone.getAttribute("tabindex")).toBe("0")
		expect(dropzone.textContent).toContain("Drop files here or click to browse")
		expect(dropzone.textContent).toContain("Images only")

		directory.set(true)
		expect(el.getAttribute("br:directory")).toBe("")
		expect(input.getAttribute("webkitdirectory")).toBe("")
		expect(dropzone.textContent).toContain("Drop a folder here or click to browse")

		picker.remove()
	})

	it("handles input change, validation rejections, and reactive files state", () => {
		const files = new State<File[]>([])
		const onChange = vi.fn()
		const onReject = vi.fn<(r: BrFilePickerRejection[]) => void>()

		const picker = new BrFilePickerArea({
			files,
			multiple: true,
			accept  : "image/*,.txt",
			maxSize : 100,
			maxFiles: 2,
			onChange,
			onReject,
		})
		const el = picker.element() as unknown as MockElement
		const input = el.children[0] as unknown as MockElement & { files?: File[] }

		const validA = _makeFile("a.txt", 20, "text/plain")
		const validB = _makeFile("b.png", 40, "image/png")
		const validC = _makeFile("c.txt", 10, "text/plain")
		const tooBig = _makeFile("big.txt", 200, "text/plain")
		const badType = _makeFile("doc.pdf", 20, "application/pdf")

		input.files = [validA, badType, tooBig, validB, validC]
		input.dispatchEvent({ type: "change" })

		expect(files.value).toEqual([validA, validB])
		expect(picker.files).toEqual([validA, validB])
		expect(onChange).toHaveBeenCalledWith([validA, validB])
		expect(onReject).toHaveBeenCalledTimes(1)
		expect(onReject.mock.calls[0]?.[0]).toEqual([
			{ file: badType, reason: "accept" },
			{ file: tooBig, reason: "max-size" },
			{ file: validC, reason: "max-files" },
		])

		picker.clear()
		expect(files.value).toEqual([])
		expect(picker.files).toEqual([])

		picker.remove()
	})

	it("renders optional built-in file list with remove buttons and collapses folders to folder name", () => {
		const files = new State<File[]>([
			_makeFile("index.ts", 120, "text/plain", "my-project/src/index.ts"),
			_makeFile("app.ts", 280, "text/plain", "my-project/src/app.ts"),
			_makeFile("readme.md", 50, "text/markdown"),
		])
		const onChange = vi.fn()

		const picker = new BrFilePickerArea({
			files,
			directory   : true,
			showFileList: true,
			onChange,
		})
		const el = picker.element() as unknown as MockElement

		// input, dropzone, list
		expect(el.children.length).toBe(3)
		const listEl = el.children[2] as MockElement
		expect(listEl.tagName).toBe("UL")
		expect(listEl.getAttribute("br:list")).toBe("")

		// 1 folder entry ("my-project") + 1 standalone file ("readme.md")
		expect(listEl.children.length).toBe(2)
		const folderItem = listEl.children[0] as MockElement
		const fileItem = listEl.children[1] as MockElement

		expect(folderItem.textContent).toContain("my-project")
		expect(folderItem.textContent).toContain("2 files")
		expect(folderItem.textContent).not.toContain("index.ts")
		expect(folderItem.textContent).not.toContain("app.ts")

		expect(fileItem.textContent).toContain("readme.md")
		expect(fileItem.textContent).toContain("50 B")

		// Click remove button on folder item -> removes both files in "my-project"
		const folderTrailing = folderItem.children[2] as MockElement
		const removeFolderBtn = folderTrailing.children[0] as MockElement
		removeFolderBtn.dispatchEvent({ type: "click", stopPropagation: vi.fn() })

		expect(files.value.length).toBe(1)
		expect(files.value[0]?.name).toBe("readme.md")
		expect(onChange).toHaveBeenCalledTimes(1)

		picker.remove()
	})

	it("supports drag-and-drop with webkitGetAsEntry recursive folder traversal", async () => {
		const files = new State<File[]>([])
		const picker = new BrFilePickerArea({
			files,
			directory   : true,
			showFileList: true,
		})
		const el = picker.element() as unknown as MockElement
		const dropzone = el.children[1] as MockElement

		dropzone.dispatchEvent({ type: "dragenter", preventDefault: vi.fn() })
		expect(el.getAttribute("br:dragging")).toBe("")

		const nestedFile = _makeFile("hello.txt", 12, "text/plain")
		let readCalled = false
		const mockDirEntry = {
			isFile      : false,
			isDirectory : true,
			name        : "docs",
			fullPath    : "/docs",
			createReader: () => ({
				readEntries: (cb: (entries: unknown[]) => void) => {
					if (!readCalled) {
						readCalled = true
						cb([
							{
								isFile     : true,
								isDirectory: false,
								name       : "hello.txt",
								fullPath   : "/docs/hello.txt",
								file       : (ok: (f: File) => void) => ok(nestedFile),
							},
						])
					}
					else {
						cb([])
					}
				},
			}),
		}

		dropzone.dispatchEvent({
			type          : "drop",
			preventDefault: vi.fn(),
			dataTransfer  : {
				items: [{ webkitGetAsEntry: () => mockDirEntry }],
				files: [],
			},
		})

		expect(el.getAttribute("br:dragging")).toBeNull()
		await new Promise(resolve => setTimeout(resolve, 0))

		expect(files.value.length).toBe(1)
		expect(files.value[0]?.name).toBe("hello.txt")
		expect(files.value[0]?.webkitRelativePath).toBe("docs/hello.txt")

		picker.remove()
	})

	it("renders options.children and constructor children inside dropzone alongside default prompt", () => {
		const fromOption = new BrFilePickerArea({
			disabled: true,
			children: [new BrElement("button", {}, ["Import URL"])],
		})
		const el1 = fromOption.element() as unknown as MockElement
		const dropzone1 = el1.children[1] as MockElement

		expect(el1.getAttribute("aria-disabled")).toBe("true")
		expect(dropzone1.getAttribute("tabindex")).toBe("-1")
		expect(dropzone1.textContent).toContain("Drop a file here or click to browse")
		const childrenWrap1 = dropzone1.children.find(
			c => c instanceof MockElement && c.getAttribute("br:children") !== null
		) as MockElement | undefined
		expect(childrenWrap1).toBeDefined()
		expect(childrenWrap1?.textContent).toBe("Import URL")
		fromOption.remove()

		const fromArg = new BrFilePickerArea(
			{},
			[new BrElement("button", {}, ["Custom Button"])]
		)
		const el2 = fromArg.element() as unknown as MockElement
		const dropzone2 = el2.children[1] as MockElement
		const childrenWrap2 = dropzone2.children.find(
			c => c instanceof MockElement && c.getAttribute("br:children") !== null
		) as MockElement | undefined
		expect(childrenWrap2?.textContent).toBe("Custom Button")
		fromArg.remove()
	})
})
