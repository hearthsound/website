---
title: Play while downloading
description: Start playing a song from a growing download, then switch to the stored or lossless file when it is ready.
---

A song whose download comes from an instance that can stream while writing (an instance whose capabilities report `progressive: true`, such as yt-dlp) starts playing before its file stops growing. This needs no setting. The server serves the growing file to a held `/rest/stream` request, and the first-party web client plays it through Media Source Extensions: playback starts once enough bytes are on disk, the seek bar shows the audio received so far, and a seek beyond it waits until the stored file is ready. When the download completes the player moves to the stored file without reloading the song. Browsers without Media Source Extensions playback of MP3 fall back to a plain audio stream, which plays from the start without seeking beyond the received part. The current row in the queue shows the download percentage until the stored file is ready.

When the quality-chain instance cannot stream while writing, fast-start can download a separate copy through a progressive instance. Fast-start is off by default; with it on, a play request starts two downloads together: a fast-start on the progressive instance and the normal quality chain. The player starts from the fast-start file as soon as it is playable and switches to the lossless file when it arrives. When the quality-chain download is itself progressive and already playable, fast-start stands down and does not download a second copy.

## Settings

Fast-start is off by default. Configure it from **Admin > Settings** or the CLI (`hearthsound settings set <key> <value>`):

| Setting | Default | Meaning |
|---|---|---|
| `acquisition.fast_start.enabled` | `false` | Start a progressive fast-start download for a `play` request. |
| `acquisition.fast_start.instance` | `app.hearthsound.ytdlp` | Slug or plugin id of the progressive instance the fast start downloads through. |
| `acquisition.fast_start.when` | `if_eta_exceeds` | `always` starts a fast-start download for every play; `if_eta_exceeds` starts one only when the lossless download is expected to take longer than `acquisition.fast_start.eta_threshold_secs`. |
| `acquisition.fast_start.eta_threshold_secs` | `20` | Expected lossless wait, in seconds, above which `if_eta_exceeds` starts a fast start. |
| `acquisition.fast_start.prewarm` | `true` | Find the fast-start source of a song before play is pressed (see below). Only takes effect while fast start is on. |
| `acquisition.fast_start.prewarm_lists` | `false` | Also prepare the first songs of every list a listener opens, not only the song they point at. Each listener can change it under **Account > Playback**; this value is the default for listeners who did not. |

The fast-start instance must be able to download progressively, such as the yt-dlp acquisition plugin. Other acquisition backends, including slskd, cannot serve a partial file and are skipped for fast start.

## Prewarming

Most of a fast start's wait is the search for the right video. With prewarming on, the web client tells the server about a song that is not stored yet as soon as the pointer or keyboard focus reaches its row. The server searches for it in the background and keeps what it found for an hour, so pressing play on it goes straight to the download and starts in about a second. Nothing is downloaded until a song is played.

A listener who wants whole pages prepared turns on **Prepare every song in a list** under **Account > Playback**. The web client then also names the first five songs of a search result, an album or artist page, and the upcoming queue. It is off by default because every prepared song spends one of the source's searches.

Every search counts against the instance's **Searches per hour** limit, found with **Searches at once** under the provider instance's **Advanced** fields (for example 120 searches an hour for yt-dlp). The song the pointer is on is prepared before any song from a list. Once the hour's searches are used up, preparation is skipped until the limit allows more; a song that is played never waits for the limit, and background downloads wait for it as before. Prewarm searches also always leave one of the instance's **Searches at once** free for a song that is played. Other Subsonic clients can ask for the same with the `hsPrewarm` vendor endpoint.

A failed look-ahead or prewarm search does not hold a play: with fast start on, a play ignores the cooldown left by an attempt that was not itself a play and starts the fast-start download at once. A play that fails still sets the six-hour cooldown, and every later play waits for it. The web client also retries temporary acquisition and stream failures on its own; see [Radio and autoplay](/docs/radio/#playback-recovery).

## What happens during playback

- **First playable file.** The player receives the progressive stream as soon as the fast-start file has enough bytes to be playable. In the web client the player starts the progressive stream immediately; in third-party Subsonic clients the server holds the pending `/rest/stream` request until then.
- **Lossless handoff.** When the lossless file is imported, the server compares it with the fast-start file and measures their alignment. If the two files match confidently, the playback switches to the lossless file at the aligned position with a short crossfade. The web client crossfades its two audio streams itself when it receives `track.upgraded`; for other Subsonic clients the server performs the switch inside the held stream. The same event is published when an automatic quality upgrade replaces a song's file (see [Quality upgrades](/docs/upgrades/)).
- **Giving up cleanly.** If the lossless download is not expected to finish before the fast-start file ends, or its candidates fail, the fast-start file is kept and imported instead. The download slot is released for the next queued song.
- **Uncertain alignment.** If the two files cannot be aligned confidently, no handoff is attempted and the progressive stream plays to its end.

## When a song cannot be played

If no source has the song, the message says where the server searched and how close the nearest result came, for example that a search found five videos but none of them had the song's length. When a source found copies that could not be used, it names the reason for each kind of copy, such as the quality profile's minimum together with the copy's format and bitrate, and how many copies were skipped because they had already failed to download. When every copy fails, it says how many did not match the song and how many failed to download. The same explanation appears for an administrator in the acquisition's details.

Each source's search runs for at most `acquisition.search_timeout_secs` (60 seconds by default) before the server uses the results found so far, so a source that tries several spellings of a title, such as slskd searching a remastered title without its edition tag, gets to finish them.

## Subsonic clients

A `/rest/stream` request for a song that is still being acquired waits for a playable file. When the acquisition's own download is progressive, or fast-start is enabled, the stream starts from that growing file. A fast-start stream then switches to the lossless file server-side at the aligned position; the acquisition's own progressive stream simply ends when the download completes. A client that wants to perform the switch itself can add `hearthsound=1&hsHandoff=client` to the stream request: the server then serves the progressive stream and keeps it playing while the client requests the lossless stream at the offset it chooses. The first-party web client uses this mode.

The availability and acquisition entries of the vendor extension carry `progressive: true` while the acquisition's own download is playable and growing, and `fastStart: true` while a fast-start file is playable. The `acquisition.updated` event carries the same flags.

## Plugins

An acquisition plugin takes part in fast start when it reports `progressive: true` from `get-capabilities` and reports `progress.progressive-file` on a running download. The file is a staging-relative path to a file the plugin is still writing that is already playable from its start and only grows. See [Developing plugins](/docs/plugins/develop/).
