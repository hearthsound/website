# hearthsound.app

The Hearthsound website, built with Astro and Starlight.

## Develop

```console
npm install
npm run dev
```

`npm run dev` and `npm run build` first run `scripts/fetch-reference.mjs`. It
reads the settings reference (`crates/config/settings-reference.md`) and the
OpenAPI document (`crates/api-native/openapi.json`) from the latest release tag
of `hearthsound/hearthsound`, downloads the plugin index, writes them into
`src/generated/`, and writes the runtime settings page. Set `HEARTHSOUND_REF` to
read the core files at another tag, branch or commit.

`npm run build` ends with `scripts/check-headings.mjs`, which fails the build
when a page has more than one `<h1>`. Starlight renders the frontmatter `title`
as the page heading, so a page body never starts with its own `# Title`.

## Deploy

Pushing to `main` deploys the site to GitHub Pages at https://hearthsound.app
through `.github/workflows/deploy.yml`, which also rebuilds the site daily and on
manual dispatch, so a new core release reaches the site within a day without the
core repository triggering anything.
