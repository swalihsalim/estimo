# Estimo

A mobile-first daily budget. Data stays in your browser (localStorage); there is no account or server.

**Live app:** https://estimo-red.vercel.app

## Install it on your phone

Open the live app link above, then:

- **iPhone (Safari, iOS 16.4 or later):** tap Share, then **Add to Home Screen**. If you don't see Share, tap ••• first.
- **Android (Chrome):** tap the ⋮ menu, then **Add to Home screen** or **Install app**.

Open it once while online. After that it works offline.

## Your data

Entries are saved only on the device and browser you add them in, and don't sync between devices.
Save a backup now and then from **Settings → Save backup (JSON)**, and keep the file somewhere safe.
Restoring a backup replaces what is in the app.

## Run it on your computer

Needs Node 22.12 or newer.

```
npm install
npm run dev
```

Open http://localhost:5173. This address works only on the computer running it, not on your phone.

To try the production build, including offline support:

```
npm run build
npm run preview
```

Open http://localhost:4173, also only on that computer.

## Test

```
npm test
```

Calculations live in `src/lib` as pure functions, separate from the interface.

## Deploy

Every push to `main` updates the live app on Vercel.
To host it elsewhere, upload the `dist` folder to any static host with HTTPS, at the root of a domain.
