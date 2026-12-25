/**
 * Template string with `{placeholder}` tokens or formatter function for
 * parameterized localized labels.
 */
export type LocaleTemplate<TArgs extends readonly unknown[] = []> =
	| string
	| ((...args: TArgs) => string)

/** Text writing direction for a locale or `BrConfig` scope. */
export type LocaleDirection = 'ltr' | 'rtl'

/** Complete set of localized labels and BCP 47 locale code used by Biru UI components. */
export type Locale = {
	code: string
	dir?: LocaleDirection
	common: {
		cancel : string
		confirm: string
		save   : string
		reset  : string
		clear  : string
		retry  : string
		remove : string
		close  : string
		off    : string
	}
	breadcrumb: {
		nav            : string
		expandCollapsed: string
	}
	list: {
		dragHandle: string
		grabbed   : LocaleTemplate<[position: number, total: number]>
		moved     : LocaleTemplate<[position: number, total: number]>
		dropped   : LocaleTemplate<[position: number, total: number]>
		cancelled : string
	}
	comboBox: {
		searchPlaceholder: string
		emptyText        : string
	}
	datePicker: {
		today: string
		clear: string
	}
	timePicker: {
		am     : string
		pm     : string
		cancel : string
		confirm: string
	}
	filePickerArea: {
		titleSingle   : string
		titleMultiple : string
		titleDirectory: string
		remove        : string
		fileCount     : LocaleTemplate<[count: number]>
	}
	pagination: {
		nav         : string
		first       : string
		previous    : string
		next        : string
		last        : string
		page        : LocaleTemplate<[page: number]>
		pageSize    : string
		goToPage    : string
		summary     : LocaleTemplate<[start: number, end: number, total: number]>
		pageSummary : LocaleTemplate<[page: number, totalPages: number]>
		emptySummary: string
	}
	table: {
		tableOptions          : string
		fitColumn             : string
		fitAllColumns         : string
		wrapText              : string
		columns               : string
		columnWidth           : string
		columnsAndOrder       : string
		columnWidthDialogTitle: string
		columnOrderDialogTitle: string
		columnLabel           : string
		widthPxLabel          : string
		useFitWidth           : string
		reorderHint           : string
		moveUp                : string
		moveDown              : string
		reset                 : string
		cancel                : string
		save                  : string
		selectAll             : string
		selectRow             : string
		resizeColumn          : string
		sortBy                : string
		empty                 : string
	}
	image: {
		retry    : string
		zoomOut  : string
		resetZoom: string
		zoomIn   : string
		download : string
		close    : string
	}
	video: {
		error               : string
		retry               : string
		play                : string
		pause               : string
		replay              : string
		volume              : string
		mute                : string
		unmute              : string
		showElapsedTime     : string
		showRemainingTime   : string
		playbackSpeed       : string
		speed               : string
		normal              : string
		normalRate          : string
		captions            : string
		turnOffCaptions     : string
		off                 : string
		settings            : string
		pictureInPicture    : string
		exitPictureInPicture: string
		fullscreen          : string
		exitFullscreen      : string
		loop                : string
		download            : string
	}
	wysiwygEditor: {
		editorAriaLabel          : string
		toolbarAriaLabel         : string
		floatingToolbarAriaLabel : string
		rulerAriaLabel           : string
		apply                    : string
		cancel                   : string
		close                    : string
		copy                     : string
		copied                   : string
		format                   : string
		insert                   : string
		automatic                : string
		default                  : string
		undo                     : string
		redo                     : string
		bold                     : string
		italic                   : string
		underline                : string
		strike                   : string
		inlineCode               : string
		clearFormatting          : string
		blockFormat              : string
		paragraph                : string
		heading1                 : string
		heading2                 : string
		heading3                 : string
		quote                    : string
		codeBlock                : string
		font                     : string
		fontFamily               : string
		searchFontsPlaceholder   : string
		searchFontFamily         : string
		fontFamilyOptions        : string
		loadLocalFonts           : string
		loadingLocalFonts        : string
		retryLocalFonts          : string
		noMatchingFonts          : string
		fontSize                 : string
		size                     : string
		customFontSize           : string
		customFontSizePlaceholder: string
		fontSizePresets          : string
		textColor                : string
		highlightColor           : string
		textAlignment            : string
		alignLeft                : string
		alignCenter              : string
		alignRight               : string
		justify                  : string
		bulletList               : string
		numberedList             : string
		blockquote               : string
		link                     : string
		insertOrEditLink         : string
		insertOrEditLinkShortcut : string
		linkUrl                  : string
		linkText                 : string
		linkTextPlaceholder      : string
		openInNewTab             : string
		unlink                   : string
		linkOptions              : string
		editLink                 : string
		removeLink               : string
		image                    : string
		insertImage              : string
		imageUrl                 : string
		imageAltText             : string
		imageAltPlaceholder      : string
		uploadFile               : string
		imageOptions             : string
		editImageAltText         : string
		selectedImageAltText     : string
		describeImagePlaceholder : string
		position                 : string
		positionInline           : string
		positionFront            : string
		positionBehind           : string
		width                    : string
		alignment                : string
		left                     : string
		center                   : string
		right                    : string
		editAltText              : string
		deleteImage              : string
		resizeImageTopLeft       : string
		resizeImageTopRight      : string
		resizeImageBottomLeft    : string
		resizeImageBottomRight   : string
		table                    : string
		insertTable              : string
		rows                     : string
		cols                     : string
		tableRows                : string
		tableColumns             : string
		headerRow                : string
		tableOptions             : string
		addRowAbove              : string
		addRowBelow              : string
		addColumnLeft            : string
		addColumnRight           : string
		deleteRow                : string
		deleteColumn             : string
		deleteTable              : string
		columns                  : string
		insertColumns            : string
		editColumns              : string
		editColumnsMenu          : string
		columnOptions            : string
		columnCount              : string
		decreaseColumns          : string
		increaseColumns          : string
		columnShort              : LocaleTemplate<[index: number]>
		columnUnit               : LocaleTemplate<[index: number, unit: string]>
		columnWidthPx            : LocaleTemplate<[index: number]>
		addColumn                : string
		removeColumn             : string
		unwrapColumns            : string
		insertHorizontalRule     : string
		pageBreak                : string
		insertPageBreak          : string
		pageBreakOptions         : string
		deletePageBreak          : string
		viewEditHtmlSource       : string
		htmlSource               : string
		htmlSourceEditor         : string
		closeHtmlSourceDialog    : string
		htmlSourceCode           : string
		htmlSourceHint           : string
		printDocument            : string
		firstLineIndent          : string
		hangingIndent            : string
		leftIndent               : string
		rightMargin              : string
	}
}

