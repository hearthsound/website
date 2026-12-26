---
title: API overview
description: "The two HTTP API surfaces of Hearthsound: the native JSON API at /api/v1 and the Subsonic API at /rest, plus authentication and health endpoints."
---

Hearthsound serves four surfaces from one HTTP listener (port 4327 by default):

| Surface | Path | Protocol | Audience |
|---|---|---|---|
| Subsonic | `/rest/*` | OpenSubsonic (JSON and XML) plus the `hearthsound` vendor extension | Third-party Subsonic clients, the web client's playback |
| Native | `/api/v1/*` | JSON, OpenAPI, server-sent events | The web client, admin tooling, custom clients |
| Health | `/healthz`, `/readyz` | Plain text or JSON, no authentication | Reverse proxies, container orchestrators |
| Web client | `/` and static paths | Static assets | Browsers |

`/healthz` is a liveness probe (the process is up); `/readyz` is a readiness probe (the database is open and migrations are applied). Neither authenticates nor touches plugins.

## Native API (`/api/v1`)

The native surface is the machine-facing control plane: authentication, personal settings, uploads, admin management of users, folders, settings, storage, and acquisitions, the plugin platform, provider linking, schedules, entity pages, search, and a server-sent events stream at `/api/v1/events` for live acquisition progress.

- **Reference:** the generated API reference lives at [/docs/api/native/](/docs/api/native/). The OpenAPI document itself is served at `/api/v1/openapi.json` (no Swagger UI runs on the server).
- **Conventions:** camelCase JSON; every route lives under `/api/v1`.
- **Errors:** RFC 9457 `application/problem+json` with a stable machine-readable `code` member, for example `not-found`, `invalid-request`, `conflict`, `quota-exceeded`, `rate-limited`. Clients should branch on `code`, never on the human-readable title. Each code has a page under `/problems/<code>/`.
- **Pagination:** cursor-based: request `?limit=<n>&cursor=<opaque>`; the response carries `nextCursor`, absent on the last page.
- **Recently Played:** `POST /api/v1/me/recently-played` records what the caller chose to play (`album`, `artist`, `playlist`, `track` or `station`, with `id` or `seed`), answering 204; `GET /api/v1/me/recently-played?limit=` answers the newest items, with album, artist, playlist or station details. A `track` records its album, a station or playlist song records no album, and the list keeps the newest 200 choices.

## Subsonic API (`/rest`)

The Subsonic surface is a projection of the same services into the Subsonic data model, for every Subsonic and OpenSubsonic client. It covers browsing, search, streaming with transcoding, playlists, ratings, scrobbling, and the `hearthsound` vendor extension that adds availability and acquisition endpoints. See the [Subsonic API](/docs/api/subsonic/) page for the full picture.

## Authentication

- **API keys** work on both surfaces: `apiKey=` on `/rest`, `Authorization: Bearer hs_...` on `/api/v1`. A key created on either surface is immediately usable on the other.
- **App passwords** serve legacy Subsonic auth (`u` + `p`, `u` + `t` + `s`) on `/rest`.
- **Web sessions** use an HttpOnly, SameSite=Lax cookie from `POST /api/v1/auth/login`, with a CSRF header (`X-Hearthsound-CSRF`) required on every unsafe native request. The cookie is also accepted on `/rest`, only when the request carries no credential parameter.
- **Account passwords** sign in to the native API only; they are refused on `/rest` unless `subsonic.allow_account_password` is enabled.

Failed logins and failed API key checks are rate limited per source address. See [App passwords and API keys](/docs/clients/app-passwords/) for how to create credentials.
