/**
 * Public entrypoint for Biru UI, re-exporting reactivity primitives, components,
 * routing APIs, design tokens, icons, utilities, and TypeScript types.
 */

import './styles/variables.scss'
import './styles/global.scss'

// Reactivity & utilities
export { State } from './utils/state'
export type { OptionalStateData, StateData } from './utils/state'
export { isValidEnumValue } from './utils/enums'

// Design tokens & icons
export {
	Borders,
	Colors,
	Durations,
	FontFamilies,
	FontSizes,
	Shadows,
	Transitions,
} from './enums/css-variables'
export * as Icons from './enums/icons.enum'

// Core component infrastructure & scoped defaults
export {
	BrComponent,
	currentDefaultsMap,
	mergeDefaultOptions,
	mergeStyleOptions,
	setComponentDefaultsTransformer,
	withDefaultsMap,
	withoutDefaults,
} from './components/component'
export type {
	ComponentArgs,
	DefaultsMap,
	StyleOption,
	StyleRecord,
} from './components/component'

export { BrElement } from './components/element'
export type {
	BrElementAttributeEntry,
	BrElementAttributes,
	BrElementAttributesOption,
	BrElementAttributeValue,
	BrElementClassName,
	BrElementClassNameOption,
	BrElementIdOption,
	BrElementOptions,
	BrElementTag,
	BrElementTagInput,
	BrElementTarget,
} from './components/element'

export { BrDefault, createDefaultScope } from './components/default'
export type {
	BrDefaultChildren,
	BrDefaultProvider,
	BrDefaultProviderOptions,
	BrDefaultScope,
} from './components/default'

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
} from './components/_utils'
export type {
	ComponentChild,
	ComponentChildren,
	ComponentChildValue,
	ComponentTextChild,
	OptionalComponentChildren,
	ReadableState,
	SlotGroup,
} from './components/_utils'

// Control flow
export { BrFragment } from './components/fragment'
export type { BrFragmentOptions } from './components/fragment'

export { BrIf } from './components/if'
export type {
	BrIfChildren,
	BrIfFallback,
	BrIfKeyedChildren,
	BrIfOptions,
	Truthy,
} from './components/if'

export { BrFor } from './components/for'
export type {
	BrForEach,
	BrForFallback,
	BrForItem,
	BrForOptions,
	BrForRender,
} from './components/for'

// Layout, typography & icons
export { BrCard } from './components/card'
export type {
	BrCardDefaultOptions,
	BrCardOptions,
	BrCardVariant,
} from './components/card'

export { BrHeading } from './components/heading'
export type {
	BrHeadingDefaultOptions,
	BrHeadingOptions,
	BrHeadingTag,
} from './components/heading'

export { BrIcon } from './components/icon'
export type { BrIconDefaultOptions, BrIconOptions } from './components/icon'

// Actions
export { BrButton } from './components/button'
export type { BrButtonDefaultOptions, BrButtonOptions } from './components/button'

export { BrLink } from './components/link'
export type { BrLinkDefaultOptions, BrLinkOptions } from './components/link'

export { BrLinkButton } from './components/link-button'
export type {
	BrLinkButtonDefaultOptions,
	BrLinkButtonOptions,
} from './components/link-button'

export { BrToggleButton } from './components/toggle-button'
export type {
	BrToggleButtonDefaultOptions,
	BrToggleButtonOptions,
	BrToggleButtonParts,
	BrToggleButtonSize,
	BrToggleButtonVariant,
} from './components/toggle-button'

// Form controls & input / color / datetime helpers
export { InputSize, InputVariant } from './components/_input'
export type {
	BaseInputOptions,
	InputEventMap,
	InputSlot,
} from './components/_input'

export { BrCheckBox } from './components/checkbox'
export type {
	BrCheckBoxDefaultOptions,
	BrCheckBoxOptions,
	BrCheckBoxParts,
	BrCheckBoxSize,
} from './components/checkbox'

export { BrRadioButton } from './components/radio-button'
export type {
	BrRadioButtonDefaultOptions,
	BrRadioButtonOptions,
	BrRadioButtonParts,
	BrRadioButtonSize,
} from './components/radio-button'

export { BrSwitch } from './components/switch'
export type {
	BrSwitchDefaultOptions,
	BrSwitchOptions,
	BrSwitchParts,
	BrSwitchSize,
} from './components/switch'

export { BrSlider } from './components/slider'
export type {
	BrSliderDefaultOptions,
	BrSliderOptions,
	BrSliderOrientation,
	BrSliderParts,
	BrSliderStep,
	BrSliderTickPlacement,
} from './components/slider'

export { BrInput } from './components/input'
export type {
	BrInputDefaultOptions,
	BrInputMode,
	BrInputOptions,
	BrInputParts,
	BrInputType,
} from './components/input'

