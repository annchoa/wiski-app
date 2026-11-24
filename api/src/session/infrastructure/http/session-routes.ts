import express, { type ErrorRequestHandler, Router } from 'express'
import type { CreateSession } from '../../application/actions/create-session'
import type { EditSession } from '../../application/actions/edit-session'
import type { GetSession } from '../../application/actions/get-session'
import { InvalidOperation } from '../../domain/errors/invalid-operation'
import { ProductNotFound } from '../../domain/errors/product-not-found'
import { SessionLocked } from '../../domain/errors/session-locked'
import { SessionNotFound } from '../../domain/errors/session-not-found'
import { VersionConflict } from '../../domain/errors/version-conflict'
import { newSessionLimit } from './new-session-limit'
import { parseEdit } from './operation-schema'

export function sessionRoutes(
	actions: {
		createSession: CreateSession
		getSession: GetSession
		editSession: EditSession
	},
	newSessionsPerHour: number,
): Router {
	const router = Router()

	router.post(
		'/sessions',
		newSessionLimit(newSessionsPerHour),
		express.json(),
		async (request, response) => {
			const productId = request.body?.productId
			if (typeof productId !== 'string') {
				response.status(400).json({ code: 'invalid_request' })
				return
			}
			const session = await actions.createSession.execute(productId, new Date())
			response.status(201).json(session)
		},
	)

	router.get('/sessions/:id', async (request, response) => {
		const session = await actions.getSession.execute(
			request.params.id,
			new Date(),
		)
		response.json(session)
	})

	router.patch('/sessions/:id', express.json(), async (request, response) => {
		const edit = parseEdit(request.body)
		if (!edit) {
			response.status(400).json({ code: 'invalid_request' })
			return
		}
		const session = await actions.editSession.execute(
			request.params.id,
			edit.version,
			edit.ops,
			new Date(),
		)
		response.json(session)
	})

	return router
}

export const sessionErrors: ErrorRequestHandler = (
	error,
	_request,
	response,
	next,
) => {
	if (error instanceof SessionNotFound) {
		response.status(404).json({ code: 'session_not_found' })
	} else if (error instanceof VersionConflict) {
		response.status(409).json({ code: 'version_conflict' })
	} else if (error instanceof SessionLocked) {
		response.status(423).json({ code: 'session_locked' })
	} else if (error instanceof InvalidOperation) {
		response.status(422).json({ code: 'invalid_operation', index: error.index })
	} else if (error instanceof ProductNotFound || error instanceof SyntaxError) {
		response.status(400).json({ code: 'invalid_request' })
	} else {
		next(error)
	}
}
