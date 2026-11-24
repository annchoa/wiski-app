import type { Session } from '../entities/session'

export interface SessionRepository {
	add(session: Session): Promise<void>
	// Returns undefined when no Session has the id. It does not check expiry.
	findById(id: string): Promise<Session | undefined>
}
