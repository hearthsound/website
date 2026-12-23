---
title: Fast-start playback
description: Start playing a song from a progressive download, then switch to the lossless file when it is ready.
---

When fast-start is on, a play request starts two downloads together: a fast-start on a progressive acquisition instance and the normal quality chain. The player can start from the fast-start file as soon as it is playable, without waiting for the lossless download, and the playback switches to the lossless file when it arrives.

## Settings

Fast-start is off by default. Configure it from **Admin > Settings** or the CLI (`hearthsound settings set <key> <value>`):

| Setting | Default | Meaning |
|---|---|---|
| `acquisition.fast_start.enabled` | `false` | Start a progressive fast-start download for a `play` request. |
| `acquisition.fast_start.instance` | `app.hearthsound.ytdlp` | Slug or plugin id of the progressive instance the fast start downloads through. |
| `acquisition.fast_start.when` | `if_eta_exceeds` | `always` starts a fast-start download for every play; `if_eta_exceeds` starts one only when the lossless download is expected to take longer than `acquisition.fast_start.eta_threshold_secs`. |
| `acquisition.fast_start.eta_threshold_secs` | `20` | Expected lossless wait, in seconds, above which `if_eta_exceeds` starts a fast start. |
| `acquisition.fast_start.prewarm` | `true` | Find the fast-start source of the songs a listener sees before play is pressed (see below). Only takes effect while fast start is on. |

The fast-start instance must be able to download progressively, such as the yt-dlp acquisition plugin. Other acquisition backends, including slskd, cannot serve a partial file and are skipped for fast start.

## Prewarming

Most of a fast start's wait is the search for the right video. With prewarming on, the web client tells the server which songs that are not stored yet are on screen: the first five of a search result, an album or artist page, or the upcoming queue, and any song row the pointer or keyboard focus reaches. The server searches for those songs in the background and keeps what it found for an hour, so pressing play on one of them goes straight to the download and starts in about a second. Nothing is downloaded until a song is played.

Prewarm searches use the fast-start instance's concurrent searches but always leave one free for a song that is played, so the instance's **Concurrent searches** limit decides how many songs are prepared at once. With the default of two, songs are prepared one at a time; raising the limit (for example to six) prepares a whole page at once. Other Subsonic clients can ask for the same with the `hsPrewarm` vendor endpoint.

## What happens during playback

- **First playable file.** The player receives the progressive stream as soon as the fast-start file has enough bytes to be playable. In the web client the player starts the progressive stream immediately; in third-party Subsonic clients the server holds the pending `/rest/stream` request until then.
- **Lossless handoff.** When the lossless file is imported, the server compares it with the fast-start file and measures their alignment. If the two files match confidently, the playback switches to the lossless file at the aligned position with a short crossfade. The web client crossfades its two audio streams itself when it receives `track.upgraded`; for other Subsonic clients the server performs the switch inside the held stream.
- **Giving up cleanly.** If the lossless download is not expected to finish before the fast-start file ends, or its candidates fail, the fast-start file is kept and imported instead. The download slot is released for the next queued song.
- **Uncertain alignment.** If the two files cannot be aligned confidently, no handoff is attempted and the progressive stream plays to its end.

## When a song cannot be played

If no source has the song, the message says where the server searched and how close the nearest result came, for example that a search found five videos but none of them had the song's length. The same explanation appears for an administrator in the acquisition's details.

## Subsonic clients

A `/rest/stream` request for a song that is still being acquired with fast-start enabled waits for the fast-start file and follows it, then switches to the lossless file server-side at the aligned position. A client that wants to perform the switch itself can add `hearthsound=1&hsHandoff=client` to the stream request: the server then serves the progressive stream and keeps it playing while the client requests the lossless stream at the offset it chooses. The first-party web client uses this mode.

The availability and acquisition entries of the vendor extension carry `fastStart: true` while a progressive file is playable, and the `acquisition.updated` event carries the same flag.

## Plugins

An acquisition plugin takes part in fast start when it reports `progressive: true` from `get-capabilities` and reports `progress.progressive-file` on a running download. The file is a staging-relative path to a file the plugin is still writing that is already playable from its start and only grows. See [Developing plugins](/docs/plugins/develop/).
