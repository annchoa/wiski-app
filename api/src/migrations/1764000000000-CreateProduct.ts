import type { MigrationInterface, QueryRunner } from 'typeorm'

// The two rows copy app/src/lib/products.ts.
export class CreateProduct1764000000000 implements MigrationInterface {
	async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`
			CREATE TABLE product (
				id text PRIMARY KEY,
				width_cm integer NOT NULL,
				height_cm integer NOT NULL,
				cover text NOT NULL CHECK (cover IN ('hard', 'soft')),
				pages integer NOT NULL,
				price integer NOT NULL,
				discount_percent integer NOT NULL
			)
		`)
		await queryRunner.query(`
			INSERT INTO product (id, width_cm, height_cm, cover, pages, price, discount_percent)
			VALUES
				('route', 20, 20, 'hard', 20, 60, 30),
				('moment', 20, 28, 'soft', 25, 55, 40)
		`)
	}

	async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query('DROP TABLE product')
	}
}
