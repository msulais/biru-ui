import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import type { BrLocale } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import {
	Close,
	Description,
	Folder,
	FolderOpen,
	UploadFile,
} from "../../enums/icons.enum.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrButton } from "../button/button.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrList, BrListItem } from "../list/list.ts"
import { manageChildren, renderChildren } from "../_utils.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import { formatLocaleTemplate } from "../../locales/types.ts"
import './file-picker-area.css.ts'

/** Visual style variant preset for `BrFilePickerArea`. */
export type BrFilePickerAreaVariant =
	(typeof BrFilePickerArea.Variant)[keyof typeof BrFilePickerArea.Variant]

/** Validation rejection reason reported by `BrFilePickerAreaOptions.onReject`. */
export type BrFilePickerRejectionReason = 'accept' | 'max-size' | 'max-files'

/** Rejected file entry reported by `BrFilePickerAreaOptions.onReject`. */
export type BrFilePickerRejection = {
	file  : File
	reason: BrFilePickerRejectionReason
}

/** Localizable UI labels used by `BrFilePickerArea` default prompt and file list. */
export type BrFilePickerAreaLabels = {
	title      ?: string
	description?: string
	remove     ?: string
	fileCount  ?: (count: number) => string
}

/** Internal descendant element options accepted by `BrFilePickerAreaOptions.parts`. */
export type BrFilePickerAreaParts = {
	input      ?: BrElementOptions<'input'>
	dropzone   ?: BrElementOptions<'div'>
	icon       ?: BrElementOptions<'div'>
	title      ?: BrElementOptions<'div'>
	description?: BrElementOptions<'div'>
	children   ?: BrElementOptions<'div'>
	list       ?: BrElementOptions<'ul'>
}

/**
 * Configuration options for `BrFilePickerArea`, supporting drag-and-drop and click-to-browse
 * file or folder picking (`directory`), validation (`accept`, `maxSize`, `maxFiles`),
 * optional built-in file list (`showFileList`), custom `children` (such as extra action buttons),
 * and reactive `files`.
 */
export type BrFilePickerAreaOptions = BrElementOptions<'div'> & {
	files          ?: OptionalStateData<File[]>
	directory      ?: OptionalStateData<boolean>
	multiple       ?: OptionalStateData<boolean>
	append         ?: OptionalStateData<boolean>
	accept         ?: OptionalStateData<string>
	maxSize        ?: OptionalStateData<number>
	maxFiles       ?: OptionalStateData<number>
	disabled       ?: OptionalStateData<boolean>
	showFileList   ?: OptionalStateData<boolean>
	variant        ?: OptionalStateData<BrFilePickerAreaVariant>
	name           ?: OptionalStateData<string>
	labels         ?: BrFilePickerAreaLabels
	children       ?: OptionalComponentChildren
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	onChange       ?: (files: File[]) => unknown
	onReject       ?: (rejections: BrFilePickerRejection[]) => unknown
	parts          ?: BrFilePickerAreaParts
}

/** Scoped default options inherited by descendant `BrFilePickerArea` instances. */
export type BrFilePickerAreaDefaultOptions = Pick<
	BrFilePickerAreaOptions,
	'style' | 'variant' | 'directory' | 'multiple' | 'append' | 'showFileList' | 'disabled'
>

const _filePickerDefault: BrDefaultScope<BrFilePickerAreaDefaultOptions> = createDefaultScope(
	'br:file-picker-area:default'
)

type _DisplayEntry = {
	key     : string
	name    : string
	isFolder: boolean
	files   : File[]
}

type _FileSystemEntryLike = {
	isFile     : boolean
	isDirectory: boolean
	name       : string
	fullPath   : string
	file      ?: (success: (file: File) => void, error?: (err: unknown) => void) => void
	createReader?: () => {
		readEntries: (
			success: (entries: _FileSystemEntryLike[]) => void,
			error?: (err: unknown) => void
		) => void
	}
}

const _INTERACTIVE_TAGS = new Set([
	'BUTTON',
	'A',
	'INPUT',
	'TEXTAREA',
	'SELECT',
	'LABEL',
])

function _isInteractiveTarget(target: EventTarget | null, boundary: Element): boolean {
	let node: Element | null = target instanceof Element ? target : null
	while (node && node !== boundary) {
		if (_INTERACTIVE_TAGS.has(node.tagName)) {
			return true
		}

		node = node.parentNode instanceof Element ? node.parentNode : null
	}

	return false
}

