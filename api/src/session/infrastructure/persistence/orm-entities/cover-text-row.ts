import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity('cover_text')
export class CoverTextRow {
	@PrimaryColumn('text', { name: 'session_id' })
	sessionId: string

	@PrimaryColumn('text')
	kind: 'title' | 'date_line'

	@Column('text')
	text: string

	@Column('boolean')
	edited: boolean

	@Column('text')
	typeface: string

	@Column('double precision')
	x: number

	@Column('double precision')
	y: number

	@Column('double precision')
	width: number

	@Column('double precision')
	height: number

	@Column('double precision', { name: 'letter_size' })
	letterSize: number

	@Column('double precision', { name: 'line_spacing' })
	lineSpacing: number

	@Column('double precision', { name: 'letter_spacing' })
	letterSpacing: number

	@Column('boolean')
	underline: boolean

	@Column('boolean')
	strikethrough: boolean

	@Column('text')
	alignment: 'left' | 'center' | 'right'
}
