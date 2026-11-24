import express, { type ErrorRequestHandler, Router } from 'express'
import type { CreateSession } from '../../application/actions/create-session'
import type { GetSession } from '../../application/actions/get-session'
import { ProductNotFound } from '../../domain/errors/product-not-found'
import { SessionNotFound } from '../../domain/errors/session-not-found'
import { newSessionLimit } from './new-session-limit'

export function sessionRoutes(
	actions: { createSession: CreateSession; getSession: GetSession },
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
	} else if (error instanceof ProductNotFound || error instanceof SyntaxError) {
		response.status(400).json({ code: 'invalid_request' })
	} else {
		next(error)
	}
}
