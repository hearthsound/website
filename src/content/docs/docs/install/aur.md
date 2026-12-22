---
title: AUR
description: Install Hearthsound on Arch Linux from the AUR, from source or prebuilt.
---

Two packages are published to the Arch User Repository:

| Package | What it does |
|---|---|
| `hearthsound-bin` | installs the prebuilt static binary from the GitHub release; no compiler needed |
| `hearthsound` | builds the server from source with cargo |

Both packages depend on ffmpeg and `ca-certificates`, install the systemd unit and the default configuration at `/etc/hearthsound/hearthsound.toml`, and create the `hearthsound` system user and its data directory `/var/lib/hearthsound` through pacman's sysusers and tmpfiles hooks. Data and managed storage live under `/var/lib/hearthsound`.

## Install

With an AUR helper:

```sh
yay -S hearthsound-bin
```

or, to build from source:

```sh
yay -S hearthsound
```

Without a helper:

```sh
git clone https://aur.archlinux.org/hearthsound-bin.git
cd hearthsound-bin
makepkg -si
```

Building from source downloads the pinned web client and the bundled first-party plugins, so it needs network access and a working Rust toolchain.

## Start

The packages do not enable the service on install:

```sh
sudo systemctl enable --now hearthsound
```

Then follow the [first-run](/docs/install/first-run/) steps.

## Upgrading

Upgrade the package with your usual tool (`yay -Syu`, `pamac`, or `makepkg -si` on a fresh clone). pacman keeps a copy of a modified `/etc/hearthsound/hearthsound.toml` as `.pacsave` when a package upgrade changes the file, so your edits survive upgrades. The server applies its own database migrations at startup; databases created by v0.1.6 or earlier cannot be upgraded in place and are refused at startup (move the old data directory aside).