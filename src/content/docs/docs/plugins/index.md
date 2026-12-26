---
title: Plugins
description: What Hearthsound plugins are, the provider layers they fill, how to install them from the plugin index, and how permissions and trust work.
---

A plugin is a WebAssembly component plus a manifest, distributed as a single `.hsplugin` file. Plugins are how Hearthsound reaches the outside world: searching catalogs, fetching metadata and artwork, acquiring music, scrobbling plays, fetching lyrics, and suggesting similar music. Everything a plugin does goes through host-mediated interfaces - logging, HTTP, key-value storage, config, and files - inside a sandbox. A plugin never gets raw network or filesystem access of its own; the host enforces exactly the permissions its manifest requests and you granted at install.

## Layers

Plugins provide one or more **layers**, the provider roles the server composes:

| Layer | What it does |
|---|---|
| `catalog` | Searches for artists, albums, and tracks the server does not have. |
| `metadata` | Biographies, links, and identifier data for artists and albums. |
| `artwork` | Cover images and artist portraits. |
| `acquisition` | Fetches music through a backend you run, such as slskd, Lidarr, or yt-dlp. |
| `verification` | Fingerprints a downloaded file and compares it against the expected track. |
| `scrobble` | Sends plays and now-playing reports to a service such as ListenBrainz or Last.fm. |
| `discovery` | Recommendations, similar tracks and artists, and generated playlists. |
| `lyrics` | Synced and plain song lyrics from a lyrics service or a local database. |
| `playlist-import` | Imports playlists from external services (arrives with a future release). |

Some plugins export `account-link` as well, which lets you connect your own account of a scrobble or discovery service from the web client. A discovery service can also generate playlists for you, refreshed on a schedule you choose; see [Connected services](/docs/plugins/connected-services/).

A plugin can be instantiated several times: a **provider instance** is one configured copy of a plugin with its own slug, config, and (for acquisition plugins) host-level settings such as import roots and concurrency limits. Instances are assigned to layers in an order; the first instance of a layer is its primary, and the server falls through the rest when one fails, times out, or answers empty.

## Bundled plugins

Hearthsound ships with a set of bundled plugins:

- **MusicBrainz** (`app.hearthsound.musicbrainz`) - catalog, metadata, and artwork. Mandatory: the server refuses to remove it.
- **Deezer** (`app.hearthsound.deezer`) - catalog, artwork, and discovery, no account needed.
- **ListenBrainz** (`app.hearthsound.listenbrainz`) - scrobble and discovery.
- **LRCLIB** (`app.hearthsound.lrclib`) - lyrics, no account needed.

The first-run wizard preselects MusicBrainz, Deezer, ListenBrainz, and LRCLIB. Other first-party plugins install from the index: slskd, Lidarr, and yt-dlp (acquisition), TheAudioDB (metadata and artwork), Last.fm (scrobble and discovery), YouTube Music (discovery), and AcoustID (verification). Deezer and ListenBrainz also answer song-similarity queries from the `discovery` layer.

## Installing from the index

The official plugin index is served at `https://plugins.hearthsound.app/v1/index.json` and signed with minisign; the official public key is compiled into the server, so the default index needs no configuration. Verification is fail-closed: an unsigned or badly signed official index is refused.

From the web client, open the Plugins page in the admin area, browse the index, and install; the install screen shows the permissions the plugin requests, with risk labels. From the CLI:

```sh
hearthsound plugins install app.hearthsound.slskd --source index
```

After installing an acquisition plugin, configure its instance (for slskd: URL and API key) and assign it to the acquisition layer.

## Third-party repositories and sideloading

- **Third-party repositories.** An administrator can register additional index URLs (setting `plugins.allow_third_party_repositories`, default true). They use the same index format; a repository whose key you configure is verified fail-closed, and an unsigned one is labeled **unverified** in the admin UI.
- **Sideload.** An administrator can upload a `.hsplugin` file directly (setting `plugins.allow_sideload`, default true). A sideloaded plugin goes through the same validation and permission gates.

## Permissions and trust

Installing a plugin is your consent to the reach its manifest requests. Every requested permission carries a risk label:

| Permission | Risk |
|---|---|
| Public HTTP hosts (literal or `*.domain` allowlist entries) | low |
| `$config:` hosts (the host of an administrator-chosen URL) | medium |
| Import roots (directories a plugin may read from and act on) | medium |
| Process tools (spawning a named tool such as yt-dlp) | high |
| Raised quotas (larger body or key-value limits, resources above defaults) | low |

The host enforces the grant, not just the interface: a permission that was not granted is not licensed, and the corresponding host import fails.

### Upgrades

An upgrade is reviewed only when it **widens** the grant: a new HTTP host, a higher body or key-value limit, import roots newly turned on, a new process tool, or a resource limit above both the installed value and its default. Such an upgrade is staged as `upgrade-pending-approval` and the **old version stays in service** until you apply it or decline it. An upgrade that drops or reorders hosts, lowers a quota, or leaves the set equal switches in immediately.

### Updates

The server checks the configured sources for updates every `plugins.update_check_hours` (default 24; 0 disables) and at startup. `plugins.auto_update` (default true) applies compatible updates automatically; upgrades that widen the grant are held for review either way. Provider instances are health-checked periodically (`plugins.health_check_minutes`, default 15; 0 disables) and whenever they are created or enabled.

## Configuration and secrets

Each plugin's config is described by a JSON Schema in its manifest, rendered as a form in the admin UI - there is no per-plugin UI code. Fields marked write-only are secrets: stored encrypted, never returned after creation, and decrypted only when delivered to the plugin. Saving a config first validates it against the schema, then runs the plugin's own validation, which is how, for example, the slskd plugin refuses an unreachable URL or an slskd older than 0.26.0.

## Next steps

- Browse what is available: the [plugin catalog](/docs/plugins/catalog/).
- Build your own: the [plugin developer guide](/docs/plugins/develop/).