/** Recursive partial helper preserving function types as leaf values. */
export type DeepPartial<T> = {
	[K in keyof T]?: T[K] extends (...args: never[]) => unknown
		? T[K]
		: T[K] extends Record<string, unknown>
			? DeepPartial<T[K]>
			: T[K]
}

/** Full or partial locale object accepted by `BrConfigOptions.locale` and `mergeLocale`. */
export type LocaleInput = DeepPartial<Locale>

/**
 * Formats a `LocaleTemplate` by calling it when it is a function, or by
 * interpolating `{key}` tokens from `params` when it is a string.
 */
export function formatLocaleTemplate<TArgs extends readonly unknown[]>(
	template: LocaleTemplate<TArgs>,
	params: Record<string, string | number>,
	...args: TArgs
): string {
	if (typeof template === 'function') {
		return template(...args)
	}

	return template.replace(/\{(\w+)\}/g, (match, key: string) => (
		key in params ? String(params[key]) : match
	))
}

const _RTL_LANGUAGES = new Set([
	'ar', 'arc', 'azb', 'ckb', 'dv', 'fa', 'glk', 'he', 'iw', 'ji', 'khw',
	'ks', 'lrc', 'mzn', 'nqo', 'pnb', 'ps', 'sd', 'syr', 'ug', 'ur', 'yi',
])

const _RTL_SCRIPTS = new Set([
	'adlm', 'arab', 'hebr', 'mand', 'mend', 'nkoo', 'rohg', 'samr', 'syrc', 'thaa', 'yezi',
])

/**
 * Returns `true` if the BCP 47 locale tag `code` uses a right-to-left
 * language or script (e.g. `'ar-SA'`, `'he'`, `'fa-IR'`, `'ur'`, `'az-Arab'`).
 */
