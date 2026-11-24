import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity('page')
export class PageRow {
	@PrimaryColumn('text', { name: 'session_id' })
	sessionId: string

	@PrimaryColumn('integer')
	number: number

	@Column('text', { name: 'template_id' })
	templateId: string

	@Column('text')
	margins: 'framed' | 'full-bleed'
}
