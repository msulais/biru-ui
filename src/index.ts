/**
 * Public entrypoint for Biru UI, re-exporting reactivity primitives, components,
 * routing APIs, design tokens, icons, utilities, and TypeScript types.
 */

// Reactivity & utilities
export { isState, State } from './utils/state.ts'
export type { OptionalStateData, ReadableState, StateData, StateScope } from './utils/state.ts'
export { injectStyle } from './utils/styles.ts'
export type { InjectStyleOptions, StyleLayer } from './utils/styles.ts'
export { isValidEnumValue } from './utils/enums.ts'

// Icons
export * as Icons from './enums/icons.enum.ts'

// Core component infrastructure & scoped defaults
export {
	BrComponent,
	currentDefaultsMap,
	mergeDefaultOptions,
	mergeStyleOptions,
	preserveDefaultKey,
	setComponentDefaultsTransformer,
	withDefaultsMap,
	withoutDefaults,
} from './components/component/component.ts'
export type {
	ComponentArgs,
	DefaultsMap,
	StyleOption,
	StyleRecord,
} from './components/component/component.ts'

export { BrElement } from './components/element/element.ts'
export type {
	BrElementAttributeEntry,
	BrElementAttributeMap,
	BrElementAttributes,
	BrElementAttributesOption,
	BrElementAttributeValue,
	BrElementClassName,
	BrElementClassNameOption,
	BrElementEvents,
	BrElementIdOption,
	BrElementOptions,
	BrElementStyleMap,
	BrElementTag,
	BrElementTagInput,
	BrElementTarget,
} from './components/element/element.ts'

export { BrDefault, createDefaultScope } from './components/default/default.ts'
export type {
	BrDefaultChildren,
	BrDefaultDensity,
	BrDefaultProvider,
	BrDefaultProviderOptions,
	BrDefaultScope,
	ScopedDefaultOptions,
} from './components/default/default.ts'

export { BrContext, createContext } from './components/context/context.ts'
export type {
	BrContextChildren,
	BrContextConsumer,
	BrContextConsumerOptions,
	BrContextConsumerRender,
	BrContextProvider,
	BrContextProviderOptions,
	BrContextScope,
} from './components/context/context.ts'

export { BrConfig } from './components/config/config.ts'
export type {
	BrConfigAnimation,
	BrConfigColor,
	BrConfigDefaultOptions,
	BrConfigDensity,
	BrConfigDirection,
	BrConfigOptions,
	BrConfigResolvedAnimation,
	BrConfigResolvedDensity,
	BrConfigResolvedTheme,
	BrConfigSnapshot,
	BrConfigTheme,
} from './components/config/config.ts'

// Localization
export {
	arSA,
	deDE,
	enUS,
	esES,
	formatLocaleTemplate,
	frFR,
	hiIN,
	idID,
	isRtlLocale,
	itIT,
	jaJP,
	koKR,
	mergeLocale,
	msMY,
	nlNL,
	ptBR,
	resolveLocaleDirection,
	ruRU,
	thTH,
	trTR,
	viVN,
	zhCN,
	zhTW,
} from './locales/index.ts'
export type {
	Locale,
	LocaleDirection,
	LocaleInput,
	LocaleTemplate,
	DeepPartial,
} from './locales/index.ts'

export {
	afterAnimations,
	clearRange,
	collectSlotNodes,
	manageChildren,
	mountChildSlot,
	mountSlotGroup,
	renderChildren,
	shallowEqualRecord,
	syncRange,
	unmountSlotGroup,
} from './components/_utils.ts'
export type {
	ComponentChild,
	ComponentChildFactory,
	ComponentChildren,
	ComponentChildValue,
	ComponentTextChild,
	OptionalComponentChildren,
	SlotGroup,
} from './components/_utils.ts'

// Control flow
export { BrFragment } from './components/fragment/fragment.ts'
export type { BrFragmentOptions } from './components/fragment/fragment.ts'

