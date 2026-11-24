import type { Session } from '../../domain/entities/session'
import { SessionNotFound } from '../../domain/errors/session-not-found'
import type { SessionRepository } from '../../domain/repositories/session-repository'

export class GetSession {
	constructor(private readonly sessions: SessionRepository) {}

	async execute(id: string, now: Date): Promise<Session> {
		const session = await this.sessions.findById(id)
		if (!session) throw new SessionNotFound()
		if (session.expiresAt && session.expiresAt <= now) {
			throw new SessionNotFound()
		}
		return session
	}
}
