# Frame Studio

A photo discovery and inspiration workspace built with Vue 3, TypeScript, Vite, Pinia, and Vue Router. Favorites, collections, and recent searches persist in the browser.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `UNSPLASH_ACCESS_KEY` and, if you already have one, `PEXELS_API_KEY`.
3. Run `npm run dev` and open the Vite URL shown in the terminal.

The Vite dev server proxies `/api` requests to the local Express API server. API keys stay on the server and are not included in the client bundle. For deployment, configure each key as a private server environment variable and deploy the Express API with the built `dist` directory. Pexels currently has no random endpoint, so its Random view samples from the curated feed. Pexels is usable only when a valid API key is configured.

## Commands

- `npm run dev` — start the Vite app and local API server.
- `npm run typecheck` — check Vue and TypeScript files.
- `npm run build` — typecheck and create a production build in `dist/`.
- `npm run preview` — serve the production build and API on port 4174.

The app uses Unsplash hotlinked URLs, provides photographer and Unsplash attribution, and sends the API download event when someone opens an original image.
