import type { DemoPage } from '../types'
import { AddLink } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrLink } from '../../components/link'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

type _Target = (typeof BrLink.Target)[keyof typeof BrLink.Target] | (string & {})

/** Demo page definition for `BrLink`. */
export const linkPage: DemoPage = {
	id: 'link',
	category: 'Actions',
	title: 'Link',
	subtitle: 'BrLink',
	icon: AddLink,
	keywords: ['link', 'anchor', 'a', 'href', 'spa', 'navigation', 'aria-current', 'router'],
	description: 'Reactive <a> anchor primitive with hover/active transitions and '
		+ 'automatic muted styling when href is omitted.',
	api: {
		importFrom: './components/link',
		exports: ['BrLink', 'type BrLinkOptions'],
		signatures: [
			'new BrLink(options: BrLinkOptions, children: OptionalStateData<StateData<BrComponent<any>>[]>)',
		],
		extends: 'BrComponent<HTMLAnchorElement>',
		extendsPageId: 'component',
		domElement: '<a>',
		rootClass: 'br:link',
		stylesheet: 'src/components/link.scss',
	},
	example: [
		"import { BrRouter } from './router'",
		"import { BrLink } from './components/link'",
		"import { BrText } from './components/text'",
		'',
		'const router = new BrRouter()',
		'',
		"const docsLink = new BrLink({",
		"\thref: 'https://example.com',",
		'\ttarget: BrLink.Target.Blank,',
		"\trel: 'noopener noreferrer',",
		"}, [new BrText('Documentation')])",
		'',
		"const spaLink = new BrLink({",
		'\trouter,',
		"\thref: '/button',",
		"}, [new BrText('Buttons')])",
		'',
		'document.body.append(docsLink.element(), spaLink.element())',
	].join('\n'),
	guides: [
		{
			title: 'Opt-In SPA Router Integration (`bindRouterLink`)',
			paragraphs: [
				'Pass `router: true` (uses `BrRouter.default`) or `router: myRouter` to enable '
					+ 'SPA click interception, adapter-formatted `href` resolution (hash `#` prefix '
					+ 'or browser `base`), and reactive `aria-current` synchronization.',
				'Clicks with modifier keys (`Meta`, `Ctrl`, `Shift`, `Alt`), non-primary mouse '
					+ 'buttons, external origins, non-`_self` targets, or `download` attributes '
					+ 'fall back automatically to standard browser navigation.',
			],
		},
	],
	inheritsArgs: 'ComponentArgs<HTMLAnchorElement> & BrLinkRouterOptions',
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Static or reactive list of child BrComponent instances.',
		},
		{
			name: 'href',
			type: 'OptionalStateData<string>',
			description: 'Target URL written to href; removing it switches to muted unlinked styling.',
		},
		{
			name: 'target',
			type: 'OptionalStateData<BrLink.Target | string>',
			description: 'Anchor browsing context (_self, _blank, _parent, _top, or custom).',
		},
		{
			name: 'rel',
			type: 'OptionalStateData<string>',
			description: 'Link relationship attribute (e.g. "noopener noreferrer").',
		},
		{
			name: 'download',
			type: 'OptionalStateData<boolean | string>',
			description: 'Sets download="" when true, download="<name>" when string, or removes it.',
		},
		{
			name: 'router',
			type: 'BrRouter | boolean',
			description: 'Enables SPA click interception, resolved hrefs, and active aria-current sync.',
		},
		{
			name: 'replace',
			type: 'boolean',
			defaultValue: 'false',
			description: 'Replaces current history entry instead of pushing on SPA clicks.',
		},
		{
			name: 'exact',
			type: 'boolean',
			defaultValue: 'true',
			description: 'Requires exact path match for aria-current; false matches path prefixes.',
		},
		{
			name: 'ariaCurrent',
			type: 'string | false',
			defaultValue: "'page'",
			description: 'Attribute value applied to aria-current while active (false disables it).',
		},
	],
	constants: [
		{
			name: 'BrLink.Classes',
			entries: [
				{ key: 'Link', value: "'br:link'" },
			],
		},
		{
			name: 'BrLink.Target',
			entries: [
				{ key: 'Self', value: "'_self'" },
				{ key: 'Blank', value: "'_blank'" },
				{ key: 'Parent', value: "'_parent'" },
				{ key: 'Top', value: "'_top'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'aria-current="page"', description: 'Automatically managed while `router` is enabled and `href` matches current route.' },
			{ attr: 'href', description: 'When omitted or `undefined`, native `<a>` removes `href` and is styled muted.' },
		],
		keyboard: [
			{ keys: ['Enter'], description: 'Follows the anchor link (intercepted for SPA navigation when router-bound).' },
		],
	},
	related: ['link-button', 'router', 'button', 'paragraph'],
	render: (router) => {
		const hasHref = new State(true)
		const blankTarget = new State(false)
		const download = new State(false)

		const hrefState = State.computed<string | undefined>(() => (
			hasHref.value ? '/' : undefined
		))
		const targetState = State.computed<_Target>(() => (
			blankTarget.value ? BrLink.Target.Blank : BrLink.Target.Self
		))
		const relState = State.computed<string | undefined>(() => (
			blankTarget.value ? 'noopener noreferrer' : undefined
		))
		const downloadState = State.computed<string | boolean>(() => download.value)

		const optSelf = new State(true)
		const optBlank = new State(false)
		optSelf.subscribe(v => v && blankTarget.set(false))
		optBlank.subscribe(v => v && blankTarget.set(true))

		const link = new BrLink({
			router,
			href: hrefState,
			target: targetState,
			rel: relState,
			download: downloadState,
		}, [new BrText('Explore Biru UI Overview')])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [link],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`href=${hrefState.value ?? 'none'} • target=${targetState.value}`
							+ (download.value ? ' • download' : '')
						))),
					]),
				],
				controls: [
					controlField('Target', [
						new BrRadioButton({
							name: 'demo-link-target',
							value: '_self',
							checked: optSelf,
						}, [new BrText('_self')]),
						new BrRadioButton({
							name: 'demo-link-target',
							value: '_blank',
							checked: optBlank,
						}, [new BrText('_blank')]),
					]),
					controlField('Attributes', [
						new BrSwitch({
							name: 'demo-link-href',
							checked: hasHref,
						}, [new BrText('Provide href')]),
						new BrSwitch({
							name: 'demo-link-download',
							checked: download,
						}, [new BrText('Download attribute')]),
					]),
				],
			}),
		])
	},
}
