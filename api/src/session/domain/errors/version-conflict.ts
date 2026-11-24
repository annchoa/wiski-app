// The version the caller read is not the stored version.
export class VersionConflict extends Error {
	constructor() {
		super('Version conflict')
	}
}
