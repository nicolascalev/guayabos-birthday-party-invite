# guayabos-birthday-party-invite

A birthday invite in English and Spanish that looks like a music playlist, with a guest list and RSVPs kept in a private Google Sheet.

- `public/index.html`: the invite. The address comes from the sheet's Location tab, so it isn't in this code.
- `public/cover.webp` and `public/song.mp3`: the album cover and the sound. Replace either file, keeping its name. The bass boost is already in the file; `BOOST` in `index.html` adds more.
- `api/rsvp.js`: Vercel function that reads the guest list and passes each RSVP to the sheet.
- `google-sheet/Code.gs`: paste into the sheet under Extensions > Apps Script, then deploy as a web app (Execute as: Me, Who has access: Anyone).

Set the web app link as `APPS_SCRIPT_URL` in the Vercel project's environment variables. This repository is public, so don't commit that link or any guest data.
