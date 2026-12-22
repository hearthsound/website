---
title: Docker Compose
description: Run Hearthsound with the slskd acquisition backend using the released compose file.
---

# Docker Compose

This page runs the released stack: the published Hearthsound image plus slskd 0.26.1, the acquisition backend the slskd plugin talks to. The compose file below is `packaging/compose.yml` from the core repository. Copy it to a directory of its own, create the runtime directories it mounts (`mkdir -p data storage downloads slskd`), and run `docker compose up -d` from there. The image runs as uid 1000, and Docker creates a missing bind-mount directory as root, so create the four directories as your user; on a host where your account is not uid 1000, run `sudo chown -R 1000:1000 data storage downloads slskd` before starting.

```yaml
# Release stack: the published Hearthsound image plus the slskd acquisition
# backend it acquires through. Run it from this directory:
#
#   docker compose up -d
#
# Before the first start, create the runtime directories owned by the image's
# service account (uid 1000): Docker creates a missing bind-mount directory as
# root, which that account cannot write.
#
#   mkdir -p data storage downloads slskd
#
# If your user is not uid 1000, follow with
# `sudo chown -R 1000:1000 data storage downloads slskd`.
#
# The image bakes its data and storage paths at /data and /storage, so no path
# environment is set here; the volumes below mount the host directories at those
# container paths. `./data`, `./storage`, `./downloads` and `./slskd` are runtime
# state next to this file and are not committed.
#
# slskd 0.26.1 is pinned because the plugin needs the 0.26.0 batch download API
# and refuses to enable against anything older. Setting slskd up is a one-time
# manual step:
#
#   - Create `.env` (never committed) holding
#     `SLSKD_SLSK_USERNAME=<soulseek user>`, `SLSKD_SLSK_PASSWORD=<password>`
#     and `SLSKD_API_KEY=role=readwrite;<16 to 255 characters>`. The plugin
#     instance is configured with the key part after the last `;`. Use a
#     Soulseek account no other client is signed in with: the server
#     disconnects the older session when the same account logs in twice.
#   - After the first start, edit `./slskd/slskd.yml` (the file slskd writes
#     into `./slskd`; remote configuration stays off, so the web UI cannot edit
#     it) and set:
#
#         shares:
#           directories:
#             - /app/shared
#
#         transfers:
#           download:
#             destination:
#               permissions:
#                 mode: "777"
#
#     then run `docker compose restart slskd`. The mode covers directories too,
#     and without execute bits the plugin cannot traverse into the completed
#     download tree. Put at least one file under `./slskd/shared` (visible to
#     slskd as `/app/shared`); the Soulseek network bans non-sharers, so a
#     non-sharing slskd is starved of results.
#   - Keep `transfers.download.slots` generous (under `transfers.download` in
#     the same file).
#
# Then install the slskd plugin from the index, register this stack's import
# root, and assign the instance to the acquisition layer:
#
#   docker compose exec hearthsound \
#     hearthsound plugins install app.hearthsound.slskd --source index
#   docker compose exec hearthsound \
#     hearthsound providers add --plugin app.hearthsound.slskd --slug slskd \
#       --plugin-config '{"url":"http://slskd:5030","apiKey":"<key>","importRoot":"slskd-downloads"}' \
#       --import-root slskd-downloads=/imports/slskd:move
#   docker compose exec hearthsound \
#     hearthsound layers set acquisition slskd
#
# `importRoot` is the id of the import root granted by `--import-root`, not a
# path (the plugin's manifest calls it that way), and both containers must see
# the same directory as slskd's downloads folder: the plugin enqueues transfers
# relative to it, and the host imports from it in `move` mode, cleaning up the
# emptied parent directories afterwards.

name: hearthsound

services:
  hearthsound:
    image: ghcr.io/hearthsound/hearthsound:0.1.7
    ports:
      - "4327:4327"
    volumes:
      - ./data:/data
      - ./storage:/storage
      # A scanned, pre-existing library folder. `MUSIC_DIR` overrides the
      # default `./music`. The mount stays read-only: the server never writes
      # into scanned folders, except one an account owns and uses as its save
      # location, which must then be mounted read-write.
      - ${MUSIC_DIR:-./music}:/music:ro
      # slskd's downloads folder, shared with the slskd service below and
      # registered as the `slskd-downloads` import root.
      - ./downloads:/imports/slskd
    restart: unless-stopped
    depends_on:
      - slskd

  slskd:
    image: slskd/slskd:0.26.1
    # The same uid and gid as the server image's `hearthsound` user, so the
    # files slskd downloads into the shared import root are owned by the
    # server, which removes them after a `move` import.
    user: "1000:1000"
    ports:
      - "5030:5030"
    env_file:
      # `.env` carries `SLSKD_API_KEY`. It is optional so that a fresh
      # checkout can start the stack and sign in before the key exists.
      - path: .env
        required: false
    environment:
      # slskd downloads into the folder Hearthsound imports from.
      SLSKD_DOWNLOADS_DIR: /downloads
    volumes:
      - ./slskd:/app
      - ./downloads:/downloads
    restart: unless-stopped
```


