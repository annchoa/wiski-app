import type { DataSource } from 'typeorm'
import { Product } from '../../../../entities/product'
import type { ProductCatalog } from '../../../application/interfaces/product-catalog'

export class TypeOrmProductCatalog implements ProductCatalog {
	constructor(private readonly dataSource: DataSource) {}

	async findById(id: string) {
		const product = await this.dataSource
			.getRepository(Product)
			.findOneBy({ id })
		return product ? { id: product.id, pages: product.pages } : undefined
	}
}
