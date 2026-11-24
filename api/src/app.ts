import express from 'express'
import { dataSource } from './data-source'
import type { Product } from './entities/product'
import { listProducts } from './products'
import { CreateSession } from './session/application/actions/create-session'
import { EditSession } from './session/application/actions/edit-session'
import { GetSession } from './session/application/actions/get-session'
import {
	sessionErrors,
	sessionRoutes,
} from './session/infrastructure/http/session-routes'
import { TypeOrmProductCatalog } from './session/infrastructure/persistence/repositories/typeorm-product-catalog'
import { TypeOrmSessionRepository } from './session/infrastructure/persistence/repositories/typeorm-session-repository'

// The caller passes the time the cache keeps an answer; 0 turns it off.
export function createApp(
	cacheTtlMs: number,
	{ newSessionsPerHour = 20 } = {},
) {
	const app = express()

	app.get('/health', (_request, response) => {
		response.json({ status: 'ok' })
	})

	let cached: { products: Product[]; expiresAt: number } | undefined
	app.get('/products', async (_request, response) => {
		if (!cached || cached.expiresAt <= Date.now()) {
			cached = {
				products: await listProducts(),
				expiresAt: Date.now() + cacheTtlMs,
			}
		}
		response.json(cached.products)
	})

	const sessions = new TypeOrmSessionRepository(dataSource)
	app.use(
		sessionRoutes(
			{
				createSession: new CreateSession(
					sessions,
					new TypeOrmProductCatalog(dataSource),
				),
				getSession: new GetSession(sessions),
				editSession: new EditSession(sessions),
			},
			newSessionsPerHour,
		),
	)
	app.use(sessionErrors)

	return app
}
