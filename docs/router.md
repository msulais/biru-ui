# Routing (`src/router/`, `src/components/view.ts`, `src/components/views.ts`)

Declarative, zero-wrapper SPA and condition routing built on Biru UI's reactive `State` and `Comment`-boundary primitives.

## Quick Start

Modules in `src/router/`:
- `router.ts` — `BrRouter` controller for reactive location state, navigation, guards, and `isActive()`.
- `history.ts` — History adapters (`createBrowserHistory`, `createHashHistory`, `createMemoryHistory`) and URL helpers.
- `matcher.ts` — Condition compiler (`compileCondition`, `compilePathPattern`, `compileQueryExpression`) and specificity scorer.
- `media.ts` — `createMediaQuery()` lazy `State<boolean>` wrapper over `window.matchMedia`.
- `link.ts` — `bindRouterLink()` powering SPA navigation and `aria-current` syncing on `BrLink` and `BrLinkButton`.
- `index.ts` — Barrel export for all router primitives plus `BrView` and `BrViews`.

```ts
import { State } from '../utils/state'
import { BrRouter, BrView, BrViews } from '../router'
import { BrLink } from '../components/link'
import { BrParagraph } from '../components/paragraph'
import { BrText } from '../components/text'

const router = new BrRouter({ mode: BrRouter.Mode.Browser })

const homeLink = new BrLink({ router, href: '/' }, [new BrText('Home')])
const userLink = new BrLink({ router, href: '/users/42' }, [new BrText('User 42')])
const helpLink = new BrLink({ router, href: '?help' }, [new BrText('Help')])

const pages = new BrViews({ router }, [
	new BrView('/', { title: 'Home' }, [new BrParagraph({}, [new BrText('Home')])]),
	new BrView('/users/:id', {}, (ctx) => [
		new BrParagraph({}, [
			new BrText(State.computed(() => `User #${ctx.params.value.id}`)),
		]),
	]),
	new BrView('*', {}, [new BrParagraph({}, [new BrText('404 Not Found')])]),
])

const helpBanner = new BrView('?help', { router }, [
	new BrParagraph({}, [new BrText('Help panel open')]),
])

document.body.append(
	homeLink.element(),
	userLink.element(),
	helpLink.element(),
	pages.element(),
	helpBanner.element()
)
```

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
- `BrRouter.default` / `BrRouter.setDefault(router)` — Lazily created global router used when `BrView` or `BrViews` omit an explicit `router` (and when `BrLink` or `BrLinkButton` pass `router: true`).

### Router Resolution (When to Pass `{ router }`)

`BrView` and `BrViews` resolve their router in three steps:
1. Explicit `options.router`
2. Inherited from an enclosing `BrView` (or `BrViews` route) factory (`() => [...]`) via `currentActiveRouter()`
3. Global fallback `BrRouter.default`

When to pass vs omit `{ router }`:
- **Direct children of `BrViews`**: Never need `{ router }`. `BrViews` evaluates them with its own router (any `router` passed on direct child `BrView`s is ignored).
- **Single-router apps**: Omit `{ router }` on `BrView` and `BrViews` (optionally call `BrRouter.setDefault(new BrRouter(...))` once at startup for `Hash` mode or `base`), and pass `router: true` on `BrLink` / `BrLinkButton`.
- **Multiple routers & tests**: Pass `{ router }` explicitly on top-level `BrViews`, standalone `BrView`s, and links (for example, an embedded `Memory` mini-router or isolated unit tests).

```ts
BrRouter.setDefault(new BrRouter({ mode: BrRouter.Mode.Hash }))

// Uses BrRouter.default without passing { router }
const pages = new BrViews({}, [
	new BrView('/', {}, [new BrText('Home')]),
])
const helpBanner = new BrView('?help', {}, [new BrText('Help')])
const homeLink = new BrLink({ router: true, href: '/' }, [new BrText('Home')])
```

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

### When to Use `BrView` vs `BrViews`

- **Standalone `BrView` (`if`, additive)**: Evaluates independently; multiple sibling `BrView`s can render simultaneously. Best for query overlays (`?modal`), hash sections (`#details`), responsive media blocks, or a single layout wrapper.
- **`BrViews` (`switch`, exclusive & specificity-scored)**: Treats child `BrView`s as lightweight route descriptors and mounts only the single highest-scoring match using one `router.location` subscription and one comment-marker range. Use `BrViews` when routes overlap (`/users/new` vs `/users/:id`), when a 404/fallback (`*` or `options.fallback`) is needed, or when a more specific variant (`media`, `query`, `when`) should replace a base route rather than render alongside it.