export { BrIf } from './components/if/if.ts'
export type {
	BrIfChildren,
	BrIfFallback,
	BrIfKeyedChildren,
	BrIfOptions,
	Truthy,
} from './components/if/if.ts'

export { BrFor } from './components/for/for.ts'
export type {
	BrForEach,
	BrForFallback,
	BrForItem,
	BrForOptions,
	BrForRender,
} from './components/for/for.ts'

export { BrTransition } from './components/transition/transition.ts'
export type {
	BrTransitionAxis,
	BrTransitionChildren,
	BrTransitionDefaultOptions,
	BrTransitionFallback,
	BrTransitionHook,
	BrTransitionHookResult,
	BrTransitionMode,
	BrTransitionOptions,
	BrTransitionPhase,
	BrTransitionPreset,
} from './components/transition/transition.ts'

// Layout, typography & icons
export { BrBreadcrumb, BrBreadcrumbItem } from './components/breadcrumb/breadcrumb.ts'
export type {
	BrBreadcrumbDefaultOptions,
	BrBreadcrumbItemDefaultOptions,
	BrBreadcrumbItemOptions,
	BrBreadcrumbItemParts,
	BrBreadcrumbLabels,
	BrBreadcrumbOptions,
	BrBreadcrumbParts,
	BrBreadcrumbSeparator,
	BrBreadcrumbSize,
	BrBreadcrumbSlot,
} from './components/breadcrumb/breadcrumb.ts'

export { BrCard } from './components/card/card.ts'
export type {
	BrCardDefaultOptions,
	BrCardOptions,
	BrCardVariant,
} from './components/card/card.ts'

export { BrExpander } from './components/expander/expander.ts'
export type {
	BrExpanderDefaultOptions,
	BrExpanderOptions,
	BrExpanderParts,
	BrExpanderSize,
	BrExpanderSlot,
	BrExpanderVariant,
} from './components/expander/expander.ts'

export { BrList, BrListDivider, BrListItem } from './components/list/list.ts'
export type {
	BrListDefaultOptions,
	BrListDividerOptions,
	BrListItemDefaultOptions,
	BrListItemOptions,
	BrListItemParts,
	BrListLabels,
	BrListOptions,
	BrListReorderDetail,
	BrListReorderTrigger,
	BrListSize,
	BrListSlot,
	BrListVariant,
} from './components/list/list.ts'

export { BrTable, calculateTableColumnWidth } from './components/table/table.ts'
export type {
	BrTableAlign,
	BrTableColorRef,
	BrTableColorVariant,
	BrTableColumn,
	BrTableDefaultOptions,
	BrTableLabels,
	BrTableOptions,
	BrTableParts,
	BrTableRowKey,
	BrTableSelectionMode,
	BrTableSort,
	BrTableSortDirection,
} from './components/table/table.ts'

export { BrToolBar } from './components/toolbar/toolbar.ts'
export type {
	BrToolBarDefaultOptions,
	BrToolBarOptions,
	BrToolBarOrientation,
	BrToolBarParts,
	BrToolBarSlot,
} from './components/toolbar/toolbar.ts'

export { BrTree, BrTreeItem } from './components/tree/tree.ts'
export type {
	BrTreeDefaultOptions,
	BrTreeDropPosition,
	BrTreeItemDefaultOptions,
	BrTreeItemOptions,
	BrTreeItemParts,
	BrTreeLabels,
	BrTreeOptions,
	BrTreeReorderDetail,
	BrTreeReorderTrigger,
	BrTreeSelectionMode,
	BrTreeSize,
	BrTreeSlot,
	BrTreeVariant,
} from './components/tree/tree.ts'

export { BrPagination } from './components/pagination/pagination.ts'
export type {
	BrPaginationDefaultOptions,
	BrPaginationLabels,
	BrPaginationOptions,
	BrPaginationParts,
	BrPaginationSize,
	BrPaginationVariant,
} from './components/pagination/pagination.ts'

