import type { StateData } from '../../utils/state'
import type { DemoPage } from '../types'
import type { BrDrawerSide } from '../../components/drawer'
import { Close, ViewColumn } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrDrawer } from '../../components/drawer'
import { BrHeading } from '../../components/heading'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

const SIDES: { label: string, value: BrDrawerSide }[] = [
	{ label: 'Left', value: BrDrawer.Side.Left },
	{ label: 'Right', value: BrDrawer.Side.Right },
	{ label: 'Top', value: BrDrawer.Side.Top },
	{ label: 'Bottom', value: BrDrawer.Side.Bottom },
]

/** Demo page definition for `BrDrawer`. */
export const drawerPage: DemoPage = {
	id: 'drawer',
	category: 'Overlays',
	title: 'Drawer',
	subtitle: 'BrDrawer',
	icon: ViewColumn,
	description: 'Slide-over modal drawer anchored to left, right, top, or bottom viewport '
		+ 'edges. Powers the responsive mobile sidebar in this demo app.',
	example: [
		"import { BrButton } from './components/button'",
		"import { BrDrawer } from './components/drawer'",
		"import { BrHeading } from './components/heading'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrText } from './components/text'",
		'',
		'const drawer: BrDrawer = new BrDrawer([',
		"\tnew BrParagraph([new BrText('Drawer body content.')]),",
		'], {',
		'\tside: BrDrawer.Side.Right,',
		'\tdismissible: true,',
		'\theader: [',
		"\t\tnew BrHeading([new BrText('Settings')], { level: BrHeading.Level.H5 }),",
		'\t],',
		'\tfooter: [',
		"\t\tnew BrButton([new BrText('Close')], {",
		'\t\t\tvariant: [BrButton.Variant.Outlined],',
		"\t\t\tevents: { click: () => drawer.close('dismiss') },",
		'\t\t}),',
		'\t],',
		'})',
		'',
		"const openBtn = new BrButton([new BrText('Open Drawer')], {",
		'\tevents: {',
		'\t\tclick: () => BrDrawer.open(drawer),',
		'\t},',
		'})',
	].join('\n'),
	options: [
		{
			name: 'side',
			type: "OptionalStateData<'left' | 'right' | 'top' | 'bottom'>",
			defaultValue: "'left'",
			description: 'Viewport edge from which the drawer slides in.',
		},
		{
			name: 'header / footer',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Optional sticky header and footer slot component lists.',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way reactive open state synchronized with show()/close().',
		},
		{
			name: 'dismissible',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Allows Escape and outside backdrop clicks to dismiss the drawer.',
		},
		{
			name: 'role',
			type: "OptionalStateData<'dialog' | 'alertdialog'>",
			description: 'Optional WAI-ARIA role attribute.',
		},
	],
	render: () => {
		const side = new State<BrDrawerSide>(BrDrawer.Side.Right)
		const dismissible = new State(true)
		const showHeader = new State(true)
		const showFooter = new State(true)
		const lastResult = new State('none')

		const drawer: BrDrawer = new BrDrawer([
			new BrParagraph([
				new BrText('Inspect edge placement, backdrop dismissal, and sticky slots. '
					+ 'Resize the window below 48rem to see BrDrawer power the app navigation!'),
			]),
		], {
			side,
			dismissible,
			ariaLabel: 'Example drawer',
			header: State.merge<StateData<BrComponent<any>>[]>(() => (
				showHeader.value
					? [
						new BrHeading([new BrText('Drawer Panel')], {
							level: BrHeading.Level.H5,
						}),
						new BrButton([new BrIcon(Close)], {
							variant: [BrButton.Variant.Icon, BrButton.Variant.Transparent],
							size: BrButton.Size.Small,
							events: { click: () => drawer.close('close-button') },
						}),
					]
					: []
			)),
			footer: State.merge<StateData<BrComponent<any>>[]>(() => (
				showFooter.value
					? [
						new BrButton([new BrText('Dismiss')], {
							variant: [BrButton.Variant.Outlined],
							events: { click: () => drawer.close('dismiss') },
						}),
						new BrButton([new BrText('Apply')], {
							variant: [BrButton.Variant.Filled],
							events: { click: () => drawer.close('apply') },
						}),
					]
					: []
			)),
		})

		const sideRadios = SIDES.map(s => {
			const checked = new State(s.value === BrDrawer.Side.Right)
			checked.subscribe(v => v && side.set(s.value))
			return new BrRadioButton([new BrText(s.label)], {
				name: 'demo-drawer-side',
				value: s.value,
				checked,
			})
		})

		return el('div', [
			playground({
				preview: [
					new BrButton([new BrText('Open Drawer')], {
						variant: [BrButton.Variant.Filled],
						events: {
							click: async () => {
								const result = await BrDrawer.open(drawer)
								lastResult.set(result || 'dismissed')
							},
						},
					}),
				],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`Last result: ${lastResult.value} • side=${side.value}`
							+ ` • dismissible=${dismissible.value}`
						))),
					]),
				],
				controls: [
					controlField('Side', sideRadios),
					controlField('Slots & Behavior', [
						new BrSwitch([new BrText('Show header')], {
							name: 'demo-drawer-header',
							checked: showHeader,
						}),
						new BrSwitch([new BrText('Show footer')], {
							name: 'demo-drawer-footer',
							checked: showFooter,
						}),
						new BrSwitch([new BrText('Backdrop & Escape dismissible')], {
							name: 'demo-drawer-dismissible',
							checked: dismissible,
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				drawer.remove()
			},
		})
	},
}
