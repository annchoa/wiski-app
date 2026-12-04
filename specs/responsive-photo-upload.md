# Photo upload on phones and tablets

## Goal

On a phone or a tablet, the user uploads Photos to a Session. The user designs the photobook on a computer.

## Depends on

Steps 3 (Photos in the API) and 6 (Session in the front end) of the plan in [api.md](api.md).

## Who gets the editor and Photo upload

- A device whose primary pointer is a mouse or a trackpad gets the editor. A laptop with a touch screen is a computer.
- Other devices get Photo upload. A device whose primary pointer is touch sees Photo upload after the user picks a Product on the Home, or opens the URL of a Session.
- On a computer, the same URL opens the editor: see [responsive-desktop.md](responsive-desktop.md).

## Content

- Header: logo, Product name and Language selector. The user cannot change the Product, pay or open the PDF preview here.
- A grid with all the Photos of the Session.
- The upload button.
- The button to continue on a computer.

## Behavior

### Placed Photos

- A Photo placed on a Page looks dimmed.
- The user cannot delete it.

### Delete

The user can delete a Photo that is not placed, after a confirmation.

### Upload

- Each Photo appears in the grid at once, with a local thumbnail and a loading indicator.
- If an upload fails, the Photo leaves the grid and an alert shows the file name. There is no retry button.
- Queue and limits: [api.md](api.md), Photos.

### Continue on a computer

- The button opens the native share menu with the URL of the Session.
- A browser without a share menu shows a dialog with the URL and a copy button.

### Refresh

The app reads the Session again when the page reloads and when the user returns to the tab. This applies to Photo upload and to the editor. There is no live sync.

## Design

The layout is fluid for any phone or tablet width, in portrait and landscape. Draw these reference boards in Penpot before the code:

- 390×844: empty, uploading and link dialog.
- 820×1180: tablet, with more columns.

## On implementation

Update the "Design source" section of the project `CLAUDE.md`: it puts mobile and tablet out of scope.

## Out of scope

- QR code.
- Worksheet and Cover editing on touch devices.
