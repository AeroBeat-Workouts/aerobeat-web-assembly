# Corrective diagnostic: native first song completes, Mixed second song fails

Owner: session2802d279-c831-48b0-9e5f-df80b7b550d6, Bead `aerobeat-web-assembly-0ruxr.3`, reporting to Parent467. This is diagnostic evidence, not final release or physical Quest acceptance.

## Actual result

On immutable `dist-dec11-corrective-p0-diagnostic`, Root `eec3d50b93477625ee7436405422184ba0ee7c41`, genuine owned server-admin Daily **Mixed** naturally completes63ea at252.373seconds. Recorded clock0.341333seconds before the lead advances to3.90032seconds after the lead, then10.548 and through250 to nativeEOF. The old1.3second handoff failure is repaired in this exercised path. Video has **no audio track** and does not prove audible output.

Actual public song-end identifies `{index:0,map:'63ea',result.end:'completed',next:'a83b'}`. Actual runposition1/mapa83b stops in Between while preparing that song. The exact failure is:

> Rulebook Mixed needs 2 eligible real section anchors after knee priority; found 1

Both actual HTTP500 response bodies and the existing sanitized preparation console object contain that same error. Real POST`/v1/picks` requests identify providerbeatsaver/mapIda83b/viadaily and recipe `{profile:'selected-v1',mode:'mixed',lane:'off',knees:false}`. The first500 is normal speculative prefetch at epoch1797010530378; the second500 is normal foreground preparation after first-song completion at1797010785764. Response errorCode is`internal`. This correlation is not inferred solely from the Between message or console text.

Client stack originates at api-content-CesPRfRv.js:1:173026, then:1:173975,:1:177449,Object.prepare:1:181496, and integration-DiKJT3U1.js:22061:21588. RootlastError isnull; operation.signal.reason and sanitized console retain the cause. The native source remains completed63ea; incominga83b is never decoded or played. Native cache is not the demonstrated cause. No retry,5E, map substitution, new model selection or additional API diagnosis followed this failure.

## Normalized actual artifacts

All paths below are absolute in the owning integration repository.

- Seekable actual XR video: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration/.tmp/integration-e2e/public-20261211-173304/workout-entitlements-admin-on-vr-today-2026-12-11-first-load.seekable.webm`
  - SHA256 `4b028345891caa97df290140084523c5cf95924ffd09ecf9a7c445fcdc29a63e`.
  - Independentffprobe: duration299.160000seconds;3354043bytes; VP8,1280x800; **video stream only**. Recorder captured1316 actual XR left-eye framebuffer frames with no capture errors, requested5fps.
- Raw video: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration/.tmp/integration-e2e/public-20261211-173304/workout-entitlements-admin-on-vr-today-2026-12-11-first-load.webm`
  - SHA256 `4da39bf58477225ef5d5904afdae353e63a4eb47d4cfbbb212b970f5d4a58cae`.
- Authoritative JSON: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration/.tmp/integration-e2e/public-20261211-173304/workout-entitlements-admin-on-vr-today-2026-12-11.json`
  - SHA256 `c0a0afe43b81e1d7a0b14610d2f0eb640c68fd64ce251d79e10ab98683c28a58`.
  - Lines759–776: sanitized error stack and actual public next map. Lines899+: advancing clock. Lines1696–1753: actual request/recipe/500response failure correlation.
- Actual failure screenshot: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration/.tmp/integration-e2e/public-20261211-173304/failure-workout-entitlements.png`
  - SHA256 `7532bcbb8285b432f3edfd5ee2d49bd1ba4b8cf7af5614d227e880763a595d22`.
- Full run log: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration/.tmp/daily-dec11-2802-p0diag-profile-run.log`.
- Detailed recovery handoff: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration/.tmp/daily-dec11-2802-p0diag-handoff.md`.

ServedHTML SHA2561273da4702c5543202d693eff235ced90adb9c1ad0cc5d5571d0d802d968d846 and entrySHA25677798bb04af7e3c9e93b34c42ddec262c007f4470a9ff615627f2265a67d55fd were verified; approved exactlocalhost5173 origin forwarded Parent5197. Genuine owned-admin/native rendered Mixed picker and old controller-hold transport were exercised. No human browser/cookies, callbacks, fake readiness, seek, manual Resume or Pause/Exit fallthrough was used.

## Evidence limit and runner state

Actual descriptor expectedSHA2566022feb135f421a93e160b384671d0ac13db4bd594b14b4c24f5be894b1ffceb, transformlead1.3/gain0, native decoded48000Hz/stereo12051504frames are retained. Independent original byte count/hash is **not verified in this run**: observer records Assetpathinvalid because guest-memory metadata was used for a Mixed derived package. Do not reuse the old RC2 byte count as fresh evidence. Observer-onlyffa58f4a now reads the public active content snapshot's song.audio.filePath through public verified readAsset; syntax/diff checks pass, but it was not exercised by another consumed repeat. Runner86dfeb79 adds honestMixed enum/role guard, pending/clock/error observations and the identity-bound post-natural Home key. No product or artifact edits were made.

Tracker owner is session2802d279-c831-48b0-9e5f-df80b7b550d6; legacy keys `rc2-daily-{63ea,a83b,b7aa,18cc}-natural` and `rc2-cached-5e-natural-expert` now explicitly reference this diagnostic build. First natural song passes; second fails; remaining3pending:1/5 diagnostic functionality only. Final release, complete original-byte proof and physical Quest remain unaccepted.

## Exact cleanup and resume boundary

The established fixture verified all six owned actors deletedtrue, including revoked-token GET401 and owned-storage readbacks. No new API calls were made for this final handoff. Driverbash564exit1 and initial zero-actor failurebash559exit1 are collected. The one browser unit `aerobeat-daily-dec11-2802-p0diag.service` reads inactive/MainPID0/Resultsuccess; exact owner1310248/browser1310261 are absent. Bridgebash554 is killed and collected. Rechecked remote5173/9239 and local5297 ports are empty. ParentHTTPjob519 and shared SSH master were not touched.

Spark claim9d6d3c884b794213b7f2ac4db4d375f2 remains retained for C4. No full Daily repeat until the owning upstream Mixed/Rulebook correction. Upcoming renderer/controller/HUD Root artifacts alone do not clear this upstream failure. Await the owning fix and Parent's next approved check.
