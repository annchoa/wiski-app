import type { Session } from '../entities/session'

export interface SessionRepository {
	add(session: Session): Promise<void>
	// Returns undefined when no Session has the id. It does not check expiry.
	// Writes an edited Session. Throws VersionConflict when the stored version is
	// not `readVersion`, the version the caller read before the edit.
	save(session: Session, readVersion: number): Promise<void>
	findById(id: string): Promise<Session | undefined>
}
