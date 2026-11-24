import type { MigrationInterface, QueryRunner } from 'typeorm'

// The tables of database.md for a Session and its Cover. The photo and orders
// tables come with the features that use them.
export class CreateSession1764000000001 implements MigrationInterface {
	async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`
			CREATE TABLE session (
				id text PRIMARY KEY,
				product_id text NOT NULL REFERENCES product (id),
				version integer NOT NULL DEFAULT 0,
				status text NOT NULL DEFAULT 'editing' CHECK (status IN ('editing', 'locked')),
				created_at timestamptz NOT NULL,
				last_seen_at timestamptz NOT NULL,
				expires_at timestamptz
			)
		`)
		await queryRunner.query(`
			CREATE TABLE page (
				session_id text NOT NULL REFERENCES session (id) ON DELETE CASCADE,
				number integer NOT NULL,
				template_id text NOT NULL,
				margins text NOT NULL CHECK (margins IN ('framed', 'full-bleed')),
				PRIMARY KEY (session_id, number)
			)
		`)
		await queryRunner.query(`
			CREATE TABLE cover (
				session_id text PRIMARY KEY REFERENCES session (id) ON DELETE CASCADE,
				background text NOT NULL,
				text_color text NOT NULL
			)
		`)
		await queryRunner.query(`
			CREATE TABLE cover_text (
				session_id text NOT NULL REFERENCES session (id) ON DELETE CASCADE,
				kind text NOT NULL CHECK (kind IN ('title', 'date_line')),
				text text NOT NULL,
				edited boolean NOT NULL,
				typeface text NOT NULL,
				x double precision NOT NULL,
				y double precision NOT NULL,
				width double precision NOT NULL,
				height double precision NOT NULL,
				letter_size double precision NOT NULL,
				line_spacing double precision NOT NULL,
				letter_spacing double precision NOT NULL,
				underline boolean NOT NULL,
				strikethrough boolean NOT NULL,
				alignment text NOT NULL CHECK (alignment IN ('left', 'center', 'right')),
				PRIMARY KEY (session_id, kind)
			)
		`)
		await queryRunner.query(`
			CREATE TABLE cover_illustration (
				id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
				session_id text NOT NULL REFERENCES session (id) ON DELETE CASCADE,
				illustration_id text NOT NULL,
				x double precision NOT NULL,
				y double precision NOT NULL,
				width double precision NOT NULL,
				height double precision NOT NULL,
				max_width double precision NOT NULL,
				layer integer NOT NULL
			)
		`)
		await queryRunner.query(
			'CREATE INDEX cover_illustration_session_id ON cover_illustration (session_id)',
		)
	}

	async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query('DROP TABLE cover_illustration')
		await queryRunner.query('DROP TABLE cover_text')
		await queryRunner.query('DROP TABLE cover')
		await queryRunner.query('DROP TABLE page')
		await queryRunner.query('DROP TABLE session')
	}
}
