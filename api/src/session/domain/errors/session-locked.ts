export class SessionLocked extends Error {
	constructor() {
		super('Session is locked')
	}
}