function _formatBytes(bytes: number): string {
	if (!Number.isFinite(bytes) || bytes <= 0) {
		return '0 B'
	}

	const units = ['B', 'KB', 'MB', 'GB', 'TB']
	let value = bytes
	let unitIndex = 0
	while (value >= 1024 && unitIndex < units.length - 1) {
		value /= 1024
		unitIndex++
	}

	const formatted = unitIndex === 0 ? String(Math.round(value)) : value.toFixed(1)
	return `${formatted} ${units[unitIndex]}`
}

function _matchesAccept(file: File, accept: string | undefined): boolean {
	if (!accept || !accept.trim()) {
		return true
	}

	const tokens = accept
		.split(',')
		.map(t => t.trim().toLowerCase())
		.filter(Boolean)

	if (tokens.length === 0) {
		return true
	}

	const fileName = (file.name ?? '').toLowerCase()
	const fileType = (file.type ?? '').toLowerCase()

	for (const token of tokens) {
		if (token === '*/*') {
			return true
		}

		if (token.startsWith('.')) {
			if (fileName.endsWith(token)) {
				return true
			}
		}
		else if (token.endsWith('/*')) {
			const prefix = token.slice(0, -1)
			if (fileType.startsWith(prefix)) {
				return true
			}
		}
		else if (fileType === token) {
			return true
		}
	}

	return false
}

function _attachRelativePath(file: File, relativePath: string): File {
	if (!relativePath || file.webkitRelativePath) {
		return file
	}

	try {
		Object.defineProperty(file, 'webkitRelativePath', {
			value       : relativePath,
			configurable: true,
		})
	}
	catch {
		// Ignore environments where webkitRelativePath is non-configurable.
	}

	return file
}

async function _readEntryFiles(
	entry: _FileSystemEntryLike,
	allowDirectory: boolean
): Promise<File[]> {
	if (entry.isFile && typeof entry.file === 'function') {
		return await new Promise<File[]>((resolve) => {
			entry.file!(
				(file) => {
					const relPath = entry.fullPath.replace(/^\/+/, '')
					resolve([_attachRelativePath(file, relPath.includes('/') ? relPath : '')])
				},
				() => resolve([])
			)
		})
	}

	if (entry.isDirectory && allowDirectory && typeof entry.createReader === 'function') {
		const reader = entry.createReader()
		const children: _FileSystemEntryLike[] = []

		while (true) {
			const batch = await new Promise<_FileSystemEntryLike[]>((resolve) => {
				reader.readEntries(
					(entries) => resolve(entries),
					() => resolve([])
				)
			})
			if (batch.length === 0) {
				break
			}

			children.push(...batch)
		}

		const nested = await Promise.all(
			children.map(child => _readEntryFiles(child, allowDirectory))
		)
		return nested.flat()
	}

	return []
}

async function _extractDroppedFiles(
	dataTransfer: DataTransfer | null | undefined,
	allowDirectory: boolean
): Promise<File[]> {
	if (!dataTransfer) {
		return []
	}

	const items = dataTransfer.items
	if (items && items.length > 0) {
		const entries: _FileSystemEntryLike[] = []
		let hasEntryApi = false

		for (let i = 0; i < items.length; i++) {
			const item = items[i] as DataTransferItem & {
				webkitGetAsEntry?: () => _FileSystemEntryLike | null
			}
			if (typeof item?.webkitGetAsEntry === 'function') {
				hasEntryApi = true
				const entry = item.webkitGetAsEntry()
				if (entry) {
					entries.push(entry)
				}
			}
		}

		if (hasEntryApi && entries.length > 0) {
			const results = await Promise.all(
				entries.map(entry => _readEntryFiles(entry, allowDirectory))
			)
			return results.flat()
		}
	}

	if (dataTransfer.files) {
		return Array.from(dataTransfer.files)
	}

	return []
}

