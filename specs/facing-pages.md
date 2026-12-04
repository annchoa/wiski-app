# Facing pages in the Worksheet

## Goal

The Worksheet shows the current Page as part of its Facing pages. The user edits both Pages without a change of view.

## Design

The Penpot page `Worksheet` has the boards `Worksheet / Facing pages / …`: `Left focus`, `Right focus`, `Page 1`, `Last page` and `Moment`. Sizes, colors and shadows are there.

## Behavior

### View

- The Worksheet shows the Facing pages that hold the current Page. `facingPages()` in `src/lib/facingPages.ts` already gives the pairs.
- Each Page shows its number above it. Each Page has a shadow at its inner edge.
- The current Page has a Primary focus ring, a stronger shadow and a bold Primary number.
- One Page is always current. Page 1 is current when the user enters.

### Current Page

- A click on the other Page, Slots included, only makes it current. The next click acts on the Slot.
- The user can drag a Photo to a Slot of either Page, and between the two Pages. The destination Page becomes current.
- A drag to the trash or to the Asset panel does not change the current Page.
- The arrows of the Thumbnail panel move one Page at a time. The view changes when the current Page leaves the Facing pages.
- A click on a thumbnail makes that Page current.

### Template strip

- The Template strip is a horizontal row: the two Margins mode buttons, a divider and the Template thumbnails.
- It replaces the vertical column at the left of the Page.
- It floats below the current Page, centered on it. It moves no other element.
- It acts on the current Page.

### Thumbnail panel

- The thumbnails are grouped as Facing pages, with a small gap inside a pair and a larger gap between pairs.
- Only the current Page has the marked border.

### Inside cover and Inside back cover

- Beside Page 1, the left side is the Inside cover.
- Beside an even last Page, the right side is the Inside back cover. A Product with an odd page count (Wiski Moment, 25) never shows it.
- Each one shows a title, a notice below it and the primary logo, centered. `app/` has only the secondary logo: add the primary one.
- It is information only: it takes no click and no drop, and it has no thumbnail.

| Text | `es` | `en` |
| --- | --- | --- |
| Inside cover title | Interior de la portada | Inside front cover |
| Inside back cover title | Interior de la contraportada | Inside back cover |
| Notice | Esta página no será impresa | This page will not be printed |

## Sizes

The window size does not change the Pages. The design is for 1440×768.

| Product | Page in px |
| --- | --- |
| Wiski Route | 373×373 |
| Wiski Moment | 329×460 |

The next spec is responsive design. Prepare for it:

- Set only the Page height for each Product. Get the width from the proportion of the Product.
- Place the Pages, the numbers and the Template strip relative to each other with layout. Use no screen coordinates.

## Out of scope

- Responsive design.
- Cover editing.
- The PDF preview.
