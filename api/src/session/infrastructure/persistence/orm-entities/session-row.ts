import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity('session')
export class SessionRow {
	@PrimaryColumn('text')
	id: string

	@Column('text', { name: 'product_id' })
	productId: string

	@Column('integer')
	version: number

	@Column('text')
	status: 'editing' | 'locked'

	@Column('timestamptz', { name: 'created_at' })
	createdAt: Date

	@Column('timestamptz', { name: 'last_seen_at' })
	lastSeenAt: Date

	@Column('timestamptz', { name: 'expires_at', nullable: true })
	expiresAt: Date | null
}
