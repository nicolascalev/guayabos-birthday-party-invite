# guayabos-birthday-party-invite

A birthday invite in English and Spanish, with RSVPs saved to a private Google Sheet.

- `public/index.html`: the invite. Set `lat`, `lng` and `place` in `PARTY` to turn on the map.
- `api/rsvp.js`: Vercel function that passes each RSVP to the sheet.
- `google-sheet/Code.gs`: paste into the sheet under Extensions > Apps Script, then deploy as a web app (Execute as: Me, Who has access: Anyone).

Set the web app link as `APPS_SCRIPT_URL` in the Vercel project's environment variables. This repository is public, so don't commit that link or any guest data.
