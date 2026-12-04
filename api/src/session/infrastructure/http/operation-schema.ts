import type { Operation } from '../../domain/entities/operation'

// Checks the shape of an operation. The rules of the domain (a Page that
// exists, a Slot in range) are not checked here.
export function parseOperation(value: unknown): Operation | undefined {
	if (typeof value !== 'object' || value === null) return undefined
	const operation = value as Record<string, unknown>
	if (
		operation.type === 'setPageMarginsMode' &&
		typeof operation.pageNumber === 'number' &&
		(operation.marginsMode === 'framed' ||
			operation.marginsMode === 'full-bleed')
	) {
		return {
			type: operation.type,
			pageNumber: operation.pageNumber,
			marginsMode: operation.marginsMode,
		}
	}
	if (
		operation.type === 'setPageTemplate' &&
		typeof operation.pageNumber === 'number' &&
		typeof operation.templateId === 'string'
	) {
		return {
			type: operation.type,
			pageNumber: operation.pageNumber,
			templateId: operation.templateId,
		}
	}
	return undefined
}

export function parseEdit(
	body: unknown,
): { version: number; ops: Operation[] } | undefined {
	if (typeof body !== 'object' || body === null) return undefined
	const { version, ops } = body as Record<string, unknown>
	if (typeof version !== 'number' || !Array.isArray(ops)) return undefined
	const parsed = ops.map(parseOperation)
	const valid = parsed.filter((op) => op !== undefined)
	if (valid.length !== parsed.length) return undefined
	return { version, ops: valid }
}
