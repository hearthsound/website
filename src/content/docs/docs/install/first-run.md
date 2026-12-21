---
title: First run
description: Create the first administrator, add a library folder, scan, and connect clients.
---

# First run

On a fresh install the database is empty. Hearthsound detects this on startup and guides you through creating the first administrator and the first library folder. This page applies to every install channel; see [Install](/docs/install/) for the choices.

## The setup link

While no account exists, the server logs once, at warn level:

```
No administrator exists yet; open the setup URL to create one
```

followed by a link shaped like `http://localhost:4327/setup?token=<token>` (the host part is the server's base URL when one is configured). Find it in the server output: `docker logs <container>`, `journalctl -u hearthsound`, or the terminal running `hearthsound serve`. Open the link in a browser.

The link is one-time: it is spent when the administrator account is created. The wizard checks the link before it shows the form, so a wrong link shows an explanation page instead of a form that could only fail. If setup fails midway, the link is given back when no account was created, so retrying works without restarting the server.

## The wizard

The wizard walks you through:

1. **The first administrator account.** A username, an optional display name, and a password of at least 8 characters. The account signs in with it right away.
2. **The first library folder.** The wizard prompts for a folder association and suggests the new administrator as its owner.
3. **The default plugins.** The wizard offers to enable the default plugins, which cover catalog search, metadata, and scrobbling.

When the wizard finishes, open the server's address (for example <http://localhost:4327>) and sign in.

## Adding library folders later

You can add folders after setup, from the admin UI or the CLI:

```sh
hearthsound admin add-folder --path /music --owner admin
```

Every folder needs an owner: `--owner <user>` attributes it to an account's personal library, and `--generic` puts it in nobody's library until a user adopts items. Exactly one of the two is required; the CLI suggests the primary admin as the default owner. The association is changeable later.

Adding a folder queues its first scan instead of scanning inline, so the call answers at once. To scan at once, run:

```sh
hearthsound scan
```

A running server picks up folders and users created with the CLI within about a second, without a restart.

## Without the web client

If you run a build without the embedded web client, or simply prefer the CLI, create the administrator directly:

```sh
hearthsound admin create-user --admin --username admin
hearthsound admin add-folder --path /music --owner admin
```

The release binaries and container images all embed the web client, so most installs use the wizard above.

## Connect clients

Hearthsound speaks the Subsonic and OpenSubsonic APIs, so existing Subsonic clients can connect to it, and the first-party web client is served at the server's address. Clients authenticate with an app password or an API key rather than your account password; see [App passwords](/docs/clients/app-passwords/) for how to create them.