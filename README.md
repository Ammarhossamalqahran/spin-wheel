# عجلة الحظ | Spin the Wheel

A small bilingual (Arabic / English) spin-the-wheel web app that works offline.

## Features

- Choose how many segments (2 to 12) and type the text of each one
- Press Enter (or the spin button) to spin
- The wheel spins, slows down, then zooms into the winner with falling confetti and sound
- Arabic (RTL) and English UI, one tap to switch
- Works offline after the first load (service worker + installable PWA)
- No dependencies, no build step: plain HTML, CSS and JavaScript

## Run locally

Any static file server works:

```bash
npx serve .
# or
python3 -m http.server 8080
```

## Deploy

Deployed as a static site on Vercel. No framework preset needed; the repo root is published as-is.
