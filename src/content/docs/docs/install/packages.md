---
title: Linux packages
description: Install Hearthsound as a .deb or .rpm package with its systemd unit.
---

Every release attaches a `.deb` and an `.rpm` to its GitHub releases page, for `amd64`/`x86_64` and `arm64`/`aarch64`. The package installs the `hearthsound` binary, a systemd unit, a `hearthsound` system user, its data directory, and a default configuration. Both packages depend on ffmpeg and on the system's CA certificates (`ca-certificates`), which the server needs to reach plugin repositories.

The asset names are `hearthsound_<version>-1_<arch>.deb` (for example `hearthsound_0.3.2-1_amd64.deb`) and `hearthsound-<version>-1.<arch>.rpm` (for example `hearthsound-0.3.2-1.x86_64.rpm`).

## Install

Debian and Ubuntu:

```sh
sudo apt install ./hearthsound_0.3.2-1_amd64.deb
```

Fedora and RHEL:

```sh
sudo dnf install ./hearthsound-0.3.2-1.x86_64.rpm
```

The rpm requires `/usr/bin/ffmpeg` and `/usr/bin/ffprobe`, which resolve against either Fedora's `ffmpeg-free` or RPM Fusion's `ffmpeg`.

Installation creates the `hearthsound` system user through sysusers and its data directory `/var/lib/hearthsound` through tmpfiles.d, but it does not enable or start the service. Enable it:

```sh
sudo systemctl enable --now hearthsound
```

Then follow the [first-run](/docs/install/first-run/) steps.

## Installed paths

| Path | Contents |
|---|---|
| `/usr/bin/hearthsound` | the server binary |
| `/usr/lib/systemd/system/hearthsound.service` | the systemd unit |
| `/etc/hearthsound/hearthsound.toml` | the configuration file (mode `0640`, group `hearthsound`) |
| `/usr/lib/sysusers.d/hearthsound.conf` | the system-user declaration |
| `/usr/lib/tmpfiles.d/hearthsound.conf` | creates `/var/lib/hearthsound` at install time |
| `/var/lib/hearthsound` | the data directory (database, plugins, secret key, artwork, backups) and the managed storage tree, owned by `hearthsound:hearthsound` |

The packaged configuration binds `0.0.0.0:4327`, keeps data and managed storage under `/var/lib/hearthsound`, and logs at `info`. Edit `/etc/hearthsound/hearthsound.toml` and restart the service to change it; the unit starts the server with `--config /etc/hearthsound/hearthsound.toml`. See [Configuration](/docs/configuration/) for the full list of settings.

The unit runs the server as the `hearthsound` user with `ProtectSystem=strict` and `NoNewPrivileges=true`, so the process writes only to `/var/lib/hearthsound` and `/etc/hearthsound` plus whatever `ReadWritePaths=` lists.

## Owned save folders and ReadWritePaths

A scanned library folder is read-only for the server, with one exception: a folder an account owns and chose as its save location. Mount such a folder read-write for the service and list it in `ReadWritePaths=`, because `ProtectSystem=strict` makes everything else read-only. Create a drop-in:

```sh
sudo systemctl edit hearthsound
```

and add (replace the paths with yours; `ReadWritePaths=` replaces the whole list, so keep the defaults):

```ini
[Service]
ReadWritePaths=/var/lib/hearthsound /etc/hearthsound /srv/music
```

Then restart:

```sh
sudo systemctl restart hearthsound
```

## Upgrading

Install the new package and restart the service; the server applies its own database migrations at startup. Databases created by v0.1.6 or earlier cannot be upgraded in place: the server refuses them at startup and asks for a fresh data directory (move the old one aside). From v0.1.7 on, every release upgrades the previous one in place.