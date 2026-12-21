# hearthsound.app

The Hearthsound website, built with Astro and Starlight.

## Develop

```console
npm install
npm run dev
```

`npm run dev` and `npm run build` first run `scripts/fetch-reference.mjs`,
which downloads the settings reference, the OpenAPI schema and the plugin
index into `src/generated/` and writes the runtime settings page.

For a local build against local reference files, set `REFERENCE_DIR` to a
directory holding `settings-reference.md`, `openapi.json` and `index.json`.

## Deploy

Pushing to `main` deploys the site to GitHub Pages at https://hearthsound.app
through `.github/workflows/deploy.yml`.
