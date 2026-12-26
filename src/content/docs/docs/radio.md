---
title: Radio and autoplay
description: Keep music playing from a song, artist, album, playlist, genre or ended queue, with Recommended Stations on Home.
---

Radio builds an endless station from a seed and keeps it filled from the discovery plugins assigned to the `discovery` layer. A station excludes tracks, albums and artists you disliked, the last 50 tracks you played and tracks already in the station, and leaves the configured number of songs between two tracks by the same artist. Whether a track is stored on the server or only in a catalog makes no difference to what is recommended or in what order.

## Starting a station

- **Song:** use **Start Radio** in the song's menu on any list, or in **More Actions** in Now Playing. The station starts with the seed song, then similar songs.
- **Album, artist and playlist:** use the radio button immediately after Play in the page's header. The station starts with the first recommended song; the seed collection's own songs are left out.
- **Genre:** start a genre station from a Recommended Stations card on Home. Genre radio gets its songs from the discovery plugin's genre top tracks and genre top artists; update the Last.fm and ListenBrainz plugins from the official index for the genre queries.
- **Autoplay:** turn on **Autoplay** in the queue bar or under **Account > Radio**. When the queue ends, a station continues from the songs in the queue and never repeats a song already queued.

The web client shows the station's title above the current song and links it back to the album, artist or playlist when the seed has a page. Upcoming station songs stay hidden in the queue until they play, while they are still computed, prefetched and prewarmed ahead of time. Pressing **Next** past the last loaded song shows a loading row until the next batch arrives. **Stop Radio** removes the upcoming station songs and leaves the current song playing.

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
| `radio.recent_days` | Server | `30` | Days of listening the Recommended Stations shelf is built from (1 to 365). |

## Subsonic clients

`getSimilarSongs` and `getSimilarSongs2` answer a radio list for a track, album or artist. The other Subsonic endpoints do not start or control a radio station; use the native `/api/v1/radio` endpoints or the first-party web client.