function _buildDisplayEntries(files: readonly File[]): _DisplayEntry[] {
	const entries: _DisplayEntry[] = []
	const folderMap = new Map<string, _DisplayEntry>()

	for (let i = 0; i < files.length; i++) {
		const file = files[i]!
		const relPath = file.webkitRelativePath ?? ''
		const slashIdx = relPath.indexOf('/')

		if (slashIdx > 0) {
			const folderName = relPath.slice(0, slashIdx)
			let group = folderMap.get(folderName)
			if (!group) {
				group = {
					key     : `folder:${folderName}`,
					name    : folderName,
					isFolder: true,
					files   : [],
				}
				folderMap.set(folderName, group)
				entries.push(group)
			}
			group.files.push(file)
		}
		else {
			entries.push({
				key     : `file:${i}`,
				name    : file.name,
				isFolder: false,
				files   : [file],
			})
		}
	}

	return entries
}

function _syncStringAttr(
	el: HTMLElement,
	attr: string,
	value: OptionalStateData<string> | undefined,
	subscribers: (() => void)[]
): void {
	if (value === undefined) {
		return
	}

	const apply = (raw: string | undefined): void => {
		if (raw === undefined || raw === '') {
			el.removeAttribute(attr)
		}
		else {
			el.setAttribute(attr, raw)
		}
	}

	if (value instanceof State) {
		apply(value.value)
		subscribers.push(value.subscribe(apply))
	}
	else {
		apply(value)
	}
}

/**
 * Drag-and-drop and click-to-browse file picker area supporting folder selection
 * (`directory`), validation (`accept`, `maxSize`, `maxFiles`), and an optional
 * built-in file/folder list (`showFileList`) with remove buttons.
 */
