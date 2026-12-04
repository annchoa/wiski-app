import { expect, test } from 'bun:test'
import { InvalidOperation } from '../errors/invalid-operation'
import { SessionLocked } from '../errors/session-locked'
import { VersionConflict } from '../errors/version-conflict'
import { Session } from './session'

const route = { id: 'route', pages: 20 }
const created = new Date('2026-11-24T10:00:00Z')
const later = new Date('2026-11-30T09:00:00Z')

const framePageOne = {
	type: 'setPageMarginsMode',
	pageNumber: 1,
	marginsMode: 'framed',
} as const

test('an edit applies its operations, adds 1 to the version and moves the expiry forward', () => {
	const session = Session.create(route, created)

	session.edit(0, [framePageOne], later)

	expect(session.pages[0]?.margins).toBe('framed')
	expect(session.version).toBe(1)
	expect(session.expiresAt).toEqual(new Date('2026-12-30T09:00:00Z'))
})

test('an edit with an old version fails and changes nothing', () => {
	const session = Session.create(route, created)
	session.edit(0, [framePageOne], later)

	expect(() => session.edit(0, [framePageOne], later)).toThrow(VersionConflict)
	expect(session.version).toBe(1)
})

test('a locked Session rejects every edit', () => {
	const session = Session.restore({
		...Session.create(route, created).toJSON(),
		status: 'locked',
	})

	expect(() => session.edit(0, [framePageOne], later)).toThrow(SessionLocked)
})

test('an operation on a Page that does not exist fails with its index and changes nothing', () => {
	const session = Session.create(route, created)
	const missingPage = { ...framePageOne, pageNumber: 21 }

	const edit = () => session.edit(0, [framePageOne, missingPage], later)

	expect(edit).toThrow(InvalidOperation)
	try {
		edit()
	} catch (error) {
		expect((error as InvalidOperation).index).toBe(1)
	}
	expect(session.pages[0]?.margins).toBe('full-bleed')
	expect(session.version).toBe(0)
})

const stackPageTwo = {
	type: 'setPageTemplate',
	pageNumber: 2,
	templateId: 'stacked',
} as const

test('setPageTemplate changes the Template of that Page only', () => {
	const session = Session.create(route, created)

	session.edit(0, [stackPageTwo], later)

	expect(session.pages[1]?.templateId).toBe('stacked')
	expect(session.pages[0]?.templateId).toBe('single')
})

test('setPageTemplate with an unknown Template fails and changes nothing', () => {
	const session = Session.create(route, created)
	const unknown = { ...stackPageTwo, templateId: 'spiral' }

	expect(() => session.edit(0, [unknown], later)).toThrow(InvalidOperation)
	expect(session.pages[1]?.templateId).toBe('single')
	expect(session.version).toBe(0)
})