export { BrScrollArea } from './components/scroll-area/scroll-area.ts'
export type {
	BrScrollAreaControls,
	BrScrollAreaControlsPlacement,
	BrScrollAreaDefaultOptions,
	BrScrollAreaOptions,
	BrScrollAreaOrientation,
	BrScrollAreaOverflowState,
	BrScrollAreaParts,
	BrScrollAreaScrollbar,
} from './components/scroll-area/scroll-area.ts'

export { BrTab, BrTabPanel, BrTabs } from './components/tabs/tabs.ts'
export type {
	BrTabDefaultOptions,
	BrTabOptions,
	BrTabPanelChildren,
	BrTabPanelDefaultOptions,
	BrTabPanelOptions,
	BrTabParts,
	BrTabsActivation,
	BrTabsDefaultOptions,
	BrTabSlot,
	BrTabsOptions,
	BrTabsOrientation,
	BrTabsParts,
	BrTabsSize,
	BrTabsSlot,
	BrTabsVariant,
} from './components/tabs/tabs.ts'

export { BrHeading } from './components/heading/heading.ts'
export type {
	BrHeadingDefaultOptions,
	BrHeadingLevel,
	BrHeadingOptions,
	BrHeadingTag,
} from './components/heading/heading.ts'

export { BrIcon } from './components/icon/icon.ts'
export type { BrIconDefaultOptions, BrIconOptions } from './components/icon/icon.ts'

// Actions
export { BrButton } from './components/button/button.ts'
export type {
	BrButtonDefaultOptions,
	BrButtonOptions,
	BrButtonSize,
	BrButtonType,
	BrButtonVariant,
} from './components/button/button.ts'

export { BrLink } from './components/link/link.ts'
export type {
	BrLinkDefaultOptions,
	BrLinkOptions,
	BrLinkTarget,
} from './components/link/link.ts'

export { BrLinkButton } from './components/link-button/link-button.ts'
export type {
	BrLinkButtonDefaultOptions,
	BrLinkButtonOptions,
	BrLinkButtonSize,
	BrLinkButtonTarget,
	BrLinkButtonVariant,
} from './components/link-button/link-button.ts'

export { BrToggleButton } from './components/toggle-button/toggle-button.ts'
export type {
	BrToggleButtonDefaultOptions,
	BrToggleButtonOptions,
	BrToggleButtonParts,
	BrToggleButtonSize,
	BrToggleButtonVariant,
} from './components/toggle-button/toggle-button.ts'

export {
	BrFilterChip,
	BrInputChip,
} from './components/chip/chip.ts'
export type {
	BrChipSlot,
	BrChipVariant,
	BrFilterChipDefaultOptions,
	BrFilterChipOptions,
	BrFilterChipParts,
	BrInputChipDefaultOptions,
	BrInputChipLabels,
	BrInputChipOptions,
	BrInputChipParts,
} from './components/chip/chip.ts'

// Form controls & input / color / datetime helpers
export { InputSize, InputVariant } from './components/_input.ts'
export type {
	BaseInputOptions,
	InputEventMap,
	InputSlot,
} from './components/_input.ts'

export { BrCheckBox } from './components/checkbox/checkbox.ts'
export type {
	BrCheckBoxDefaultOptions,
	BrCheckBoxOptions,
	BrCheckBoxParts,
	BrCheckBoxSize,
} from './components/checkbox/checkbox.ts'

export { BrRadioButton } from './components/radio-button/radio-button.ts'
export type {
	BrRadioButtonDefaultOptions,
	BrRadioButtonOptions,
	BrRadioButtonParts,
	BrRadioButtonSize,
} from './components/radio-button/radio-button.ts'

