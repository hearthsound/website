---
title: Subsonic API
description: Hearthsound's Subsonic and OpenSubsonic support at /rest, the advertised extensions, and the hearthsound=1 vendor extension.
---

Hearthsound implements the Subsonic REST API at `/rest`, based on protocol version **1.16.1** and marked as OpenSubsonic: every envelope carries `"type": "hearthsound"`, `"openSubsonic": true`, and the server version. Both JSON and XML are supported; the format defaults to XML, and a client selects JSON with `f=json` (or `f=jsonp`).

## Authentication

`/rest` accepts:

- **API keys** as the `apiKey=` query parameter (the OpenSubsonic `apiKeyAuthentication` extension);
- **app passwords** with legacy plaintext auth (`u` + `p`, optionally `p=enc:<hex>`) or token auth (`u` + `t` + `s`, where `t = md5(password + salt)` and the salt is at least 6 characters);
- **web session cookies**, only when the request carries none of `u`, `p`, `t`, `s`, or `apiKey`.

The account password is refused unless the setting `subsonic.allow_account_password` is enabled; a refused request answers Subsonic error 40 with a `helpUrl` to the [app passwords documentation](/docs/clients/app-passwords/). Sending two auth mechanisms at once answers error 42 or 43, and an unknown API key answers error 44. See [App passwords and API keys](/docs/clients/app-passwords/) for creating credentials.

## Advertised extensions

`getOpenSubsonicExtensions` is public (no authentication) and returns exactly these:

| Extension | Versions |
|---|---|
| `apiKeyAuthentication` | 1 |
| `formPost` | 1 |
| `hearthsound` | 1 |
| `indexBasedQueue` | 1 |
| `playbackReport` | 1 |
| `songLyrics` | 1, 2 |
| `topSongsByArtistId` | 1 |
| `transcodeOffset` | 1 |
| `transcoding` | 1 |

`sonicSimilarity`, `getPodcastEpisode`, and `template` are never advertised. The podcast, internet radio, share, video, and chat endpoint families are not implemented: they answer Subsonic error 70 (not found) rather than a stub.

## Scopes and music folders

`getMusicFolders` returns two virtual folders:

| id | Name | Meaning |
|---|---|---|
| `1` | My Library | The requesting user's personal library: tracks, albums, and artists they saved or liked. |
| `2` | Server | Everything stored on the server. |

The server scope belongs to administrators: folder `2` is listed only for an administrator, and every other account gets a normal empty result from any endpoint asked for `musicFolderId=2`. Without an explicit `musicFolderId`, the scope is the user setting `subsonic.default_scope` (`library` by default; a non-administrator always reads their personal library).

Search results are assembled local-first: stored rows from the full-text index come first, then catalog-provider hits (when `search.catalog.enabled` is true, default). A provider hit is stored as a row and answered with an ordinary entity id, so every result - stored or not - has a file-less projection: empty format and path, size 0, and a `coverArt` that `getCoverArt` serves from the image store.

## Errors and binary endpoints

Normal endpoints (`ping`, `search3`, `getAlbum`, ...) always answer HTTP 200 with a `failed` envelope for errors, as the base protocol mandates. The three binary endpoints - `stream`, `download`, and `getCoverArt` - answer **real HTTP status codes** instead, because a client that treats any 200 body as audio would play an error envelope as noise:

| Status | Meaning |
|---|---|
| 200 / 206 | Success; range requests (`Accept-Ranges`, `Content-Range`, `ETag`) are supported so seeking works. |
| 404 | Not found. |
| 403 | Not permitted (for example, missing `can_download`). |
| 503 + `Retry-After` | Temporarily unavailable; a pending stream in `fail` mode answers this while the file is being acquired. |

## The `hearthsound` vendor extension

Hearthsound layers its own features onto Subsonic through one vendor extension, `hearthsound`, version 1. Everything is opt-in per request with the parameter `hearthsound=1`:

- **Without the flag**, responses are byte-identical to the standard Subsonic responses, and the `hs*` endpoints answer error 70.
- **With the flag**, browse objects gain a `hearthsound` member, vendor parameters are read, and the `hs*` endpoints work.

### The `hearthsound` member

On any track (Child), album (AlbumID3), or artist (ArtistID3) object:

| Member | Type | Meaning |
|---|---|---|
| `availability` | string | One of `local`, `cached`, `acquiring`, `remote`, `unavailable`. |
| `inLibrary` | boolean | Whether the entity is in the requesting user's personal library. |
| `disliked` | boolean | Whether the requesting user has an active dislike. |
| `acquisitionId` | string, optional | Tracks only: present while an acquisition for the track is active. |
| `quality` | object, optional | Tracks with a file: format, bitrate, sample rate, bit depth, lossless. |
| `score` | number, optional | Search relevance from 0 to 1; on `search2`/`search3` results only. |

Albums and artists carry no `acquisitionId` or `quality`; their availability aggregates their member tracks. Playlist objects gain `hearthsound: {temporary, expiresAt?, generatedBy?, covers?}`: `covers` lists up to eight album or track ids in playlist order, letting a client draw the playlist's cover mosaic while `getCoverArt` for the playlist still answers the first entry's image. Each `structuredLyrics` entry of `getLyricsBySongId` gains `hearthsound: {source, sourceKind}`, naming the sidecar file, `embedded tags` or the plugin instance that answered and whether it was a `sidecar`, `embedded` or `plugin` source.

### Vendor endpoints

All use standard Subsonic conventions (query parameters, the standard envelope, standard error codes):

