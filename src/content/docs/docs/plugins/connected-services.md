---
title: Connected services
description: Link your own scrobble and discovery accounts, and choose how often a service's generated playlists are refreshed and acquired.
---

Scrobble and discovery plugins that export `account-link` let each user connect their own account of the service, for example ListenBrainz or Last.fm. Links are personal: your token or authorization is stored encrypted for your account only, and other users of the server link their own accounts.

## Linking an account

Open **Account > Connected Services** in the web client. Each instance an administrator assigned to the scrobble or discovery layer appears there with how it links:

- **Configuration**: enter what the plugin asks for, such as a ListenBrainz user token, and save. The server checks it with the service before storing it. After saving, secrets show as `[sealed]`; the stored value is never sent back.
- **Browser**: the server sends you to the service to authorize Hearthsound and returns you to the page when you finish.

**Disconnect** forgets the link, its queued scrobbles and its playlist update schedule. Playlists the service already generated for you stay in your library but are no longer refreshed.

## Generated playlists

A discovery service can generate playlists for you, such as ListenBrainz's Daily Jams, Weekly Jams and Weekly Exploration. Hearthsound imports them as temporary playlists in your library and refreshes each one in place, so the same playlist keeps its entries current instead of piling up copies.

Linking an account imports its generated playlists straight away. After that, they are refreshed on the schedule you choose.

### Playlist updates

Every linked service that generates playlists shows a **Playlist updates** control under Connected Services:

| Frequency | When it runs |
|---|---|
| Hourly | Every hour. |
| Daily | Every day at the chosen time. |
| Weekly | Every Monday at the chosen time. |
| Monthly | On the 1st of every month at the chosen time. |
| Yearly | On January 1 at the chosen time. |

Times are in the server's time zone. The plugin decides which frequencies are offered and how exactly you can choose the time:

- A plugin with **minute precision** lets you pick an exact time (hour and minute); its hourly schedule runs on the hour.
- A plugin with **hour precision** lets you pick only the hour. The server runs the update at a random minute within that hour, drawn when you save the schedule and kept until you change it, so many servers do not contact the service at the same instant. Its hourly schedule runs at that minute past every hour.

Until you choose a schedule, a linked service uses the plugin's default frequency at 04:00 (plus the random minute for an hour-precision plugin). If an update to the plugin removes the frequency you chose, your schedule moves to the plugin's new default and keeps its time.

The ListenBrainz plugin offers **Daily** and **Weekly** with hour precision.

### Acquiring the songs

When an update writes a generated playlist, the server starts acquiring every track of it that is not stored yet, on your behalf and at background priority, so interactive plays always go first. Tracks that are already being acquired are not requested twice.

- Your acquire permission and daily acquisition quota apply. Without the acquire permission the playlist is still imported, but nothing is acquired.
- A generated playlist is temporary and pins nothing, so its files land in the server's cache and stay evictable. Liking or saving a track pins it, which keeps its file.

### The API

`GET /api/v1/me/providers` reports a `playlistSchedule` on each linked service that generates playlists: `frequency`, `time` (`HH:MM`, or `null` for hourly), `allowedFrequencies` and `timePrecision`. `PUT /api/v1/me/providers/{slug}/playlist-schedule` with `{"frequency": "daily", "time": "07:00"}` changes it. The server refuses a frequency the plugin does not allow, a missing time for a non-hourly frequency, and a minute other than `00` for an hour-precision plugin; see the [native API reference](/docs/api/) for the problem codes.
