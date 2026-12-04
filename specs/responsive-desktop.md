# Responsive editor on computers

## Goal

The editor looks good on every computer window size. This spec changes the front end only. It comes before [responsive-photo-upload.md](responsive-photo-upload.md).

## Who gets the editor

- A device whose primary pointer is a mouse or a trackpad. A laptop with a touch screen is a computer.
- Other devices get Photo upload: see [responsive-photo-upload.md](responsive-photo-upload.md).

## Window sizes

Sizes are the visible area of the browser, not the screen.

- From 1280×600 to 2560×1300, the editor looks good and the page does not scroll. Inner areas (lists, panels) may scroll.
- Below 1280×600, the editor keeps its minimum size and the page scrolls.

## Behavior

### Pages

- Each Page has 90 % of its fit size. The rest stays gray around the Pages. This replaces the fixed sizes of [facing-pages.md](facing-pages.md).
- The fit size is the largest size at which both Pages fit in the free width and the free height.
- The free width is the space between the two Worksheet margins.
- The free height leaves 24 px at the top and at the bottom. The Page numbers and the Template strip also take their part of it.
- The Pages grow continuously with the window. They keep the proportion of the Product. They have no maximum size.
- Buttons, text, icons and Page thumbnails keep their size.

### Worksheet margins

- Keep at least 24 px at the left of the Pages and 128 px at the right. The floating buttons never cover a Page.
- Center the Pages in the space between the two margins.

### Asset panel and Tool panel

- Both have the same width. It is proportional to the window width: 408 px at 1440, minimum 320 px, maximum 480 px.
- The Asset panel always has 3 columns of Photos.
- The trash stays anchored to the right edge of the Asset panel.

### Thumbnail panel

It keeps its maximum width of 816 px.

### Cover editing

The Cover preview has 100 % of its fit size, with the same margins and the same 24 px at the top and at the bottom.

### Other screens

- Check the PDF preview and the dialogs across the window sizes.
- Check the Home. It already adapts.

## Design

The Penpot boards:

- `Worksheet / Facing pages / Route 1280x600` and `… Route 1920x950`, on the page `Worksheet`.
- `Worksheet / Cover 1280x600`, on the page `Worksheet/cover`.

Check Wiski Moment in the browser.

## On implementation

Update the "Design source" section of the project `CLAUDE.md`: it names 1440×768 as the only size.
