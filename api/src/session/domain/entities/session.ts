import { randomBytes } from 'node:crypto'
import type { Cover } from './cover'
import { defaultCover } from './cover-defaults'

export type SessionStatus = 'editing' | 'locked'

export interface Page {
	number: number
	templateId: string
	margins: 'framed' | 'full-bleed'
}

export interface SessionState {
	id: string
	productId: string
	version: number
	status: SessionStatus
	createdAt: Date
	lastSeenAt: Date
	// Null for a paid Session: it is never purged.
	expiresAt: Date | null
	pages: Page[]
	cover: Cover
}

// 16 random bytes are 128 bits: 22 characters in base64url.
const idBytes = 16

export class Session {
	private constructor(private readonly state: SessionState) {}

	static create(product: { id: string; pages: number }, now: Date): Session {
		const expiresAt = new Date(now)
		expiresAt.setUTCMonth(expiresAt.getUTCMonth() + 1)
		return new Session({
			id: randomBytes(idBytes).toString('base64url'),
			productId: product.id,
			version: 0,
			status: 'editing',
			createdAt: now,
			lastSeenAt: now,
			expiresAt,
			pages: Array.from({ length: product.pages }, (_, index) => ({
				number: index + 1,
				templateId: 'single',
				margins: 'full-bleed',
			})),
			cover: defaultCover(),
		})
	}

	// Rebuilds a Session the repository read from storage.
	static restore(state: SessionState): Session {
		return new Session(state)
	}

	get id() {
		return this.state.id
	}
	get productId() {
		return this.state.productId
	}
	get version() {
		return this.state.version
	}
	get status() {
		return this.state.status
	}
	get createdAt() {
		return this.state.createdAt
	}
	get lastSeenAt() {
		return this.state.lastSeenAt
	}
	get expiresAt() {
		return this.state.expiresAt
	}
	get pages() {
		return this.state.pages
	}
	get cover() {
		return this.state.cover
	}

	// The shape of the API response and of the repository.
	toJSON(): SessionState {
		return this.state
	}
}
