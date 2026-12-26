---
title: Radio and autoplay
description: Keep music playing from a song, artist, album, playlist, genre or ended queue, with Recommended Stations on Home.
---

Radio builds an endless station from seed songs and keeps it filled from every discovery plugin assigned to the `discovery` layer. The seed songs are the songs of an album, playlist or ended queue, the songs you played most by an artist plus that artist's top tracks, or the songs in a genre you played recently. Each discovery source is asked for songs similar to every seed; a song several sources agree on, or that sits near the top of a source's list, ranks first, and candidates are resolved to your library or a catalog before they are served. When no source suggests a similar song, the station falls back to popular songs by similar artists. A station excludes tracks, albums and artists you disliked, the last 50 tracks you played and tracks already in the station, and leaves the configured number of songs between two tracks by the same artist. Whether a track is stored on the server or only in a catalog makes no difference to what is recommended or in what order.

Assign more than one discovery plugin to the `discovery` layer to combine their suggestions: Deezer, YouTube Music, ListenBrainz and Last.fm each answer with similar songs.

## Starting a station

- **Song:** use **Start Radio** in the song's menu on any list, or in **More Actions** in Now Playing. The station starts with the seed song, then similar songs.
- **Album, artist and playlist:** use the radio button immediately after Play in the page's header. The station starts with the first recommended song; an album or playlist's own songs are left out while they seed the station.
- **Genre:** start a genre station from a Recommended Stations card on Home. The station is seeded from the songs in that genre you played in the last `radio.recent_days` days; if you have no plays in it yet, the discovery plugin's genre top tracks seed it. Update the Last.fm and ListenBrainz plugins from the official index for the genre queries.
- **Autoplay:** turn on **Autoplay** in the queue bar or under **Account > Radio**. When the queue ends, a station continues from the songs in the queue and never repeats a song already queued.

The web client shows the station's title above the current song and links it back to the album, artist or playlist when the seed has a page. The station's title in the queue stays on one line and ends with an ellipsis when it is longer than the panel. Upcoming station songs stay hidden in the queue until they play, while they are still computed, prefetched and prewarmed ahead of time. Pressing **Next** past the last loaded song shows a loading row until the next batch arrives.

The **Autoplay** switch appears at the top of the queue only for a normal queue and for a queue that Autoplay is continuing. A station started from a song, artist, genre, album or playlist shows no Autoplay switch; starting other playback or letting the station end is how it ends. Turning Autoplay off while it is continuing a queue removes the upcoming station songs and ends that session; the current song keeps playing.

## Playback recovery

A song that fails for a temporary reason is retried automatically, with no press: a missing backend or unspecified failure is tried twice, and a timeout, failed candidates or failed verification is tried once. The failed look-ahead no longer blocks the song either: when `acquisition.fast_start.enabled` is on, a play ignores the cooldown left by a look-ahead or prewarm attempt and starts a fast-start download at once, and a failed play still sets the cooldown for six hours.

A stream that fails mid-song falls back to MP3 at the position it reached and retries after half a second and then two seconds; the play count is still recorded once for the listen. When the retries run out, a song the queue moved to by itself is skipped silently while another song can follow, up to three in a row; a song the listener picked stays on screen with **Retry** and an error toast. The next song is prepared again as soon as the server reports it unavailable, so a retry does not wait for the 50-minute prewarm memory.

## Recently Played

Home's **Recently Played** shelf lists the albums, artists, playlists and stations the listener chose to play, newest first, up to 200 entries. A station card carries its radio badge and restarts that station; a playlist card draws its cover grid. A song a station serves never adds its album to Recently Played, and playing a playlist records the playlist rather than its songs' albums. Picking a song from a list that is not an album or playlist records that song's album. Plays still count for scrobbles, Most Played and Recommended Stations.

Other Subsonic clients cannot name what they are playing, so a scrobble or playback report records the track's album in Recently Played. The native `GET` and `POST /api/v1/me/recently-played` endpoints serve the same list; see the [API overview](/docs/api/).

## Radio playback rules

While a station plays, shuffle is disabled and repeat cycles between off and repeat one. Turning repeat one off resumes the station at the end of the song. Starting any other playback ends the station; pressing a row in the queue keeps the station going.

Skipping away from a song whose acquisition is still running cancels that acquisition on the server, unless the track is pinned, the download is already past half, or another account requested it. The song you land on starts acquiring at once and shows its cover, title and artist with a spinner in the play button while its cover and lyrics load in parallel.

## Recommended Stations

Home gains a **Recommended Stations** shelf built from the artists and genres you listened to most in the last 30 days. It mixes artist stations and genre stations. Each card starts the station when pressed, toggles playback while that station is active, and shows what it is based on when there is similar-artist or listening history. The shelf's full list lives at `/home/recommended-stations`.

## Settings

Configure radio from **Account > Radio**, from **Admin > Settings**, or with the CLI (`hearthsound settings set <key> <value>`):

| Setting | Scope | Default | Meaning |
|---|---|---|---|
| `radio.autoplay` | User | `false` | Keep playing similar songs when the queue ends. |
| `radio.artist_spacing` | User | `4` | How many songs play on a station before the same artist comes back (1 to 10). |
| `radio.recent_days` | Server | `30` | Days of listening the Recommended Stations shelf and genre radio are built from (1 to 365). |

## Subsonic clients

`getSimilarSongs` and `getSimilarSongs2` answer a radio list for a track, album or artist. The other Subsonic endpoints do not start or control a radio station; use the native `/api/v1/radio` endpoints or the first-party web client. When discovery sources cannot be reached, the native radio endpoints answer `503 radio-unavailable` so the client can retry, while the Subsonic similar-song endpoints return an empty list.
