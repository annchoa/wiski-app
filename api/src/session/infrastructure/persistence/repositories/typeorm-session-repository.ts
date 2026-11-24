import type { DataSource } from 'typeorm'
import type { CoverText } from '../../../domain/entities/cover'
import { Session } from '../../../domain/entities/session'
import { VersionConflict } from '../../../domain/errors/version-conflict'
import type { SessionRepository } from '../../../domain/repositories/session-repository'
import { CoverIllustrationRow } from '../orm-entities/cover-illustration-row'
import { CoverRow } from '../orm-entities/cover-row'
import { CoverTextRow } from '../orm-entities/cover-text-row'
import { PageRow } from '../orm-entities/page-row'
import { SessionRow } from '../orm-entities/session-row'

function textToRow(
	sessionId: string,
	kind: CoverTextRow['kind'],
	text: CoverText,
): CoverTextRow {
	return Object.assign(new CoverTextRow(), { sessionId, kind, ...text })
}

function rowToText({ sessionId, kind, ...text }: CoverTextRow): CoverText {
	return text
}

export class TypeOrmSessionRepository implements SessionRepository {
	constructor(private readonly dataSource: DataSource) {}

	// One transaction: a Session is never half written.
	async add(session: Session): Promise<void> {
		const { id, cover } = session
		await this.dataSource.transaction(async (manager) => {
			await manager.insert(SessionRow, {
				id,
				productId: session.productId,
				version: session.version,
				status: session.status,
				createdAt: session.createdAt,
				lastSeenAt: session.lastSeenAt,
				expiresAt: session.expiresAt,
			})
			await manager.insert(
				PageRow,
				session.pages.map((page) => ({ sessionId: id, ...page })),
			)
			await manager.insert(CoverRow, {
				sessionId: id,
				background: cover.colorScheme.background,
				textColor: cover.colorScheme.textColor,
			})
			await manager.insert(CoverTextRow, [
				textToRow(id, 'title', cover.title),
				textToRow(id, 'date_line', cover.dateLine),
			])
			await manager.insert(
				CoverIllustrationRow,
				cover.illustrations.map((illustration) => ({
					sessionId: id,
					...illustration,
				})),
			)
		})
	}

	// The `WHERE version` clause is the version check: two edits that read the
	// same version cannot both write.
	async save(session: Session, readVersion: number): Promise<void> {
		await this.dataSource.transaction(async (manager) => {
			const { affected } = await manager.update(
				SessionRow,
				{ id: session.id, version: readVersion },
				{
					version: session.version,
					status: session.status,
					expiresAt: session.expiresAt,
				},
			)
			if (affected !== 1) throw new VersionConflict()
			for (const page of session.pages) {
				await manager.update(
					PageRow,
					{ sessionId: session.id, number: page.number },
					page,
				)
			}
		})
	}

	async findById(id: string): Promise<Session | undefined> {
		const session = await this.dataSource
			.getRepository(SessionRow)
			.findOneBy({ id })
		if (!session) return undefined
		const where = { sessionId: id }
		const [pages, cover, texts, illustrations] = await Promise.all([
			this.dataSource
				.getRepository(PageRow)
				.find({ where, order: { number: 'ASC' } }),
			this.dataSource.getRepository(CoverRow).findOneByOrFail(where),
			this.dataSource.getRepository(CoverTextRow).findBy(where),
			this.dataSource
				.getRepository(CoverIllustrationRow)
				.find({ where, order: { layer: 'ASC' } }),
		])
		const title = texts.find(({ kind }) => kind === 'title')
		const dateLine = texts.find(({ kind }) => kind === 'date_line')
		if (!title || !dateLine) {
			throw new Error(`Session ${id} has no Title or Date line`)
		}
		return Session.restore({
			id: session.id,
			productId: session.productId,
			version: session.version,
			status: session.status,
			createdAt: session.createdAt,
			lastSeenAt: session.lastSeenAt,
			expiresAt: session.expiresAt,
			pages: pages.map(({ number, templateId, margins }) => ({
				number,
				templateId,
				margins,
			})),
			cover: {
				colorScheme: {
					background: cover.background,
					textColor: cover.textColor,
				},
				title: rowToText(title),
				dateLine: rowToText(dateLine),
				illustrations: illustrations.map(
					({ id: _id, sessionId, ...rest }) => rest,
				),
			},
		})
	}
}