export { BrSwitch } from './components/switch/switch.ts'
export type {
	BrSwitchDefaultOptions,
	BrSwitchOptions,
	BrSwitchParts,
	BrSwitchSize,
} from './components/switch/switch.ts'

export { BrSlider } from './components/slider/slider.ts'
export type {
	BrSliderDefaultOptions,
	BrSliderOptions,
	BrSliderOrientation,
	BrSliderParts,
	BrSliderStep,
	BrSliderTickPlacement,
} from './components/slider/slider.ts'

export { BrInput } from './components/input/input.ts'
export type {
	BrInputDefaultOptions,
	BrInputMode,
	BrInputOptions,
	BrInputParts,
	BrInputType,
} from './components/input/input.ts'

export { BrMultiLineInput } from './components/multi-line-input/multi-line-input.ts'
export type {
	BrMultiLineInputAlign,
	BrMultiLineInputDefaultOptions,
	BrMultiLineInputOptions,
	BrMultiLineInputParts,
	BrMultiLineInputWrap,
} from './components/multi-line-input/multi-line-input.ts'

export {
	BrWysiwygEditor,
	DEFAULT_FLOATING_ITEMS,
	DEFAULT_TOOLBAR_ITEMS,
	getWysiwygStandaloneCss,
	sanitizeHtml,
	WYSIWYG_CLASSES,
} from './components/wysiwyg-editor/wysiwyg-editor.ts'
export type {
	BrWysiwygAlign,
	BrWysiwygBlockIndentPayload,
	BrWysiwygBlockType,
	BrWysiwygColumnsPayload,
	BrWysiwygColumnTrack,
	BrWysiwygColumnUnit,
	BrWysiwygCommand,
	BrWysiwygEditorDefaultOptions,
	BrWysiwygEditorOptions,
	BrWysiwygEditorParts,
	BrWysiwygEditorToolbar,
	BrWysiwygEditorVariant,
	BrWysiwygImageAlign,
	BrWysiwygImagePayload,
	BrWysiwygImagePosition,
	BrWysiwygLinkPayload,
	BrWysiwygTablePayload,
	BrWysiwygToolbarItem,
	EditorFormatState,
} from './components/wysiwyg-editor/wysiwyg-editor.ts'

export { BrComboBox, BrComboBoxGroup, BrComboBoxItem } from './components/combobox/combobox.ts'
export type {
	BrComboBoxDefaultOptions,
	BrComboBoxGroupDefaultOptions,
	BrComboBoxGroupOptions,
	BrComboBoxGroupParts,
	BrComboBoxItemDefaultOptions,
	BrComboBoxItemOptions,
	BrComboBoxItemParts,
	BrComboBoxOptions,
	BrComboBoxParts,
	BrComboBoxSize,
	BrComboBoxVariant,
} from './components/combobox/combobox.ts'

export { BrFilePickerArea } from './components/file-picker-area/file-picker-area.ts'
export type {
	BrFilePickerAreaDefaultOptions,
	BrFilePickerAreaLabels,
	BrFilePickerAreaOptions,
	BrFilePickerAreaParts,
	BrFilePickerAreaVariant,
	BrFilePickerRejection,
	BrFilePickerRejectionReason,
} from './components/file-picker-area/file-picker-area.ts'

export {
	colorContrastPercentage,
	colorContrastRatio,
	colorLuminance,
	ColorFormat,
	formatColor,
	generateAccentPalette,
	generateColorAccent,
	hslToHsv,
	hslToRgb,
	hsvToHsl,
	hsvToRgb,
	isLightColor,
	parseColor,
	rgbToHex,
	rgbToHsl,
	rgbToHsv,
} from './components/_color.ts'
export type { AccentPalette, HslColor, HsvColor, RgbColor } from './components/_color.ts'

export { BrColorPickerView } from './components/color-picker-view/color-picker-view.ts'
export type {
	BrColorPickerViewDefaultOptions,
	BrColorPickerViewOptions,
	BrColorPickerViewParts,
} from './components/color-picker-view/color-picker-view.ts'

