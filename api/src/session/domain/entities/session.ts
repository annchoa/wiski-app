import { randomBytes } from 'node:crypto'
import { InvalidOperation } from '../errors/invalid-operation'
import { SessionLocked } from '../errors/session-locked'
import { VersionConflict } from '../errors/version-conflict'
import type { Cover } from './cover'
import { defaultCover } from './cover-defaults'
import type { Operation } from './operation'
import { templateIds } from './templates'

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

function oneMonthAfter(date: Date): Date {
	const later = new Date(date)
	later.setUTCMonth(later.getUTCMonth() + 1)
	return later
}

export class Session {
	private constructor(private state: SessionState) {}

	static create(product: { id: string; pages: number }, now: Date): Session {
		return new Session({
			id: randomBytes(idBytes).toString('base64url'),
			productId: product.id,
			version: 0,
			status: 'editing',
			createdAt: now,
			lastSeenAt: now,
			expiresAt: oneMonthAfter(now),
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

	// All the operations apply or none does: they work on a copy of the state.
	edit(expectedVersion: number, operations: Operation[], now: Date): void {
		if (this.state.status === 'locked') throw new SessionLocked()
		if (this.state.version !== expectedVersion) throw new VersionConflict()
		const edited = structuredClone(this.state)
		operations.forEach((operation, index) => {
			const page = edited.pages.find(
				({ number }) => number === operation.pageNumber,
			)
			if (!page) throw new InvalidOperation(index)
			switch (operation.type) {
				case 'setPageMarginsMode':
					page.margins = operation.marginsMode
					break
				case 'setPageTemplate':
					if (!templateIds.has(operation.templateId)) {
						throw new InvalidOperation(index)
					}
					page.templateId = operation.templateId
					break
			}
		})
		edited.version += 1
		edited.expiresAt = oneMonthAfter(now)
		this.state = edited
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
