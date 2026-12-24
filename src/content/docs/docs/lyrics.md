---
title: Lyrics
description: Synced and plain lyrics in Now Playing, where they come from, and the settings that control lyrics lookups.
---

The web client's now-playing view shows a song's lyrics when the server has them. Synced lyrics follow playback and mark the line that is playing; plain lyrics are shown by verse without a highlight. Synced lyrics glide to each new line; scroll or drag them to read ahead, and they return to the playing line when the next line starts. The source is named under the lyrics, and the **Lyrics | Queue** switch appears so the right column can be returned to the queue. A song without lyrics shows the queue with no switch.

## Where lyrics come from

The server tries three sources, in this order:

1. **A sidecar `.lrc` file** beside the audio file with the same name, for example `01 - Zero.lrc` for `01 - Zero.flac`. Either `.lrc` or `.LRC` is read; files larger than 1 MiB are ignored.
2. **Lyrics embedded in the audio file's tags**: `SYLT` and `USLT` frames in ID3v2 files (MP3, AAC, AIFF, WAV), or the lyrics tag in a Vorbis comment, MP4 or APE tag (`LYRICS`, `UNSYNCEDLYRICS`, `©lyr`).
3. **A lyrics plugin**, such as [LRCLIB](/docs/plugins/), from the instances assigned to the `lyrics` layer, in layer order.

Synced lyrics win over plain lyrics: the first source in that order with synced main lyrics is used; when none has synced lyrics, the first source with any lyrics is used. A provider that reports the track as instrumental counts as having no lyrics.

The server caches each source's answer per track. A sidecar is read again when the file changes, and embedded lyrics are read again when the audio file changes. A plugin's answer is reused while the same instance is assigned to the layer; when no instance knew a track, the server asks again only after the retry window below. LRCLIB lookups that fail are retried on the next request.

## The LRCLIB plugin

[LRCLIB](https://lrclib.net) is the first-party lyrics plugin (`app.hearthsound.lrclib`). It needs no account. The first-run wizard preselects it, and existing servers can install it from the official index and assign its instance to the `lyrics` layer under **Admin > Plugins** and **Admin > Layers**. Its `baseUrl` instance setting defaults to `https://lrclib.net` and exists for a mirror.

## Settings

Both settings are under **Admin > Settings** and the [runtime settings reference](/docs/configuration/settings/#lyrics):

| Setting | Default | Meaning |
|---|---|---|
| `lyrics.timeout_ms` | `5000` | Deadline for one lyrics-layer lookup, in milliseconds. |
| `lyrics.retry_after_hours` | `168` | Hours before a track no lyrics instance knew is asked about again. |

## Subsonic clients

OpenSubsonic clients read lyrics through `getLyricsBySongId` (the `songLyrics` extension, versions 1 and 2); older clients can use `getLyrics`. With `hearthsound=1`, each structured lyrics entry also names the source it came from. See [Subsonic API](/docs/api/subsonic/#lyrics).
