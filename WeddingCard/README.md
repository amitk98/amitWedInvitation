# Wedding Invitation Studio

A bilingual wedding invitation based on the public Raktim & Suparna reception page, with an editor for the key invitation fields and soundtrack.

## Open the app

From this folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Then open:

- Invitation: http://127.0.0.1:8765/
- Editor: http://127.0.0.1:8765/admin.html

## What you can change

The editor updates:

- Couple names, event title, and family lines in English and Bengali
- Date, time, venue, map link, and countdown
- Call, WhatsApp, and calendar details
- Invitation poster image
- Soundtrack file and volume

Saved changes stay in this browser through local storage and IndexedDB. Use **Export JSON** to download the current field values.

## Default soundtrack

`assets/soundtrack.wav` is an original instrumental loop. Upload a different audio file in the editor when you want another track.
