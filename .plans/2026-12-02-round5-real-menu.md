# Real menu from the approved Round 5 design

Status: scope approved by Derrick, relayed by Coordinator on December 2 at19:04 ET. Coordinator confirmed the execution cutline at19:23 ET. Planning is active; production edits have NOT started. Targets0.1.3/0.1.4, after0.1.2 ships. Owner: menu integration Lead, session-4672642e-3b18-4eaa-b364-1df9269fb221. Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8. Epic: **aerobeat-web-assembly-zffk**.

## Current decision and next check

Build the athlete-facing menu screen by screen from one extracted kit. Do not ship the prototype or replace real services with its fake state. The next executable check is to consume Layouts' final green Round5 pin and Themes' bounded kit contract, then exercise one real Setup→Home→playlist preview→explicit Play→return journey in the shared theme world. Root cutover also requires0.1.2 shipment and Coordinator integration go. A published design revision is not the final green pin.

At19:15, Layouts reported810b438 published but its full public rerun still active after the Home hit-overlap repair. Final pin, state inventory and viewports are pending. Themes is waiting for that pin before extraction. No live src/menu edits are owned by this lane; current source is clean/pushed9b7f3e9 before this planning change. No future-menu runtime or build acceptance is claimed.

## Scope and ownership

- **Layouts81394790** owns the final Round5 design truth, canonical files/state inventory and reference captures. Preserve selected card→preview→explicit Play, account/new/returning paths, the intentional Premium-selection prompt, pause/Music and the approved framing screen. Use between-songs option **A (workout)**. Avatar placeholders are explicitly accepted.
- **Themesf68f86c2** owns `src/menu/kit/`, `theme.parts` and neutral defaults: Aqua first, then Aero, with genuine boundary checks. Its handoff supplies component/input/navigation/lifecycle contracts. Do not duplicate this extraction or edit its primitives concurrently.
- **This lane** owns integration adapters/controllers-to-parts wiring, screen renderers, root page/build entry and affected-flow proof. Ordinary workers may port independent screen families after the common contract is stable. Parent owns shared navigation/lifetimes and consolidation.
- Friends, My Music and DMCA Leads retain their service/domain behavior and exact public feature journeys. Their handoffs do not transfer native assignment authority. Coordinate source conflicts through the Coordinator.
- Release owns candidate assembly, fleet/browser scheduling and publication. No automatic root/review publication follows a source merge.

## Non-negotiable behavior

Menu, gameplay and results stay in one active theme world, in flat and VR. A screen change does not create a new app, camera or XR session. The only scene transition is fade-to-black for a VR theme swap; do NOT port the prototype's flat theme crossfade. Preserve hosted flat/VR Play and return, including async cancellation and the repaired stable kit-host rebinding/disposal fromb530231.

Use the real API/controllers, actual content/score and genuine login. Round5's grey Mock controls, fake payments, Test-mode/footer tools and fake completion are review aids, not new athlete features. Do not add new billing, auth protocols, delivery providers or gameplay rules. Existing consent, rights, teen locks, tier restrictions and API-only developer flag remain binding; email/SMS delivery stays OFF. Approved framing presentation does not authorize bypassing the game's actual input/calibration readiness.

Keep both bundled themes and existing reachable features. Aqua-only extraction is an intermediate check, not permission to remove or leave Aero unstyled. An unported screen remains its existing implementation temporarily; never run two renderers for the same screen or retain a permanent old/new fallback. Delete each replaced rendering path after its replacement passes. Delete the shared vendored mock kit only after its last consumer moves.

## Confirmed slices

