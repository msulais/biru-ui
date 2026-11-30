import type { DemoPage } from '../types'
import { OpenInFull } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrCheckBox } from '../../components/checkbox'
import { BrIcon } from '../../components/icon'
import { BrLinkButton } from '../../components/link-button'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

type _Variant = (typeof BrLinkButton.Variant)[keyof typeof BrLinkButton.Variant]
type _Size = (typeof BrLinkButton.Size)[keyof typeof BrLinkButton.Size]
type _Target = (typeof BrLinkButton.Target)[keyof typeof BrLinkButton.Target] | (string & {})

const VARIANTS: { label: string, value: _Variant }[] = [
	{ label: 'Filled', value: BrLinkButton.Variant.Filled },
	{ label: 'Tonal', value: BrLinkButton.Variant.Tonal },
	{ label: 'Colored', value: BrLinkButton.Variant.Colored },
	{ label: 'Transparent', value: BrLinkButton.Variant.Transparent },
	{ label: 'Outlined', value: BrLinkButton.Variant.Outlined },
	{ label: 'Icon', value: BrLinkButton.Variant.Icon },
]

const SIZES: { label: string, value: _Size }[] = [
	{ label: 'Small', value: BrLinkButton.Size.Small },
	{ label: 'Medium', value: BrLinkButton.Size.Medium },
	{ label: 'Large', value: BrLinkButton.Size.Large },
]

