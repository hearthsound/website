---
title: Configuration
description: "Bootstrap configuration for Hearthsound: the config file and environment variables, key precedence, the secret key, and pinning runtime settings."
---

# Configuration

Hearthsound has two configuration layers:

- **Bootstrap keys** describe where things live and how the process starts. They are read from the `hearthsound.toml` config file and from the environment before the database is open.
- **Runtime settings** cover every behavior with a reasonable alternative. They live in the database, are edited through the admin UI and the API, and a subset of them can be pinned read-only from the config file. See the full [Runtime settings](/docs/configuration/settings/) reference for every key, its default, and its meaning.

The config file path depends on how you installed Hearthsound: packages and the systemd unit use `/etc/hearthsound/hearthsound.toml`; a user-run binary with no config uses built-in defaults. Name a file with `serve --config <path>`; that flag is the only way to point the server at a config file, and every bootstrap key can also be set as an environment variable instead.

## Precedence

Every setting resolves through a fixed precedence, highest first:

1. **Environment** - `HEARTHSOUND__SECTION__KEY` variables
2. **Config file** - the `[settings]` table of `hearthsound.toml`
3. **Database** - values edited through the API or the admin UI
4. **Built-in default**

So a setting pinned in the file overrides an API edit, and an environment variable overrides both. A value from the environment cannot be changed through the API or the CLI; remove the variable and restart. `GET /api/v1/admin/settings` lists every setting with its value, default, and source, which is how you confirm which layer won.

## Bootstrap keys

Bootstrap keys are provided as `section.key` in the config file and as environment variables in the form `HEARTHSOUND__SECTION__KEY` (double underscore between levels, uppercase):

| File key | Env var | Default | Meaning |
|---|---|---|---|
| `server.bind` | `HEARTHSOUND__SERVER__BIND` | `0.0.0.0` | Address the HTTP server listens on. A host name is bound at every address it resolves to; an address that cannot be bound is logged and skipped. |
| `server.port` | `HEARTHSOUND__SERVER__PORT` | `4327` | TCP port. |
| `server.base_url` | `HEARTHSOUND__SERVER__BASE_URL` | empty (derived from the request) | Public base URL used to build absolute links. |
| `server.trusted_proxies` | `HEARTHSOUND__SERVER__TRUSTED_PROXIES` | `[]` | Proxy IPs/CIDRs whose `X-Forwarded-*` headers are trusted. |
| `server.cors_origins` | `HEARTHSOUND__SERVER__CORS_ORIGINS` | `[]` | Allowed CORS origins as `scheme://host[:port]` or `null`; `["*"]` allows any origin. Empty means CORS is denied. |
| `paths.data` | `HEARTHSOUND__PATHS__DATA` | platform data dir (package `/var/lib/hearthsound`, user `~/.local/share/hearthsound`) | Data directory: database, plugin installs, secret key, artwork cache, backups. |
| `paths.storage` | `HEARTHSOUND__PATHS__STORAGE` | `<data>/storage` | Managed storage tree: library, cache, staging. |
| `database.path` | `HEARTHSOUND__DATABASE__PATH` | `<data>/hearthsound.db` | SQLite database file. |
| `log.level` | `HEARTHSOUND__LOG__LEVEL` | `info` | Verbosity of Hearthsound's own log records. |
| `log.dependencies` | `HEARTHSOUND__LOG__DEPENDENCIES` | `error` | Verbosity of every other crate's records. |
| `log.format` | `HEARTHSOUND__LOG__FORMAT` | `text` | `text` or `json`. |
| `secrets.key_file` | `HEARTHSOUND__SECRETS__KEY_FILE` | `<data>/secret.key` | Secret encryption key file. |
| `web.root` | `HEARTHSOUND__WEB__ROOT` | empty | Serve the web client from this directory instead of the embedded copy. |

Data paths may reference `<data>` to mean the resolved data directory.

## The secret key

The secret key encrypts stored secrets - app passwords and plugin config secrets - with AES-256-GCM. At first start the server generates 32 random bytes and writes them to `<data>/secret.key` with file mode `0600`.

As an alternative to the file, supply the same 32-byte key, base64-encoded, in the `HEARTHSOUND_SECRET_KEY` environment variable; when both are present the environment variable wins. For real separation between your data and your key, set `HEARTHSOUND_SECRET_KEY` from a secrets manager, or point `secrets.key_file` at a path outside the data directory.

**Losing the key makes every encrypted secret unrecoverable.** It is the single piece of the data directory to back up first. Because every Docker install stores its database in `/data`, the server logs one warning at startup when the key file sits inside the data directory and no environment key is set; it does not refuse to start.

## Pinning runtime settings

Any runtime setting can be pinned read-only by placing it in the `[settings]` table of the config file. Pinned keys cannot be changed through the API or the admin UI: a change that touches a file-pinned key is refused with HTTP 409 (Conflict), and the refusal names the cause. The same happens for a key overridden by a `HEARTHSOUND__...` environment variable; its value can only change in the environment, followed by a restart.

Pinning is how you enforce policy on a shared instance:

```toml
# hearthsound.toml
[settings]
"stream.pending.mode" = "fail"
"plugins.auto_update" = false
"storage.cache.max_bytes" = 21474836480
```

An environment value is parsed as the setting's declared type, not as text: `HEARTHSOUND__STREAM__PENDING__MAX_WAIT_SECS=180` is the integer `180`, while `HEARTHSOUND__LIBRARY__COVER_FILENAME=true` is the string `true`. A value that does not fit the type fails startup with the setting's own wording, so a typo is refused where a silent default would hide it.