| Endpoint | What it does |
|---|---|
| `hsGetAvailability` | Availability entries for track and album ids. |
| `hsAcquire` | Start acquisitions (`priority` = `play`/`next`/`queue`/`background`; `retry` ignores a cooldown, and a `play` ignores the cooldown of a failed look-ahead or prewarm attempt when fast start is enabled). |
| `hsGetAcquisitions` | List acquisitions (`state` = `active`/`recent`/`all`). A failed row carries `failureReason` and, when the server recorded what it tried, `failureDetail` in plain words. |
| `hsPrewarm` | Find the fast-start source of up to five track ids before they are played (`prewarm.queued` counts the searches started); nothing is downloaded. `scope` is `focus` (default: the listener points at the songs) or `list` (songs a list shows); `focus` requests are searched first, and a `list` request queues nothing unless the listener turned on `acquisition.fast_start.prewarm_lists`. Answers 0 while fast start or prewarming is off, and skips songs once the source's searches for the hour are used up. |
| `hsCancelAcquisition` | Cancel one; idempotent. |
| `hsSetQueue` | Declare the current and upcoming queue so the server can prefetch. |
| `hsSave` / `hsUnsave` | Add to or remove from the personal library (bulk). |
| `hsSetFeedback` | `like`, `dislike`, or `none` (bulk; `like` equals `star`). |
| `hsSetPlaylistLifetime` | Make a playlist temporary or permanent. |
| `hsGetServerInfo` | Feature detection: pending mode, catalog/acquisition enabled, layer summary. |
| `hsGetLibraryCounts` | Item counts of a library scope, for sizing loading placeholders. |
| `hsGetRecommendedAlbums` | The albums of the caller's recommended tracks. |
| `hsGetSimilarArtistAlbums` | Albums of artists similar to the caller's most recent play. |

### Growing streams

A `/rest/stream` request for a song that is still downloading waits until a growing file is playable and streams it while the download runs. The growing file is the acquisition's own progressive download when its instance can stream while writing, else the fast-start file when [fast-start playback](/docs/playback/) is enabled. A fast-start stream switches to the lossless file server-side at the aligned position when it is ready; a client can ask to make the handoff itself with `hearthsound=1&hsHandoff=client`, and the server then leaves the switch to the client, which requests the lossless stream at the offset it chose. The first-party web client uses this mode. An acquisition's own progressive download has no handoff and ends when the download completes.

While the acquisition's own download is playable, `hsGetAvailability` and `hsGetAcquisitions` entries carry `progressive: true`, and the `acquisition.updated` event stream carries the same boolean. The `fastStart: true` flag and event field keep reporting a playable fast-start file.

### Denial reasons

An acquisition refusal reuses Subsonic error 50 (not authorized) and adds one Hearthsound-only member to the error, present only with `hearthsound=1`: `hearthsoundReason`, either `quota-exceeded` (the caller's daily allowance is spent) or `permission-denied` (the caller lacks `can_acquire`). A standard client sees the plain error 50 and nothing else.

## Lyrics

`getLyricsBySongId` answers a track's lyrics as OpenSubsonic `structuredLyrics` (OpenSubsonic `songLyrics` versions 1 and 2):

- `lyricsList.structuredLyrics` holds one entry per document the winning source offered. Each has `displayArtist` (when known), `displayTitle`, `lang` (an ISO 639 code, `und` when unknown), `offset` (only when non-zero), `synced`, and `line` (each line carries `start` in milliseconds when synced and its text as the element value). `enhanced=true` or `enhanced=1` adds `kind` (`main`, `translation`, `pronunciation`) and, for synced lines with word cues, `cueLine` with the cues' `start`, `byteStart`, `byteEnd` (inclusive byte offsets into the line text) and text. Without `enhanced`, only main documents are sent.
- Sources are tried in order: a sidecar `.lrc` file beside the audio file, then lyrics embedded in the file's tags (ID3v2 `SYLT`/`USLT`, or `LYRICS`/`UNSYNCEDLYRICS` in Vorbis comments, MP4 and APE), then plugins assigned to the `lyrics` layer. The first source in that order with synced main lyrics wins; when none has synced lyrics, the first source with any lyrics wins. Instrumental marks count as no lyrics.
- Results are cached per track and source. Each source is re-read when the sidecar or audio file changes, or when the plugin instance that answered changes; a track no lyrics instance knew is asked again after `lyrics.retry_after_hours`.

The legacy `getLyrics` takes `title` and an optional `artist` and answers `lyrics` with the matching track's `artist` and `title` attributes and the lines joined by newlines, or an empty `lyrics` object when no track or no lyrics match.

## Scrobble, star, and rating semantics

| Action | Endpoint | Behavior |
|---|---|---|
| Now playing | `scrobble` with `submission=false` | Stored as a now-playing report; `getNowPlaying` lists it. |
| Record a play | `scrobble` with `submission=true` | Records a play, unless the stream session delivered no audio. Without `hearthsound=1`, the track's album is also recorded in Recently Played; with the flag the client records its own choice through the native endpoint. |
| Like | `star` | Adds a like; for a remote item this also acquires it (`library.acquire_on_save`). |
| Unlike | `unstar` | Removes the like. |
| Dislike | `hsSetFeedback` with `value=dislike` | No standard endpoint exists; dislikes go to scrobbling services that support them. |
| Rating | `setRating` | 1-5 per user; rating 1 counts as a dislike only when `subsonic.rating_one_is_dislike` is true (default false). |

Recorded plays are delivered to linked scrobbling services asynchronously with a retry ladder, so a service outage loses nothing.
