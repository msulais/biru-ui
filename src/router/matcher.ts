import type { StateData } from "../utils/state.ts"
import type { RouterLocation } from "./history.ts"
import { State } from "../utils/state.ts"
import { normalizePathname } from "./history.ts"

/** Parameter validator used by `BrViewConditionObject.validate`. */
export type ParamValidator = RegExp | ((value: string) => boolean)

/** Declarative query parameter matcher mapping keys to strings, RegExps, or booleans. */
export type QueryObject = Record<string, string | RegExp | boolean>

/** Query matcher accepting a boolean expression string, `QueryObject`, or predicate function. */
export type QueryMatcher = string | QueryObject | ((params: URLSearchParams) => boolean)

/** Structured condition object accepted by `BrView` and `Router.isActive()`. */
export type BrViewConditionObject = {
	path    ?: string | string[]
	query   ?: QueryMatcher
	hash    ?: string | string[]
	media   ?: string
	when    ?: StateData<boolean>
	exact   ?: boolean
	validate?: Record<string, ParamValidator>
}

/** Shorthand condition string (e.g. `"/home?id=10#abc"`) or structured condition object. */
export type BrViewCondition = string | BrViewConditionObject

/** Successful condition evaluation result with extracted route params and specificity score. */
export type BrViewMatch = {
	params    : Record<string, string>
	score     : number
	isCatchAll: boolean
}

/** Compiled matcher produced by `compileCondition()`. */
export type CompiledCondition = {
	match     : (location: RouterLocation, mediaMatches?: boolean) => BrViewMatch | null
	mediaQuery?: string
	when      ?: StateData<boolean>
	isCatchAll: boolean
}

type _PathMatcher = {
	match     : (pathname: string) => BrViewMatch | null
	isCatchAll: boolean
}

const _QUERY_TOKEN_RE = /\||&|!|\(|\)|[^|&!()\s="]+="[^"]*"|"[^"]*"|[^|&!()\s]+/g

function _isParamsEmpty(params: URLSearchParams): boolean {
	if (typeof params.size === 'number') {
		return params.size === 0
	}

	for (const _ of params.keys()) {
		return false
	}

	return true
}

function _stripOuterQuotes(value: string): string {
	if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
		return value.slice(1, -1)
	}

	return value
}

function _compileAtom(token: string): (params: URLSearchParams) => boolean {
	if (token === 'none') {
		return (params) => _isParamsEmpty(params)
	}

	const unquoted = _stripOuterQuotes(token)
	const eqIdx = unquoted.indexOf('=')
	if (eqIdx === -1) {
		return (params) => params.has(unquoted)
	}

	const key = unquoted.slice(0, eqIdx)
	const expected = _stripOuterQuotes(unquoted.slice(eqIdx + 1))
	return (params) => params.getAll(key).includes(expected)
}

/**
 * Compiles a boolean query expression string supporting `|`, `&`, `!`, `( ... )`,
 * `none` (empty query), key presence (`modal`), and `key=value` / `key="quoted value"`.
 */
export function compileQueryExpression(expr: string): (params: URLSearchParams) => boolean {
	const tokens = expr.match(_QUERY_TOKEN_RE) ?? []
	if (tokens.length === 0) {
		return () => true
	}

	let pos = 0
	const peek = (): string | undefined => tokens[pos]
	const consume = (): string => tokens[pos++]!

	const parseExpression = (): ((params: URLSearchParams) => boolean) => {
		let left = parseTerm()
		while (peek() === '|') {
			consume()
			const right = parseTerm()
			const prev = left
			left = (params) => prev(params) || right(params)
		}

		return left
	}

	const parseTerm = (): ((params: URLSearchParams) => boolean) => {
		let left = parseFactor()
		while (peek() === '&') {
			consume()
			const right = parseFactor()
			const prev = left
			left = (params) => prev(params) && right(params)
		}

		return left
	}

	const parseFactor = (): ((params: URLSearchParams) => boolean) => {
		const token = peek()
		if (!token) {
			return () => false
		}

		if (token === '!') {
			consume()
			const inner = parseFactor()
			return (params) => !inner(params)
		}

		if (token === '(') {
			consume()
			const inner = parseExpression()
			if (peek() === ')') {
				consume()
			}

			return inner
		}

		if (token === ')' || token === '&' || token === '|') {
			consume()
			return () => false
		}

		consume()
		return _compileAtom(token)
	}

	return parseExpression()
}

/** Evaluates a boolean query expression string against `params`. */
export function matchQueryExpression(expr: string, params: URLSearchParams): boolean {
	return compileQueryExpression(expr)(params)
}

