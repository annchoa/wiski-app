import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity('cover')
export class CoverRow {
	@PrimaryColumn('text', { name: 'session_id' })
	sessionId: string

	@Column('text')
	background: string

	@Column('text', { name: 'text_color' })
	textColor: string
}
