import type { RequestHandler } from 'express'

const hourMs = 60 * 60 * 1000

// Counts the new Sessions of each IP in memory. A restart resets the counts.
// Behind a proxy, the API needs `trust proxy` for `request.ip` to be the visitor.
export function newSessionLimit(perHour: number): RequestHandler {
	const windows = new Map<string, { count: number; resetsAt: number }>()
	return (request, response, next) => {
		const ip = request.ip ?? 'unknown'
		const now = Date.now()
		const current = windows.get(ip)
		const window =
			current && current.resetsAt > now
				? current
				: { count: 0, resetsAt: now + hourMs }
		windows.set(ip, window)
		if (window.count >= perHour) {
			response.status(429).json({ code: 'rate_limited' })
			return
		}
		window.count += 1
		next()
	}
}