export { BrColorPicker } from './components/color-picker/color-picker.ts'
export type {
	BrColorPickerDefaultOptions,
	BrColorPickerOpenOptions,
	BrColorPickerOptions,
} from './components/color-picker/color-picker.ts'

export {
	addDays,
	addMonths,
	clampTime,
	compareDate,
	compareIsoDate,
	compareIsoTime,
	createDate,
	dateToParts,
	daysInMonth,
	formatIsoDate,
	formatIsoTime,
	getDayOfWeek,
	getLocaleDateOrder,
	getMonthGrid,
	getMonthLabels,
	getTimeSequence,
	getWeekdayLabels,
	isLeapYear,
	isSameDate,
	isTimeInRange,
	isValidDate,
	normalizeDate,
	parseIsoDate,
	parseIsoTime,
	secondsToTime,
	TimeHourCycle,
	timeToSeconds,
	to12Hour,
	to24Hour,
	todayDate,
	todayIsoDate,
} from './components/_datetime.ts'
export type {
	CalendarDayCell,
	DateParts,
	DateRange,
	DateSegmentKind,
	TimeParts,
	TimePeriod,
} from './components/_datetime.ts'

export { BrDatePickerView } from './components/date-picker-view/date-picker-view.ts'
export type {
	BrDatePickerCalendarView,
	BrDatePickerSelectionMode,
	BrDatePickerViewDefaultOptions,
	BrDatePickerViewOptions,
	BrDatePickerViewParts,
} from './components/date-picker-view/date-picker-view.ts'

export { BrDatePicker } from './components/date-picker/date-picker.ts'
export type {
	BrDatePickerDefaultOptions,
	BrDatePickerOpenOptions,
	BrDatePickerOptions,
} from './components/date-picker/date-picker.ts'

export { BrDateInput } from './components/date-input/date-input.ts'
export type {
	BrDateInputDefaultOptions,
	BrDateInputOptions,
	BrDateInputParts,
} from './components/date-input/date-input.ts'

export { BrTimePicker } from './components/time-picker/time-picker.ts'
export type {
	BrTimePickerDefaultOptions,
	BrTimePickerOpenOptions,
	BrTimePickerOptions,
	BrTimePickerParts,
} from './components/time-picker/time-picker.ts'

export { BrTimeInput } from './components/time-input/time-input.ts'
export type {
	BrTimeInputDefaultOptions,
	BrTimeInputOptions,
	BrTimeInputParts,
} from './components/time-input/time-input.ts'

// Overlays & menus
export { BrPopover } from './components/popover/popover.ts'
export type {
	BrPopoverAnchor,
	BrPopoverDefaultOptions,
	BrPopoverMode,
	BrPopoverOpenOptions,
	BrPopoverOptions,
	BrPopoverPoint,
	BrPopoverPosition,
	BrPopoverRole,
	BrPopoverToggleOptions,
} from './components/popover/popover.ts'

export { BrTooltip } from './components/tooltip/tooltip.ts'
export type {
	BrTooltipAriaMode,
	BrTooltipContent,
	BrTooltipDefaultOptions,
	BrTooltipOptions,
	BrTooltipParts,
	BrTooltipPosition,
	BrTooltipShowOptions,
	BrTooltipTarget,
} from './components/tooltip/tooltip.ts'

export {
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrSubMenu,
} from './components/menu/menu.ts'
export type {
	BrMenuDefaultOptions,
	BrMenuItemCheckBoxDefaultOptions,
	BrMenuItemCheckBoxOptions,
	BrMenuItemCheckBoxParts,
	BrMenuItemDefaultOptions,
	BrMenuItemDividerDefaultOptions,
	BrMenuItemDividerOptions,
	BrMenuItemHeaderDefaultOptions,
	BrMenuItemHeaderOptions,
	BrMenuItemOptions,
	BrMenuItemParts,
	BrMenuItemRadioDefaultOptions,
	BrMenuItemRadioOptions,
	BrMenuItemRadioParts,
	BrMenuOpenOptions,
	BrMenuOptions,
	BrMenuSize,
	BrMenuSlot,
	BrSubMenuDefaultOptions,
	BrSubMenuOptions,
	BrSubMenuParts,
} from './components/menu/menu.ts'

