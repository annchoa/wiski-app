export interface ColorScheme {
	background: string
	textColor: string
}

// Every position and size is a fraction of the sheet width.
export interface CoverText {
	text: string
	// True once the user changes the words: a new language no longer translates them.
	edited: boolean
	typeface: string
	x: number
	y: number
	width: number
	height: number
	letterSize: number
	// A multiple of the Letter size.
	lineSpacing: number
	// Thousandths of an em.
	letterSpacing: number
	underline: boolean
	strikethrough: boolean
	alignment: 'left' | 'center' | 'right'
}

export interface CoverIllustration {
	illustrationId: string
	x: number
	y: number
	width: number
	height: number
	maxWidth: number
	// Draw order: a higher number is on top.
	layer: number
}

export interface Cover {
	colorScheme: ColorScheme
	title: CoverText
	dateLine: CoverText
	illustrations: CoverIllustration[]
}
