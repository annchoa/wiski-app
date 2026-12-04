import { fireEvent, render, screen, within } from '@testing-library/vue'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../App.vue'
import { createWikiI18n } from '../i18n'
import { createWikiRouter } from '../router'

vi.mock('../lib/readPhoto', () => ({
	readPhoto: async (file: File) => {
		if (file.name.startsWith('broken')) throw new Error('not an image')
		return {
			url: `blob:${file.name}`,
			width: file.name.startsWith('portrait') ? 3000 : 4000,
			height: file.name.startsWith('portrait') ? 4000 : 3000,
		}
	},
}))

function thumbnailPanel() {
	return within(screen.getByRole('group', { name: 'Páginas' }))
}

function currentPageButton() {
	return thumbnailPanel()
		.getAllByRole('button')
		.find((button) => button.getAttribute('aria-current') === 'page')
}

function worksheetRegion() {
	return within(screen.getByRole('region', { name: 'Hoja de trabajo' }))
}

function shownPages() {
	return worksheetRegion()
		.getAllByRole('group', { name: /^Página \d+$/ })
		.map((page) => page.getAttribute('aria-label'))
}

function worksheetPage(number: number) {
	return worksheetRegion().getByRole('group', { name: `Página ${number}` })
}

function pickThumbnail(number: number) {
	return fireEvent.click(
		thumbnailPanel().getByRole('button', {
			name: new RegExp(`^Página ${number}\\b`),
		}),
	)
}

async function renderWorksheet(path: string) {
	const router = createWikiRouter(createMemoryHistory())
	await router.push(path)
	render(App, { global: { plugins: [createWikiI18n(), router] } })
	return router
}

