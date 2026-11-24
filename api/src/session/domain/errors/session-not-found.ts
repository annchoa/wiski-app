// The Session does not exist or has expired. The two cases look the same, so a
// guessed id never reveals that a Session once existed.
export class SessionNotFound extends Error {
	constructor() {
		super('Session not found')
	}
}