export class BrFilePickerArea extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#options          : BrFilePickerAreaOptions
	#resolvedOptions ?: BrFilePickerAreaOptions
	#localeState     ?: State<BrLocale>
	#children        ?: OptionalComponentChildren
	#subscribers      : (() => void)[] = []
	#customRefs       : BrComponent<any>[] = []
	#customChildSubs  = new Map<number, () => void>()
	#inputComp       ?: BrElement<'input'>
	#dropzoneComp    ?: BrElement<'div'>
	#iconComp        ?: BrElement<'div'>
	#titleComp       ?: BrElement<'div'>
	#descComp        ?: BrElement<'div'>
	#childrenComp    ?: BrElement<'div'>
	#listComp        ?: BrList
	#files            : File[] = []
	#directory        = false
	#multiple         = false
	#append           = false
	#accept          ?: string
	#maxSize         ?: number
	#maxFiles        ?: number
	#disabled         = false
	#showFileList     = false
	#dragDepth        = 0
	#syncingFiles     = false

	/** Creates a file picker area with `BrFilePickerAreaOptions` and optional `children` rendered inside the dropzone. */
	constructor(options: BrFilePickerAreaOptions = {}, children?: OptionalComponentChildren) {
		super('div', options, undefined, _filePickerDefault.key)
		this.#options = options
		this.#children = children ?? options.children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Current selected files snapshot. */
	public get files(): File[] {
		return [...this.#files]
	}

	/** Programmatically opens the native file or folder picker dialog if not disabled. */
	public open(): void {
		if (this.#disabled) {
			return
		}

		const inputEl = this.#inputComp?.element()
		inputEl?.click()
	}

	/** Clears all currently selected files and notifies listeners. */
	public clear(): void {
		if (this.#files.length === 0) {
			return
		}

		this.#commitFiles([])
	}

	#commitFiles(next: File[]): void {
		this.#files = next
		const opt = this.#resolvedOptions ?? this.#options

		if (opt.files instanceof State) {
			this.#syncingFiles = true
			try {
				opt.files.set(next)
			}
			finally {
				this.#syncingFiles = false
			}
		}

		this.#renderFileList()
		opt.onChange?.(next)
	}

	#handleIncomingFiles(incoming: File[]): void {
		if (this.#disabled || incoming.length === 0) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const accepted: File[] = []
		const rejections: BrFilePickerRejection[] = []

		for (const file of incoming) {
			if (!_matchesAccept(file, this.#accept)) {
				rejections.push({ file, reason: 'accept' })
				continue
			}

			if (
				typeof this.#maxSize === 'number'
				&& Number.isFinite(this.#maxSize)
				&& file.size > this.#maxSize
			) {
				rejections.push({ file, reason: 'max-size' })
				continue
			}

			accepted.push(file)
		}

		const base = this.#append && (this.#multiple || this.#directory)
			? [...this.#files]
			: []

		let candidates = this.#multiple || this.#directory
			? [...base, ...accepted]
			: accepted.slice(0, 1)

		if (
			!this.#multiple
			&& !this.#directory
			&& accepted.length > 1
		) {
			for (let i = 1; i < accepted.length; i++) {
				rejections.push({ file: accepted[i]!, reason: 'max-files' })
			}
		}

		if (
			typeof this.#maxFiles === 'number'
			&& Number.isFinite(this.#maxFiles)
			&& this.#maxFiles >= 0
			&& candidates.length > this.#maxFiles
		) {
			const overflow = candidates.slice(this.#maxFiles)
			candidates = candidates.slice(0, this.#maxFiles)
			for (const file of overflow) {
				rejections.push({ file, reason: 'max-files' })
			}
		}

		if (rejections.length > 0) {
			opt.onReject?.(rejections)
		}

		if (accepted.length > 0 || (this.#append && candidates.length !== this.#files.length)) {
			this.#commitFiles(candidates)
		}
	}

	#removeEntry(entry: _DisplayEntry): void {
		if (this.#disabled) {
			return
		}

		const toRemove = new Set(entry.files)
		const next = this.#files.filter(f => !toRemove.has(f))
		this.#commitFiles(next)
	}

	#setDragging(dragging: boolean): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		if (dragging) {
			ref.setAttribute(BrFilePickerArea.Attributes.Dragging, '')
		}
		else {
			ref.removeAttribute(BrFilePickerArea.Attributes.Dragging)
		}
	}

	#renderDropzone(): void {
		const dropzoneEl = this.#dropzoneComp?.element()
		if (!dropzoneEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const labels = opt.labels
		const parts = opt.parts
		const nodes: HTMLElement[] = []

		this.#iconComp?.remove()
		this.#iconComp = new BrElement('div', parts?.icon, [
			new BrIcon(this.#directory ? FolderOpen : UploadFile),
		])
		const iconEl = this.#iconComp.element()
		iconEl.setAttribute(BrFilePickerArea.Attributes.Icon, '')
		iconEl.setAttribute('aria-hidden', 'true')
		nodes.push(iconEl)

		const locale = this.#localeState?.value.filePickerArea
		const titleText = labels?.title ?? (
			this.#directory
				? (locale?.titleDirectory ?? 'Drop a folder here or click to browse')
				: this.#multiple
					? (locale?.titleMultiple ?? 'Drop files here or click to browse')
					: (locale?.titleSingle ?? 'Drop a file here or click to browse')
		)
		if (titleText !== '') {
			this.#titleComp?.remove()
			this.#titleComp = new BrElement('div', parts?.title, [titleText])
			const titleEl = this.#titleComp.element()
			titleEl.setAttribute(BrFilePickerArea.Attributes.Title, '')
			nodes.push(titleEl)
		}
		else {
			this.#titleComp?.remove()
			this.#titleComp = undefined
		}

		if (labels?.description) {
			this.#descComp?.remove()
			this.#descComp = new BrElement('div', parts?.description, [labels.description])
			const descEl = this.#descComp.element()
			descEl.setAttribute(BrFilePickerArea.Attributes.Description, '')
			nodes.push(descEl)
		}
		else {
			this.#descComp?.remove()
			this.#descComp = undefined
		}

		if (this.#customRefs.length > 0) {
			const childrenComp = this.#childrenComp ?? new BrElement('div', parts?.children)
			this.#childrenComp = childrenComp
			const childrenEl = childrenComp.element()
			childrenEl.setAttribute(BrFilePickerArea.Attributes.Children, '')
			renderChildren(childrenEl, this.#customRefs)
			nodes.push(childrenEl)
		}
		else {
			this.#childrenComp?.remove()
			this.#childrenComp = undefined
		}

		dropzoneEl.replaceChildren(...nodes)
	}

	#renderFileList(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		this.#listComp?.remove()
		this.#listComp = undefined

		if (!this.#showFileList || this.#files.length === 0) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const labels = opt.labels
		const entries = _buildDisplayEntries(this.#files)

		const locale = this.#localeState?.value.filePickerArea
		const items = entries.map((entry) => {
			const totalSize = entry.files.reduce((sum, f) => sum + (f.size ?? 0), 0)
			const countText = labels?.fileCount
				? labels.fileCount(entry.files.length)
				: locale
					? formatLocaleTemplate(
						locale.fileCount,
						{ count: entry.files.length },
						entry.files.length
					)
					: `${entry.files.length} ${entry.files.length === 1 ? 'file' : 'files'}`
			const subtitle = entry.isFolder
				? `${countText} · ${_formatBytes(totalSize)}`
				: _formatBytes(totalSize)
			const removeLabel = `${labels?.remove ?? locale?.remove ?? 'Remove'} ${entry.name}`

			const removeBtn = new BrButton(
				{
					variant   : [BrButton.Variant.Icon],
					disabled  : this.#disabled,
					attributes: { 'aria-label': removeLabel },
					events    : {
						click: (ev: Event) => {
							ev.stopPropagation()
							this.#removeEntry(entry)
						},
					},
				},
				[new BrIcon(Close)]
			)

			return new BrListItem(
				{
					leading : new BrIcon(entry.isFolder ? Folder : Description),
					subtitle,
					trailing: removeBtn,
				},
				[entry.name]
			)
		})

		const listParts = opt.parts?.list
		const listComp = new BrList(
			{
				...listParts,
				variant : BrList.Variant.Outlined,
				dividers: true,
			},
			items
		)
		this.#listComp = listComp
		const listEl = listComp.element()
		listEl.setAttribute(BrFilePickerArea.Attributes.List, '')
		ref.append(listEl)
	}

	#syncInputAttributes(): void {
		const inputEl = this.#inputComp?.element()
		if (!inputEl) {
			return
		}

		if (this.#directory) {
			inputEl.setAttribute('webkitdirectory', '')
			inputEl.setAttribute('directory', '')
		}
		else {
			inputEl.removeAttribute('webkitdirectory')
			inputEl.removeAttribute('directory')
		}

		if (this.#multiple || this.#directory) {
			inputEl.setAttribute('multiple', '')
			inputEl.multiple = true
		}
		else {
			inputEl.removeAttribute('multiple')
			inputEl.multiple = false
		}

		if (this.#accept && this.#accept.trim() !== '') {
			inputEl.setAttribute('accept', this.#accept)
		}
		else {
			inputEl.removeAttribute('accept')
		}

		inputEl.disabled = this.#disabled
		if (this.#disabled) {
			inputEl.setAttribute('disabled', '')
		}
		else {
			inputEl.removeAttribute('disabled')
		}
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _filePickerDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = opt
		this.#localeState = resolveLocaleState(ref)
		this.#ref = ref
		ref.classList.add(BrFilePickerArea.Classes.Area)

		this.#subscribers.push(this.#localeState.subscribe(() => {
			this.#renderDropzone()
			this.#renderFileList()
		}))

		const inputComp = new BrElement('input', opt.parts?.input)
		this.#inputComp = inputComp
		const inputEl = inputComp.element()
		inputEl.type = 'file'
		inputEl.setAttribute('type', 'file')
		inputEl.setAttribute('tabindex', '-1')
		inputEl.setAttribute('aria-hidden', 'true')

		const dropzoneComp = new BrElement('div', opt.parts?.dropzone)
		this.#dropzoneComp = dropzoneComp
		const dropzoneEl = dropzoneComp.element()
		dropzoneEl.setAttribute(BrFilePickerArea.Attributes.Dropzone, '')
		dropzoneEl.setAttribute('role', 'button')

		ref.replaceChildren(inputEl, dropzoneEl)

		const applyVariant = (raw: BrFilePickerAreaVariant | undefined): void => {
			const next = isValidEnumValue(raw, BrFilePickerArea.Variant)
				? raw
				: BrFilePickerArea.Variant.Outlined
			ref.setAttribute(BrFilePickerArea.Attributes.Variant, next)
		}

		if (opt.variant instanceof State) {
			applyVariant(opt.variant.value)
			this.#subscribers.push(opt.variant.subscribe(applyVariant))
		}
		else {
			applyVariant(opt.variant)
		}

		const applyDirectory = (raw: boolean | undefined): void => {
			this.#directory = raw ?? false
			if (this.#directory) {
				ref.setAttribute(BrFilePickerArea.Attributes.Directory, '')
			}
			else {
				ref.removeAttribute(BrFilePickerArea.Attributes.Directory)
			}
			this.#syncInputAttributes()
			this.#renderDropzone()
		}

		if (opt.directory instanceof State) {
			this.#directory = opt.directory.value ?? false
			this.#subscribers.push(opt.directory.subscribe(applyDirectory))
		}
		else {
			this.#directory = opt.directory ?? false
		}
		if (this.#directory) {
			ref.setAttribute(BrFilePickerArea.Attributes.Directory, '')
		}

		const applyMultiple = (raw: boolean | undefined): void => {
			this.#multiple = raw ?? false
			this.#syncInputAttributes()
			this.#renderDropzone()
		}

		if (opt.multiple instanceof State) {
			this.#multiple = opt.multiple.value ?? false
			this.#subscribers.push(opt.multiple.subscribe(applyMultiple))
		}
		else {
			this.#multiple = opt.multiple ?? false
		}

		const applyAppend = (raw: boolean | undefined): void => {
			this.#append = raw ?? false
		}

		if (opt.append instanceof State) {
			applyAppend(opt.append.value)
			this.#subscribers.push(opt.append.subscribe(applyAppend))
		}
		else {
			applyAppend(opt.append)
		}

		const applyAccept = (raw: string | undefined): void => {
			this.#accept = raw
			this.#syncInputAttributes()
		}

		if (opt.accept instanceof State) {
			this.#accept = opt.accept.value
			this.#subscribers.push(opt.accept.subscribe(applyAccept))
		}
		else {
			this.#accept = opt.accept
		}

		const applyMaxSize = (raw: number | undefined): void => {
			this.#maxSize = raw
		}

		if (opt.maxSize instanceof State) {
			applyMaxSize(opt.maxSize.value)
			this.#subscribers.push(opt.maxSize.subscribe(applyMaxSize))
		}
		else {
			applyMaxSize(opt.maxSize)
		}

		const applyMaxFiles = (raw: number | undefined): void => {
			this.#maxFiles = raw
		}

		if (opt.maxFiles instanceof State) {
			applyMaxFiles(opt.maxFiles.value)
			this.#subscribers.push(opt.maxFiles.subscribe(applyMaxFiles))
		}
		else {
			applyMaxFiles(opt.maxFiles)
		}

		const applyDisabled = (raw: boolean | undefined): void => {
			this.#disabled = raw ?? false
			if (this.#disabled) {
				ref.setAttribute('aria-disabled', 'true')
				dropzoneEl.setAttribute('aria-disabled', 'true')
				dropzoneEl.setAttribute('tabindex', '-1')
				this.#dragDepth = 0
				this.#setDragging(false)
			}
			else {
				ref.removeAttribute('aria-disabled')
				dropzoneEl.removeAttribute('aria-disabled')
				dropzoneEl.setAttribute('tabindex', '0')
			}
			this.#syncInputAttributes()
			this.#renderFileList()
		}

		if (opt.disabled instanceof State) {
			applyDisabled(opt.disabled.value)
			this.#subscribers.push(opt.disabled.subscribe(applyDisabled))
		}
		else {
			applyDisabled(opt.disabled)
		}

		const applyShowFileList = (raw: boolean | undefined): void => {
			this.#showFileList = raw ?? false
			this.#renderFileList()
		}

		if (opt.showFileList instanceof State) {
			this.#showFileList = opt.showFileList.value ?? false
			this.#subscribers.push(opt.showFileList.subscribe(applyShowFileList))
		}
		else {
			this.#showFileList = opt.showFileList ?? false
		}

		const applyFiles = (raw: File[] | undefined): void => {
			if (this.#syncingFiles) {
				return
			}

			this.#files = raw ? [...raw] : []
			this.#renderFileList()
		}

		if (opt.files instanceof State) {
			this.#files = opt.files.value ? [...opt.files.value] : []
			this.#subscribers.push(opt.files.subscribe(applyFiles))
		}
		else if (opt.files !== undefined) {
			this.#files = [...opt.files]
		}

		_syncStringAttr(inputEl, 'name', opt.name, this.#subscribers)
		_syncStringAttr(dropzoneEl, 'aria-label', opt.ariaLabel, this.#subscribers)
		_syncStringAttr(dropzoneEl, 'aria-labelledby', opt.ariaLabelledBy, this.#subscribers)
		_syncStringAttr(dropzoneEl, 'aria-describedby', opt.ariaDescribedBy, this.#subscribers)

		this.#syncInputAttributes()

		const onInputChange = (): void => {
			const picked = inputEl.files ? Array.from(inputEl.files) : []
			try {
				inputEl.value = ''
			}
			catch {
				// Ignore in environments where input.value is read-only.
			}
			this.#handleIncomingFiles(picked)
		}

		const onDropzoneClick = (ev: Event): void => {
			if (this.#disabled || _isInteractiveTarget(ev.target, dropzoneEl)) {
				return
			}

			this.open()
		}

		const onDropzoneKeyDown = (ev: Event): void => {
			if (this.#disabled || _isInteractiveTarget(ev.target, dropzoneEl)) {
				return
			}

			const key = (ev as KeyboardEvent).key
			if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
				ev.preventDefault()
				this.open()
			}
		}

		const onDragEnter = (ev: Event): void => {
			ev.preventDefault()
			if (this.#disabled) {
				return
			}

			this.#dragDepth++
			this.#setDragging(true)
		}

		const onDragOver = (ev: Event): void => {
			ev.preventDefault()
			if (this.#disabled) {
				return
			}

			const dt = (ev as DragEvent).dataTransfer
			if (dt) {
				dt.dropEffect = 'copy'
			}
		}

		const onDragLeave = (ev: Event): void => {
			ev.preventDefault()
			if (this.#disabled) {
				return
			}

			this.#dragDepth = Math.max(0, this.#dragDepth - 1)
			if (this.#dragDepth === 0) {
				this.#setDragging(false)
			}
		}

		const onDrop = (ev: Event): void => {
			ev.preventDefault()
			this.#dragDepth = 0
			this.#setDragging(false)

			if (this.#disabled) {
				return
			}

			const dt = (ev as DragEvent).dataTransfer
			void _extractDroppedFiles(dt, this.#directory).then((dropped) => {
				if (this.#ref) {
					this.#handleIncomingFiles(dropped)
				}
			})
		}

		inputEl.addEventListener('change', onInputChange)
		dropzoneEl.addEventListener('click', onDropzoneClick)
		dropzoneEl.addEventListener('keydown', onDropzoneKeyDown)
		dropzoneEl.addEventListener('dragenter', onDragEnter)
		dropzoneEl.addEventListener('dragover', onDragOver)
		dropzoneEl.addEventListener('dragleave', onDragLeave)
		dropzoneEl.addEventListener('drop', onDrop)

		this.#subscribers.push(() => {
			inputEl.removeEventListener('change', onInputChange)
			dropzoneEl.removeEventListener('click', onDropzoneClick)
			dropzoneEl.removeEventListener('keydown', onDropzoneKeyDown)
			dropzoneEl.removeEventListener('dragenter', onDragEnter)
			dropzoneEl.removeEventListener('dragover', onDragOver)
			dropzoneEl.removeEventListener('dragleave', onDragLeave)
			dropzoneEl.removeEventListener('drop', onDrop)
		})

		manageChildren(
			this.#children,
			this.#customRefs,
			this.#subscribers,
			this.#customChildSubs,
			() => this.#renderDropzone()
		)

		this.#renderDropzone()
		this.#renderFileList()
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers = []

		this.#customChildSubs.forEach(fn => fn())
		this.#customChildSubs.clear()
		this.#customRefs.forEach(v => v.remove())
		this.#customRefs = []

		this.#iconComp?.remove()
		this.#iconComp = undefined
		this.#titleComp?.remove()
		this.#titleComp = undefined
		this.#descComp?.remove()
		this.#descComp = undefined
		this.#childrenComp?.remove()
		this.#childrenComp = undefined
		this.#listComp?.remove()
		this.#listComp = undefined
		this.#dropzoneComp?.remove()
		this.#dropzoneComp = undefined
		this.#inputComp?.remove()
		this.#inputComp = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
	}

	/** Scoped default provider propagating `BrFilePickerAreaDefaultOptions` to descendant instances. */
	public static Default: BrDefaultProvider<BrFilePickerAreaDefaultOptions> =
		_filePickerDefault.Default

	/** Default CSS class names used by `BrFilePickerArea`. */
	public static Classes = {
		Area: 'br:file-picker-area',
	} as const

	/** Custom attributes managed by `BrFilePickerArea`. */
	public static Attributes = {
		Variant    : 'br:variant',
		Directory  : 'br:directory',
		Dragging   : 'br:dragging',
		Dropzone   : 'br:dropzone',
		Icon       : 'br:icon',
		Title      : 'br:title',
		Description: 'br:description',
		Children   : 'br:children',
		List       : 'br:list',
	} as const

	/** Visual style variant presets for `BrFilePickerArea`. */
	public static Variant = {
		Outlined: 'outlined',
		Tonal   : 'tonal',
	} as const
}
