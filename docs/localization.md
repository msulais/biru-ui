# Localization (`src/locales/` & `BrConfig.locale`)

Biru UI ships with **19 tree-shakeable built-in locale packs** and a reactive `locale` option on `BrConfig` that localizes built-in component labels (and `Intl` date/month formatting) across an entire subtree.

## Quick Start

Import only the locale pack(s) you need and pass one to `BrConfig`:

```ts
import { BrConfig, BrDatePicker, BrPagination, BrTable, idID } from '@biru/biru-ui'

const app = new BrConfig({ locale: idID }, [
	new BrDatePicker({ showTodayButton: true, showClearButton: true }),
	new BrTable({ columns, data }),
	new BrPagination({ totalItems: 120, pageSize: 10, showSummary: true }),
])
```

When `locale` is omitted, Biru UI defaults to `enUS` (`en-US`).

## Reactive Language Switching

Pass a `State<BrLocale>` (or `State<BrLocaleInput>`) to switch languages live at runtime without remounting components:

```ts
import { BrComboBox, BrComboBoxItem, BrConfig, BrDatePickerView, State, enUS, idID } from '@biru/biru-ui'

const locale = new State(enUS)

const app = new BrConfig({ locale }, [
	new BrComboBox({
		value: 'en-US',
		onChange: (code) => locale.set(code === 'id-ID' ? idID : enUS),
	}, [
		new BrComboBoxItem({ value: 'en-US' }, ['English']),
		new BrComboBoxItem({ value: 'id-ID' }, ['Bahasa Indonesia']),
	]),
	new BrDatePickerView({ showTodayButton: true, showClearButton: true }),
])
```

Read the active resolved locale reactively via `config.currentLocale`, and the resolved writing direction via `config.currentDirection` / `config.isCurrentDirectionRtl` (all auto-track inside `State.computed()` and `State.effect()`).

## Right-to-Left (RTL) Support

`BrConfig` defaults to `direction: BrConfig.Direction.Auto`, which automatically sets `dir="rtl"` on `.br:config` when the active locale uses a right-to-left language or script (such as `arSA` or any custom locale with `dir: 'rtl'` or an RTL BCP 47 code like `he-IL`, `fa-IR`, `ur-PK`, `az-Arab`):

```ts
import { BrConfig, arSA } from '@biru/biru-ui'

// Automatically resolves dir="rtl" from arSA
const rtlApp = new BrConfig({ locale: arSA }, [/* ... */])

// Or force a direction explicitly regardless of locale
const forcedRtl = new BrConfig({ direction: BrConfig.Direction.Rtl }, [/* ... */])
```

Switching `locale` reactively between LTR and RTL packs (e.g. `enUS` ↔ `arSA`) updates `dir` live across the subtree and all Top Layer overlays, flipping logical layouts, directional icons, sliders, switches, progress bars, submenu placement, and keyboard arrow navigation (`BrTabs`, `BrMenu`, `BrDatePickerView`, `BrDateInput`, `BrTimeInput`, `BrTable`).

## Built-in Locale Packs

All 19 packs are exported individually so bundlers tree-shake unused languages:

| Export | BCP 47 Code | Language |
| --- | --- | --- |
| `enUS` | `en-US` | English (United States, default) |
| `idID` | `id-ID` | Indonesian (Indonesia) |
| `esES` | `es-ES` | Spanish (Spain) |
| `zhCN` | `zh-CN` | Chinese Simplified (China) |
| `zhTW` | `zh-TW` | Chinese Traditional (Taiwan) |
| `jaJP` | `ja-JP` | Japanese (Japan) |
| `koKR` | `ko-KR` | Korean (South Korea) |
| `frFR` | `fr-FR` | French (France) |
| `deDE` | `de-DE` | German (Germany) |
| `ptBR` | `pt-BR` | Portuguese (Brazil) |
| `msMY` | `ms-MY` | Malay (Malaysia) |
| `viVN` | `vi-VN` | Vietnamese (Vietnam) |
| `thTH` | `th-TH` | Thai (Thailand) |
| `arSA` | `ar-SA` | Arabic (Saudi Arabia) |
| `hiIN` | `hi-IN` | Hindi (India) |
| `itIT` | `it-IT` | Italian (Italy) |
| `ruRU` | `ru-RU` | Russian (Russia) |
| `trTR` | `tr-TR` | Turkish (Turkey) |
| `nlNL` | `nl-NL` | Dutch (Netherlands) |

## Partial Overrides, `common` Cascade & JSON Locales

`BrConfigOptions.locale` accepts a deep-partial `BrLocaleInput`. Any omitted key falls back to the parent `BrConfig`'s locale (or `enUS` at the root).

