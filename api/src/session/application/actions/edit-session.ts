import type { Operation } from '../../domain/entities/operation'
import type { Session } from '../../domain/entities/session'
import type { SessionRepository } from '../../domain/repositories/session-repository'
import { GetSession } from './get-session'

export class EditSession {
	private readonly getSession: GetSession

	constructor(private readonly sessions: SessionRepository) {
		this.getSession = new GetSession(sessions)
	}

	async execute(
		id: string,
		version: number,
		operations: Operation[],
		now: Date,
	): Promise<Session> {
		const session = await this.getSession.execute(id, now)
		session.edit(version, operations, now)
		await this.sessions.save(session, version)
		return session
	}
}
