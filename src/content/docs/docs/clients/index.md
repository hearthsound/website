---
title: Subsonic clients
description: Subsonic and OpenSubsonic clients known to work with Hearthsound, with the authentication each one needs.
---

Hearthsound speaks the Subsonic API (OpenSubsonic base plus the `hearthsound` vendor extension) at `/rest`, so any Subsonic-compatible client can browse, search, rate, playlist, and stream your library. See the [Subsonic API](/docs/api/subsonic/) page for the protocol details, and [App passwords and API keys](/docs/clients/app-passwords/) for how to create the credential each client needs.

Hearthsound also embeds its own [web client](/docs/install/first-run/), which adds the on-demand features (availability, acquisition progress) that a plain Subsonic client cannot show.

## Known to work

| Client | Platform | Authentication | OpenSubsonic | Notes |
|---|---|---|---|---|
| Symfonium | Android | API key | yes | Waits about 10 s for a transcoded stream, then falls back to the original. |
| SubSonify | iOS, CarPlay, watchOS | API key | yes | |
| Amperfy | iOS, macOS | app password (token auth) | yes | Does not accept API keys; create an app password for it. |
| Rufin | Linux desktop | API key | yes | Tested against a real library. A transcoded stream cannot be seeked in Rufin, because it seeks by HTTP range only. |
| Feishin | desktop, web | app password or API key | yes | Syncs the play queue manually. Loads its interface from `file://` and sends `Origin: null`, so a Feishin install that talks to a remote server needs `server.cors_origins` set (see [Configuration](/docs/configuration/)). |
| Supersonic | desktop | API key or app password | yes | |
| Tempus | Android | untested | yes | |
| Navic | - | untested | yes | |
| Substreamer | - | untested | yes | |
| Arpeggi | - | untested | yes | |
| Aonsoku | - | untested | yes | |
| play:Sub | - | untested | no (plain Subsonic) | |
| DSub2000 | - | untested | no (plain Subsonic) | |
| Castafiore | - | untested | no (plain Subsonic) | |

The matrix reflects client behavior observed during development; clients marked "untested" speak the same protocol and are expected to work, but no run against Hearthsound has been recorded for them.

## Behavior worth knowing

- **Authentication.** Third-party clients authenticate with an API key (`apiKey=`) or an app password (`u` + `p`, or token auth `u` + `t` + `s`). The account password itself is refused on `/rest` by default.
- **Streaming.** Binary endpoints (`stream`, `download`, `getCoverArt`) answer real HTTP status codes instead of error envelopes, and support HTTP range requests, so seeking works in clients that seek by byte range.
- **Play queues.** Clients do not save the play queue continuously; most save it on pause or exit, and Feishin syncs it manually.
- **Pending songs.** When you play a song the server does not have, `/rest/stream` holds the request until the file arrives (or answers 503 with `Retry-After`, depending on `stream.pending.mode`). Clients that give up before the audio arrives do not record a play. When the acquisition's own download is progressive or [fast-start playback](/docs/playback/) is enabled, a held stream starts as soon as the growing file is playable; a fast-start stream then switches to the lossless file when it is ready.
