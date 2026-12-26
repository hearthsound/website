---
title: Developing plugins
description: "Build, test, and publish a Hearthsound plugin against the hearthsound:plugin@0.8.0 API."
---

A Hearthsound plugin is a WebAssembly component that implements one or more of the server's provider layers: catalog, metadata, artwork, lyrics, acquisition, verification, scrobble, and discovery. Plugins are written in any language that compiles to a WebAssembly component, run sandboxed inside the server, and reach the outside world only through host imports that the server authorizes and rate-limits.

This page covers the plugin API (`hearthsound:plugin@0.8.0`), the manifest, the WIT interfaces and host imports, the `hsplugin` command line tool, the official templates, and publishing to the official index. To install and configure plugins on a running server, see [Plugins](/docs/plugins/) and the [plugin catalog](/docs/plugins/catalog/).

## The plugin API

The interface package is `hearthsound:plugin`, defined in the [plugin SDK repository](https://github.com/hearthsound/plugin-sdk) (MIT OR Apache-2.0). Hearthsound 0.7.2 loads components built against `hearthsound:plugin@0.8.0`, `0.7.0`, `0.6.0`, `0.5.0` and `0.4.0` side by side. New plugins should target `0.8.0`, which adds:

- The `discovery` genre queries `genre-top-tracks` and `genre-top-artists`; the top tracks seed genre radio when the listener has no plays in that genre ([radio and autoplay](/docs/radio/)).
- The 0.7.0 addition, the `lyrics` interface: `find-lyrics`, `lyrics-request`, `lyrics-document` and `lyrics-answer`; the `lyrics-provider` world; and the `hearthsound-plugin-lyrics` guest crate. A lyrics plugin answers synced LRC or plain text documents, or reports a track as instrumental.
- The 0.6.0 addition: `progress.progressive-file` on a running download, the staging-relative file an acquisition plugin is still writing when it is already playable from its start, which the server plays while the download continues ([play-while-downloading](/docs/playback/)).
- The 0.5.0 additions: `album-type`, `edition`, `track-count` and canonical `ids` on album references and albums, `catalog.lookup-album`, and per-host `rateLimit` entries in `permissions.http.hosts`.

The server checks the API version at install: a component whose imports or exports disagree with the API its manifest names is rejected with an explicit error, and a component built against an API the server does not host is rejected naming the versions the server supports.

## Quick start

Scaffold a project from a template, then build, validate, test, and package it:

```console
hsplugin new --lang rust --id com.example.my-plugin --name "My plugin" --out my-plugin
cd my-plugin
cargo build --release --target wasm32-wasip2
hsplugin check
hsplugin test catalog
hsplugin pack --out-dir dist
```

Install the result on a server by sideloading the archive, then configure a provider instance and assign it to the layer:

```console
hearthsound plugins install dist/com.example.my-plugin-1.0.0.hsplugin
hearthsound providers add --plugin com.example.my-plugin --slug myplugin --plugin-config '{}'
hearthsound layers set catalog myplugin
```

## Templates

Five official templates are maintained alongside the SDK. Each is a minimal catalog plugin ("Hello catalog") that answers every search with a greeting, so it shows the full path from manifest to component without any real service behind it:

| Language | Repository | Build toolchain |
|---|---|---|
| Rust | [hearthsound/plugin-template-rust](https://github.com/hearthsound/plugin-template-rust) | `cargo build --release --target wasm32-wasip2` |
| Go | [hearthsound/plugin-template-go](https://github.com/hearthsound/plugin-template-go) | `go generate` plus TinyGo `-target=wasip2` |
| JavaScript/TypeScript | [hearthsound/plugin-template-js](https://github.com/hearthsound/plugin-template-js) | `jco componentize` |
| Python | [hearthsound/plugin-template-python](https://github.com/hearthsound/plugin-template-python) | `componentize-py` plus `wac compose` |
| C# | [hearthsound/plugin-template-csharp](https://github.com/hearthsound/plugin-template-csharp) | `dotnet` with the componentize SDK |

`hsplugin build` picks the toolchain from the marker file in the project directory (`Cargo.toml`, `go.mod`, `package.json`, `pyproject.toml`, `*.csproj`) and runs the recipe above. Non-Rust builds write `build/plugin.wasm`; the Rust build writes under `target/wasm32-wasip2/release/`.

`hsplugin new --lang rust|go|js|python|csharp` copies the matching template, drops its `.git` directory, and rewrites `id`, `name` and `version` in `manifest.json`. It also takes `--template <DIR|URL>` to scaffold from a local directory or a git URL instead.

## The manifest

Every plugin ships a `manifest.json` with `manifestVersion` `1`. The server validates it against the manifest JSON Schema before anything executes, and a failure names the offending field and value.

| Field | Required | Meaning |
|---|---|---|
| `manifestVersion` | yes | Always `1`. |
| `id` | yes | Reverse-DNS plugin id, for example `com.example.my-plugin`. Immutable across versions. Official plugins use `app.hearthsound.<name>`. |
| `name` | yes | Human-readable display name. |
| `version` | yes | Semantic version of the plugin. |
| `description` | yes | One-line summary shown in the admin UI and the catalog. |
| `authors` | no | Attribution. |
| `license` | no | SPDX license expression. |
| `homepage` | yes | Project URL. |
| `api` | yes | The WIT package version the component was built against, for example `hearthsound:plugin@0.8.0`. |
| `provides` | yes | The provider layers the component implements: `catalog`, `metadata`, `artwork`, `acquisition`, `verification`, `scrobble`, `discovery`, `lyrics`, or `playlist-import`. Must match the component's exported interfaces exactly. |
| `urlPatterns` | playlist-import only | URL patterns that route an import URL to this plugin. |
| `minServerVersion` | no | The oldest Hearthsound server that can host this plugin version, as a semantic version such as `0.2.0`. An older server refuses the archive with "this plugin requires Hearthsound 0.2.0 or later", and skips this version when it reads the index. Required (at least `0.2.0`) when `generatedPlaylists` is present. |
| `generatedPlaylists` | discovery only | Declares that the plugin generates playlists for linked users, and which refresh schedules users may choose. See [Generated playlists](#generated-playlists). |
| `permissions` | yes | The host capabilities the plugin requests. Empty when it needs none. |
| `config` | yes | Server- and user-scoped configuration schemas. |
| `resources` | yes | Memory, call timeout, and instance pool ceilings. |

`account-link` is a capability rather than a layer: a scrobble or discovery plugin may export it, but it is never listed in `provides`.

A complete example:

```json
{
  "manifestVersion": 1,
  "id": "com.example.my-catalog",
  "name": "My catalog",
  "version": "1.0.0",
  "description": "Answers catalog searches from a private catalog service.",
  "authors": ["Example"],
  "license": "MIT OR Apache-2.0",
  "homepage": "https://example.com/my-catalog",
  "api": "hearthsound:plugin@0.8.0",
  "provides": ["catalog"],
  "permissions": {
    "http": {
      "hosts": ["api.example.com", "*.example.org", "$config:url"],
      "rateLimit": { "perSecond": 5, "burst": 10 },
      "maxBodyBytes": 10485760
    },
    "kv": { "maxBytes": 1048576 },
    "files": { "importRoots": false },
    "process": { "tools": [] }
  },
  "config": {
    "server": {
      "schema": {
        "$schema": "http://json-schema.org/draft-07/schema#",
        "type": "object",
        "required": ["url", "apiKey"],
        "properties": {
          "url": { "type": "string", "format": "uri", "title": "Catalog base URL" },
          "apiKey": { "type": "string", "title": "API key", "writeOnly": true }
        }
      },
      "uiSchema": {
        "type": "VerticalLayout",
        "elements": [
          { "type": "Control", "scope": "#/properties/url" },
          { "type": "Control", "scope": "#/properties/apiKey" }
        ]
      }
    },
    "user": null
  },
  "resources": { "memoryMb": 128, "callTimeoutMs": 30000, "maxInstances": 2 }
}
```

### Permissions

`permissions` declares what the plugin may reach. The server enforces every declaration inside the matching host import, so a plugin cannot exceed what its manifest requests:

- `http.hosts`: the outbound allowlist. Each entry is a literal hostname (`api.example.com`), a wildcard (`*.example.org`), or `$config:<field>`, meaning "the host of the URL in this plugin's server config field `<field>`", which is how self-hosted backends such as slskd are reached. An entry may carry its own `rateLimit`: `{ "host": "api.musicbrainz.org", "rateLimit": { "perSecond": 1, "burst": 1 } }`.
- `http.rateLimit`: instance-wide `perSecond` and `burst` for `host-http`. Omit it for no limit beyond the instance's own request serialization.
- `http.maxBodyBytes`: the largest response body the plugin may read. Default 10 MiB, maximum 64 MiB.
- `kv.maxBytes`: the byte budget of the plugin's key-value store. Default 1 MiB, maximum 64 MiB.
- `files.importRoots`: `true` lets the plugin read and act on the import roots granted on its instances. It still cannot name a root the administrator did not grant.
- `process.tools`: the tool names the plugin may pass to `host-process.spawn`, at most 8, each matching `^[a-z0-9][a-z0-9.-]{0,31}$`. The server resolves each name through the `tools.<name>.path` setting; the plugin never names a binary path.

### Configuration

`config` has exactly two scopes, `server` and `user`, each either `null` or an object with a `schema` (JSON Schema draft-07) and a `uiSchema` (JSONForms layout). The admin UI renders the server scope from these directly; there is no per-plugin UI code. A field marked `"writeOnly": true` is a secret: secrets are encrypted at rest, never returned by the API after creation, and decrypted only when delivered to the plugin.

Saving a configuration runs the schema validation first, then calls the plugin's `lifecycle.validate-config` with the stored server config; a config that fails validation is not stored.

### Resource limits

`resources` sets the ceilings for each plugin instance:

| Key | Default | Ceiling | Meaning |
|---|---|---|---|
| `memoryMb` | 128 | `plugins.max_memory_mb` (default 1024) | Memory one instance may use. A store that exceeds it traps. |
| `callTimeoutMs` | 30000 | 120000 | Wall-clock deadline for one provider call. |
| `maxInstances` | 2 | 8 | Number of concurrent instances (the store pool size). |

The server recycles stores between calls, so a plugin must keep no state in memory between calls. State that must survive a call goes through `host-kv`, or is encoded into the opaque tokens the plugin returns (`search-token`, `candidate-token`, `download-token`). Five traps within 10 minutes auto-disable the instance.

### Generated playlists

A discovery plugin whose `playlists` function returns playlists generated for a linked user (Daily Jams, Weekly Jams and the like) declares the `generatedPlaylists` section. The section is the capability: a discovery plugin without it is never asked for generated playlists, and its users get no schedule. It is valid only when `provides` contains `discovery`, and it needs `minServerVersion` `0.2.0` or later.

```json
"minServerVersion": "0.2.0",
"generatedPlaylists": {
  "frequencies": ["daily", "weekly"],
  "default": "daily",
  "timePrecision": "hour"
}
```

| Key | Default | Meaning |
|---|---|---|
| `frequencies` | all five | A non-empty subset of `hourly`, `daily`, `weekly`, `monthly`, `yearly`: the only frequencies a user may choose for this plugin. |
| `default` | `daily` when allowed, else the first allowed in the order above | The frequency a link uses until its user chooses one. It must be one of `frequencies`. |
| `timePrecision` | `hour` | `minute` lets users pick an exact time and runs hourly schedules on the hour. `hour` lets users pick only the hour; the server runs each schedule at a random minute within it, drawn when the schedule is saved, so many servers do not reach the service at the same instant. |

Each user schedules the refresh of each linked instance (see [Connected services](/docs/plugins/connected-services/)); daily, weekly (Mondays), monthly (the 1st) and yearly (January 1) run at the chosen server-local time. Limit `frequencies` and keep `timePrecision` at `hour` when the service's API should not be polled often or on the hour. An upgrade that removes a frequency in use moves those schedules to the new `default`, keeping their time. `hsplugin check` validates the section.

## The WIT package

The interface package lives in the SDK repository and is split into one file per interface:

| File | Contents |
|---|---|
| `wit/types.wit` | Shared records and variants: `entity-kind`, `id-pair`, `artist-credit`, `image`, `album-ref`, `track`, `album`, `artist`, `provider-error`, `user-context`. |
| `wit/host.wit` | The host imports: `host-log`, `host-http`, `host-kv`, `host-config`, `host-files`, `host-process`. |
| `wit/lifecycle.wit` | `validate-config` and `health`, exported by every plugin. |
| `wit/catalog.wit` | Search and lookup. |
| `wit/metadata.wit` | Recording resolution and release fetch. |
| `wit/artwork.wit` | Cover art lookup. |
| `wit/lyrics.wit` | Synced and plain song lyrics lookup. |
| `wit/acquisition.wit` | Search and download state machines, candidates, output files. |
| `wit/verification.wit` | Fingerprint verdicts for downloaded files. |
| `wit/scrobble.wit` | Listens, now playing, love/hate feedback. |
| `wit/discovery.wit` | Similar tracks and artists, top tracks, recommendations, generated playlists. |
| `wit/account-link.wit` | Linking a listener's account on the service. |
| `wit/worlds.wit` | The world declarations. |

### Worlds

A world names the imports and exports a component declares. Every plugin exports `lifecycle` and its layers:

```wit
world base {
  import host-log;
  import host-http;
  import host-kv;
  import host-config;
  export lifecycle;
}
world catalog-provider { include base; export catalog; }
world metadata-provider { include base; export metadata; }
world artwork-provider { include base; export artwork; }
world lyrics-provider { include base; export lyrics; }
world acquisition-provider { include base; import host-files; export acquisition; }
world process-acquisition-provider { include acquisition-provider; import host-process; }
world verification-provider { include base; export verification; }
world scrobble-provider { include base; export scrobble; }
world discovery-provider { include base; export discovery; }
world account-link-provider { include base; export account-link; }
```

A plugin that serves several layers composes several exports over `base` in its own world. The Rust SDK provides one export macro per layer and combined macros for multi-layer plugins (`export_catalog_provider!`, `export_metadata_artwork_provider!`, `export_scrobble_discovery_link_provider!`, and so on), so one component can serve both layers. It also provides the `hearthsound-plugin-discovery` guest crate for discovery-only plugins and `hearthsound-plugin-catalog-artwork-discovery` for plugins serving catalog, artwork and discovery together.

### Interfaces

- **`lifecycle`**: `validate-config(server-config)` returns the list of problems with a stored config (an empty list means valid); `health()` reports the service's health.
- **`catalog`**: `search` (text, kinds, limit, offset), `get-track`, `get-album`, `get-artist`, `artist-albums`, `artist-top-tracks`, `lookup-isrc`, and `lookup-album` (added in 0.5.0), which answers the releases a provider holds for canonical ids.
- **`metadata`**: `resolve-recording` matches a hint (title, artists, album, duration, ISRC) against candidate recordings with scores; `get-release` fetches a full album by ids; `get-artist-info` enriches an artist.
- **`artwork`**: `find-artwork` returns images for a track, album, or artist subject; a playlist subject returns an empty list.
- **`lyrics`**: `find-lyrics` takes a `lyrics-request` (title, artists in credit order, album, duration in milliseconds, and known ids) and answers `ok(option<lyrics-answer>)`: `none` when the provider does not know the track, otherwise documents (`format` `lrc` or `plain`, `text`, `kind` `main`/`translation`/`pronunciation`, optional ISO 639 `language`) and an `instrumental` flag for a track with no lyrics. The server asks instances assigned to the lyrics layer in order and prefers synced lyrics over plain.
- **`acquisition`**: a two-phase state machine. `get-capabilities` reports the granularities (`track`, `album`) and whether progressive download is offered; `start-search`/`poll-search`/`cancel-search` walk a search from running to complete candidates; `start-download`/`poll-download`/`cancel-download` walk a download from queued through running progress to complete output files or failed. A running progress may carry `progressive-file`, the staging-relative file being written that is already playable from its start, so the server can start [fast-start playback](/docs/playback/). Tokens are opaque strings; `cancel-download` is best effort.
- **`verification`**: `verify` takes the expected track and a Chromaprint fingerprint the host computed from the file, and answers `match`, `mismatch`, or `unknown` with a confidence score from 0 to 1.
- **`scrobble`**: `get-limits` reports the service's delivery limits (`max-batch`, `min-interval-ms`, whether feedback is supported); `now-playing`, `submit-listens`, and `send-feedback` deliver listens and love/hate feedback for one user.
- **`discovery`**: `similar-tracks`, `similar-artists`, `artist-top-tracks`, `recommended-tracks`, and `playlists` (generated playlists with a stable reference so a refresh replaces one in place). Every function takes an optional `user-context`; an empty list means the service has nothing and the host asks the next instance. The host calls `playlists` only for a plugin whose manifest declares [`generatedPlaylists`](#generated-playlists), once when a user links the account and then on that user's schedule; after writing a playlist it acquires the tracks that are not stored yet on the user's behalf.
- **`account-link`**: `get-link-method` reports whether linking happens through entered `config` or a `browser` flow; `verify-account` checks entered credentials and names the account; `begin-link`/`complete-link` run the browser flow. This is a capability of a scrobble or discovery plugin, not a layer.

Every function that acts for a listener takes a `user-context`: the listener's user id and, when the user has configured the plugin, their decrypted user config as JSON.

Errors use the shared `provider-error` variant: `not-found`, `rate-limited(retry_after_ms)`, `unauthorized(message)`, `invalid-config(message)`, `unavailable(message)`, `internal(message)`. The server maps these to its own retry and error policy.

## Host imports

Plugins import Hearthsound-owned host interfaces instead of `wasi:http` or raw WASI. The host enforces every limit inside the import call, so a permission check cannot be bypassed, and a plugin cannot raise its own limits at runtime.

- **`host-log`**: `log(level, message)` writes to the server log with the plugin id and instance slug attached. Budget: 100 lines per second per instance, 4 KiB per line; longer messages are truncated. The guest's own stdout and stderr are routed here too.
- **`host-http`**: `send(request)` performs an HTTP request on the plugin's behalf. The host applies, in order: the manifest allowlist; a public-address policy (a literal or wildcard entry must resolve to public IP addresses, which blocks DNS rebinding; a `$config:` entry may resolve anywhere because the administrator chose it deliberately); a timeout (default 10 s, maximum 60 s, clamped from the request's `timeout-ms`); at most 5 redirects, each hop re-checked against the allowlist, with credential headers dropped and the method rewritten to GET on a cross-origin hop; a response body cap (default 10 MiB, maximum 64 MiB); a `User-Agent` header added when the plugin sets none; and the rate limits from the manifest. Denied requests return `http-error.denied` with the reason.
- **`host-kv`**: a per-instance key-value store. `get`, `set` (with an optional TTL), and `delete`. Per-value cap 256 KiB; total budget `permissions.kv.maxBytes` (default 1 MiB, maximum 64 MiB); exceeding the budget fails the write rather than evicting silently.
- **`host-config`**: `server-config()` returns the JSON of this provider instance's server-scoped config with secret fields decrypted. A plugin can read no other instance's config and no user config through this import.
- **`host-files`**: `stat` and `list-dir` over named roots. The roots are the import-root ids granted on the instance (the plugin names a root by `id`, never by path) plus the reserved name `staging`, the current job's scratch directory. Absolute paths, `..` components, and symlinks that escape the root are rejected.
- **`host-process`**: `spawn`, `poll`, `read-stdout`, `read-stderr`, and `kill` for running an external tool. Licensed only to an acquisition plugin whose manifest names the tools. Rules: at most 4 live processes per instance; a tool is a name resolved through `tools.<name>.path`, and a missing path answers `not-configured`; arguments pass as a vector with no shell; the environment is cleared and rebuilt from `tools.<name>.env_allowlist` plus the plugin's own (allowlisted) entries; stdout and stderr are captured with a 1 MiB unread cap each or written to a file inside the staging root; the timeout is capped at one hour; an exited handle keeps its output readable for 10 minutes.

## Validation at install

Installing a plugin validates structure before anything executes:

1. `manifest.json` validates against the manifest JSON Schema.
2. The `api` field names a version the server supports, and the component's interfaces carry the same version.
3. The component's imports are a subset of the allowed host imports, and each import is licensed by the requested permissions: `host-files` requires `acquisition` in `provides`; `host-process` requires `acquisition` and a non-empty `permissions.process.tools`.
4. The component's exports match `provides` exactly; `account-link` is accepted only when the manifest provides `scrobble` or `discovery`.
5. The component decodes and compiles.

Any failure rejects the install with an explicit error naming the mismatch. A valid archive is stored under `<data>/plugins/<id>/<version>/` with the permissions its manifest requests recorded as the plugin's grant, and the plugin is enabled.

### Permission review on upgrade

An upgrade is compared with the installed grant item by item. A widening change - a new HTTP host, a raised body or KV quota, `files.importRoots` newly turned on, a new process tool, or a resource limit above both the installed value and its default - holds the new version for review while the old version stays in service; the administrator applies it with `hearthsound plugins approve <id>` or discards it with `hearthsound plugins decline-upgrade <id>`. An upgrade that narrows or keeps the grant switches in immediately.

## The `hsplugin` CLI

`hsplugin` creates, builds, checks, packages, runs, and tests plugins. Install it from the SDK repository:

```console
cargo install --locked --git https://github.com/hearthsound/plugin-sdk --tag v0.8.1 hearthsound-plugin-cli
```

Every command takes `--manifest <PATH>` (default `manifest.json`). Commands that read the component take `--wasm <PATH>`; without it they use the release build output (`build/plugin.wasm` for non-Rust projects, the cargo output under `target/wasm32-wasip2/release/` for Rust). A failing command prints `error: <message>` and exits 1.

| Command | Purpose |
|---|---|
| `hsplugin new --lang <lang> --id <id>` | Scaffold a project from the matching template. |
| `hsplugin build` | Build the component with the language-appropriate toolchain. |
| `hsplugin check` | Validate the manifest and the component; prints `ok: <id> <version> (provides <layers>)`. |
| `hsplugin pack --out-dir dist` | Run the `check` validation, then write `<id>-<version>.hsplugin` and print `packed <path>`. |
| `hsplugin run <capability>.<function>` | Call one exported function through the mock host. |
| `hsplugin test <layer>` | Run a layer's conformance suite through the mock host. |

### Checking and packing

```console
hsplugin check
hsplugin test catalog
hsplugin pack --out-dir dist
```

`hsplugin check` validates the manifest against the schema and the component against the same install-time rules the server applies. `hsplugin test catalog` runs the catalog conformance suite: 12 checks covering config validation, health, search, the getters, pagination, `not-found` reporting, and `lookup-isrc`. The other layers have suites too: `metadata`, `artwork`, `lyrics`, `acquisition`, `scrobble`, `discovery`, and `verification`. The lyrics suite checks that a known track answers with non-empty documents or an instrumental mark (or a known error), and that an empty request answers without trapping. The acquisition suite reads `get-capabilities` first and tests the granularity the plugin advertises; a plugin that spawns a tool is tested with `--tool` mappings, for example `hsplugin test acquisition --tool yt-dlp=/usr/bin/yt-dlp`.

### Running one function

`hsplugin run` calls a single exported function through a mock host that applies the same limits a server would: a 30-second call deadline, HTTP only to manifest-allowlisted hosts, an in-memory KV store, `host-files` rooted at a temporary staging directory, and a process table for `host-process` tools:

```console
hsplugin run catalog.search --input search.json --config config.json
hsplugin run catalog.get-track --input '"hello-track-1"'
hsplugin run lyrics.find-lyrics --input request.json
hsplugin run scrobble.get-limits
hsplugin run discovery.similar-artists --input seed.json --user-config '{"token":"..."}'
```

Input is the argument's JSON value: a bare string for a single string argument, a record object for a record, or an object keyed by parameter name for several arguments. `--config` supplies the server config (with the manifest schema defaults filled in), `--user-config` supplies the `user-context` for scrobble, discovery, and account-link functions, and repeatable `--tool <name>=<path>` maps tool names to executables. Output is one JSON value: `{"ok": <result>}` on success, `{"error": <variant>}` for a provider error.

## Packaging and installing

A packaged plugin is a zip archive named `<id>-<version>.hsplugin`:

| Entry | Required | Notes |
|---|---|---|
| `manifest.json` | yes | The manifest. |
| `plugin.wasm` | yes | The component. |
| `README.md` | no | Rendered in the admin UI plugin detail. |
| `LICENSE` | no | License text. |
| `icon.png` | no | 256x256 PNG shown in the catalog and admin UI. |

Sideload an archive (enabled by default through `plugins.allow_sideload`):

```console
hearthsound plugins install dist/com.example.my-plugin-1.0.0.hsplugin
```

Install from an index instead, by id:

```console
hearthsound plugins install com.example.my-plugin --source index
```

`hearthsound plugins available` lists what the reachable indexes offer, and `hearthsound plugins list` lists what is installed.

## Publishing to the official index

The official index is built by CI in the [hearthsound/plugins](https://github.com/hearthsound/plugins) repository from one entry file per plugin, and served at `https://plugins.hearthsound.app/v1/index.json`. To publish a plugin:

1. **Release the archive.** Publish a GitHub release in the plugin repository whose tag matches your version (for example `v1.0.0`) and whose assets include `<id>-<version>.hsplugin`. Draft and pre-release releases are skipped.
2. **Add the index entry.** Add `plugins/<id>.toml` to `hearthsound/plugins` (through a pull request):

   ```toml
   id = "com.example.my-plugin"
   repo = "you/plugin-my-plugin"
   tag_pattern = "v{version}"
   ```

3. **CI does the rest.** The builder resolves the release matching the tag pattern, downloads the archive, computes its SHA-256 and size, reads its manifest for `provides`, `api`, permissions and `minServerVersion`, and writes the version entry into `index.json`. A release whose manifest API the index does not support is skipped, and a plugin with no compatible release fails the build. A server skips every version whose `minServerVersion` is newer than itself, so it keeps installing and updating to the newest version it can host, and it ignores index fields it does not know. The generated index is signed with minisign, producing `index.json.minisig` next to it; the public key is committed as `public.minisign` and compiled into the server, so installs from the default index are verified before anything is accepted.

The index is never hand-edited; adding a plugin is adding a file.

### Third-party indexes and sideloading

The same index format serves third-party repositories. An administrator registers one with `hearthsound plugins repositories add <index-url>`, optionally with `--public-key <minisign-public-key>`; a repository without a configured key is read unsigned and its plugins are reported as unverified. An administrator can also install straight from an index document with `hearthsound plugins install <id> --source url --url <index-url>`, or sideload a `.hsplugin` file directly. Sideloaded plugins follow the same validation and permission gates as index installs.