import { expect, test } from 'bun:test'
import { Session } from './session'

const route = { id: 'route', pages: 20 }
const now = new Date('2026-11-24T10:00:00Z')

test('a new Session is editable, at version 0, with a random 22-character id', () => {
	const session = Session.create(route, now)

	expect(session.id).toMatch(/^[A-Za-z0-9_-]{22}$/)
	expect(session.productId).toBe('route')
	expect(session.version).toBe(0)
	expect(session.status).toBe('editing')
})

test('a new Session records its creation and its last visit at the same time', () => {
	const session = Session.create(route, now)

	expect(session.createdAt).toEqual(now)
	expect(session.lastSeenAt).toEqual(now)
})

test('two new Sessions get different ids', () => {
	expect(Session.create(route, now).id).not.toBe(Session.create(route, now).id)
})

test('a new Session has one empty Page per Page of the Product, numbered from 1', () => {
	const session = Session.create({ id: 'moment', pages: 25 }, now)

	expect(session.pages).toHaveLength(25)
	expect(session.pages.map(({ number }) => number)).toEqual(
		Array.from({ length: 25 }, (_, index) => index + 1),
	)
	expect(session.pages[0]).toEqual({
		number: 1,
		templateId: 'single',
		margins: 'full-bleed',
	})
})

test('a new Session has a Cover with the default Color scheme', () => {
	const { cover } = Session.create(route, now)

	expect(cover.colorScheme).toEqual({
		background: '#F5C5C6',
		textColor: '#F4587D',
	})
})

test('a new Cover has an unedited Title and Date line, with an empty text the frontend translates', () => {
	const { cover } = Session.create(route, now)

	expect(cover.title).toEqual({
		text: '',
		edited: false,
		typeface: 'Inter',
		x: 48 / 540,
		y: 44 / 540,
		width: 444 / 540,
		height: 53 / 540,
		letterSize: 44 / 540,
		lineSpacing: 1.2,
		letterSpacing: 0,
		underline: false,
		strikethrough: false,
		alignment: 'center',
	})
	expect(cover.dateLine).toMatchObject({
		text: '',
		edited: false,
		y: 148 / 540,
		height: 24 / 540,
		letterSize: 20 / 540,
	})
})

test('a new Cover has one Illustration, the first of the catalog', () => {
	const { cover } = Session.create(route, now)

	expect(cover.illustrations).toEqual([
		{
			illustrationId: 'lemon-blue',
			x: 120 / 540,
			y: 220 / 540,
			width: 300 / 540,
			height: (300 / 540) * (751 / 860),
			// 860 px at 150 pixels per inch, over a sheet of 20 cm.
			maxWidth: ((860 / 150) * 2.54) / 20,
			layer: 0,
		},
	])
})

test('a new Session expires one month after its creation', () => {
	const session = Session.create(route, now)

	expect(session.expiresAt).toEqual(new Date('2026-12-24T10:00:00Z'))
})
