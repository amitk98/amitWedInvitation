# Wedding Invitation

A bilingual wedding invitation. Every guest-facing attribute is edited in code.

## Open the invitation

From this folder, serve the files and open `index.html`.

## Change invitation details

Edit `js/defaults.js`. That file is the only source of values for:

- Couple names, event title, and family lines in English and Bengali
- Date, time, venue, map link, and countdown
- Call, WhatsApp, and calendar details
- Invitation image, video, and soundtrack paths
- Soundtrack volume

After saving `js/defaults.js`, refresh the invitation page. No database or admin save is required.

To use a different image, video, or soundtrack:

1. Copy the file into `assets/`
2. Update `posterSrc`, `videoSrc`, or `soundtrackSrc` in `js/defaults.js`

Leave `posterSrc` or `videoSrc` empty to hide that media.

## Optional editor

`admin.html` can draft the same fields and download a new `defaults.js`. Replace `js/defaults.js` with the downloaded file to publish those values. Browser saves are not used, because this project has no server database.

## Default soundtrack

`assets/soundtrack.wav` is the default instrumental loop. Point `soundtrackSrc` at another audio file in `assets/` when you want a different track.
