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
	description: 'Reactive <a> anchor primitive with hover/active transitions and '
		+ 'automatic muted styling when href is omitted.',
	example: [
		"import { BrRouter } from './router'",
		"import { BrLink } from './components/link'",
		"import { BrText } from './components/text'",
		'',
		'const router = new BrRouter()',
		'',
		"const docsLink = new BrLink([new BrText('Documentation')], {",
		"\thref: 'https://example.com',",
		'\ttarget: BrLink.Target.Blank,',
		"\trel: 'noopener noreferrer',",
		'})',
		'',
		"const spaLink = new BrLink([new BrText('Buttons')], {",
		'\trouter,',
		"\thref: '/button',",
		'})',
		'',
		'document.body.append(docsLink.element(), spaLink.element())',
	].join('\n'),
	options: [
		{
			name: 'href',
			type: 'OptionalStateData<string>',
			description: 'Target URL written to href; removing it switches to muted disabled style.',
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
			description: 'Marks link for download (boolean true or suggested filename string).',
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
			defaultValue: 'page',
			description: 'Attribute value applied to aria-current while active (false disables it).',
		},
	],
	render: (router) => {
		const hasHref = new State(true)
		const blankTarget = new State(false)
		const download = new State(false)

		const hrefState = State.merge<string | undefined>(() => (
			hasHref.value ? '/' : undefined
		))
		const targetState = State.merge<_Target>(() => (
			blankTarget.value ? BrLink.Target.Blank : BrLink.Target.Self
		))
		const relState = State.merge<string | undefined>(() => (
			blankTarget.value ? 'noopener noreferrer' : undefined
		))
		const downloadState = State.merge<string | boolean>(() => download.value)

		const optSelf = new State(true)
		const optBlank = new State(false)
		optSelf.subscribe(v => v && blankTarget.set(false))
		optBlank.subscribe(v => v && blankTarget.set(true))

		const link = new BrLink([new BrText('Explore Biru UI Overview')], {
			router,
			href: hrefState,
			target: targetState,
			rel: relState,
			download: downloadState,
		})

		return el('div', [
			playground({
				preview: [link],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`href=${hrefState.value ?? 'none'} • target=${targetState.value}`
							+ (download.value ? ' • download' : '')
						))),
					]),
				],
				controls: [
					controlField('Target', [
						new BrRadioButton([new BrText('_self')], {
							name: 'demo-link-target',
							value: '_self',
							checked: optSelf,
						}),
						new BrRadioButton([new BrText('_blank')], {
							name: 'demo-link-target',
							value: '_blank',
							checked: optBlank,
						}),
					]),
					controlField('Attributes', [
						new BrSwitch([new BrText('Provide href')], {
							name: 'demo-link-href',
							checked: hasHref,
						}),
						new BrSwitch([new BrText('Download attribute')], {
							name: 'demo-link-download',
							checked: download,
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