| Slice / Bead | Target | Product change and smallest genuine check |
|---|---|---|
| Reference + kit, **zffk.2** | prerequisite | Register final green design pin, structural fidelity inventory and kit contract. Consume, do not re-extract, the shared parts. Verify mounting, input and disposal at the real menu boundary. |
| First vertical slice, **zffk.3** |0.1.3 | Setup/Home/search, playlist preview/Options and real Flow/Boxing; Settings/Account/sign-in controls accessible in-headset. Reuse hosted Play, framing/readiness, pause/Music, workout-between-songs, results and explicit return. Flat mouse plus real IWER/controller path: selection never starts Play; each mode starts the actual matching authored chart; unavailable legacy charts show the real reimport reason. Verify Back and world/app/XR lifetime. Then make the root use this page composition, not a second implementation. |
| Friends + privacy, **zffk.4** |0.1.3 if green; otherwise explicit0.1.4 cut | Move Friends onto common parts without changing controller/API behavior. Preserve invite, feed, sharing, immediate privacy on/off, categories/searchability and teen locks. Real flat/VR select, privacy destination, Back and async-retirement regression. |
| My Music / remaining Library, **zffk.5** |0.1.4 | Move Songs, Add song, My playlists and Shared with me onto common parts. Preserve paid/free/guest destinations, actual generation/status, rights, playback/share/removal and sanctioned native file-picker/browser handoff. Check one owned upload/play/share flow plus free shared playback; no fake payment or generation success. |
| DMCA reader, **zffk.6** |0.1.4 kit port | Keep the whole notice and all pages readable with real flat/VR paging and Back; removed content remains unplayable. Reuse the approved reader/controller and owning API notice ID. No stored-message backfill. |
| Documentation + release proof, **zffk.7** | each cut | Update owning README/root-vs-embed, mode/settings/login instructions and screen migration status. Register actual-build acceptance, reuse unaffected proof and run affected existing checks. Coordinator-led publication, then bounded exact-public-build smoke. Final cleanup removes unused mock-kit imports/files. |

These are confirmed release cutlines, not a promise that every screen is green by a date.0.1.3 is a partial migration; do not call it the complete Round5 menu. Keep remaining0.1.4 scope explicit rather than silently dropping it.

**Previously approved0.1.3 features are not postponed by their later visual port:** merge Friends privacy5723980/product11d1a46 via **aerobeat-web-assembly-693c**, and DMCA reader4c92bc8/product7056ab3 plus owning API d35e2a5 via **aerobeat-web-assembly-tme9**, after0.1.2 ships. Preserve their existing real behavior while changing rendering. The Friends and DMCA kit-port Beads depend on those feature Beads. Root execution depends on **aerobeat-web-assembly-sndk** (0.1.2 release), not closure of the broader fo38 acceptance umbrella.

## Reuse the existing seams

- **Page, not SDK side effects:** root `index.html` currently mounts only `<aero-game>`. Reuse `integration.html`'s complete page mount/styles and pinned integration build path for the root artifact. Merely appending app.js to bare root HTML is insufficient. Keep the exported, parent-sized/reconnectable SDK in `src/index.js` usable without a page/menu/auth bootstrap. Reuse the existing build/rename packaging pattern; coordinate the root release entry with Release.
- **Mode:** in-world controls await `game.selectGameplayAxes('flow_colliders_v1')` or `game.selectGameplayAxes('boxing_collider_v1')`. Reflect the real selection/error and existing pre-import preference; do not build another conversion/mode model. Mode selection is menu-only for this slice, not a new mid-run promise.
- **Auth:** reuse `auth.signIn` and genuine Cognito code/S256 PKCE return handling. Existing `runDeviceSignIn` already uses `/v1/auth/device` and `/v1/auth/device/token`; move its code/local QR/pending/cancel/expiry states into common parts. The headset stays in its world during phone/browser approval. Preserve the explicit leaves-VR browser fallback and real callback return. No headset password form, fake code approval or new auth service is needed.
- **Domain ports:** replace rendering around existing Friends/My Music/DMCA controllers. Use a thin kit adapter where needed, not a second UI framework or new API/proof layer. Keep native browser handoffs explicit where the approved design requires them.

## UI Fidelity — registered intent, final pin still required

Layouts'19:15 handoff specifies provisional **structural** tier. Do not substitute exact/freeform or claim design PASS before the final green reference is registered. Canonical source files discovered below are NOT yet a frozen reference. Complete the exact commit, author-supplied viewports, state anchors and drive/semantic target map in zffk.2 before any production port.

```yaml
ui_fidelity:
  design_truth:
    repo: /home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-layouts
    files:
      - design/menu-layouts/src/kit.js
      - design/menu-layouts/src/screens.js
      - design/menu-layouts/src/screens-account.js
      - design/menu-layouts/src/screens-music.js
      - design/menu-layouts/src/gameplay.js
      - design/menu-layouts/src/main.js
    approved: 2026-12-02
    revision: 5
    git_commit: PENDING_FINAL_GREEN_PIN_FROM_LAYOUTS
  viewports: PENDING_AUTHOR_CANONICAL_VIEWPORTS
  states: PENDING_PINNED_STATE_INVENTORY_AND_DRIVE_MAP
  real_app:
    build: existing pinned integration composition, then approved root release entry
  human_gate: before publication of each migrated release cut
```

