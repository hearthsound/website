---
title: Helm
description: Install Hearthsound on Kubernetes with the official Helm chart.
---

# Helm

The `hearthsound` chart (chart version 0.1.0, `appVersion` 0.1.7) runs a single-replica deployment with `strategy: Recreate`: SQLite with one writer connection cannot be scaled horizontally. Two persistent volume claims (`data` and `storage`) back the two managed trees; scanned folders are added as extra mounts. Probes target `/healthz` and `/readyz`, and the container runs as a non-root user (uid/gid 1000).

## Install

```sh
helm repo add hearthsound https://charts.hearthsound.app
helm repo update
helm install hearthsound hearthsound/hearthsound
```

## Values

| Key | Default | Description |
|---|---|---|
| `image.repository` | `ghcr.io/hearthsound/hearthsound` | image repository |
| `image.tag` | `""` | image tag; empty uses the chart's `appVersion` |
| `image.variant` | `""` | set to `ytdlp` to use the `-ytdlp` image variant (carries yt-dlp and Deno) |
| `image.pullPolicy` | `IfNotPresent` | image pull policy |
| `service.type` | `ClusterIP` | Service type |
| `service.port` | `4327` | Service port |
| `ingress.enabled` | `false` | create an Ingress |
| `ingress.className` | `""` | Ingress class name |
| `ingress.hosts` | `[]` | Ingress hosts, in the usual `{host, paths}` shape |
| `ingress.tls` | `[]` | Ingress TLS entries |
| `persistence.data.size` | `5Gi` | size of the data PVC (database, plugins, secret key, artwork, backups) |
| `persistence.data.storageClass` | `""` | storage class for the data PVC; empty uses the cluster default |
| `persistence.data.existingClaim` | `""` | use an existing PVC instead of creating one |
| `persistence.storage.size` | `100Gi` | size of the storage PVC (managed library, cache, staging) |
| `persistence.storage.storageClass` | `""` | storage class for the storage PVC |
| `persistence.storage.existingClaim` | `""` | use an existing PVC instead of creating one |
| `extraLibraryMounts` | `[]` | extra mounts for scanned library folders, see below |
| `config` | `""` | extra TOML merged into the generated `hearthsound.toml` after the fixed `[server]` and `[paths]` block |
| `secretKey.existingSecret` | `""` | use an existing Secret for the secret key instead of generating one |
| `resources` | `{}` | resource requests and limits |
| `nodeSelector` | `{}` | node selector |
| `tolerations` | `[]` | tolerations |
| `affinity` | `{}` | affinity rules |

Example `values.yaml`:

```yaml
image:
  tag: "0.1.7"
persistence:
  storage:
    size: 200Gi
extraLibraryMounts:
  - name: music
    mountPath: /music
    readOnly: true
    hostPath: /srv/music
```

## Scanned folders: extraLibraryMounts

Each item mounts one scanned library folder into the pod:

| Field | Meaning |
|---|---|
| `name` | volume name suffix; must be unique within the list |
| `mountPath` | path inside the container, for example `/music` |
| `readOnly` | mount read-only; keep `true` unless the folder is an owned save location |
| `hostPath` | node path to mount (node-local storage) |
| `existingClaim` | an existing PVC to mount instead of a `hostPath` |

Give exactly one of `hostPath` or `existingClaim`. After install, add the folders as library folders; the `mountPath` is the path you enter. The server never writes into scanned folders, except one an account owns and uses as its save location.

## Secret key

On first install the chart generates a 32-byte secret key and stores it in a Secret; on upgrade it keeps the existing value, so rotating the chart or the release does not lose encrypted secrets. To bring your own, set `secretKey.existingSecret` to the name of an existing Secret holding the key (base64 of 32 random bytes); the chart then reads it from there instead of generating one.

## Find the setup link

The first start logs the [setup link](/docs/install/first-run/). The deployment is named `<release>-hearthsound`, so with the release name above:

```sh
kubectl logs deploy/hearthsound-hearthsound | grep setup
```

## Upgrading

```sh
helm repo update
helm upgrade hearthsound hearthsound/hearthsound
```

Set `image.tag` to pin a version, or let the chart's new `appVersion` move it. The server applies its own database migrations at startup; databases created by v0.1.6 or earlier cannot be upgraded in place and are refused at startup (move the old data directory aside).