export function isRtlLocale(code: string): boolean {
	if (!code) {
		return false
	}

	const parts = code.trim().toLowerCase().split(/[-_]/)
	const lang = parts[0]
	if (!lang) {
		return false
	}

	for (let i = 1; i < parts.length; i++) {
		const part = parts[i]!
		if (part.length === 4 && /^[a-z]{4}$/.test(part)) {
			return _RTL_SCRIPTS.has(part)
		}
	}

	return _RTL_LANGUAGES.has(lang)
}

/**
 * Resolves the effective text direction (`'ltr'` or `'rtl'`) for a locale,
 * preferring an explicit `locale.dir` and otherwise inferring from `locale.code`.
 */
export function resolveLocaleDirection(
	locale: Pick<Locale, 'code' | 'dir'>
): LocaleDirection {
	if (locale.dir === 'rtl' || locale.dir === 'ltr') {
		return locale.dir
	}

	return isRtlLocale(locale.code) ? 'rtl' : 'ltr'
}

/**
 * Deeply merges a partial `override` locale onto a complete `base` locale.
 * Defined `override.common` values also cascade into matching component keys
 * unless that component key is explicitly overridden.
 */
export function mergeLocale(base: Locale, override?: LocaleInput): Locale {
	if (!override) {
		return base
	}

	const oc = override.common
	const common: Locale['common'] = {
		cancel : oc?.cancel ?? base.common.cancel,
		confirm: oc?.confirm ?? base.common.confirm,
		save   : oc?.save ?? base.common.save,
		reset  : oc?.reset ?? base.common.reset,
		clear  : oc?.clear ?? base.common.clear,
		retry  : oc?.retry ?? base.common.retry,
		remove : oc?.remove ?? base.common.remove,
		close  : oc?.close ?? base.common.close,
		off    : oc?.off ?? base.common.off,
	}

	const ob = override.breadcrumb
	const ol = override.list
	const ocb = override.comboBox
	const odp = override.datePicker
	const otp = override.timePicker
	const ofp = override.filePickerArea
	const op = override.pagination
	const ot = override.table
	const oi = override.image
	const ov = override.video
	const ow = override.wysiwygEditor

	const nextCode = override.code ?? base.code
	const nextDir = override.dir !== undefined
		? override.dir
		: (override.code !== undefined && override.code !== base.code ? undefined : base.dir)

	return {
		code  : nextCode,
		...(nextDir !== undefined ? { dir: nextDir } : {}),
		common,
		breadcrumb: {
			nav            : ob?.nav ?? base.breadcrumb.nav,
			expandCollapsed: ob?.expandCollapsed ?? base.breadcrumb.expandCollapsed,
		},
		list: {
			dragHandle: ol?.dragHandle ?? base.list.dragHandle,
			grabbed   : ol?.grabbed ?? base.list.grabbed,
			moved     : ol?.moved ?? base.list.moved,
			dropped   : ol?.dropped ?? base.list.dropped,
			cancelled : ol?.cancelled ?? base.list.cancelled,
		},
		comboBox: {
			searchPlaceholder: ocb?.searchPlaceholder ?? base.comboBox.searchPlaceholder,
			emptyText        : ocb?.emptyText ?? base.comboBox.emptyText,
		},
		datePicker: {
			today: odp?.today ?? base.datePicker.today,
			clear: odp?.clear ?? oc?.clear ?? base.datePicker.clear,
		},
		timePicker: {
			am     : otp?.am ?? base.timePicker.am,
			pm     : otp?.pm ?? base.timePicker.pm,
			cancel : otp?.cancel ?? oc?.cancel ?? base.timePicker.cancel,
			confirm: otp?.confirm ?? oc?.confirm ?? base.timePicker.confirm,
		},
		filePickerArea: {
			titleSingle   : ofp?.titleSingle ?? base.filePickerArea.titleSingle,
			titleMultiple : ofp?.titleMultiple ?? base.filePickerArea.titleMultiple,
			titleDirectory: ofp?.titleDirectory ?? base.filePickerArea.titleDirectory,
			remove        : ofp?.remove ?? oc?.remove ?? base.filePickerArea.remove,
			fileCount     : ofp?.fileCount ?? base.filePickerArea.fileCount,
		},
		pagination: {
			nav         : op?.nav ?? base.pagination.nav,
			first       : op?.first ?? base.pagination.first,
			previous    : op?.previous ?? base.pagination.previous,
			next        : op?.next ?? base.pagination.next,
			last        : op?.last ?? base.pagination.last,
			page        : op?.page ?? base.pagination.page,
			pageSize    : op?.pageSize ?? base.pagination.pageSize,
			goToPage    : op?.goToPage ?? base.pagination.goToPage,
			summary     : op?.summary ?? base.pagination.summary,
			pageSummary : op?.pageSummary ?? base.pagination.pageSummary,
			emptySummary: op?.emptySummary ?? base.pagination.emptySummary,
		},
		table: {
			tableOptions          : ot?.tableOptions ?? base.table.tableOptions,
			fitColumn             : ot?.fitColumn ?? base.table.fitColumn,
			fitAllColumns         : ot?.fitAllColumns ?? base.table.fitAllColumns,
			wrapText              : ot?.wrapText ?? base.table.wrapText,
			columns               : ot?.columns ?? base.table.columns,
			columnWidth           : ot?.columnWidth ?? base.table.columnWidth,
			columnsAndOrder       : ot?.columnsAndOrder ?? base.table.columnsAndOrder,
			columnWidthDialogTitle: ot?.columnWidthDialogTitle
				?? base.table.columnWidthDialogTitle,
			columnOrderDialogTitle: ot?.columnOrderDialogTitle
				?? base.table.columnOrderDialogTitle,
			columnLabel           : ot?.columnLabel ?? base.table.columnLabel,
			widthPxLabel          : ot?.widthPxLabel ?? base.table.widthPxLabel,
			useFitWidth           : ot?.useFitWidth ?? base.table.useFitWidth,
			reorderHint           : ot?.reorderHint ?? base.table.reorderHint,
			moveUp                : ot?.moveUp ?? base.table.moveUp,
			moveDown              : ot?.moveDown ?? base.table.moveDown,
			reset                 : ot?.reset ?? oc?.reset ?? base.table.reset,
			cancel                : ot?.cancel ?? oc?.cancel ?? base.table.cancel,
			save                  : ot?.save ?? oc?.save ?? base.table.save,
			selectAll             : ot?.selectAll ?? base.table.selectAll,
			selectRow             : ot?.selectRow ?? base.table.selectRow,
			resizeColumn          : ot?.resizeColumn ?? base.table.resizeColumn,
			sortBy                : ot?.sortBy ?? base.table.sortBy,
			empty                 : ot?.empty ?? base.table.empty,
		},
		image: {
			retry    : oi?.retry ?? oc?.retry ?? base.image.retry,
			zoomOut  : oi?.zoomOut ?? base.image.zoomOut,
			resetZoom: oi?.resetZoom ?? base.image.resetZoom,
			zoomIn   : oi?.zoomIn ?? base.image.zoomIn,
			download : oi?.download ?? base.image.download,
			close    : oi?.close ?? oc?.close ?? base.image.close,
		},
		video: {
			error               : ov?.error ?? base.video.error,
			retry               : ov?.retry ?? oc?.retry ?? base.video.retry,
			play                : ov?.play ?? base.video.play,
			pause               : ov?.pause ?? base.video.pause,
			replay              : ov?.replay ?? base.video.replay,
			volume              : ov?.volume ?? base.video.volume,
			mute                : ov?.mute ?? base.video.mute,
			unmute              : ov?.unmute ?? base.video.unmute,
			showElapsedTime     : ov?.showElapsedTime ?? base.video.showElapsedTime,
			showRemainingTime   : ov?.showRemainingTime ?? base.video.showRemainingTime,
			playbackSpeed       : ov?.playbackSpeed ?? base.video.playbackSpeed,
			speed               : ov?.speed ?? base.video.speed,
			normal              : ov?.normal ?? base.video.normal,
			normalRate          : ov?.normalRate ?? base.video.normalRate,
			captions            : ov?.captions ?? base.video.captions,
			turnOffCaptions     : ov?.turnOffCaptions ?? base.video.turnOffCaptions,
			off                 : ov?.off ?? oc?.off ?? base.video.off,
			settings            : ov?.settings ?? base.video.settings,
			pictureInPicture    : ov?.pictureInPicture ?? base.video.pictureInPicture,
			exitPictureInPicture: ov?.exitPictureInPicture ?? base.video.exitPictureInPicture,
			fullscreen          : ov?.fullscreen ?? base.video.fullscreen,
			exitFullscreen      : ov?.exitFullscreen ?? base.video.exitFullscreen,
			loop                : ov?.loop ?? base.video.loop,
			download            : ov?.download ?? base.video.download,
		},
		wysiwygEditor: {
			editorAriaLabel          : ow?.editorAriaLabel ?? base.wysiwygEditor.editorAriaLabel,
			toolbarAriaLabel         : ow?.toolbarAriaLabel ?? base.wysiwygEditor.toolbarAriaLabel,
			floatingToolbarAriaLabel : ow?.floatingToolbarAriaLabel
				?? base.wysiwygEditor.floatingToolbarAriaLabel,
			rulerAriaLabel           : ow?.rulerAriaLabel ?? base.wysiwygEditor.rulerAriaLabel,
			apply                    : ow?.apply ?? base.wysiwygEditor.apply,
			cancel                   : ow?.cancel ?? oc?.cancel ?? base.wysiwygEditor.cancel,
			close                    : ow?.close ?? oc?.close ?? base.wysiwygEditor.close,
			copy                     : ow?.copy ?? base.wysiwygEditor.copy,
			copied                   : ow?.copied ?? base.wysiwygEditor.copied,
			format                   : ow?.format ?? base.wysiwygEditor.format,
			insert                   : ow?.insert ?? base.wysiwygEditor.insert,
			automatic                : ow?.automatic ?? base.wysiwygEditor.automatic,
			default                  : ow?.default ?? base.wysiwygEditor.default,
			undo                     : ow?.undo ?? base.wysiwygEditor.undo,
			redo                     : ow?.redo ?? base.wysiwygEditor.redo,
			bold                     : ow?.bold ?? base.wysiwygEditor.bold,
			italic                   : ow?.italic ?? base.wysiwygEditor.italic,
			underline                : ow?.underline ?? base.wysiwygEditor.underline,
			strike                   : ow?.strike ?? base.wysiwygEditor.strike,
			inlineCode               : ow?.inlineCode ?? base.wysiwygEditor.inlineCode,
			clearFormatting          : ow?.clearFormatting ?? base.wysiwygEditor.clearFormatting,
			blockFormat              : ow?.blockFormat ?? base.wysiwygEditor.blockFormat,
			paragraph                : ow?.paragraph ?? base.wysiwygEditor.paragraph,
			heading1                 : ow?.heading1 ?? base.wysiwygEditor.heading1,
			heading2                 : ow?.heading2 ?? base.wysiwygEditor.heading2,
			heading3                 : ow?.heading3 ?? base.wysiwygEditor.heading3,
			quote                    : ow?.quote ?? base.wysiwygEditor.quote,
			codeBlock                : ow?.codeBlock ?? base.wysiwygEditor.codeBlock,
			font                     : ow?.font ?? base.wysiwygEditor.font,
			fontFamily               : ow?.fontFamily ?? base.wysiwygEditor.fontFamily,
			searchFontsPlaceholder   : ow?.searchFontsPlaceholder
				?? base.wysiwygEditor.searchFontsPlaceholder,
			searchFontFamily         : ow?.searchFontFamily ?? base.wysiwygEditor.searchFontFamily,
			fontFamilyOptions        : ow?.fontFamilyOptions ?? base.wysiwygEditor.fontFamilyOptions,
			loadLocalFonts           : ow?.loadLocalFonts ?? base.wysiwygEditor.loadLocalFonts,
			loadingLocalFonts        : ow?.loadingLocalFonts ?? base.wysiwygEditor.loadingLocalFonts,
			retryLocalFonts          : ow?.retryLocalFonts ?? base.wysiwygEditor.retryLocalFonts,
			noMatchingFonts          : ow?.noMatchingFonts ?? base.wysiwygEditor.noMatchingFonts,
			fontSize                 : ow?.fontSize ?? base.wysiwygEditor.fontSize,
			size                     : ow?.size ?? base.wysiwygEditor.size,
			customFontSize           : ow?.customFontSize ?? base.wysiwygEditor.customFontSize,
			customFontSizePlaceholder: ow?.customFontSizePlaceholder
				?? base.wysiwygEditor.customFontSizePlaceholder,
			fontSizePresets          : ow?.fontSizePresets ?? base.wysiwygEditor.fontSizePresets,
			textColor                : ow?.textColor ?? base.wysiwygEditor.textColor,
			highlightColor           : ow?.highlightColor ?? base.wysiwygEditor.highlightColor,
			textAlignment            : ow?.textAlignment ?? base.wysiwygEditor.textAlignment,
			alignLeft                : ow?.alignLeft ?? base.wysiwygEditor.alignLeft,
			alignCenter              : ow?.alignCenter ?? base.wysiwygEditor.alignCenter,
			alignRight               : ow?.alignRight ?? base.wysiwygEditor.alignRight,
			justify                  : ow?.justify ?? base.wysiwygEditor.justify,
			bulletList               : ow?.bulletList ?? base.wysiwygEditor.bulletList,
			numberedList             : ow?.numberedList ?? base.wysiwygEditor.numberedList,
			blockquote               : ow?.blockquote ?? base.wysiwygEditor.blockquote,
			link                     : ow?.link ?? base.wysiwygEditor.link,
			insertOrEditLink         : ow?.insertOrEditLink ?? base.wysiwygEditor.insertOrEditLink,
			insertOrEditLinkShortcut : ow?.insertOrEditLinkShortcut
				?? base.wysiwygEditor.insertOrEditLinkShortcut,
			linkUrl                  : ow?.linkUrl ?? base.wysiwygEditor.linkUrl,
			linkText                 : ow?.linkText ?? base.wysiwygEditor.linkText,
			linkTextPlaceholder      : ow?.linkTextPlaceholder
				?? base.wysiwygEditor.linkTextPlaceholder,
			openInNewTab             : ow?.openInNewTab ?? base.wysiwygEditor.openInNewTab,
			unlink                   : ow?.unlink ?? base.wysiwygEditor.unlink,
			linkOptions              : ow?.linkOptions ?? base.wysiwygEditor.linkOptions,
			editLink                 : ow?.editLink ?? base.wysiwygEditor.editLink,
			removeLink               : ow?.removeLink ?? base.wysiwygEditor.removeLink,
			image                    : ow?.image ?? base.wysiwygEditor.image,
			insertImage              : ow?.insertImage ?? base.wysiwygEditor.insertImage,
			imageUrl                 : ow?.imageUrl ?? base.wysiwygEditor.imageUrl,
			imageAltText             : ow?.imageAltText ?? base.wysiwygEditor.imageAltText,
			imageAltPlaceholder      : ow?.imageAltPlaceholder
				?? base.wysiwygEditor.imageAltPlaceholder,
			uploadFile               : ow?.uploadFile ?? base.wysiwygEditor.uploadFile,
			imageOptions             : ow?.imageOptions ?? base.wysiwygEditor.imageOptions,
			editImageAltText         : ow?.editImageAltText ?? base.wysiwygEditor.editImageAltText,
			selectedImageAltText     : ow?.selectedImageAltText
				?? base.wysiwygEditor.selectedImageAltText,
			describeImagePlaceholder : ow?.describeImagePlaceholder
				?? base.wysiwygEditor.describeImagePlaceholder,
			position                 : ow?.position ?? base.wysiwygEditor.position,
			positionInline           : ow?.positionInline ?? base.wysiwygEditor.positionInline,
			positionFront            : ow?.positionFront ?? base.wysiwygEditor.positionFront,
			positionBehind           : ow?.positionBehind ?? base.wysiwygEditor.positionBehind,
			width                    : ow?.width ?? base.wysiwygEditor.width,
			alignment                : ow?.alignment ?? base.wysiwygEditor.alignment,
			left                     : ow?.left ?? base.wysiwygEditor.left,
			center                   : ow?.center ?? base.wysiwygEditor.center,
			right                    : ow?.right ?? base.wysiwygEditor.right,
			editAltText              : ow?.editAltText ?? base.wysiwygEditor.editAltText,
			deleteImage              : ow?.deleteImage ?? base.wysiwygEditor.deleteImage,
			resizeImageTopLeft       : ow?.resizeImageTopLeft
				?? base.wysiwygEditor.resizeImageTopLeft,
			resizeImageTopRight      : ow?.resizeImageTopRight
				?? base.wysiwygEditor.resizeImageTopRight,
			resizeImageBottomLeft    : ow?.resizeImageBottomLeft
				?? base.wysiwygEditor.resizeImageBottomLeft,
			resizeImageBottomRight   : ow?.resizeImageBottomRight
				?? base.wysiwygEditor.resizeImageBottomRight,
			table                    : ow?.table ?? base.wysiwygEditor.table,
			insertTable              : ow?.insertTable ?? base.wysiwygEditor.insertTable,
			rows                     : ow?.rows ?? base.wysiwygEditor.rows,
			cols                     : ow?.cols ?? base.wysiwygEditor.cols,
			tableRows                : ow?.tableRows ?? base.wysiwygEditor.tableRows,
			tableColumns             : ow?.tableColumns ?? base.wysiwygEditor.tableColumns,
			headerRow                : ow?.headerRow ?? base.wysiwygEditor.headerRow,
			tableOptions             : ow?.tableOptions ?? base.wysiwygEditor.tableOptions,
			addRowAbove              : ow?.addRowAbove ?? base.wysiwygEditor.addRowAbove,
			addRowBelow              : ow?.addRowBelow ?? base.wysiwygEditor.addRowBelow,
			addColumnLeft            : ow?.addColumnLeft ?? base.wysiwygEditor.addColumnLeft,
			addColumnRight           : ow?.addColumnRight ?? base.wysiwygEditor.addColumnRight,
			deleteRow                : ow?.deleteRow ?? base.wysiwygEditor.deleteRow,
			deleteColumn             : ow?.deleteColumn ?? base.wysiwygEditor.deleteColumn,
			deleteTable              : ow?.deleteTable ?? base.wysiwygEditor.deleteTable,
			columns                  : ow?.columns ?? base.wysiwygEditor.columns,
			insertColumns            : ow?.insertColumns ?? base.wysiwygEditor.insertColumns,
			editColumns              : ow?.editColumns ?? base.wysiwygEditor.editColumns,
			editColumnsMenu          : ow?.editColumnsMenu ?? base.wysiwygEditor.editColumnsMenu,
			columnOptions            : ow?.columnOptions ?? base.wysiwygEditor.columnOptions,
			columnCount              : ow?.columnCount ?? base.wysiwygEditor.columnCount,
			decreaseColumns          : ow?.decreaseColumns ?? base.wysiwygEditor.decreaseColumns,
			increaseColumns          : ow?.increaseColumns ?? base.wysiwygEditor.increaseColumns,
			columnShort              : ow?.columnShort ?? base.wysiwygEditor.columnShort,
			columnUnit               : ow?.columnUnit ?? base.wysiwygEditor.columnUnit,
			columnWidthPx            : ow?.columnWidthPx ?? base.wysiwygEditor.columnWidthPx,
			addColumn                : ow?.addColumn ?? base.wysiwygEditor.addColumn,
			removeColumn             : ow?.removeColumn ?? base.wysiwygEditor.removeColumn,
			unwrapColumns            : ow?.unwrapColumns ?? base.wysiwygEditor.unwrapColumns,
			insertHorizontalRule     : ow?.insertHorizontalRule
				?? base.wysiwygEditor.insertHorizontalRule,
			pageBreak                : ow?.pageBreak ?? base.wysiwygEditor.pageBreak,
			insertPageBreak          : ow?.insertPageBreak ?? base.wysiwygEditor.insertPageBreak,
			pageBreakOptions         : ow?.pageBreakOptions ?? base.wysiwygEditor.pageBreakOptions,
			deletePageBreak          : ow?.deletePageBreak ?? base.wysiwygEditor.deletePageBreak,
			viewEditHtmlSource       : ow?.viewEditHtmlSource
				?? base.wysiwygEditor.viewEditHtmlSource,
			htmlSource               : ow?.htmlSource ?? base.wysiwygEditor.htmlSource,
			htmlSourceEditor         : ow?.htmlSourceEditor ?? base.wysiwygEditor.htmlSourceEditor,
			closeHtmlSourceDialog    : ow?.closeHtmlSourceDialog
				?? base.wysiwygEditor.closeHtmlSourceDialog,
			htmlSourceCode           : ow?.htmlSourceCode ?? base.wysiwygEditor.htmlSourceCode,
			htmlSourceHint           : ow?.htmlSourceHint ?? base.wysiwygEditor.htmlSourceHint,
			printDocument            : ow?.printDocument ?? base.wysiwygEditor.printDocument,
			firstLineIndent          : ow?.firstLineIndent ?? base.wysiwygEditor.firstLineIndent,
			hangingIndent            : ow?.hangingIndent ?? base.wysiwygEditor.hangingIndent,
			leftIndent               : ow?.leftIndent ?? base.wysiwygEditor.leftIndent,
			rightMargin              : ow?.rightMargin ?? base.wysiwygEditor.rightMargin,
		},
	}
}
