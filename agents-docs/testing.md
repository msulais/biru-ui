# Testing Architecture (Agent Reference)

How unit tests (Vitest + custom mock DOM) and browser E2E tests (Playwright) are structured in `biru-ui`.

## Test Commands

```bash
bun run typecheck                             # tsc --noEmit
npx vitest run --disable-console-intercept    # all unit tests (Node + _mock-dom.ts)
npx vitest run src/tests/<file>.test.ts       # single unit test file
bunx --bun playwright test                    # browser E2E tests
bun run test                                  # runs vitest then playwright
```

## Unit Tests & `src/tests/_mock-dom.ts`

Unit tests run in **Node** (not jsdom/happy-dom) using the lightweight custom DOM mock in `src/tests/_mock-dom.ts` (`MockElement`, `MockTextNode`, `MockComment`, `MockDocumentFragment`, `MockStyle`, `installMockDom()`).

- **What `_mock-dom.ts` supports:** element/text/comment/fragment creation, `classList`, `attributes`, `style`, event dispatch/bubbling, `isConnected`, `popoverOpen` / `showPopover()` / `hidePopover()`, `<dialog>` `showModal()` / `close()`, mock `getBoundingClientRect()` (`rect`), mock `getAnimations()` (`animations`), mock media elements, and `matchMedia`.
- **What `_mock-dom.ts` does NOT do:** real CSS cascade/computed styles, real layout/reflow, real browser Top Layer stacking, real keyboard focus traversal, or real media decoding.
- **When adding a new DOM API usage in a component:** if unit tests fail because a DOM property/method is missing on `MockElement` or `MockDocument`, add minimal faithful support to `src/tests/_mock-dom.ts` rather than mocking around it in individual tests.
- **When to use Playwright:** test real browser behavior (CSS layout, computed styles, focus/keyboard navigation, Popover/Dialog Top Layer, animations) in Playwright specs under `e2e/` (configured via `playwright.config.ts`).

## Demo Validation (`src/tests/demo.test.ts`)

`src/tests/demo.test.ts` automatically verifies the demo registry:
- Every page in `src/demo/pages/index.ts` has a unique valid `id`, category, metadata, and renders & removes cleanly without throwing or leaking.
- Whenever you add/modify a component or demo page, run `npx vitest run src/tests/demo.test.ts` alongside the component's own test file.