### Standalone `BrView` (Additive)

Standalone `BrView`s evaluate independently—ideal for query drawers (`?modal=edit`), hash sections (`#details`), or responsive media blocks alongside page routes:

```ts
document.body.append(
	new BrView('/home', { router }, () => [
		new BrHeading({}, [new BrText('Home')]),
		new BrView('?id=10', {}, [new BrText('Detail panel')]),
		new BrView('#abc', {}, [new BrText('Anchor note')]),
	]).element()
)
```

### Nesting `BrView` Inside `BrView`

`BrView`s can be nested directly inside other `BrView`s with no wrapper DOM elements. Nesting acts as a logical **AND**: inner views only exist while the outer `BrView` matches and automatically unmount and unsubscribe when the outer condition stops matching.

```ts
new BrView('/docs/*', { router }, () => [
	new BrHeading({}, [new BrText('Docs')]),
	new BrView('/docs', {}, [new BrText('Intro')]),
	new BrView('/docs/button', {}, [new BrText('Button Docs')]),
])
```

Three rules apply when nesting views:
1. **Use a factory `() => [...]` to auto-inherit `router`**: Factories run while the outer view's router is pushed active (`pushActiveRouter`). Passing a static array `[new BrView(...)]` evaluates inner views before the outer view mounts, so they fall back to `BrRouter.default` unless `{ router }` is passed explicitly.
2. **Paths are always full paths, not relative**: Every `BrView` matches against the full `location.pathname` (write `'/docs/button'` inside `'/docs/*'`, not `'/button'`). Query, hash, `media`, and `when` conditions do not check the path and compose directly.
3. **Outer views stay mounted when `keyed` is `false` (default)**: Navigating across child routes under a prefix (e.g. `/docs/a` → `/docs/b`) or changing params (`/users/1` → `/users/2`) keeps outer DOM and local state intact unless `keyed: true` is set.

### Exclusive `BrViews` (Scored Switch)

`BrViews` evaluates all child `BrView` descriptors and mounts **only the highest-scoring match** (static > `:param` > `/*` > `*`, with bonus points for `query`, `hash`, `media`, and `when` constraints), breaking ties by declaration order and falling back to `*` or `options.fallback`. Persistent prefix routes (`"/docs/*"`) stay mounted while nested `BrViews` swap inside them, and child views created inside route factories automatically inherit `BrViews`'s `router`.

```ts
document.body.append(
	...new BrViews({ router }, [
		new BrView('/users/new', {}, () => [new BrText('Create user')]),
		new BrView('/users/:id', {}, (ctx) => [
			new BrText(State.computed(() => `User #${ctx.params.value.id}`)),
		]),
		new BrView('/docs/*', {}, () => [
			docsShell([
				new BrViews({}, [
					new BrView('/docs', {}, () => [docsIntro()]),
					new BrView('/docs/button', {}, () => [buttonDocs()]),
				]),
			]),
		]),
		new BrView('*', {}, () => [new BrText('Not found')]),
	]).nodes()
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

Router integration on `BrLink` and `BrLinkButton` is opt-in:
- Omit `router` (or pass `false`) to keep a standard non-SPA `<a>` link.
- Pass `router: true` to use `BrRouter.default`.
- Pass `router: myRouter` to bind to a specific `BrRouter` instance.

When enabled, it resolves adapter-aware `href` values, intercepts unmodified primary clicks for SPA navigation, and toggles `aria-current="page"` reactively:

```ts
new BrLink({
	router,
	href: '/docs/button',
	exact: false,       // optional prefix active matching (default true)
	replace: false,     // optional replace navigation
	ariaCurrent: 'page', // string or false to disable (default 'page')
}, [new BrText('Button Docs')])
```
