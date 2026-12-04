// An edit of a Session. The names of the fields follow database.md.
export type Operation =
	| {
			type: 'setPageMarginsMode'
			pageNumber: number
			marginsMode: 'framed' | 'full-bleed'
	  }
	| {
			type: 'setPageTemplate'
			pageNumber: number
			templateId: string
	  }