function _compileQueryMatcher(
	query: QueryMatcher
): (params: URLSearchParams) => boolean {
	if (typeof query === 'string') {
		return compileQueryExpression(query)
	}

	if (typeof query === 'function') {
		return query
	}

	const entries = Object.entries(query)
	return (params) => {
		for (const [key, expected] of entries) {
			if (expected === true) {
				if (!params.has(key)) {
					return false
				}
			}
			else if (expected === false) {
				if (params.has(key)) {
					return false
				}
			}
			else if (typeof expected === 'string') {
				if (!params.getAll(key).includes(expected)) {
					return false
				}
			}
			else {
				const matched = params.getAll(key).some((val) => {
					expected.lastIndex = 0
					return expected.test(val)
				})
				if (!matched) {
					return false
				}
			}
		}

		return true
	}
}

function _decodeSegment(raw: string): string | null {
	try {
		return decodeURIComponent(raw)
	}
	catch {
		return null
	}
}

function _validateParam(
	name: string,
	value: string,
	validate?: Record<string, ParamValidator>
): boolean {
	const validator = validate?.[name]
	if (!validator) {
		return true
	}

	if (typeof validator === 'function') {
		return validator(value)
	}

	validator.lastIndex = 0
	return validator.test(value)
}

/**
 * Compiles a path pattern (`"/home"`, `"/users/:id"`, `"/users/:id?"`, `"/docs/*"`, `"*"`)
 * into a scored path matcher.
 */
export function compilePathPattern(
	pattern: string,
	exact?: boolean,
	validate?: Record<string, ParamValidator>
): _PathMatcher {
	const trimmed = pattern.trim()
	if (trimmed === '*' || trimmed === '/*') {
		return {
			isCatchAll: true,
			match: (pathname: string) => ({
				params: { '*': normalizePathname(pathname).slice(1) },
				score: 1,
				isCatchAll: true,
			}),
		}
	}

	const normPattern = normalizePathname(trimmed)
	const rawSegments = normPattern === '/' ? [] : normPattern.slice(1).split('/')
	const hasWildcard = rawSegments[rawSegments.length - 1] === '*'
	const baseSegments = hasWildcard ? rawSegments.slice(0, -1) : rawSegments
	const isPrefix = hasWildcard || exact === false
	const isRootExact = !isPrefix && baseSegments.length === 0

	const matchFrom = (
		patIdx: number,
		pathIdx: number,
		pathSegments: string[],
		params: Record<string, string>,
		score: number
	): BrViewMatch | null => {
		if (patIdx === baseSegments.length) {
			if (isPrefix) {
				const rest = pathSegments.slice(pathIdx).join('/')
				const suffixScore = hasWildcard ? 1 : 2
				return {
					params: { ...params, '*': rest },
					score: score + suffixScore,
					isCatchAll: false,
				}
			}

			if (pathIdx === pathSegments.length) {
				return {
					params,
					score: score + 5,
					isCatchAll: false,
				}
			}

			return null
		}

		const seg = baseSegments[patIdx]!
		if (seg.startsWith(':') && seg.endsWith('?') && seg.length > 2) {
			const name = seg.slice(1, -1)
			let withValue: BrViewMatch | null = null
			if (pathIdx < pathSegments.length) {
				const decoded = _decodeSegment(pathSegments[pathIdx]!)
				if (decoded !== null && _validateParam(name, decoded, validate)) {
					withValue = matchFrom(
						patIdx + 1,
						pathIdx + 1,
						pathSegments,
						{ ...params, [name]: decoded },
						score + 15
					)
				}
			}

			const skipped = matchFrom(patIdx + 1, pathIdx, pathSegments, params, score + 10)
			if (withValue && skipped) {
				return withValue.score >= skipped.score ? withValue : skipped
			}

			return withValue ?? skipped
		}

		if (pathIdx >= pathSegments.length) {
			return null
		}

		if (seg.startsWith(':') && seg.length > 1) {
			const name = seg.slice(1)
			const decoded = _decodeSegment(pathSegments[pathIdx]!)
			if (decoded === null || !_validateParam(name, decoded, validate)) {
				return null
			}

			return matchFrom(
				patIdx + 1,
				pathIdx + 1,
				pathSegments,
				{ ...params, [name]: decoded },
				score + 20
			)
		}

		const rawSeg = pathSegments[pathIdx]!
		const decodedSeg = _decodeSegment(rawSeg)
		if (rawSeg !== seg && decodedSeg !== seg) {
			return null
		}

		return matchFrom(patIdx + 1, pathIdx + 1, pathSegments, params, score + 30)
	}

	return {
		isCatchAll: false,
		match: (pathname: string) => {
			const normPath = normalizePathname(pathname)
			const pathSegments = normPath === '/' ? [] : normPath.slice(1).split('/')
			const baseScore = isRootExact ? 30 : 0
			return matchFrom(0, 0, pathSegments, {}, baseScore)
		},
	}
}