export { BrDialog } from './components/dialog/dialog.ts'
export type {
	BrDialogDefaultOptions,
	BrDialogOptions,
	BrDialogParts,
	BrDialogRole,
} from './components/dialog/dialog.ts'

export { BrDrawer } from './components/drawer/drawer.ts'
export type {
	BrDrawerDefaultOptions,
	BrDrawerOptions,
	BrDrawerParts,
	BrDrawerRole,
	BrDrawerSide,
} from './components/drawer/drawer.ts'

export {
	BrNavigationRail,
	BrNavigationRailItem,
} from './components/navigation-rail/navigation-rail.ts'
export type {
	BrNavigationRailDefaultOptions,
	BrNavigationRailItemBadge,
	BrNavigationRailItemDefaultOptions,
	BrNavigationRailItemIcon,
	BrNavigationRailItemOptions,
	BrNavigationRailItemParts,
	BrNavigationRailLayout,
	BrNavigationRailMode,
	BrNavigationRailOptions,
	BrNavigationRailParts,
	BrNavigationRailResolvedMode,
	BrNavigationRailSide,
	BrNavigationRailSize,
} from './components/navigation-rail/navigation-rail.ts'

// Feedback
export { BrCircularProgressIndicator } from './components/circular-progress-indicator/circular-progress-indicator.ts'
export type {
	BrCircularProgressIndicatorDefaultOptions,
	BrCircularProgressIndicatorOptions,
	BrCircularProgressIndicatorSize,
} from './components/circular-progress-indicator/circular-progress-indicator.ts'

export { BrLinearProgressIndicator } from './components/linear-progress-indicator/linear-progress-indicator.ts'
export type {
	BrLinearProgressIndicatorDefaultOptions,
	BrLinearProgressIndicatorOptions,
	BrLinearProgressIndicatorSize,
} from './components/linear-progress-indicator/linear-progress-indicator.ts'

export { BrSkeleton } from './components/skeleton/skeleton.ts'
export type {
	BrSkeletonAnimation,
	BrSkeletonDefaultOptions,
	BrSkeletonOptions,
	BrSkeletonVariant,
} from './components/skeleton/skeleton.ts'

export { BrSnackBar } from './components/snackbar/snackbar.ts'
export type {
	BrSnackBarDefaultOptions,
	BrSnackBarOptions,
	BrSnackBarParts,
	BrSnackBarPosition,
	BrSnackBarRole,
	BrSnackBarVariant,
} from './components/snackbar/snackbar.ts'

// Media
export { BrImage } from './components/image/image.ts'
export type {
	BrImageCrossOrigin,
	BrImageDecoding,
	BrImageDefaultOptions,
	BrImageFetchPriority,
	BrImageFit,
	BrImageLoading,
	BrImageOptions,
	BrImageParts,
	BrImageSource,
	BrImageState,
} from './components/image/image.ts'

export { BrVideo } from './components/video/video.ts'
export type {
	BrVideoControlsMode,
	BrVideoCrossOrigin,
	BrVideoDefaultOptions,
	BrVideoFit,
	BrVideoOptions,
	BrVideoParts,
	BrVideoPreload,
	BrVideoSource,
	BrVideoState,
	BrVideoTrack,
} from './components/video/video.ts'

