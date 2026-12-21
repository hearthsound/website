---
title: Install
description: Install Hearthsound with Docker, Docker Compose, a Linux package, AUR, a static binary, or Helm.
---

# Install

Hearthsound is a single self-contained binary: the SQLite database, the plugin host, the HTTP server, and the web client are all inside it. There is no external database, no message broker, and no sidecar process. Every channel below runs the same server; pick the one that fits your setup.

| Channel | Best for |
|---|---|
| [Docker](/docs/install/docker/) | the quickest way to try Hearthsound; images for linux/amd64 and linux/arm64 |
| [Docker Compose](/docs/install/compose/) | a full stack with the slskd acquisition backend |
| [Linux packages](/docs/install/packages/) | Debian and Ubuntu (`.deb`) or Fedora and RHEL (`.rpm`), with a systemd unit |
| [AUR](/docs/install/aur/) | Arch Linux and Arch-based distributions |
| [Static binaries](/docs/install/binary/) | any Linux on x86_64 or aarch64, without a package manager |
| [Helm](/docs/install/helm/) | Kubernetes |

## Requirements

- **ffmpeg.** The server shells out to ffmpeg and ffprobe for probing, tagging, and transcoding. The container images carry ffmpeg, the Linux packages depend on it, and the AUR packages depend on it; for a static-binary install, install ffmpeg yourself.
- **Nothing else.** Hearthsound embeds its database, its web client, and its mandatory plugins.

The server listens on TCP port **4327** by default.

## After the first start

Every channel starts with an empty database. On the first start the server logs a setup link; open it in a browser to create the first administrator account and your first library folder. See [First run](/docs/install/first-run/) for the full walkthrough.