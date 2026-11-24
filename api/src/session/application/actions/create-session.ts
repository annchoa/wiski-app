import { Session } from '../../domain/entities/session'
import { ProductNotFound } from '../../domain/errors/product-not-found'
import type { SessionRepository } from '../../domain/repositories/session-repository'
import type { ProductCatalog } from '../interfaces/product-catalog'

export class CreateSession {
	constructor(
		private readonly sessions: SessionRepository,
		private readonly products: ProductCatalog,
	) {}

	async execute(productId: string, now: Date): Promise<Session> {
		const product = await this.products.findById(productId)
		if (!product) throw new ProductNotFound(productId)
		const session = Session.create(product, now)
		await this.sessions.add(session)
		return session
	}
}
