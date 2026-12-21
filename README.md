# Frame Studio

A photo discovery and inspiration workspace built with Vue 3, TypeScript, Vite, Pinia, and Vue Router. Favorites, collections, and recent searches persist in the browser.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `UNSPLASH_ACCESS_KEY` and `PIXABAY_API_KEY` for those providers. Openverse and Wikimedia Commons work through their official public APIs without credentials.
3. Run `npm run dev` and open the Vite URL shown in the terminal.

The Vite dev server proxies `/api` requests to the local Express API server. API credentials stay on the server and are not included in the client bundle. The unified search queries Openverse and Wikimedia Commons by default, along with configured Unsplash and Pixabay providers. Each result links to its original source page; thumbnails are displayed from the providers and are not copied into the app. Search metadata is cached in memory for five minutes to reduce API traffic. Pixabay has no random endpoint, so its Random view samples from cached search results.

## Commands

- `npm run dev` — start the Vite app and local API server.
- `npm run typecheck` — check Vue and TypeScript files.
- `npm run build` — typecheck and create a production build in `dist/`.
- `npm run preview` — serve the production build and API on port 4174.

Photo search is served through a common server endpoint for all configured providers. Favorites and collections are stored in the browser. Source-specific attribution and available license information are shown in the photo detail panel.