The image bakes its data and storage paths, so no path environment is set in the file; the volumes mount the host directories at `/data` and `/storage`. `./data`, `./storage`, `./downloads`, and `./slskd` are runtime state next to the file. `MUSIC_DIR` overrides the default `./music` library mount; that mount stays read-only unless an account owns the folder and uses it as its save location.

slskd must be version 0.26.0 or newer; the file pins 0.26.1 because the plugin needs the 0.26.0 batch download API and refuses to enable against anything older.

## slskd setup (one-time)

slskd's own configuration can only be edited from a signed-in web session, not with an API key, so set it up once in its UI:

1. Create a `.env` file next to the compose file (never commit it) holding:

    ```
    SLSKD_SLSK_USERNAME=<soulseek username>
    SLSKD_SLSK_PASSWORD=<soulseek password>
    SLSKD_API_KEY=role=readwrite;<16 to 255 characters>
    ```

    The API key must have slskd role `readwrite`: the plugin enqueues transfers and deletes finished ones, so a read-only key fails at download time. The plugin instance is configured with the key part after the last `;`. Use a Soulseek account no other client is signed in with: the server disconnects the older session when the same account logs in twice, and you should not run a second heavy client on the same account.

2. Start the stack with `docker compose up -d` (after creating the four directories above). The web UI at <http://localhost:5030> is optional and read-only for options while remote configuration is off.

3. After the first start, edit `./slskd/slskd.yml` (the file slskd writes into `./slskd`; remote configuration stays off, so the web UI cannot edit it) and set `transfers.download.destination.permissions.mode` to a mode with execute bits, for example `"777"`, and `shares.directories` to a list holding `/app/shared`. Then run `docker compose restart slskd`. The mode covers directories too, and without execute bits the plugin cannot traverse into the completed download tree.

4. Share at least one folder, for example `/app/shared` after putting a file under `./slskd/shared` on the host. The Soulseek network bans non-sharers (leecher groups), so a non-sharing slskd is starved of results.

5. Keep `transfers.download.slots` generous (under `transfers.download` in the same file).

## Wire Hearthsound to slskd

Complete the [first-run setup](/docs/install/first-run/) first, then run the three commands below from the compose directory. They install the slskd plugin from the official index, register this stack's import root, and assign the instance to the acquisition layer:

```sh
docker compose exec hearthsound \
  hearthsound plugins install app.hearthsound.slskd --source index
docker compose exec hearthsound \
  hearthsound providers add --plugin app.hearthsound.slskd --slug slskd \
    --plugin-config '{"url":"http://slskd:5030","apiKey":"<key>","importRoot":"slskd-downloads"}' \
    --import-root slskd-downloads=/imports/slskd:move
docker compose exec hearthsound \
  hearthsound layers set acquisition slskd
```

Replace `<key>` with the key part after the last `;` in `SLSKD_API_KEY`. `importRoot` is the id of the import root granted by `--import-root`, not a path. Both containers must see the same directory as slskd's downloads folder: the plugin enqueues transfers relative to it, and the host imports from it in `move` mode, cleaning up the emptied parent directories afterwards.
