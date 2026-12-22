---
title: Static binaries
description: Run Hearthsound from a statically linked musl tarball on any Linux.
---

Every release attaches two statically linked tarballs to its GitHub releases page:

| File | Architecture |
|---|---|
| `hearthsound-x86_64-unknown-linux-musl.tar.xz` | x86_64 |
| `hearthsound-aarch64-unknown-linux-musl.tar.xz` | aarch64 |

The binaries are statically linked, so they run on any Linux distribution without shared-library dependencies. The release binaries embed the web client and the mandatory first-party plugins.

## ffmpeg and CA certificates

Install ffmpeg on the system; it carries ffprobe, and the server uses both for probing, tagging, and transcoding.

The server also needs the system's CA certificates (the `ca-certificates` package on most distributions) to reach plugin repositories over HTTPS. Without them it refuses to start with "No CA certificates were loaded from the system". Most installs have them already; minimal container images often do not.

## Run

```sh
tar -xf hearthsound-x86_64-unknown-linux-musl.tar.xz
cd hearthsound-x86_64-unknown-linux-musl
./hearthsound serve
```

The server listens on `0.0.0.0:4327` by default and logs the [setup link](/docs/install/first-run/) on first start.

## Where data goes

Run without a config file, the data directory defaults to `$XDG_DATA_HOME/hearthsound`, which is `~/.local/share/hearthsound` when `XDG_DATA_HOME` is unset. Managed storage defaults to `<data>/storage`, so a user-run install keeps everything under one tree.

To choose your own locations, write a config file and pass it:

```sh
./hearthsound serve --config hearthsound.toml
```

See [Configuration](/docs/configuration/) for the available keys.

## Running as a service

For a long-running install, run the binary under systemd as a dedicated `hearthsound` user. The core repository's `packaging/` directory carries a ready-made unit (`hearthsound.service`), sysusers declaration, and default config; the [Linux packages](/docs/install/packages/) page documents the same layout.

## Upgrading

Stop the server, replace the binary, and start it again; the server applies its own database migrations at startup. Databases created by v0.1.6 or earlier cannot be upgraded in place: the server refuses them at startup and asks for a fresh data directory (move the old one aside). From v0.1.7 on, every release upgrades the previous one in place.