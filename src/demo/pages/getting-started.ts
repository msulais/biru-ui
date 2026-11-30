import type { DemoPage } from '../types'
import { Add, RestartAlt, RocketLaunch } from '../../enums/icons.enum'
import { Colors, FontSizes } from '../../enums/css-variables'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrSpan } from '../../components/span'
import { BrText } from '../../components/text'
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
		importFrom: './styles/variables.scss',
		exports: [],
		signatures: [
			"import './styles/variables.scss'",
			"import './styles/global.scss'",
			"import { State } from './utils/state'",
			"import { BrButton } from './components/button'",
		],
		stylesheet: 'src/styles/variables.scss + src/styles/global.scss',
	},
	example: [
		{
			title: 'Quick Start · src/main.ts',
			description: 'Import the global token and reset stylesheets once at startup, '
				+ 'create reactive State values, and append component `.element()` nodes.',
			code: [
				"import './styles/variables.scss'",
				"import './styles/global.scss'",
				"import { State } from './utils/state'",
				"import { BrButton } from './components/button'",
				"import { BrText } from './components/text'",
				'',
				'function main(): void {',
				"\tconst root = document.querySelector('#app') ?? document.body",
				'\tconst count = new State(0)',
				'\tconst label = State.computed(() => `Count: ${count.value}`)',
				'',
				'\tconst btn = new BrButton({',
				'\t\tvariant: [BrButton.Variant.Colored],',
				'\t\tsize: BrButton.Size.Medium,',
				'\t\tstyle: {',
				"\t\t\t'font-size': State.computed(() => `${Math.max(14, 14 + count.value)}px`),",
				'\t\t},',
				'\t\tevents: {',
				'\t\t\tclick: () => count.set(v => v + 1),',
				'\t\t},',
				'\t}, [new BrText(label)])',
				'',
				'\troot.append(btn.element())',
				'}',
				'',
				'main()',
			].join('\n'),
		},
		{
			title: 'Root Attributes · index.html',
			description: 'Configure default theme and motion preference attributes on `<html>`.',
			code: [
				'<!doctype html>',
				'<html lang="en" data-theme="system" data-animation="system">',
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
					text: 'Signals with `State.batch()`, auto-tracked `State.effect()`, and '
						+ 'lazily activated derived `State.computed()` values.',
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
					term: 'Design tokens & modular SCSS',
					text: 'Global `:root` CSS variables paired with `src/enums/css-variables.ts` '
						+ 'constants and tree-shakeable SVG icon paths in `src/enums/icons.enum.ts`.',
				},
				{
					term: 'Zero runtime dependencies',
					text: 'Pure TypeScript and native browser APIs (Popover API, `<dialog>`, '
						+ 'History API, `matchMedia`, `field-sizing: content`).',
				},
			],
			callouts: [
				{
					variant: 'warning',
					title: 'Import global stylesheets once at startup',
					text: 'Every component imports its own `.scss` file automatically, while '
						+ '`src/styles/variables.scss` and `src/styles/global.scss` must be '
						+ 'imported once in your app entry point (`src/main.ts`).',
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
					['src/utils/', '`State<T>` reactivity engine and `isValidEnumValue()` helper'],
					['src/components/', 'Base `BrComponent`, control flow, typography, actions, inputs, and overlays'],
					['src/router/', '`BrRouter`, history adapters, condition matcher, `createMediaQuery()`, `bindRouterLink()`'],
					['src/styles/', 'Global `:root` design tokens (`variables.scss`) and base resets (`global.scss`)'],
					['src/enums/', 'CSS token constants (`css-variables.ts`) and tree-shakeable SVG paths (`icons.enum.ts`)'],
					['src/demo/', 'Interactive documentation & showcase application'],
					['src/tests/', 'Vitest unit tests and lightweight DOM mock (`_mock-dom.ts`)'],
				],
			},
		},
	],
	options: [
		{
			name: 'data-theme',
			type: "'system' | 'light' | 'dark'",
			defaultValue: "'system'",
			description: 'Set on `<html>` to switch active color and elevation shadow tokens.',
		},
		{
			name: 'data-animation',
			type: "'system' | 'on' | 'off'",
			defaultValue: "'system'",
			description: 'Set on `<html>` to override `--g-duration-transition` (`0s` when `off`).',
		},
		{
			name: 'variables.scss',
			type: 'Global CSS tokens',
			description: 'Must be imported once in `src/main.ts` before mounting components.',
		},
		{
			name: 'global.scss',
			type: 'Base CSS reset',
			description: 'Box-sizing, inherited font/color defaults, and spring timing curve.',
		},
	],
	related: ['state', 'component', 'theming', 'button', 'router'],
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
			new BrText(label),
		])

		const badge = new BrSpan(State.computed(() => `count=${count.value}`), {
			style: {
				color: `rgb(${Colors.Accent})`,
				'font-size': FontSizes.M,
				'font-weight': '600',
			},
		})

		return el('div', [
			playground({
				preview: [counterBtn, badge],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`count=${count.value} • derived font-size=${fontSize.value} `
							+ '(only the text node and inline font-size property update)'
						))),
					]),
				],
				controls: [
					controlField('Quick Start Actions', [
						new BrButton({
							variant: [BrButton.Variant.Tonal],
							size: BrButton.Size.Small,
							events: { click: () => count.set(v => v + 1) },
						}, [new BrIcon(Add), new BrText('Increment')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => count.set(v => Math.max(0, v - 1)) },
						}, [new BrText('Decrement')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => count.set(0) },
						}, [new BrIcon(RestartAlt), new BrText('Reset')]),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
