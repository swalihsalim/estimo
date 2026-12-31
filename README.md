# Estimo

A mobile-first daily budget. Data stays in your browser (localStorage); there is no account or server.

**Live app:** https://estimo-red.vercel.app

## Run it

Needs Node 22.12 or newer.

```
npm install
npm run dev
```

Open http://localhost:5173.

## Installable, offline version

```
npm run build
npm run preview
```

Open http://localhost:4173 once, then use the browser's Install option. After the first load it works offline.
To install it on a phone, host the `dist` folder on any static host with HTTPS, at the root of a domain.

## Test

```
npm test
```

Calculations live in `src/lib` as pure functions, separate from the interface.
