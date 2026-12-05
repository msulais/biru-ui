/** Calendar date components (`month: 1..12`, `day: 1..31`). */
export type DateParts = {
	year : number
	month: number
	day  : number
}

/** Inclusive date range tuple (`[start, end]`). */
export type DateRange = readonly [start: Date | undefined, end: Date | undefined]

/** Segment identifier used by `BrDateInput`. */
export type DateSegmentKind = 'year' | 'month' | 'day'

/** Wall-clock time components (`hours: 0..23`, `minutes: 0..59`, `seconds: 0..59`). */
export type TimeParts = {
	hours  : number
	minutes: number
	seconds: number
}

/** 12-hour period indicator. */
export type TimePeriod = 'AM' | 'PM'

/** Supported clock hour cycles (`12` or `24`). */
export const TimeHourCycle = {
	H12: 12,
	H24: 24,
} as const

/** Clock hour cycle preset (`12` or `24`). */
export type TimeHourCycle = (typeof TimeHourCycle)[keyof typeof TimeHourCycle]

/** Cell descriptor returned by `getMonthGrid()`. */
export type CalendarDayCell = {
	date   : Date
	parts  : DateParts
	outside: boolean
}

/** Returns whether `year` is a Gregorian leap year. */
export function isLeapYear(year: number): boolean {
	return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/** Returns the number of days in `month` (`1..12`) of `year`. */
export function daysInMonth(year: number, month: number): number {
	switch (month) {
	case 2:
		return isLeapYear(year) ? 29 : 28
	case 4:
	case 6:
	case 9:
	case 11:
		return 30
	default:
		return 31
	}
}

/** Parses a strict `YYYY-MM-DD` ISO date string into `DateParts`, or `undefined` if invalid. */
export function parseIsoDate(value: string | undefined): DateParts | undefined {
	if (typeof value !== 'string') {
		return undefined
	}

	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
	if (!match) {
		return undefined
	}

	const year = Number(match[1])
	const month = Number(match[2])
	const day = Number(match[3])
	if (year < 1 || month < 1 || month > 12) {
		return undefined
	}

	const maxDay = daysInMonth(year, month)
	if (day < 1 || day > maxDay) {
		return undefined
	}

	return { year, month, day }
}

/** Formats `DateParts` into a zero-padded `YYYY-MM-DD` string. */
export function formatIsoDate(parts: DateParts): string {
	const y = String(parts.year).padStart(4, '0')
	const m = String(parts.month).padStart(2, '0')
	const d = String(parts.day).padStart(2, '0')
	return `${y}-${m}-${d}`
}

/** Lexicographically compares two ISO `YYYY-MM-DD` strings (`-1`, `0`, or `1`). */
export function compareIsoDate(a: string, b: string): -1 | 0 | 1 {
	if (a < b) {
		return -1
	}

	if (a > b) {
		return 1
	}

	return 0
}

/** Returns whether `value` is a valid `Date` instance. */
export function isValidDate(value: unknown): value is Date {
	return value instanceof Date && !Number.isNaN(value.getTime())
}

/** Extracts local civil `DateParts` (`year: 1..9999`) from a `Date`, or `undefined`. */
export function dateToParts(value: Date | undefined): DateParts | undefined {
	if (!isValidDate(value)) {
		return undefined
	}

	const year = value.getFullYear()
	const month = value.getMonth() + 1
	const day = value.getDate()
	if (year < 1 || year > 9999) {
		return undefined
	}

	return { year, month, day }
}

/** Creates a local-midnight `Date` for `parts`, preserving years `1..99`. */
export function createDate(parts: DateParts): Date {
	const date = new Date(2000, 0, 1, 0, 0, 0, 0)
	date.setFullYear(parts.year, parts.month - 1, parts.day)
	date.setHours(0, 0, 0, 0)
	return date
}

/** Normalizes `value` to local midnight `00:00:00.000`, or returns `undefined` if invalid. */
export function normalizeDate(value: Date | undefined): Date | undefined {
	const parts = dateToParts(value)
	return parts ? createDate(parts) : undefined
}

/** Compares two `Date` values by civil `(year, month, day)` (`-1`, `0`, or `1`). */
export function compareDate(a: Date, b: Date): -1 | 0 | 1 {
	const pa = dateToParts(a)
	const pb = dateToParts(b)
	if (pa && pb) {
		if (pa.year !== pb.year) {
			return pa.year < pb.year ? -1 : 1
		}

		if (pa.month !== pb.month) {
			return pa.month < pb.month ? -1 : 1
		}

		if (pa.day !== pb.day) {
			return pa.day < pb.day ? -1 : 1
		}

		return 0
	}

	const ta = a.getTime()
	const tb = b.getTime()
	if (Number.isNaN(ta) && Number.isNaN(tb)) {
		return 0
	}

	if (Number.isNaN(ta)) {
		return -1
	}

	if (Number.isNaN(tb)) {
		return 1
	}

	return ta < tb ? -1 : (ta > tb ? 1 : 0)
}

/** Returns whether `a` and `b` represent the same civil date (or are both invalid/`undefined`). */
export function isSameDate(a: Date | undefined, b: Date | undefined): boolean {
	const pa = dateToParts(a)
	const pb = dateToParts(b)
	if (!pa || !pb) {
		return !pa && !pb
	}

	return pa.year === pb.year && pa.month === pb.month && pa.day === pb.day
}

/** Returns today's local civil date normalized to local midnight. */
export function todayDate(): Date {
	return normalizeDate(new Date())!
}

/** Returns today's local civil date as an ISO `YYYY-MM-DD` string. */
export function todayIsoDate(): string {
	const now = new Date()
	return formatIsoDate({
		year: now.getFullYear(),
		month: now.getMonth() + 1,
		day: now.getDate(),
	})
}

/** Returns `parts` shifted by `delta` calendar days using UTC civil arithmetic. */
export function addDays(parts: DateParts, delta: number): DateParts {
	const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + delta))
	return {
		year: dt.getUTCFullYear(),
		month: dt.getUTCMonth() + 1,
		day: dt.getUTCDate(),
	}
}

