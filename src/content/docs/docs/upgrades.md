---
title: Automatic quality upgrades
description: Let the server replace stored lossy files with better copies on a schedule, without changing the song.
---

A stored song whose file is below the quality profile's cutoff is upgraded automatically. On each pass the server looks for a better copy of the song, downloads and verifies it, and replaces the stored file in one atomic swap. The song keeps its id, so play counts, likes, dislikes, ratings, playlists and history are untouched.

## When a song is a candidate

- The song is stored (`local` or `cached`), and its preferred file's quality tier is below the cutoff of `acquisition.quality_profile` (see [Runtime settings](/docs/configuration/settings/)). The `lossless-preferred` profile upgrades anything below lossless; the `compact` profile upgrades anything below `lossy-high`.
- A pinned song is always a candidate. An unpinned `cached` song is a candidate only when `upgrades.include_cached` is on.
- A file whose quality tier cannot be computed (for example a format with no defined tier) is skipped.
- A song that already has an active acquisition, or whose album has one, waits for the next pass.

Candidates are tried in rotation: songs never tried for an upgrade come first, then the least recently tried ones. A song that found no better copy is not hidden or put into cooldown by the attempt; retry it from **Admin > Acquisitions** if you want to try again sooner.

## What a replacement does

- The search drops any candidate that is not strictly better than the stored tier, and the import checks the downloaded file's probed tier again. A download that is no better fails the upgrade and leaves the stored file and the song's availability untouched.
- The new file takes the song's id in the database. In managed storage the old file is removed after the new row is committed. In a scanned folder the new file uses the old file's relative path with the new extension, and the old file is removed.
- When the replacement's audio is offset from the old file, the server measures the alignment so the web client can move playback to the replacement at the right position.
- The server publishes a `track.upgraded` event carrying the replacement's quality tier, the alignment offset (`alignOffsetMs`) and its content type (`contentType`). An upgraded song's stream is served from the new file immediately.
- The first-party web client follows the event where the song is shown: a playing song crossfades to the replacement, a paused song loads it on the next play, queue rows and library rows update in place with no duplicate entries, and Now Playing shows the file's quality label.

## Settings

| Setting                   | Default     | Meaning                                                                        |
| ------------------------- | ----------- | ------------------------------------------------------------------------------ |
| `upgrades.schedule`       | `0 2 * * *` | Cron expression, in server local time, of the nightly quality upgrade pass.    |
| `upgrades.max_per_run`    | `50`        | Most upgrades outstanding after one pass; `0` switches automatic upgrades off. |
| `upgrades.include_cached` | `false`     | Also upgrade unpinned cached songs.                                            |

An invalid cron expression is refused when saved from **Admin > Settings** or with `hearthsound settings set`, and leaves the previous schedule in place.