function _parseShorthand(input: string): BrViewConditionObject {
	const trimmed = input.trim()
	if (!trimmed) {
		return {}
	}

	let qIdx = -1
	let hIdx = -1
	let inQuotes = false

	for (let i = 0; i < trimmed.length; i++) {
		const ch = trimmed[i]!
		if (ch === '"') {
			inQuotes = !inQuotes
			continue
		}

		if (inQuotes) {
			continue
		}

		if (ch === '?' && qIdx === -1 && hIdx === -1) {
			qIdx = i
		}
		else if (ch === '#' && hIdx === -1) {
			hIdx = i
			break
		}
	}

	const pathEnd = qIdx !== -1 ? qIdx : (hIdx !== -1 ? hIdx : trimmed.length)
	const pathPart = trimmed.slice(0, pathEnd).trim()
	const queryPart = qIdx !== -1
		? trimmed.slice(qIdx + 1, hIdx !== -1 ? hIdx : trimmed.length).trim()
		: undefined
	const hashPart = hIdx !== -1 ? trimmed.slice(hIdx).trim() : undefined

	const obj: BrViewConditionObject = {}
	if (pathPart) {
		obj.path = pathPart
	}

	if (queryPart !== undefined) {
		obj.query = queryPart
	}

	if (hashPart) {
		obj.hash = hashPart
	}

	return obj
}

function _normalizeList(value: string | string[] | undefined): string[] {
	if (value === undefined) {
		return []
	}

	return Array.isArray(value) ? value : [value]
}

/** Compiles a `BrViewCondition` shorthand string or object into a reusable `CompiledCondition`. */
export function compileCondition(
	condition: BrViewCondition,
	exact?: boolean
): CompiledCondition {
	const parsed = typeof condition === 'string'
		? _parseShorthand(condition)
		: condition
	const obj = exact !== undefined && parsed.exact === undefined
		? { ...parsed, exact }
		: parsed

	const paths = _normalizeList(obj.path)
		.map(p => compilePathPattern(p, obj.exact, obj.validate))
	const hashes = _normalizeList(obj.hash)
		.map(h => h.trim())
		.filter(Boolean)
		.map(h => (h.startsWith('#') ? h : `#${h}`))
	const queryMatcher = obj.query !== undefined
		? _compileQueryMatcher(obj.query)
		: undefined
	const mediaQuery = obj.media?.trim() || undefined
	const when = obj.when

	const hasAny =
		paths.length > 0
		|| hashes.length > 0
		|| queryMatcher !== undefined
		|| mediaQuery !== undefined
		|| when !== undefined

	const isCatchAll =
		paths.length > 0
		&& paths.every(p => p.isCatchAll)
		&& hashes.length === 0
		&& queryMatcher === undefined
		&& mediaQuery === undefined
		&& when === undefined

	return {
		mediaQuery,
		when,
		isCatchAll,
		match: (location: RouterLocation, mediaMatches?: boolean): BrViewMatch | null => {
			if (!hasAny) {
				return null
			}

			if (when !== undefined) {
				const ok = when instanceof State ? when.value : when
				if (!ok) {
					return null
				}
			}

			if (mediaQuery !== undefined && !mediaMatches) {
				return null
			}

			let params: Record<string, string> = {}
			let score = 0
			let matchedCatchAll = false

			if (paths.length > 0) {
				let best: BrViewMatch | null = null
				for (const pathMatcher of paths) {
					const m = pathMatcher.match(location.pathname)
					if (m && (!best || m.score > best.score)) {
						best = m
					}
				}

				if (!best) {
					return null
				}

				params = best.params
				score += best.score
				matchedCatchAll = best.isCatchAll
			}

			if (queryMatcher !== undefined) {
				if (!queryMatcher(location.searchParams)) {
					return null
				}

				score += 10
			}

			if (hashes.length > 0) {
				if (!hashes.includes(location.hash)) {
					return null
				}

				score += 8
			}

			if (mediaQuery !== undefined) {
				score += 4
			}

			if (when !== undefined) {
				score += 2
			}

			return {
				params,
				score,
				isCatchAll: matchedCatchAll && hashes.length === 0
					&& queryMatcher === undefined
					&& mediaQuery === undefined
					&& when === undefined,
			}
		},
	}
}