/** Returns `parts` shifted by `delta` months, clamping `day` to the target month's length. */
export function addMonths(parts: DateParts, delta: number): DateParts {
	const totalMonths = parts.year * 12 + (parts.month - 1) + delta
	const year = Math.floor(totalMonths / 12)
	const month = ((totalMonths % 12) + 12) % 12 + 1
	const day = Math.min(parts.day, daysInMonth(year, month))
	return { year, month, day }
}

/** Returns the day of the week (`0 = Sunday .. 6 = Saturday`) for `parts`. */
export function getDayOfWeek(parts: DateParts): number {
	return new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
}

/** Builds a 42-cell (6x7) calendar grid for `(year, month)` starting on `firstDayOfWeek` (`0..6`). */
export function getMonthGrid(
	year: number,
	month: number,
	firstDayOfWeek = 0
): CalendarDayCell[] {
	const normalizedStart = ((Math.trunc(firstDayOfWeek) % 7) + 7) % 7
	const firstOfMonth: DateParts = { year, month, day: 1 }
	const dow = getDayOfWeek(firstOfMonth)
	const leadingDays = (dow - normalizedStart + 7) % 7
	const gridStart = addDays(firstOfMonth, -leadingDays)

	const cells: CalendarDayCell[] = []
	for (let i = 0; i < 42; i++) {
		const parts = addDays(gridStart, i)
		cells.push({
			date: createDate(parts),
			parts,
			outside: parts.month !== month || parts.year !== year,
		})
	}

	return cells
}

/** Resolves locale-ordered `[year, month, day]` segments via `Intl.DateTimeFormat`. */
export function getLocaleDateOrder(locale?: string): readonly DateSegmentKind[] {
	try {
		const parts = new Intl.DateTimeFormat(locale).formatToParts(new Date(Date.UTC(2026, 10, 25)))
		const order: DateSegmentKind[] = []
		for (const part of parts) {
			if (
				(part.type === 'year' || part.type === 'month' || part.type === 'day')
				&& !order.includes(part.type)
			) {
				order.push(part.type)
			}
		}

		if (order.length === 3) {
			return order
		}
	}
	catch {
		// Fall through to default MDY order
	}

	return ['month', 'day', 'year']
}

/** Returns 7 weekday labels (`short` and `long`) ordered from `firstDayOfWeek` (`0..6`). */
export function getWeekdayLabels(
	locale?: string,
	firstDayOfWeek = 0
): { short: string, long: string }[] {
	const normalizedStart = ((Math.trunc(firstDayOfWeek) % 7) + 7) % 7
	let shortFmt: Intl.DateTimeFormat | undefined
	let longFmt: Intl.DateTimeFormat | undefined
	try {
		shortFmt = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
		longFmt = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
	}
	catch {
		shortFmt = undefined
		longFmt = undefined
	}

	const fallbackShort = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
	const fallbackLong = [
		'Sunday',
		'Monday',
		'Tuesday',
		'Wednesday',
		'Thursday',
		'Friday',
		'Saturday',
	]

	const result: { short: string, long: string }[] = []
	for (let i = 0; i < 7; i++) {
		const dow = (normalizedStart + i) % 7
		// 2023-01-01 was a Sunday (dow === 0)
		const refDate = new Date(Date.UTC(2023, 0, 1 + dow))
		result.push({
			short: shortFmt ? shortFmt.format(refDate) : fallbackShort[dow]!,
			long: longFmt ? longFmt.format(refDate) : fallbackLong[dow]!,
		})
	}

	return result
}