Overriding keys under `common` (`cancel`, `confirm`, `save`, `reset`, `clear`, `retry`, `remove`, `close`, `off`) automatically cascades into matching component keys unless a component-specific key is also set:

```ts
// Override common + a single component label
new BrConfig({
	locale: {
		common: { retry: 'Try again' },
		comboBox: { emptyText: 'No matching records' },
	},
}, [/* ... */])
```

Parameterized labels (`BrLocaleTemplate`) accept either a formatter function or a JSON-friendly `{placeholder}` template string, so you can load custom locales directly from JSON:

```json
{
	"code": "sv-SE",
	"common": { "cancel": "Avbryt", "save": "Spara", "retry": "Försök igen" },
	"datePicker": { "today": "Idag", "clear": "Rensa" },
	"filePickerArea": { "fileCount": "{count} filer" },
	"pagination": {
		"page": "Sida {page}",
		"summary": "Visar {start}–{end} av {total}",
		"pageSummary": "Sida {page} av {totalPages}"
	}
}
```

```ts
const svSE = await fetch('/locales/sv-SE.json').then(r => r.json())
new BrConfig({ locale: svSE }, [/* ... */])
```

## Resolution Priority & Nested Scopes

Labels resolve in strict priority order:

1. **Component-level option** (e.g. `new BrTable({ labels: { empty: 'Nothing here' } })`, `new BrComboBox({ emptyText: '...' })`, `new BrDatePickerView({ locale: 'ja-JP' })`)
2. **Nearest enclosing `BrConfig({ locale })`** (nested `BrConfig` scopes inherit from their parent `BrConfig` and can override a subsection)
3. **Built-in `enUS` default**

Imperative Top Layer overlays (`BrDatePicker.open()`, `BrTimePicker.open()`, `BrTable` dialogs/menus) also resolve the locale from their enclosing `.br:config` host container.

## Localized Components

| Component | Locale Section | Localized Labels / Behavior |
| --- | --- | --- |
| `BrBreadcrumb` | `breadcrumb` | `nav`, `expandCollapsed` |
| `BrComboBox` | `comboBox` | `searchPlaceholder`, `emptyText` |
| `BrDatePickerView` / `BrDatePicker` | `datePicker` + `code` | `today`, `clear`, plus `Intl` month & weekday names |
| `BrDateInput` | `code` | `Intl` month labels & type-ahead |
| `BrTimePicker` | `timePicker` | `am`, `pm`, `cancel`, `confirm` |
| `BrFilePickerArea` | `filePickerArea` | `titleSingle`, `titleMultiple`, `titleDirectory`, `remove`, `fileCount` |
| `BrPagination` | `pagination` | `nav`, `first`, `previous`, `next`, `last`, `page`, `pageSize`, `summary`, `pageSummary`, `emptySummary` |
| `BrTable` | `table` | Column menu, width/order dialogs, empty state, selection/sort/resize labels |
| `BrImage` | `image` | `retry`, lightbox toolbar tooltips & ARIA (`zoomOut`, `resetZoom`, `zoomIn`, `download`, `close`) |
| `BrVideo` | `video` | `error`, `retry`, settings menu (`playbackSpeed`, `speed`, `normal`, `normalRate`, `captions`, `off`, `loop`, `download`), and control tooltips & ARIA (`play`, `pause`, `replay`, `volume`, `mute`, `unmute`, `showElapsedTime`, `showRemainingTime`, `turnOffCaptions`, `settings`, `pictureInPicture`, `exitPictureInPicture`, `fullscreen`, `exitFullscreen`) |

## API Reference

- `BrLocale` — Complete locale object shape (`code`, optional `dir`, `common`, and per-component sections).
- `BrLocaleDirection` — `'ltr' | 'rtl'`.
- `BrLocaleInput` — `DeepPartial<BrLocale>` accepted by `BrConfigOptions.locale` and `mergeLocale()`.
- `BrLocaleTemplate<TArgs>` — `string | ((...args: TArgs) => string)`.
- `isRtlLocale(code: string): boolean` — Returns `true` for RTL BCP 47 language or script tags.
- `resolveLocaleDirection(locale): BrLocaleDirection` — Resolves `'ltr'` or `'rtl'` from `locale.dir` or `locale.code`.
- `mergeLocale(base: BrLocale, override?: BrLocaleInput): BrLocale` — Deep-merges `override` onto `base` with `common` cascading.
- `formatLocaleTemplate(template, params, ...args): string` — Evaluates a function template or interpolates `{key}` tokens in a string template.