Coverage inventory to bind to that pin:
- **Visual anchors:** Setup/Home, selected playlist/Options with Flow/Boxing, Settings/Account, flat and VR sign-in, Friends/privacy, each distinct My Music tab, complete DMCA reader, pause/Music/workout-between-songs/results.
- **Rule-covered:** shared panel/button/text/layout/theme rules, both supported themes, accepted avatar placeholders and repeat rows. Structural bounds use the declared ±1px bands; asserted colors remain exact hex. Record font fallback explicitly. Bind actual kit/theme rules, not guessed tokens.
- **Interaction-covered:** actual mouse/controller/ray selection; selected card never autoplays; explicit Play/mode; Back/return; same-world/XR lifetime; real auth/onboarding/consent; tier/privacy/rights/removal locks; paging and cancellation.
- **Explicit gaps:** final pin/viewports/drive map; any state absent from the final Round5 inventory (especially complete notice-reader pages) must receive an explicit applicable reference/rule mapping before its port can pass. Later-version screen ports remain pending, not implicitly covered.
- **Not applicable:** prototype Mock/test footer, fake payment/debug toggles and placeholder server actions. Accepted avatar placeholders remain applicable design, not a gap.

Per affected state, retain actual screenshot, reference side-by-side, token parity table, diff artifact/metric and residual-delta list. Use existing project runners, unchanged5% golden thresholds/masks where comparisons apply, and the declared structural disposition. Do not mask a new control, repin around a failure or treat a fresh candidate as an independent pass. Structural deviations/missing flows block the affected slice; below-tier drift is recorded for disposition. Human reviews the artifacts before publication. No new screenshot dashboard or proof framework.

## Validation and live acceptance

Run the relevant existing unit tests and one genuine affected flat/VR path on the actual candidate as early as possible. Preserve b530231's lifetime regressions. Update selectors only for intentional approved control changes while preserving the functional assertion (for example, the real Friends target must still open Friends after theme replacement). Reuse unchanged domain/source proofs; Release applies existing relevant release/performance gates without relaxing them.

The live acceptance tracker remains owned by **session-4672642e-3b18-4eaa-b364-1df9269fb221**. Its current fo38/public build is not reconfigured to a future menu merely because this plan exists. At the future execution cut, query the latest revision and use actual candidate/build/reference with stable family keys for root navigation, mode/play, settings/auth, Friends/privacy, My Music and DMCA, split functional/golden and flat/VR states as needed. Preserve existing required scope; add only the current approved version's new rows. Keep later-version scope visible in its Beads. Source/local-built evidence is never relabeled installed; screenshots alone do not prove functionality. This plan does not duplicate the live matrix or declare a percentage.

## Current0.1.2 public smoke — separate and bounded

Coordinator19:07 requested readiness for approximately19:45 staging, not permission to start a browser. Athlete Leaddda2 has accepted the published dev-panel check. Release19:25 clarified phaseA: nine Git fixtures failed because Spark's shim overwrote their fixture transport; corrected fixtures now pass9/9. The frozen validator now stops at Aqua-theme ls-remote because GitHub HTTPS authentication is absent. Coordinator owns the credential-transport question; no gate waiver or secret copy. Staging ETA is adjusting: **no go yet**. Release will supply exact public target, embedded build and sequential Spark/browser handoff. Ordering is athlete dev-panel proof first, then this lane's genuine login/menu smoke.

Reuse Release's already-prepared `.tmp/real-menu-signin.mjs` on assigned Spark, documented in the project's `.tmp/owned-dev3-qa-20261202/real-menu-signin-prep.md`. Existing completed adult/handle/rights dev3 only; secure Pico-to-runtime credentials, no values in chat/logs, no AWS/new fixture. Four checks: real hosted PKCE/token exchange; exact callback return; actual rendered Account/paid state and expected build; real profile/API+game developer flags with no setup bypass and zero page/console errors. No token injection or intercepted navigation called login. Only those affected public checks; reuse unchanged proof. The preparation is syntax-checked but NOT actual acceptance. Exact root/immutable follow-ups wait for real promotion and explicit handoff.

## Resume point

Read-only worker00d4feec completed the root/mode/auth seam map and closed **zffk.1**; parent checked the actual mode and device-sign-in implementations. No product files, builds or browsers changed during planning. Coordinator confirmed the cutline at19:23: no new auth model, and no edits before final green pin, kit contract and0.1.2 shipment. Next: consume those handoffs when available, without altering0.1.2. First execute the authorized published0.1.2 smoke when Release supplies actual staging and browser go. Then begin the approved future-menu cut only after its prerequisites clear.
