// An operation breaks a rule. `index` is its place in the list of the edit.
export class InvalidOperation extends Error {
	constructor(readonly index: number) {
		super(`Invalid operation at index ${index}`)
	}
}