/** Returns 12 localized month labels (`short` and `long`) for Jan..Dec. */
export function getMonthLabels(locale?: string): { short: string, long: string }[] {
	let shortFmt: Intl.DateTimeFormat | undefined
	let longFmt: Intl.DateTimeFormat | undefined
	try {
		shortFmt = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
		longFmt = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })
	}
	catch {
		shortFmt = undefined
		longFmt = undefined
	}

	const fallbackShort = [
		'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
		'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
	]
	const fallbackLong = [
		'January', 'February', 'March', 'April', 'May', 'June',
		'July', 'August', 'September', 'October', 'November', 'December',
	]

	const result: { short: string, long: string }[] = []
	for (let m = 0; m < 12; m++) {
		const refDate = new Date(Date.UTC(2026, m, 15))
		result.push({
			short: shortFmt ? shortFmt.format(refDate) : fallbackShort[m]!,
			long: longFmt ? longFmt.format(refDate) : fallbackLong[m]!,
		})
	}

	return result
}

/** Parses a strict 24-hour `HH:mm` or `HH:mm:ss` string into `TimeParts`, or `undefined`. */
export function parseIsoTime(value: string | undefined): TimeParts | undefined {
	if (typeof value !== 'string') {
		return undefined
	}

	const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim())
	if (!match) {
		return undefined
	}

	const hours = Number(match[1])
	const minutes = Number(match[2])
	const seconds = match[3] !== undefined ? Number(match[3]) : 0
	if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
		return undefined
	}

	return { hours, minutes, seconds }
}

/** Formats `TimeParts` into `HH:mm` or `HH:mm:ss`. */
export function formatIsoTime(parts: TimeParts, showSeconds = false): string {
	const h = String(parts.hours).padStart(2, '0')
	const m = String(parts.minutes).padStart(2, '0')
	if (!showSeconds) {
		return `${h}:${m}`
	}

	const s = String(parts.seconds).padStart(2, '0')
	return `${h}:${m}:${s}`
}

/** Converts `TimeParts` into total seconds since midnight (`0..86399`). */
export function timeToSeconds(parts: TimeParts): number {
	return parts.hours * 3600 + parts.minutes * 60 + parts.seconds
}

/** Converts total seconds since midnight (`0..86399`, wrapped/clamped) into `TimeParts`. */
export function secondsToTime(total: number): TimeParts {
	const clamped = Math.min(86399, Math.max(0, Math.round(total)))
	const hours = Math.floor(clamped / 3600)
	const minutes = Math.floor((clamped % 3600) / 60)
	const seconds = clamped % 60
	return { hours, minutes, seconds }
}

/** Compares two ISO time strings (`-1`, `0`, or `1`). */
export function compareIsoTime(a: string, b: string): -1 | 0 | 1 {
	const pa = parseIsoTime(a)
	const pb = parseIsoTime(b)
	if (!pa || !pb) {
		return a < b ? -1 : (a > b ? 1 : 0)
	}

	const sa = timeToSeconds(pa)
	const sb = timeToSeconds(pb)
	if (sa < sb) {
		return -1
	}

	if (sa > sb) {
		return 1
	}

	return 0
}

/** Returns whether `parts` falls inclusively within optional `min` and `max` ISO times. */
export function isTimeInRange(parts: TimeParts, min?: string, max?: string): boolean {
	const total = timeToSeconds(parts)
	const minParts = parseIsoTime(min)
	if (minParts && total < timeToSeconds(minParts)) {
		return false
	}

	const maxParts = parseIsoTime(max)
	if (maxParts && total > timeToSeconds(maxParts)) {
		return false
	}

	return true
}

/** Clamps `parts` to optional `min` and `max` ISO time bounds. */
export function clampTime(parts: TimeParts, min?: string, max?: string): TimeParts {
	let total = timeToSeconds(parts)
	const minParts = parseIsoTime(min)
	if (minParts) {
		total = Math.max(total, timeToSeconds(minParts))
	}

	const maxParts = parseIsoTime(max)
	if (maxParts) {
		total = Math.min(total, timeToSeconds(maxParts))
	}

	return secondsToTime(total)
}

/** Converts 24-hour (`0..23`) into 12-hour (`1..12`) and `'AM' | 'PM'`. */
export function to12Hour(hours24: number): { hour12: number, period: TimePeriod } {
	const normalized = ((Math.trunc(hours24) % 24) + 24) % 24
	const period: TimePeriod = normalized >= 12 ? 'PM' : 'AM'
	const mod = normalized % 12
	return {
		hour12: mod === 0 ? 12 : mod,
		period,
	}
}

/** Converts 12-hour (`1..12`) and `'AM' | 'PM'` into 24-hour (`0..23`). */
export function to24Hour(hour12: number, period: TimePeriod): number {
	const mod = ((Math.trunc(hour12) % 12) + 12) % 12
	return period === 'PM' ? mod + 12 : mod
}

/** Returns evenly spaced integer values `[0, step, ...]` strictly below `maxExclusive`. */
export function getTimeSequence(maxExclusive: number, step: number): number[] {
	const safeStep = Number.isFinite(step) && step >= 1 ? Math.floor(step) : 1
	const result: number[] = []
	for (let i = 0; i < maxExclusive; i += safeStep) {
		result.push(i)
	}

	return result
}
