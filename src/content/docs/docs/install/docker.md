---
title: Docker
description: Run Hearthsound as a container from GitHub Container Registry or Docker Hub.
---

# Docker

The container image carries the Hearthsound binary with its embedded web client and mandatory plugins, plus ffmpeg, and runs as a non-root user (uid/gid 1000). Images are published for linux/amd64 and linux/arm64 to two registries, with the same tags:

- `ghcr.io/hearthsound/hearthsound`
- `docker.io/hearthsound/hearthsound`

## Tags

Every release is tagged three ways:

| Tag | Example | Tracks |
|---|---|---|
| `X.Y.Z` | `0.1.7` | one release; the safest choice for a long-running server |
| `X.Y` | `0.1` | the newest patch release of that minor line |
| `latest` | `latest` | the newest release |

The `-ytdlp` variant carries the same three tags with the suffix, for example `0.1.7-ytdlp`, `0.1-ytdlp`, and `latest-ytdlp`. See [The -ytdlp variant](#the-ytdlp-variant) below.

## Quickstart

```sh
docker run -p 4327:4327 \
  -v hearthsound-data:/data \
  -v hearthsound-storage:/storage \
  ghcr.io/hearthsound/hearthsound:0.1.7
```

On the first start the server logs a setup link (`docker logs <container>`); open it to create the first administrator account. See [First run](/docs/install/first-run/).

## Volumes

| Mount | Holds |
|---|---|
| `/data` | the SQLite database, installed plugins, the secret key, the artwork cache, backups |
| `/storage` | the managed library, cache, and staging trees (acquired and cached audio) |

The image bakes `HEARTHSOUND__PATHS__DATA=/data` and `HEARTHSOUND__PATHS__STORAGE=/storage` into its environment, so a bare `docker run` with those two volumes mounted persists everything. The database defaults to `/data/hearthsound.db` under the data path.

Because the environment outranks the config file, move the paths with `-e HEARTHSOUND__PATHS__DATA=...` (and the same for storage), not with `[paths]` in a mounted config file, which the baked values override.

Named volumes, as in the quickstart, are the simplest. Bind mounts work too:

```sh
docker run -p 4327:4327 \
  -v /srv/hearthsound/data:/data \
  -v /srv/hearthsound/storage:/storage \
  ghcr.io/hearthsound/hearthsound:0.1.7
```

The server runs as uid/gid 1000, so make any bind-mounted directories writable by that uid (`chown -R 1000:1000 ...`).

Scanned library folders are mounted read-only (for example `-v /srv/music:/music:ro`) and added as library folders after setup. The one exception is a folder an account owns and uses as its save location, which must be mounted read-write.

## Secret key

On first start the server generates a 32-byte secret key at `/data/secret.key` (mode `0600`) and encrypts stored secrets with it: app passwords and plugin secrets. The key is the single most important file in `/data`; losing it makes encrypted secrets unrecoverable, so back it up first.

If you would rather manage the key yourself, pass it as base64 of 32 random bytes with `HEARTHSOUND_SECRET_KEY`; when both are present, the environment variable wins. A default install logs one warning at startup because the key file sits inside the data directory; that is expected, and setting the environment variable (or pointing `secrets.key_file` outside `/data`) separates the key from the database copy.

## The -ytdlp variant

The plain image does not carry yt-dlp. The `-ytdlp` variant, for example `ghcr.io/hearthsound/hearthsound:0.1.7-ytdlp`, adds python3, a yt-dlp 2026.10.21 virtual environment, and Deno 2.9.8, the JavaScript runtime that some site extractors need. Use it when an acquisition plugin fetches tracks with yt-dlp.

After starting the variant, tell the server where the tool is. Docker's `ENV` instruction silently drops variable names that contain a hyphen, so the image cannot bake `HEARTHSOUND__TOOLS__YT-DLP__PATH`; yt-dlp is installed at `/opt/yt-dlp/bin/yt-dlp` with a `/usr/local/bin/yt-dlp` symlink. Set `tools.yt-dlp.path` to either path in the admin settings, or pass it at run time:

```sh
docker run -p 4327:4327 \
  -e HEARTHSOUND__TOOLS__YT-DLP__PATH=/opt/yt-dlp/bin/yt-dlp \
  -v hearthsound-data:/data \
  -v hearthsound-storage:/storage \
  ghcr.io/hearthsound/hearthsound:0.1.7-ytdlp
```

The runtime environment accepts the hyphenated name; only the baked `ENV` drops it. While `tools.yt-dlp.path` is empty, every yt-dlp spawn answers `not-configured`.

## Health

The image declares a health check against `http://127.0.0.1:4327/healthz`, so `docker ps` shows the container as healthy a short time after startup.

## Upgrading

Pull the new image tag and recreate the container; the server applies its own database migrations at startup. Databases created by v0.1.6 or earlier cannot be upgraded in place: the server refuses them at startup and asks for a fresh data directory (move the old one aside). From v0.1.7 on, every release upgrades the previous one in place.