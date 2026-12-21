---
title: Users and permissions
description: Accounts, roles, permissions, quotas, and password rules in Hearthsound, and how to manage accounts from the admin UI, the API, or the CLI.
---

# Users and permissions

Every Hearthsound server has accounts. The first account, created through the [first-run wizard](/docs/install/first-run/) or the CLI, is an administrator; everyone else is a member unless an administrator makes them one.

## What an account holds

Each account has:

- a **username** (the login name) and a **display name**;
- an **admin flag**: administrators see the server scope - every stored track - and every account's acquisitions, and they administer users, folders, plugins, settings, and storage;
- **permissions** and **quotas** (below);
- an optional **save folder**: the scanned folder this account's saved music is written into (`library.save_folder`), empty meaning the managed library;
- a **personal library**: the tracks, albums, and artists the user saved or liked, with likes, dislikes, ratings, and play history kept per user.

## Permissions

Three permissions gate what a member may do:

| Permission | Grants |
|---|---|
| `acquire` (`can_acquire`) | Starting acquisitions: fetching tracks and albums the server does not have yet. Without it, a request for a remote track is refused. |
| `upload` (`can_upload`) | Uploading files through the web client or the upload API. |
| `download` (`can_download`) | Downloading files through `/rest/download`. |

Newly created accounts get the permissions named by the `users.default_permissions` setting (all three by default). A refused acquisition reports `permission-denied`; a request over quota reports `quota-exceeded`.

## Quotas

Each account can carry two daily acquisition quotas, both unlimited by default:

| Quota | Limits |
|---|---|
| `acquisitions_per_day` | How many acquisitions the account may start per day. |
| `acquisition_bytes_per_day` | How many bytes the account's acquisitions may account for per day. |

Quotas are checked when an acquisition is requested and reject the request with `quota-exceeded`. Scheduled pre-acquisitions count toward quotas when `preacquire.counts_toward_quota` is true (the default).

## Passwords and credentials

- A password is **at least 8 characters** wherever it is set: first-run setup, admin create, admin reset, the self-service change, and the CLI. Existing shorter passwords keep working until they are changed, because verification never applies the rule.
- Passwords are stored as Argon2id hashes only.
- A password change (self-service, admin, or CLI) ends every other session of the account and revokes all of its API keys and app passwords; the session that made a self-service change keeps working.
- Clients sign in with [API keys and app passwords](/docs/clients/app-passwords/), not the account password.

## Creating accounts

### Web client

Administrators create, edit, and delete accounts on the Users page of the admin area.

### CLI

```sh
# The first administrator (the wizard does this too)
hearthsound admin create-user --admin --username admin

# A member with an explicit permission list and quotas
hearthsound admin create-user --username alice \
  --permissions acquire,upload \
  --acquisitions-per-day 20

# List accounts, change one, disable or enable it
hearthsound admin list-users
hearthsound admin update-user --user alice --permissions acquire,upload,download
hearthsound admin update-user --user alice --disable
hearthsound admin update-user --user alice --enable

# Credentials for an account
hearthsound admin create-api-key --user alice --name "phone"
hearthsound admin create-app-password --user alice --name "Symfonium"
```

`--permissions` takes a comma-separated list of `acquire`, `upload`, and `download`; an empty list grants none, and without the flag the account gets `users.default_permissions`. Quota flags accept a number or `none` for no limit on `update-user`. A running server notices CLI changes within about a second, so no restart is needed.

### Native API

`POST /api/v1/admin/users` creates an account, `PATCH` changes one (including setting a password, which revokes its sessions and credentials), and `DELETE /api/v1/admin/users/{id}` deletes it. The Subsonic user-management endpoints (`createUser`, `updateUser`, `deleteUser`) are not implemented: user management with quotas and permissions lives on the native API, and those endpoints answer an error pointing here.

## Usernames

A username is 3 to 32 characters of ASCII letters, digits, `.`, `_`, and `-`, starting and ending with a letter or digit. The same rule applies to the first administrator at setup.

## Deleting accounts

Deleting an account removes its sessions, API keys, app passwords, feedback, ratings, playlists, and quota. Folders it owned become generic, and uploaded media keeps existing with no uploader. Files on disk are never touched. An administrator cannot delete their own account.
