# Routing (`src/router/`, `src/components/view.ts`, `src/components/views.ts`)

Declarative, zero-wrapper SPA and condition routing built on Biru UI's reactive `State` and `Comment`-boundary primitives.

## `BrRouter` (`src/router/router.ts`)

Manages URL history (`browser`, `hash`, or `memory`), batched reactive location states, navigation guards, and active link matching.

```ts
import { BrRouter } from '../router'

const router = new BrRouter({
	mode: BrRouter.Mode.Browser, // 'browser' | 'hash' | 'memory'
	base: '/app',                // optional base path (browser mode)
})

router.navigate('/users/42?tab=profile#bio')
router.setSearchParams({ tab: 'security' })
router.back()
```

### Modes & History Adapters (`src/router/history.ts`)

- **`BrRouter.Mode.Browser`** (`createBrowserHistory(base?)`) — Uses `history.pushState` / `replaceState` and `popstate`. Defaults to this mode when `window.location` is available.
- **`BrRouter.Mode.Hash`** (`createHashHistory()`) — Uses `#/path?query#hash` URL fragments and `hashchange`/`popstate`. Useful for static hosts without SPA server rewrites.
- **`BrRouter.Mode.Memory`** (`createMemoryHistory(initialEntries?, initialIndex?)`) — In-memory history stack and cursor. Ideal for unit tests and non-DOM environments.

### Reactive States

Updated atomically inside `State.batch()` on every navigation or history pop:
- `.location: State<BrLocation>` — `{ pathname, search, searchParams, hash, state }`
- `.pathname: State<string>`
- `.searchParams: State<URLSearchParams>`
- `.hash: State<string>`

### Methods & Static Helpers

- `.navigate(to: string | number, options?: BrNavigateOptions): boolean` — Resolves relative/absolute URLs (`./`, `../`, `?query`, `#hash`) or shifts history by a numeric delta. Supports `{ replace?, state?, scroll?, force? }`.
- `.setSearchParams(next: Record<string, string | null | undefined> | URLSearchParams, options?: BrSearchParamsOptions): boolean` — Merges (`merge !== false`) or replaces query parameters on the current path and navigates. Passing `null`/`undefined` deletes keys.
- `.back()` / `.forward()` — Navigates backward or forward one history entry.
- `.resolve(to: string): string` — Formats `to` using the active history adapter (prepending `base` in browser mode or `#` in hash mode).
- `.isActive(condition: BrViewCondition, options?: { exact?: boolean }): State<boolean>` — Returns a lazily activated derived `State<boolean>` tracking whether `condition` matches.
- `.beforeNavigate(guard: (to, from) => boolean | string | void): () => boolean` — Registers a pre-navigation guard; return `false` to cancel or a URL string to redirect (`replace: true`).
- `.destroy(): void` — Detaches window history listeners and clears guards.
- `BrRouter.default` / `BrRouter.setDefault(router)` — Lazily created global router used when `BrView`, `BrViews`, or `BrLink` omit an explicit `router`.

## Condition Matching (`src/router/matcher.ts`)

`BrView` and `BrRouter.isActive()` accept either a **shorthand string** or a **structured object** (`BrViewCondition`).

### Shorthand Strings

- `"/home"` — Exact path match
- `"/users/:id"` — Dynamic segment (`ctx.params.value.id`), optional `":id?"`
- `"/docs/*"` — Prefix/layout match (`ctx.params.value['*']` holds the remainder)
- `"*"` — Catch-all fallback (lowest specificity score)
- `"?id=10"` — Query expression match on any path
- `"#abc"` — Hash match on any path/query
- `"/home?id=10#abc"` — Combined path + query + hash match

### Structured Condition (`BrViewConditionObject`)

```ts
{
	path    ?: string | string[]
	query   ?: string | Record<string, string | RegExp | boolean> | ((params: URLSearchParams) => boolean)
	hash    ?: string | string[]
	media   ?: string          // CSS media query tracked via createMediaQuery()
	when    ?: StateData<boolean>
	exact   ?: boolean         // set false for prefix matching without trailing /*
	validate?: Record<string, RegExp | ((value: string) => boolean)>
}
```

### Boolean Query Expression Syntax

Query strings support recursive-descent boolean expressions (`|` OR, `&` AND, `!` NOT, parentheses `( ... )`), `none` (matches when no query parameters exist), bare key presence (`?modal`, `!debug`), and `key=value` / `key="quoted value"`:

```
(page=home | page=about) & !id=90 | none
```

### `createMediaQuery(query: string): State<boolean>` (`src/router/media.ts`)

Lazily subscribes to `window.matchMedia(query)` only while subscribers are attached and removes its `'change'` listener when the last subscriber unsubscribes.

## `BrView` & `BrViews` (`src/components/view.ts`, `src/components/views.ts`)

Both primitives anchor their rendered children between `Comment` boundary markers (`<!-- br:view -->` / `<!-- br:views -->`) with zero wrapper DOM elements.

### Standalone `BrView` (Additive)

Standalone `BrView`s evaluate independently—ideal for query drawers (`?modal=edit`), hash sections (`#details`), or responsive media blocks alongside page routes:

```ts
document.body.append(
	new BrView('/home', () => [
		new BrHeading([new BrText('Home')]),
		new BrView('?id=10', [new BrText('Detail panel')]),
		new BrView('#abc', [new BrText('Anchor note')]),
	], { router }).element()
)
```

### Exclusive `BrViews` (Scored Switch)

`BrViews` evaluates all child `BrView` descriptors and mounts **only the highest-scoring match** (static > `:param` > `/*` > `*`, with bonus points for `query`, `hash`, `media`, and `when` constraints), breaking ties by declaration order and falling back to `*` or `options.fallback`. Persistent prefix routes (`"/docs/*"`) stay mounted while nested `BrViews` swap inside them, and child views created inside route factories automatically inherit `BrViews`'s `router`.

```ts
document.body.append(
	...new BrViews([
		new BrView('/users/new', () => [new BrText('Create user')]),
		new BrView('/users/:id', (ctx) => [
			new BrText(State.merge(() => `User #${ctx.params.value.id}`)),
		]),
		new BrView('/docs/*', () => [
			docsShell([
				new BrViews([
					new BrView('/docs', () => [docsIntro()]),
					new BrView('/docs/button', () => [buttonDocs()]),
				]),
			]),
		]),
		new BrView('*', () => [new BrText('Not found')]),
	], { router }).nodes()
)
```

### `BrViewOptions`

Extends `BrFragmentOptions` with:
- `router?: BrRouter` — Router instance (defaults to enclosing factory's router or `BrRouter.default`).
- `fallback?: BrViewFallback` — Static child list or factory rendered while unmatched (standalone mode).
- `keyed?: boolean` — When `false` (default), keeps the view mounted on `/users/1` → `/users/2` and updates `ctx.params` reactively; when `true`, remounts fresh whenever matched pathname or params change.
- `redirect?: string` — Redirects via `router.navigate(..., { replace: true })` when matched.
- `title?: string | ((params: Record<string, string>) => string)` — Updates `document.title` when matched.

## `BrLink` & `BrLinkButton` Integration

Pass `router` (`BrRouter | true`) to `BrLink` or `BrLinkButton` to resolve adapter-aware `href` values, intercept unmodified primary clicks for SPA navigation, and toggle `aria-current="page"` reactively:

```ts
new BrLink([new BrText('Button Docs')], {
	router,
	href: '/docs/button',
	exact: false,       // optional prefix active matching (default true)
	replace: false,     // optional replace navigation
	ariaCurrent: 'page', // string or false to disable (default 'page')
})
```
