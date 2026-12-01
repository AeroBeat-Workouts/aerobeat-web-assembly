---
name: aerobeat-delivery
description: Use when building, testing, releasing, or recovering AeroBeat (the webcam + WebXR fitness rhythm game), including Lead assignments, E2E/golden/performance proof on the real build, theme or panorama production, playlist curation, cutting a release, or restarting AeroBeat work after sessions were lost.
---

# AeroBeat delivery

AeroBeat is a polyrepo under `~/.dsh/projects/aerobeat/`. The integration owner is
`aerobeat-web-assembly`. The plans below are the authority; this skill only points to
them and lists the rules that are easy to forget.

## Authority (read before acting)

- Verification standard: `aerobeat-web-assembly/.plans/2026-11-30-aerobeat-verification-standard.md`
- Release process: `aerobeat-web-assembly/.plans/2026-12-01-release-process.md`
- Theme kit and theme production: `aerobeat-web-assembly/.plans/2026-12-01-theme-kit.md`
- Public docs and recovery runbook: the `aerobeat-docs` repo, kept current by the docs gardener Lead.

## Rules that are easy to miss

1. **Prove on the real build.** Every feature or fix has its own E2E on real AeroBeat: the
   published `/review/` URL, emulated Quest (IWER) for VR, and a fake webcam for camera
   play. Screenshot goldens default to a 5% diff tolerance and stay candidates until Derrick
   accepts them. Performance is checked under emulated Quest 2 (CPU and GPU throttled).
   A source-only pass is not acceptance.
2. **Never change scenes.** Menu, gameplay and results share one theme world, in VR and in
   2D alike. The only transition allowed is a fade to black when swapping themes in VR.
3. **Releases.** Semver starting at 0.1.0. Candidates live on `release/<version>` with a
   tuple file of pins. Freezes happen at fixed times. Staging lives under `/review/` on
   aerobeat-workouts.com. Each release is a GitHub Release on aerobeat-web-assembly with
   the game assembly as its artifact. Published releases are never overwritten; to roll
   back, re-promote the previous release.
4. **Themes.**
   - If it moves, it isn't in the skybox: water, fireworks, snow and trains are real
     geometry or sprites.
   - No humans or animals.
   - Inspect the panorama seam at fov 30: no smears, clones or patch edges.
   - Cloud type must match from horizon to zenith.
   - No transparent or partial buildings.
   - Check menu contrast against real screenshots, using the worst pixels behind the text.
   - Match the panorama viewpoint height to the athlete's eye height.
   - Stay within the Quest 2 budget.
   - Use generic names, never trademarks.
5. **Licensing.** Code is MIT; art, docs and branding are CC BY-NC 4.0; bsgen is AGPL-3.0.
   Use only commercially safe models and data sources (e.g. FLUX.2 klein, Apache-2.0,
   and Wikidata, CC0; not FLUX.1-dev or TMDB free).
6. **Shared hardware.** Sparks are coordinated through the chip Spark Center Coordinator,
   with nightly backfill 00:00–06:00 ET. Cookie is Derrick's machine, so free it when
   asked. Pico runs one browser at a time.

## Roles

- Pico is the AeroBeat Coordinator and assigns Task Leads.
- Leads own these areas: menu themes; VR gameplay; menu integration; bsgen and the API;
  playlist curator; playlist reviewer (judge-only); athlete score; theme kit; boxing map
  research; release; docs gardener.
- If Leads are lost, restart from the recovery runbook in `aerobeat-docs` and the plans above.