export { BrMultiLineInput } from './components/multi-line-input'
export type {
	BrMultiLineInputAlign,
	BrMultiLineInputDefaultOptions,
	BrMultiLineInputOptions,
	BrMultiLineInputParts,
	BrMultiLineInputWrap,
} from './components/multi-line-input'

export { BrComboBox, BrComboBoxGroup, BrComboBoxItem } from './components/combobox'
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
} from './components/combobox'

export {
	ColorFormat,
	formatColor,
	hslToHsv,
	hslToRgb,
	hsvToHsl,
	hsvToRgb,
	isLightColor,
	parseColor,
	rgbToHex,
	rgbToHsl,
	rgbToHsv,
} from './components/_color'
export type { HslColor, HsvColor, RgbColor } from './components/_color'

export { BrColorPickerView } from './components/color-picker-view'
export type {
	BrColorPickerViewDefaultOptions,
	BrColorPickerViewOptions,
	BrColorPickerViewParts,
} from './components/color-picker-view'

export { BrColorPicker } from './components/color-picker'
export type {
	BrColorPickerDefaultOptions,
	BrColorPickerOpenOptions,
	BrColorPickerOptions,
} from './components/color-picker'

export {
	addDays,
	addMonths,
	clampTime,
	compareIsoDate,
	compareIsoTime,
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
	isTimeInRange,
	parseIsoDate,
	parseIsoTime,
	secondsToTime,
	TimeHourCycle,
	timeToSeconds,
	to12Hour,
	to24Hour,
	todayIsoDate,
} from './components/_datetime'
export type {
	CalendarDayCell,
	DateParts,
	DateRange,
	DateSegmentKind,
	TimeParts,
	TimePeriod,
} from './components/_datetime'

export { BrDatePickerView } from './components/date-picker-view'
export type {
	BrDatePickerCalendarView,
	BrDatePickerSelectionMode,
	BrDatePickerViewDefaultOptions,
	BrDatePickerViewOptions,
	BrDatePickerViewParts,
} from './components/date-picker-view'

export { BrDatePicker } from './components/date-picker'
export type {
	BrDatePickerDefaultOptions,
	BrDatePickerOpenOptions,
	BrDatePickerOptions,
} from './components/date-picker'

export { BrDateInput } from './components/date-input'
export type {
	BrDateInputDefaultOptions,
	BrDateInputOptions,
	BrDateInputParts,
} from './components/date-input'

export { BrTimePicker } from './components/time-picker'
export type {
	BrTimePickerDefaultOptions,
	BrTimePickerOpenOptions,
	BrTimePickerOptions,
	BrTimePickerParts,
} from './components/time-picker'

export { BrTimeInput } from './components/time-input'
export type {
	BrTimeInputDefaultOptions,
	BrTimeInputOptions,
	BrTimeInputParts,
} from './components/time-input'

// Overlays & menus
export { BrPopover } from './components/popover'
export type {
	BrPopoverAnchor,
	BrPopoverDefaultOptions,
	BrPopoverOpenOptions,
	BrPopoverOptions,
	BrPopoverPoint,
	BrPopoverPosition,
	BrPopoverShowOptions,
	BrPopoverToggleOptions,
} from './components/popover'

export { BrTooltip } from './components/tooltip'
export type {
	BrTooltipAriaMode,
	BrTooltipContent,
	BrTooltipDefaultOptions,
	BrTooltipOptions,
	BrTooltipParts,
	BrTooltipPosition,
	BrTooltipShowOptions,
	BrTooltipTarget,
} from './components/tooltip'

export {
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrSubMenu,
} from './components/menu'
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
} from './components/menu'

export { BrDialog } from './components/dialog'
export type {
	BrDialogDefaultOptions,
	BrDialogOpenOptions,
	BrDialogOptions,
	BrDialogParts,
} from './components/dialog'

export { BrDrawer } from './components/drawer'
export type {
	BrDrawerDefaultOptions,
	BrDrawerOpenOptions,
	BrDrawerOptions,
	BrDrawerParts,
	BrDrawerSide,
} from './components/drawer'

// Feedback
export { BrCircularProgressIndicator } from './components/circular-progress-indicator'
export type {
	BrCircularProgressIndicatorDefaultOptions,
	BrCircularProgressIndicatorOptions,
	BrCircularProgressIndicatorSize,
} from './components/circular-progress-indicator'

export { BrLinearProgressIndicator } from './components/linear-progress-indicator'
export type {
	BrLinearProgressIndicatorDefaultOptions,
	BrLinearProgressIndicatorOptions,
	BrLinearProgressIndicatorSize,
} from './components/linear-progress-indicator'

// Media
export { BrImage } from './components/image'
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
} from './components/image'

export { BrVideo } from './components/video'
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
} from './components/video'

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
} from './router/index'
export type {
	BrViewChildren,
	BrViewCondition,
	BrViewConditionObject,
	BrViewContext,
	BrViewFallback,
	BrViewMatch,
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
} from './router/index'
