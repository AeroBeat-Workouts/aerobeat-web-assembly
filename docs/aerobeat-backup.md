# AeroBeat backup store (S3)

This is where we keep AeroBeat art and dev files that are too big for git: Meshy original models, Blender and image sources, renders and audio. It's a stopgap until Derrick buys a NAS.

Git keeps only the small finished files that the browser downloads. Every original stays here. Later we can make low-res and high-res asset variants from these originals.

## Where it is

- Bucket: `aerobeat-backup-843645575621` (AeroBeat AWS account, `us-east-1`)
- Project folder: `aerobeat/`
- AWS CLI profile: `aerobeat`. This is the same `aerobeat-agent` credential the backend uses.

## Folder layout

| Folder | Contents |
| --- | --- |
| `aerobeat/models/meshy/<yyyymmdd>/` | Original Meshy hi-res GLBs exactly as Derrick delivered them |
| `aerobeat/models/ghosts-evidence/` | Source GLBs from the ghosts modelling rounds (same paths as `design/ghosts/evidence`) |
| `aerobeat/blender/gameplay/` | `.blend` sources for gameplay assets (notes, guard, knee art, ...) |
| `aerobeat/blender/themes/<theme>/` | `.blend` sources for theme props |
| `aerobeat/blender/ghosts-evidence/` | `.blend` working files from the ghosts rounds |
| `aerobeat/renders/<yyyymmdd>/` | Concept renders and turnarounds |
| `aerobeat/images/<area>/` | Layered image sources (PSD/XCF), e.g. `images/branding/` |
| `aerobeat/ui/svg/<yyyymmdd>/` | Original UI icon SVGs |
| `aerobeat/audio/<area>/` | Audio sources (WAV/FLAC), e.g. `audio/research/` |
| `aerobeat/video/<area>/` | Reference video, e.g. `video/research/` (ShadowBoxer recordings) |

Add new types as sibling folders, for example `aerobeat/psd/`. Inside a folder, use the delivery date or the asset name.

## How the bucket is set up

- Private. All public access is blocked and object ACLs are disabled.
- Versioning is on, so overwriting or deleting a file keeps the old copy, but only for 90 days. After that the old version is gone for good.
- Every object is stored as Intelligent-Tiering, so files that nobody reads drop to cheaper tiers automatically.
- Files are encrypted with SSE-S3 (AES256).
- Unfinished multipart uploads are cleaned up after 7 days.
- Tags: `project=aerobeat`, `purpose=art-dev-originals-backup`.

## Common commands

```bash
# list everything
aws s3 ls s3://aerobeat-backup-843645575621/aerobeat/ --recursive --human-readable --profile aerobeat

# add a new Meshy delivery (copy only; local files are never deleted)
aws s3 sync ./.incoming/derrick-meshy-YYYYMMDD s3://aerobeat-backup-843645575621/aerobeat/models/meshy/YYYYMMDD \
  --storage-class INTELLIGENT_TIERING --profile aerobeat

# fetch an original
aws s3 cp s3://aerobeat-backup-843645575621/aerobeat/models/meshy/20261209/AeroBeat-Headgear.glb . --profile aerobeat
```

Always use `sync` or `cp`. Never use `sync --delete` and never `mv`. The backup copies files, and local originals are not removed.

## Relation to `aerobeat-art-843645575621`

The older art bucket (`aerobeat-art-…`) holds the 2026-12-10 Meshy, render and UI handoff plus agent inbox staging. Leave it as it is. `aerobeat-backup` is the long-term home for originals.