/** Demo page definition for `BrLinkButton`. */
export const linkButtonPage: DemoPage = {
	id: 'link-button',
	category: 'Actions',
	title: 'Link Button',
	subtitle: 'BrLinkButton',
	icon: OpenInFull,
	keywords: ['link-button', 'anchor', 'button', 'aria-disabled', 'navigation', 'spa', 'router'],
	description: 'Anchor element styled identically to BrButton. When disabled is true, '
		+ 'aria-disabled="true" is applied and href is automatically removed.',
	api: {
		importFrom: './components/link-button',
		exports: ['BrLinkButton', 'type BrLinkButtonOptions'],
		signatures: [
			'new BrLinkButton(options: BrLinkButtonOptions, children: OptionalStateData<StateData<BrComponent<any>>[]>)',
		],
		extends: 'BrComponent<HTMLAnchorElement>',
		extendsPageId: 'component',
		domElement: '<a>',
		rootClass: 'br:button',
		stylesheet: 'src/components/button.scss',
	},
	example: [
		"import { OpenInFull } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrRouter } from './router'",
		"import { BrIcon } from './components/icon'",
		"import { BrLinkButton } from './components/link-button'",
		"import { BrText } from './components/text'",
		'',
		'const router = new BrRouter()',
		'const disabled = new State(false)',
		'',
		'const navBtn = new BrLinkButton({',
		'\trouter,',
		"\thref: '/dialog',",
		'\tvariant: [BrLinkButton.Variant.Tonal, BrLinkButton.Variant.Colored],',
		'\tsize: BrLinkButton.Size.Medium,',
		'\tdisabled,',
		'}, [',
		'\tnew BrIcon(OpenInFull),',
		"\tnew BrText('Open Dialog Docs'),",
		'])',
		'',
		'document.body.append(navBtn.element())',
	].join('\n'),
	guides: [
		{
			title: 'Default Variant & Accessible Disabled Behavior',
			paragraphs: [
				'Unlike `BrButton` (which omits `br:variant` when `variant` is `undefined`), '
					+ '`BrLinkButton` defaults `variant` to `[BrButton.Variant.Colored]` (`\'colored\'`). '
					+ 'Pass `variant: []` explicitly to strip `br:variant`.',
				'HTML `<a>` elements have no native `disabled` property: while `disabled` is '
					+ '`true`, `BrLinkButton` sets `aria-disabled="true"`, strips `href` so the link '
					+ 'is non-navigable and removed from tab focus, and blocks router click handlers.',
			],
		},
	],
	inheritsArgs: 'BrLinkOptions & ComponentArgs<HTMLAnchorElement>',
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Static or reactive list of child components.',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<_Variant[]>',
			defaultValue: '[Colored]',
			description: 'Visual preset list applied to br:variant (pass [] to remove).',
		},
		{
			name: 'size',
			type: 'OptionalStateData<_Size>',
			description: 'Size preset written to br:size: small, medium, or large.',
		},
		{
			name: 'disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Sets aria-disabled="true" and removes href while true.',
		},
		{
			name: 'href / target / rel / download',
			type: 'OptionalStateData<string | boolean>',
			description: 'Standard anchor navigation attributes inherited from BrLinkOptions.',
		},
		{
			name: 'router / replace / exact / ariaCurrent',
			type: 'BrLinkRouterOptions',
			description: 'Opt-in SPA navigation and active aria-current="page" state tracking.',
		},
	],
	constants: [
		{
			name: 'Re-exported from BrButton & BrLink',
			entries: [
				{ key: 'Classes.Button', value: "'br:button'" },
				{ key: 'Attributes.Variant / Size', value: "'br:variant' / 'br:size'" },
				{ key: 'Variant', value: 'Filled, Tonal, Colored, Transparent, Outlined, Icon' },
				{ key: 'Size', value: 'Small, Medium, Large' },
				{ key: 'Target', value: 'Self, Blank, Parent, Top' },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'aria-disabled="true"', description: 'Applied when `disabled` is `true` while removing `href`.' },
			{ attr: 'aria-current="page"', description: 'Synced automatically when bound to `BrRouter` and matching active path.' },
		],
	},
	related: ['button', 'link', 'router', 'drawer'],
	render: (router) => {
		const disabled = new State(false)
		const blank = new State(false)
		const activeSize = new State<_Size>(BrLinkButton.Size.Medium)
		const variantStates = new Map<_Variant, State<boolean>>([
			[BrLinkButton.Variant.Filled, new State(false)],
			[BrLinkButton.Variant.Tonal, new State(true)],
			[BrLinkButton.Variant.Colored, new State(true)],
			[BrLinkButton.Variant.Transparent, new State(false)],
			[BrLinkButton.Variant.Outlined, new State(false)],
			[BrLinkButton.Variant.Icon, new State(false)],
		])

		const activeVariants = State.computed(() => (
			VARIANTS
				.filter(v => variantStates.get(v.value)?.value)
				.map(v => v.value)
		))

		const preview = new BrLinkButton({
			router,
			href: '/',
			target: State.computed<_Target>(() => (
				blank.value ? BrLinkButton.Target.Blank : BrLinkButton.Target.Self
			)),
			rel: State.computed<string | undefined>(() => (
				blank.value ? 'noopener noreferrer' : undefined
			)),
			variant: activeVariants,
			size: activeSize,
			disabled,
		}, [
			new BrIcon(OpenInFull),
			new BrText('Jump to Overview'),
		])

		const variantChecks = VARIANTS.map(v => (
			new BrCheckBox({
				name: `demo-lbtn-var-${v.value}`,
				checked: variantStates.get(v.value),
			}, [new BrText(v.label)])
		))

		const sizeRadios = SIZES.map(s => {
			const checked = new State(s.value === BrLinkButton.Size.Medium)
			checked.subscribe(v => v && activeSize.set(s.value))
			return new BrRadioButton({
				name: 'demo-link-button-size',
				value: s.value,
				checked,
			}, [new BrText(s.label)])
		})

		return el('div', [
			playground({
				preview: [preview],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`Variants: [${activeVariants.value.join(', ') || 'none'}] • `
							+ `Disabled: ${disabled.value}`
						))),
					]),
				],
				controls: [
					controlField('Variants', variantChecks),
					controlField('Size', sizeRadios),
					controlField('Navigation', [
						new BrSwitch({
							name: 'demo-lbtn-blank',
							checked: blank,
						}, [new BrText('Open in _blank')]),
						new BrSwitch({
							name: 'demo-lbtn-disabled',
							checked: disabled,
						}, [new BrText('Disabled (removes href)')]),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
