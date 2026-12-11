import type { DemoPage } from '../types'
import { Add, RestartAlt, RocketLaunch } from '../../enums/icons.enum'
import { BrConfig } from '../../components/config/config'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import { controlField, el, playground } from '../helpers'

/** Documentation and interactive quick-start page for Biru UI setup and architecture. */
export const gettingStartedPage: DemoPage = {
	id: 'getting-started',
	category: 'Overview',
	title: 'Getting Started',
	subtitle: 'Setup · Architecture',
	icon: RocketLaunch,
	keywords: [
		'install',
		'bun',
		'vite',
		'quickstart',
		'architecture',
		'vdom',
		'setup',
		'scripts',
		'main',
	],
	description: 'Zero-VDOM reactive UI library built on fine-grained State signals, '
		+ 'lazy BrComponent DOM nodes, Comment-anchored control flow, and SCSS design tokens.',
	api: {
		importFrom: './components/config/config',
		exports: ['BrConfig'],
		signatures: [
			"import { BrConfig } from './components/config/config'",
			"import { State } from './utils/state'",
			"import { BrButton } from './components/button/button'",
		],
		stylesheet: 'src/components/config/config.scss',
	},
	example: [
		{
			title: 'Quick Start · src/main.ts',
			description: 'Always wrap everything in `BrConfig` as the root to provide scoped tokens '
				+ 'and base resets without touching `:root` or sibling frameworks—unless you are '
				+ 'building your own design with only `BrComponent` and `BrElement`.',
			code: [
				"import { State } from './utils/state'",
				"import { BrButton } from './components/button/button'",
				"import { BrConfig } from './components/config/config'",
				'',
				'function main(): void {',
				"\tconst root = document.querySelector('#app') ?? document.body",
				'\tconst count = new State(0)',
				'\tconst label = State.computed(() => `Count: ${count.value}`)',
				'',
				'\tconst app = new BrConfig({',
				'\t\ttheme: BrConfig.Theme.System,',
				'\t\tanimation: BrConfig.Animation.System,',
				'\t}, [',
				'\t\tnew BrButton({',
				'\t\t\tvariant: [BrButton.Variant.Colored],',
				'\t\t\tsize: BrButton.Size.Medium,',
				'\t\t\tstyle: {',
				"\t\t\t\t'font-size': State.computed(() => `${Math.max(14, 14 + count.value)}px`),",
				'\t\t\t},',
				'\t\t\tevents: {',
				'\t\t\t\tclick: () => count.set(v => v + 1),',
				'\t\t\t},',
				'\t\t}, [label]),',
				'\t])',
				'',
				'\troot.append(app.element())',
				'}',
				'',
				'main()',
			].join('\n'),
		},
		{
			title: 'Host Page · index.html',
			description: 'No `<html>` attributes or global CSS imports are required on the host page.',
			code: [
				'<!doctype html>',
				'<html lang="en">',
				'\t<head>',
				'\t\t<meta charset="UTF-8" />',
				'\t\t<title>Biru UI</title>',
				'\t</head>',
				'\t<body>',
				'\t\t<div id="app"></div>',
				'\t\t<script type="module" src="/src/main.ts"></script>',
				'\t</body>',
				'</html>',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Zero-VDOM Architecture',
			paragraphs: [
				'Biru UI creates and mutates real browser DOM nodes directly instead of '
					+ 'diffing a virtual tree. Every component defers DOM allocation until '
					+ '`.element()` or `.nodes()` is called and releases all subscriptions and '
					+ 'event listeners when `.remove()` tears it down.',
			],
			bullets: [
				{
					term: 'Fine-grained State',
					text: 'Signals with `.subscribe()`, `State.batch()`, auto-tracked `State.effect()`, '
						+ 'and lazily activated derived `State.computed()` values.',
				},
				{
					term: 'Lazy BrComponent lifecycle',
					text: 'Supports reactive inline `style`, declarative `events`, auto-tracked '
						+ '`effect`, and `onCreate` / `onRemove` hooks with clean reopening.',
				},
				{
					term: 'Zero-wrapper Comment boundaries',
					text: '`BrFragment`, `BrIf`, `BrFor`, `BrView`, and `BrViews` anchor multi-node '
						+ 'ranges between `Comment` markers so CSS combinators stay intact.',
				},
				{
					term: 'Scoped design tokens & modular SCSS',
					text: '`.br:config` CSS variables in `src/components/config/config.scss` paired with '
						+ '`BrConfig.Tokens` and tree-shakeable SVG icons in `src/enums/icons.enum.ts`.',
				},
				{
					term: 'Zero runtime dependencies',
					text: 'Pure TypeScript and native browser APIs (Popover API, `<dialog>`, '
						+ 'History API, `matchMedia`, `field-sizing: content`).',
				},
			],
			callouts: [
				{
					variant: 'info',
					title: 'Wrap styled subtrees in BrConfig',
					text: 'Every component imports its own stylesheet automatically via `injectStyle()`. '
						+ 'Wrap styled UI islands in `BrConfig` to provide design tokens and scoped resets '
						+ 'without affecting `:root` or sibling frameworks; plain `BrComponent` / `BrElement` '
						+ 'usage needs no wrapper.',
				},
			],
		},
		{
			title: 'Commands & Development Workflow',
			paragraphs: [
				'Use Bun scripts from `package.json` to run the Vite dev server, execute unit '
					+ 'and browser tests, type-check, and build production bundles.',
			],
			table: {
				headers: ['Command', 'Script', 'Purpose'],
				rows: [
					['bun install', 'Install dependencies', 'Installs TypeScript, Vite, Sass, Vitest, and Playwright'],
					['bun run dev', 'vite', 'Starts local development server with HMR'],
					['bun run test', 'vitest run && playwright test', 'Runs all Vitest unit suites and Playwright E2E specs'],
					['bun run typecheck', 'tsc --noEmit', 'Strict TypeScript check (`erasableSyntaxOnly` + `verbatimModuleSyntax`)'],
					['bun run build', 'tsc && vite build', 'Type-checks and emits production assets to `dist/`'],
					['bun run preview', 'vite preview', 'Serves the production `dist/` bundle locally'],
				],
			},
		},
		{
			title: 'Repository Layout',
			table: {
				headers: ['Directory', 'Contents'],
				rows: [
					['src/utils/', '`State<T>` reactivity engine, `injectStyle()`, and `isValidEnumValue()`'],
					['src/components/', '`BrComponent`, `BrConfig`, control flow, typography, actions, inputs, and overlays'],
					['src/router/', '`Router`, history adapters, condition matcher, `createMediaQuery()`, `bindRouterLink()`'],
					['src/enums/', 'Tree-shakeable SVG icon paths (`icons.enum.ts`)'],
					['src/demo/', 'Interactive documentation & showcase application'],
					['src/tests/', 'Vitest unit tests and lightweight DOM mock (`_mock-dom.ts`)'],
				],
			},
		},
	],
	options: [
		{
			name: 'theme',
			type: "'system' | 'light' | 'dark'",
			defaultValue: "'system'",
			description: 'Option on `BrConfig` setting `br:theme` to switch active color and elevation shadow tokens.',
		},
		{
			name: 'animation',
			type: "'system' | 'on' | 'off'",
			defaultValue: "'system'",
			description: 'Option on `BrConfig` setting `br:animation` to override `--br-config-duration-transition` (`0s` when `off`).',
		},
		{
			name: 'background',
			type: 'boolean',
			defaultValue: 'true',
			description: 'Option on `BrConfig` painting `rgb(var(--br-config-color-background))`; pass `false` for transparent embedding.',
		},
	],
	related: ['state', 'component', 'config', 'theming', 'button', 'router'],
	render: () => {
		const count = new State(0)
		const label = State.computed(() => `Clicked ${count.value} time(s)`)
		const fontSize = State.computed(() => `${Math.min(24, 14 + count.value)}px`)

		const counterBtn = new BrButton({
			variant: [BrButton.Variant.Colored, BrButton.Variant.Filled],
			size: BrButton.Size.Medium,
			style: {
				'font-size': fontSize,
			},
			events: {
				click: () => count.set(v => v + 1),
			},
		}, [
			new BrIcon(Add),
			label,
		])

		const badge = new BrElement('span', {
			style: {
				color: `rgb(${BrConfig.Tokens.Colors.Accent})`,
				'font-size': BrConfig.Tokens.FontSizes.M,
				'font-weight': '600',
			},
		}, [State.computed(() => `count=${count.value}`)])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [counterBtn, badge],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`count=${count.value} • derived font-size=${fontSize.value} `
							+ '(only the text node and inline font-size property update)'
						)),
					]),
				],
				controls: [
					controlField('Quick Start Actions', [
						new BrButton({
							variant: [BrButton.Variant.Tonal],
							events: { click: () => count.set(v => v + 1) },
						}, [new BrIcon(Add), 'Increment']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => count.set(v => Math.max(0, v - 1)) },
						}, ['Decrement']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => count.set(0) },
						}, [new BrIcon(RestartAlt), 'Reset']),
					]),
				],
			}),
		])
	},
}