// Charts
export {
	CHART_DEFAULT_HEIGHT,
	CHART_DEFAULT_WIDTH,
	CHART_SVG_NS,
	ChartLegendPosition,
	computeNiceScale,
	DEFAULT_CHART_PALETTE,
	formatChartNumber,
	observeChartResize,
	resolveChartColor,
	truncateChartLabel,
} from './components/_chart.ts'
export type {
	ChartAxisOptions,
	ChartBaseOptions,
	ChartBaseParts,
	ChartLegendItem,
	ChartNiceScale,
	ChartTooltipData,
	ChartTooltipItem,
} from './components/_chart.ts'

export { BrBarChart } from './components/bar-chart/bar-chart.ts'
export type {
	BrBarChartDefaultOptions,
	BrBarChartOptions,
	BrBarChartOrientation,
	BrBarChartSelection,
	BrBarChartSeries,
} from './components/bar-chart/bar-chart.ts'

export { BrLineChart } from './components/line-chart/line-chart.ts'
export type {
	BrLineChartCurve,
	BrLineChartDefaultOptions,
	BrLineChartOptions,
	BrLineChartSelection,
	BrLineChartSeries,
} from './components/line-chart/line-chart.ts'

export { BrPieChart } from './components/pie-chart/pie-chart.ts'
export type {
	BrPieChartDefaultOptions,
	BrPieChartOptions,
	BrPieChartSelection,
	BrPieChartSlice,
} from './components/pie-chart/pie-chart.ts'

export { BrScatterChart } from './components/scatter-chart/scatter-chart.ts'
export type {
	BrScatterChartDefaultOptions,
	BrScatterChartOptions,
	BrScatterChartPoint,
	BrScatterChartSelection,
	BrScatterChartSeries,
} from './components/scatter-chart/scatter-chart.ts'

export { BrRadarChart } from './components/radar-chart/radar-chart.ts'
export type {
	BrRadarChartDefaultOptions,
	BrRadarChartGridShape,
	BrRadarChartOptions,
	BrRadarChartSelection,
	BrRadarChartSeries,
} from './components/radar-chart/radar-chart.ts'

export { BrGaugeChart } from './components/gauge-chart/gauge-chart.ts'
export type {
	BrGaugeChartDefaultOptions,
	BrGaugeChartOptions,
	BrGaugeChartThreshold,
	BrGaugeChartVariant,
} from './components/gauge-chart/gauge-chart.ts'

export { BrHeatmapChart } from './components/heatmap-chart/heatmap-chart.ts'
export type {
	BrHeatmapChartDefaultOptions,
	BrHeatmapChartOptions,
	BrHeatmapChartSelection,
} from './components/heatmap-chart/heatmap-chart.ts'

export { BrSparkline } from './components/sparkline/sparkline.ts'
export type {
	BrSparklineCurve,
	BrSparklineDefaultOptions,
	BrSparklineOptions,
	BrSparklineSelection,
	BrSparklineVariant,
} from './components/sparkline/sparkline.ts'

// Routing
export {
	bindRouterLink,
	BrView,
	BrViews,
	compileCondition,
	compilePathPattern,
	compileQueryExpression,
	createBrowserHistory,
	createHashHistory,
	createMediaQuery,
	createMemoryHistory,
	formatUrl,
	isExternalHref,
	matchQueryExpression,
	normalizeBase,
	normalizePathname,
	parseUrl,
	resolveUrl,
	Router,
} from './router/index.ts'
export type {
	BrViewChildren,
	ViewCondition,
	ViewConditionObject,
	BrViewContext,
	BrViewFallback,
	ViewMatch,
	BrViewOptions,
	BrViewsOptions,
	CompiledCondition,
	HistoryAction,
	HistoryListener,
	NavigateOptions,
	NavigationGuard,
	ParamValidator,
	QueryMatcher,
	QueryObject,
	RouterHistory,
	RouterLinkBinding,
	RouterLinkOptions,
	RouterLocation,
	RouterMode,
	RouterOptions,
	ScrollOption,
	SearchParamsOptions,
} from './router/index.ts'