describe('Worksheet screen', () => {
	it('shows the Wiski logo in the top bar before the product selector', async () => {
		await renderWorksheet('/worksheet/wiski-moment')

		const logo = within(screen.getByRole('banner')).getByRole('img', {
			name: 'Wiski',
		})
		const selector = screen.getByRole('button', { name: /Wiski Momento/ })

		expect(
			logo.compareDocumentPosition(selector) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy()
	})

	it('opens on the first page of the chosen product', async () => {
		await renderWorksheet('/worksheet/wiski-moment')

		expect(
			screen.getByRole('button', { name: /Wiski Momento/ }),
		).toBeInTheDocument()
		expect(currentPageButton()).toHaveAccessibleName(/^Página 1\b/)
	})

	it('offers five templates with the single one selected', async () => {
		await renderWorksheet('/worksheet/wiski-moment')

		const templates = within(
			screen.getByRole('radiogroup', { name: 'Plantillas' }),
		).getAllByRole('radio')

		expect(templates).toHaveLength(5)
		expect(templates[0]).toHaveAccessibleName('Individual')
		expect(templates[0]).toBeChecked()
	})

	it('shows uploaded photos in the asset panel', async () => {
		await renderWorksheet('/worksheet/wiski-moment')

		await fireEvent.change(screen.getByLabelText('Subir fotos'), {
			target: {
				files: [
					new File(['a'], 'beach.jpg', { type: 'image/jpeg' }),
					new File(['b'], 'mountain.jpg', { type: 'image/jpeg' }),
				],
			},
		})

		const assetPanel = screen.getByRole('list', { name: 'Fotos' })
		expect(
			await within(assetPanel).findByRole('img', { name: 'beach.jpg' }),
		).toBeInTheDocument()
		expect(
			within(assetPanel).getByRole('img', { name: 'mountain.jpg' }),
		).toBeInTheDocument()
	})

	it('keeps uploading the remaining files when one of them cannot be read', async () => {
		await renderWorksheet('/worksheet/wiski-moment')

		await fireEvent.change(screen.getByLabelText('Subir fotos'), {
			target: {
				files: [
					new File(['x'], 'broken.jpg', { type: 'image/jpeg' }),
					new File(['a'], 'beach.jpg', { type: 'image/jpeg' }),
				],
			},
		})

		const assetPanel = await screen.findByRole('list', { name: 'Fotos' })
		expect(
			await within(assetPanel).findByRole('img', { name: 'beach.jpg' }),
		).toBeInTheDocument()
	})

	it('releases the uploaded photos when the screen is left', async () => {
		const router = createWikiRouter(createMemoryHistory())
		await router.push('/worksheet/wiski-moment')
		const { unmount } = render(App, {
			global: { plugins: [createWikiI18n(), router] },
		})
		await fireEvent.change(screen.getByLabelText('Subir fotos'), {
			target: {
				files: [new File(['a'], 'beach.jpg', { type: 'image/jpeg' })],
			},
		})
		await screen.findByRole('img', { name: 'beach.jpg' })
		const release = vi.spyOn(URL, 'revokeObjectURL')

		unmount()

		expect(release).toHaveBeenCalledWith('blob:beach.jpg')
		release.mockRestore()
	})

	it('opens the file picker from the hint shown while the asset panel is empty', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		const openPicker = vi
			.spyOn(HTMLInputElement.prototype, 'click')
			.mockImplementation(() => {})

		await fireEvent.click(
			screen.getByRole('button', { name: 'Sube aquí tus fotos' }),
		)

		expect(openPicker).toHaveBeenCalledOnce()
		openPicker.mockRestore()
	})

	it('closes the product menu when clicking outside of it', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		await fireEvent.click(screen.getByRole('button', { name: /Wiski Momento/ }))
		expect(screen.getByRole('menu')).toBeInTheDocument()

		// onClickOutside ignores a second click in the same macrotask; real clicks never share one.
		await new Promise((resolve) => setTimeout(resolve, 0))
		const worksheet = screen.getByRole('region', { name: 'Hoja de trabajo' })
		await fireEvent.pointerDown(worksheet)
		await fireEvent.click(worksheet)

		expect(screen.queryByRole('menu')).not.toBeInTheDocument()
	})

	it('closes the product menu with Escape', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		await fireEvent.click(screen.getByRole('button', { name: /Wiski Momento/ }))

		await fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })

		expect(screen.queryByRole('menu')).not.toBeInTheDocument()
	})

	it('moves between pages with the arrows and disables them at the ends', async () => {
		await renderWorksheet('/worksheet/wiski-route')
		const previous = thumbnailPanel().getByRole('button', {
			name: 'Página anterior',
		})
		const next = thumbnailPanel().getByRole('button', {
			name: 'Página siguiente',
		})
		expect(previous).toBeDisabled()

		await fireEvent.click(next)
		expect(currentPageButton()).toHaveAccessibleName(/^Página 2\b/)
		expect(previous).toBeEnabled()

		for (let step = 0; step < 18; step++) await fireEvent.click(next)
		expect(currentPageButton()).toHaveAccessibleName(/^Página 20\b/)
		expect(next).toBeDisabled()
	})

	it('picks the page to edit from its thumbnail in the thumbnail panel', async () => {
		await renderWorksheet('/worksheet/wiski-route')
		expect(
			thumbnailPanel().getAllByRole('button', { name: /^Página \d+\b/ }),
		).toHaveLength(20)

		await fireEvent.click(
			thumbnailPanel().getByRole('button', { name: /^Página 7\b/ }),
		)

		expect(currentPageButton()).toHaveAccessibleName(/^Página 7\b/)
	})

	it('shows the margins mode of the current page and changes only that page', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		const margins = () =>
			within(screen.getByRole('group', { name: 'Márgenes' }))
		const framed = () => margins().getByRole('button', { name: 'Con margen' })
		const fullBleed = () =>
			margins().getByRole('button', { name: 'A sangre completa' })
		expect(fullBleed()).toHaveAttribute('aria-pressed', 'true')
		expect(framed()).toHaveAttribute('aria-pressed', 'false')

		await fireEvent.click(framed())
		expect(framed()).toHaveAttribute('aria-pressed', 'true')
		expect(fullBleed()).toHaveAttribute('aria-pressed', 'false')

		await fireEvent.click(framed())
		expect(framed()).toHaveAttribute('aria-pressed', 'true')

		await fireEvent.click(
			screen.getByRole('button', { name: 'Página siguiente' }),
		)
		expect(fullBleed()).toHaveAttribute('aria-pressed', 'true')

		await fireEvent.click(
			screen.getByRole('button', { name: 'Página anterior' }),
		)
		expect(framed()).toHaveAttribute('aria-pressed', 'true')
	})

	it('shows as many slots on the worksheet as the chosen template has', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		const slots = () =>
			within(
				screen.getByRole('region', { name: 'Hoja de trabajo' }),
			).getAllByRole('listitem')
		expect(slots()).toHaveLength(1)

		await fireEvent.click(
			screen.getByRole('radio', { name: 'Una grande y dos pequeñas' }),
		)

		expect(slots()).toHaveLength(3)
	})

	it('asks for confirmation before switching product and then resets to the first page of the other one', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		await fireEvent.click(screen.getByRole('button', { name: /Wiski Momento/ }))
		await fireEvent.click(screen.getByRole('menuitem', { name: /Wiski Ruta/ }))

		const dialog = screen.getByRole('alertdialog', {
			name: '¿Cambiar de producto?',
		})
		expect(
			within(dialog).getByText(
				'Tus fotos están a salvo, pero tendrás que volver a diseñar las páginas y la portada.',
			),
		).toBeInTheDocument()
		await fireEvent.click(
			within(dialog).getByRole('button', { name: 'Cambiar de producto' }),
		)

		expect(
			await screen.findByRole('button', { name: /Wiski Ruta/ }),
		).toBeInTheDocument()
		expect(currentPageButton()).toHaveAccessibleName(/^Página 1\b/)
		await vi.waitFor(() =>
			expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
		)
	})

	it('cancels the product switch with Escape and moves the focus into the dialog', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		await fireEvent.click(screen.getByRole('button', { name: /Wiski Momento/ }))
		await fireEvent.click(screen.getByRole('menuitem', { name: /Wiski Ruta/ }))

		const dialog = screen.getByRole('alertdialog')
		await vi.waitFor(() =>
			expect(dialog).toContainElement(document.activeElement as HTMLElement),
		)

		await fireEvent.keyDown(dialog, { key: 'Escape' })

		await vi.waitFor(() =>
			expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
		)
		expect(currentPageButton()).toHaveAccessibleName(/^Página 1\b/)
	})

	it('does nothing when the chosen product is already the current one', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		await fireEvent.click(screen.getByRole('button', { name: /Wiski Momento/ }))

		await fireEvent.click(
			screen.getByRole('menuitem', { name: /Wiski Momento/ }),
		)

		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
		expect(screen.queryByRole('menu')).not.toBeInTheDocument()
	})

	it('keeps the address in sync with the product after switching', async () => {
		const router = await renderWorksheet('/worksheet/wiski-moment')
		await fireEvent.click(screen.getByRole('button', { name: /Wiski Momento/ }))
		await fireEvent.click(screen.getByRole('menuitem', { name: /Wiski Ruta/ }))

		await fireEvent.click(
			within(screen.getByRole('alertdialog')).getByRole('button', {
				name: 'Cambiar de producto',
			}),
		)

		await vi.waitFor(() =>
			expect(router.currentRoute.value.path).toBe('/worksheet/wiski-route'),
		)
	})

	it('shows the product of the address when the history moves between products', async () => {
		const router = await renderWorksheet('/worksheet/wiski-moment')

		await router.push('/worksheet/wiski-route')

		expect(
			await screen.findByRole('button', { name: /Wiski Ruta/ }),
		).toBeInTheDocument()
		expect(currentPageButton()).toHaveAccessibleName(/^Página 1\b/)
	})

	it('keeps the current product when the switch is cancelled', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		await fireEvent.click(screen.getByRole('button', { name: /Wiski Momento/ }))
		await fireEvent.click(screen.getByRole('menuitem', { name: /Wiski Ruta/ }))

		await fireEvent.click(
			within(screen.getByRole('alertdialog')).getByRole('button', {
				name: 'Cancelar',
			}),
		)

		expect(
			await screen.findByRole('button', { name: /Wiski Momento/ }),
		).toBeInTheDocument()
		expect(currentPageButton()).toHaveAccessibleName(/^Página 1\b/)
		await vi.waitFor(() =>
			expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
		)
	})

	it('lists vertical photos first when the vertical sort is on and goes back to upload order when it is turned off', async () => {
		await renderWorksheet('/worksheet/wiski-moment')
		await fireEvent.change(screen.getByLabelText('Subir fotos'), {
			target: {
				files: [
					new File(['a'], 'landscape.jpg', { type: 'image/jpeg' }),
					new File(['b'], 'portrait.jpg', { type: 'image/jpeg' }),
				],
			},
		})
		const assetPanel = screen.getByRole('list', { name: 'Fotos' })
		const names = () =>
			within(assetPanel)
				.getAllByRole('img')
				.map((photo) => photo.getAttribute('alt'))
		await within(assetPanel).findByRole('img', { name: 'portrait.jpg' })
		expect(names()).toEqual(['landscape.jpg', 'portrait.jpg'])

		const verticalFirst = screen.getByRole('button', {
			name: 'Verticales primero',
		})
		await fireEvent.click(verticalFirst)
		expect(verticalFirst).toHaveAttribute('aria-pressed', 'true')
		expect(names()).toEqual(['portrait.jpg', 'landscape.jpg'])

		await fireEvent.click(verticalFirst)
		expect(verticalFirst).toHaveAttribute('aria-pressed', 'false')
		expect(names()).toEqual(['landscape.jpg', 'portrait.jpg'])
	})

	it('shows the facing pages that hold the current page and marks the current one', async () => {
		await renderWorksheet('/worksheet/wiski-route')

		expect(shownPages()).toEqual(['Página 1'])
		expect(worksheetPage(1)).toHaveAttribute('aria-current', 'page')

		await pickThumbnail(3)

		expect(shownPages()).toEqual(['Página 2', 'Página 3'])
		expect(worksheetPage(3)).toHaveAttribute('aria-current', 'page')
		expect(worksheetPage(2)).not.toHaveAttribute('aria-current')
		expect(worksheetPage(2)).toHaveTextContent('2')
	})

	it('makes the other page current with a click, so the template strip acts on it', async () => {
		await renderWorksheet('/worksheet/wiski-route')
		await pickThumbnail(2)

		await fireEvent.click(within(worksheetPage(3)).getByRole('listitem'))

		expect(worksheetPage(3)).toHaveAttribute('aria-current', 'page')
		expect(shownPages()).toEqual(['Página 2', 'Página 3'])

		await fireEvent.click(screen.getByRole('radio', { name: 'Apiladas' }))

		expect(within(worksheetPage(3)).getAllByRole('listitem')).toHaveLength(2)
		expect(within(worksheetPage(2)).getAllByRole('listitem')).toHaveLength(1)
	})

	it('shows the inside cover beside page 1 and the inside back cover beside an even last page', async () => {
		await renderWorksheet('/worksheet/wiski-route')

		expect(
			worksheetRegion().getByText('Interior de la portada'),
		).toBeInTheDocument()
		expect(
			worksheetRegion().getByText('Esta página no será impresa'),
		).toBeInTheDocument()
		expect(worksheetRegion().getByRole('img', { name: 'Wiski' })).toBeVisible()

		await pickThumbnail(20)

		expect(shownPages()).toEqual(['Página 20'])
		expect(
			worksheetRegion().getByText('Interior de la contraportada'),
		).toBeInTheDocument()
		expect(worksheetRegion().queryByText('Interior de la portada')).toBeNull()
	})

	it('shows no inside back cover on a product whose last page has a facing page', async () => {
		await renderWorksheet('/worksheet/wiski-moment')

		await pickThumbnail(25)

		expect(shownPages()).toEqual(['Página 24', 'Página 25'])
		expect(
			worksheetRegion().queryByText('Interior de la contraportada'),
		).toBeNull()
	})
})
