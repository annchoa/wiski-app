import type { Cover, CoverText } from './cover'

// The Cover a new Session starts with. The values come from the Penpot design,
// where the sheet is 540 px wide: every position and size is a fraction of it.
// Ask Claude to update this file from Penpot when the design changes. A change
// affects new Sessions only.
const designSheetPx = 540

function fraction(designPx: number) {
	return designPx / designSheetPx
}

// The text is empty and `edited` is false: the frontend shows its own
// translation until the user edits the words.
const startText: CoverText = {
	text: '',
	edited: false,
	typeface: 'Inter',
	x: fraction(48),
	y: fraction(44),
	width: fraction(444),
	height: fraction(53),
	letterSize: fraction(44),
	lineSpacing: 1.2,
	letterSpacing: 0,
	underline: false,
	strikethrough: false,
	alignment: 'center',
}

export function defaultCover(): Cover {
	return {
		colorScheme: { background: '#F5C5C6', textColor: '#F4587D' },
		title: { ...startText },
		dateLine: {
			...startText,
			y: fraction(148),
			height: fraction(24),
			letterSize: fraction(20),
		},
		illustrations: [
			{
				illustrationId: 'lemon-blue',
				x: fraction(120),
				y: fraction(220),
				width: fraction(300),
				// The picture is 860 x 751 px.
				height: fraction(300) * (751 / 860),
				// 860 px at 150 pixels per inch, over a sheet of 20 cm.
				maxWidth: ((860 / 150) * 2.54) / 20,
				layer: 0,
			},
		],
	}
}
