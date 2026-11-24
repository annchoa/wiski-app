import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('cover_illustration')
export class CoverIllustrationRow {
	@PrimaryGeneratedColumn('identity')
	id: number

	@Column('text', { name: 'session_id' })
	sessionId: string

	@Column('text', { name: 'illustration_id' })
	illustrationId: string

	@Column('double precision')
	x: number

	@Column('double precision')
	y: number

	@Column('double precision')
	width: number

	@Column('double precision')
	height: number

	@Column('double precision', { name: 'max_width' })
	maxWidth: number

	@Column('integer')
	layer: number
}
