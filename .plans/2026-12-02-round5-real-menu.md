# Real menu from the approved Round 5 design

Status: scope approved by Derrick, relayed by Coordinator on December 2 at19:04 ET. Coordinator confirmed the execution cutline at19:23 ET. Planning is active; production edits have NOT started. Targets0.1.3/0.1.4, after0.1.2 ships. Owner: menu integration Lead, session-4672642e-3b18-4eaa-b364-1df9269fb221. Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8. Epic: **aerobeat-web-assembly-zffk**.

## Current decision and next check

Design and kit intake are complete. Product ports remain held until0.1.2 shipment and Coordinator integration GO. Build the athlete-facing menu screen by screen from the extracted kit; do not ship the prototype or replace real services with its fake state. The first product check after clearance is one real Setup→Home→playlist preview→explicit Play→return journey in the shared theme world, against the registered final design and kit. Root cutover is not authorized by a source handoff or a published design revision.

At19:41, Layouts delivered the final green design pin **810b438a658032a76ecb5c4f4aae176bb31f3aec**, bundle **index-CCDNW_zl.js**; docs registration isc93d58d392d962d91b1bd2dea00449cd64822d77. Parent read its authoritative plan. Owner reports full actual public363 passed756/0, all72 flat/IWER checks passed356, and affected public370 passed five states/10images plus framing/chip checks; all owned QA processes/ports stopped19:35:54. These are design-review results, NOT production evidence. The final reference and subsequent extracted-kit contract are consumed; their exact library intake appears at the resume point below. Production edits still await0.1.2 shipment and Coordinator GO. No live src/menu edits are owned by this lane and no future-menu runtime/build acceptance is claimed.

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
- **Difficulty — agreed host contract Dec3 07:01:** consume Athlete Lead dda2cd23's isolated game hook from Bead3r8t.8/branch`athlete-fixed-difficulty`; do not implement its adaptive logic in the UI. Synchronous `game.setAthleteDifficulty('auto' | 1 | 2 | 3 | 4 | 5, {paid})` returns the normalized effective choice. Host derives `paid` only from real `state.athleteTier === 'paid'`, calls on selection/before Play/auth-tier changes, and renders the effective value. Guest/free/downgrade normalize toAutomatic. Game maps1–5 to existing Easy–ExpertPlus chart keys/stars2–6, snapshots the choice per song, skips adaptive mutations for fixed play, and marks activity using the backend-approved difficulty object, not the numeric UI control. An unavailable exact chart fails with `fixed_difficulty_unavailable:<key>`; show that real reason without silently substituting or reporting Play success. No new preference backend or UI framework is part of this handshake. The bounded client and confirmed server source handoffs below are ready but not integrated/deployed; neither is working published-product evidence. This is interface coordination only: our Options/root edits still require0.1.2 shipment and Coordinator GO.
- **Auth:** reuse `auth.signIn` and genuine Cognito code/S256 PKCE return handling. Existing `runDeviceSignIn` already uses `/v1/auth/device` and `/v1/auth/device/token`; move its code/local QR/pending/cancel/expiry states into common parts. The headset stays in its world during phone/browser approval. Preserve the explicit leaves-VR browser fallback and real callback return. No headset password form, fake code approval or new auth service is needed.
- **Domain ports:** replace rendering around existing Friends/My Music/DMCA controllers. Use a thin kit adapter where needed, not a second UI framework or new API/proof layer. Keep native browser handoffs explicit where the approved design requires them.

## Fixed-client handoff ready; integration held

Athlete Lead handed off the bounded client on Dec3 at07:52. Exact pickup order: product/runtime `a4dea6a`, docs `53cf3ba`, test `a0824fb`, and actually exercised runner correction `06689b1`. Branch `athlete-fixed-difficulty` is pushed clean at `b6e8e67`; parent-plan commits are separate. No pickup or production edit has been made here. Consume under the existing **zffk.3** Options integration after clearance; preserve this branch's VR height and SDK273 changes and rerun the actual combined tuple.

Owner's normal build/check passed in its separate QA assembly with all ten unchanged f9-based dependency guards. Source Node210/210 and focused33/33 passed. Full `npm test` is NOT green: after178 Node passes the existing layout-sensitive provenance harness resolved renderer c0a94f3 instead of445e1d1. Follow-up **3m6r** tracks this; it is not waived.

Read evidence: `/home/derrick/.dsh/projects/aerobeat/.athlete-fixed-evidence/qa-4d20d90e/RESULT.md`. Actual game source a4dea6a loaded `index-DqcMDLMF.js`; the index digest in that report is **SHA256**, not SHA1. Actual Flow/IWER fixed strong22/22 and weak22/22 passed; earlier Automatic strong17/17 and weak16/16 passed. Total77/77 is across the applicable executions, not one all-four oracle. Parent inspected fixed and next-Automatic native screenshots. These show real rendered gameplay, not genuine paid identity or server persistence.

Keep the limits: two URL-uncaptured HTTP404s remain unexplained, with version.json only a supported hypothesis; no zero-resource-error claim. Calibration0.06% is against an existing candidate, not an accepted golden. Boxing/webcam, unavailable-chart and other fixed-level built journeys, real account/server, published and physical-headset checks remain unproved. The source snapshot is not our SDK273 combined build. Host Options, actual tier changes, server compatibility and public proof remain to be integrated after release clearance. No frozen0.1.2, API or publication change is authorized by this handoff.

### Confirmed server contract and future proof owners

Backend6364dc40 directly confirmed on Dec3 at07:59: combined source `a997b81bfae58008dc14af2236e96c229cd46475` on `review/api-013-integration`, isolated worktree `/home/derrick/.dsh/projects/aerobeat/.wt-api-013-integration`. It includes birthday `34f842a` and fixed-mode `9e392e7` plus docs. It is **NOT DEPLOYED**. Backend reports237/237 and actual local HTTP16/16 with synthetic identity, not Cognito or a real paid-account pass.

`POST /v1/activity` accepts `difficulty: {mode:'automatic'}` or `{mode:'fixed', level:'Easy'|'Normal'|'Hard'|'Expert'|'ExpertPlus'}`. Missing difficulty is Automatic. A legacy string stays display metadata with Automatic semantics. Server resolves the account's actual paid tier and ignores body-paid/tier claims. Free/downgraded fixed requests return403 before activity/rating writes. Paid fixed play contributes normal activity/minutes/history/community, but returns the current rating unchanged and makes no R/sigma/sections/blend writes. Later Automatic blending excludes fixed durations. No Options endpoint or store is added.

Coordinator43415 explicitly assigns Backend the genuine-paid/free test-account setup and cleared live API proof; Athlete Lead dda2cd23 owns the fixed-difficulty check on the published combined game. This lane owns Options/tier integration and the final combined tuple handoff, not their deployments or private credentials. Coordinate one actual fixture/auth slot only after explicit release/Coordinator GO; preserve owned cleanup and unchanged global flows. No account, fixture, config or credential action is authorized now.

## Approved preview Issue handoff —0.1.3

Coordinator confirmed22:12 ET this lane owns **zffk.8**: preview **⚠ Issue** opens a four-choice kit chooser (profanity/offensive, broken map/song, copyright, other), then the matching allowlisted website form in a new tab. No form, submission, report storage or takedown action belongs in the game. Build on the new kit only after0.1.2 ships. Priority: final literal release login, then boxing review entry9be4, then this chooser.

DMCA Lead8f8 owns `/help/copyright/` and mocm; Friends owns ordinary forms. Both owners agreed the canonical contract: `/help/report/` with category `offensive|broken|other`, or `/help/copyright/` with category `copyright`; query keys `playlistId`, repeated `songKey`, and optional allowlisted `playlistSource=aerobeat|beatsaver`. No alias fields. URLs carry category and playlist/song identifiers only, never personal data, tokens or form text. Ordinary backend support remains pending after the release hold; a client form alone is not a working anonymous-submission claim. DMCA owns the narrowly approved released-playlist legal locator; it must not expose private/unreleased content, audio or charts. Existing preview data includes both API playlists and BeatSaver playlists; agree a small allowlisted source namespace before treating an ID as `/v1/playlists/:id`. Do not use an admin-list fallback in a public form. Current song keys are `provider:mapId`, with BeatSaver IDs lowercased.

The website should reuse the existing same-origin Cognito provider `getToken()` refresh contract rather than duplicate private storage parsing. Current key is `aerobeat.auth.cognito`; the game's separate device session takes precedence and need not supply a Cognito email. `/v1/me.email` is not promised by the integration contract. Optional editable email prefill and anonymous claimants remain the website owner's responsibility; no PII/token handoff through links or opener messages. Contract facts were read in the owning auth/api source and handed to DMCA. No product edits or new acceptance claims yet.

## UI Fidelity — final green Round 5, design revision 1

The authoritative registration is Layouts' `.plans/2026-12-01-menu-design.md` at docs commitc93d58d, source pin810b438. Round5 is **design revision1**, not revision5. Approval maturity is provisional; the shared tier is **structural**. This is native Canvas registration, not an executable DOM harness configuration. Empty CSS selectors do not waive token checks; production must bind the real Canvas/scene values and completed native input.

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
      - design/menu-layouts/build.mjs
    approved: 2026-12-02
    revision: 1
    git_commit: 810b438a658032a76ecb5c4f4aae176bb31f3aec
  viewports:
    desktop: { width: 1600, height: 1000 }
    vr_mirror: { width: 1280, height: 800 }
  states:
    - { state: setup-webcam-framing, tier: structural, mockup: { file: design/menu-layouts/src/screens.js, anchor: setupWebcam }, drive: 'Reference SHOTS framing; real camera permission and framing', selectors: {} }
    - { state: home-free, tier: structural, mockup: { file: design/menu-layouts/src/screens.js, anchor: home }, drive: 'Reference SHOTS home-free; real signed-in free Home', selectors: {} }
    - { state: playlist, tier: structural, mockup: { file: design/menu-layouts/src/screens.js, anchor: playlist }, drive: 'Select a playlist without pressing Play', selectors: {} }
    - { state: options-fixed-level, tier: structural, mockup: { file: design/menu-layouts/src/screens.js, anchor: options }, drive: 'Premium playlist Options, select Fixed1', selectors: {} }
    - { state: pause, tier: structural, mockup: { file: design/menu-layouts/src/gameplay.js, anchor: pause }, drive: 'Start a real workout and pause', selectors: {} }
    - { state: signin-device-code, tier: structural, mockup: { file: design/menu-layouts/src/screens-account.js, anchor: signin }, drive: 'Open genuine device sign-in in XR', selectors: {} }
    - { state: avatar-premade, tier: structural, mockup: { file: design/menu-layouts/src/screens-account.js, anchor: avatar }, drive: 'New-account Handle then Avatar', selectors: {} }
    - { state: birthday-day-editor, tier: structural, mockup: { file: design/menu-layouts/src/screens-account.js, anchor: age }, drive: 'Open Birthday day selection', selectors: {} }
    - { state: between-stats-a, tier: structural, mockup: { file: design/menu-layouts/src/gameplay.js, anchor: between }, drive: 'Finish a real song; workout option A', selectors: {} }
  real_app:
    build: NOT YET EVALUATED; actual post0.1.2 integration/root candidate and native Canvas bindings required
  human_gate: none
```

Use the existing72-state **SHOTS** inventory/fixture labels in `design/menu-layouts/tools/shots.mjs` and sibling `e2e.mjs` interaction checkpoints. Do not create a second state registry or import mock data/`__ml` hooks into production. The nine anchors above mirror the author's registration; all other selected SHOTS states are rule-covered by their screen builder/shared kit.

- **Visual anchors:** the nine registered states above. Generate fresh reference PNGs from source810b438 and actual production PNGs on the same host/viewport. The old144JPEGs/16diffs are7Qq illustrations, NOT current CCDN PNG goldens or production passes.
- **Rule-covered:** remaining selected SHOTS states; common panel/button/text/layout/theme rules and accepted avatar placeholders. Aqua supplies the visual reference; Aero keeps the layout/flow rules and its own approved theme suppliers, not Aqua colors. Structural lengths/radii use the declared ±1px bands, asserted colors are exact hex and font fallback is recorded.
- **Interaction-covered:** existing E2E checkpoints plus actual production mouse/controller/ray selection, real data/auth, mode/explicit Play, Back, same-world/XR lifetime, privacy/tier/rights locks, paging and cancellation. Preserve the three Home cards/no header, real registered native-target inset/nonoverlap, chip padding and intentional-selection-only Premium prompt. `part.target` is draw-state; test the actual registered hands target, not a copied rectangle.
- **Explicit gaps:** production comparisons/native bindings are not run; no approved mobile viewport, physical both-eye headset/performance evidence or final avatar art. Accepted placeholder avatars are not a missing-art blocker. Any complete notice-reader page absent from SHOTS needs an explicit existing reference/rule mapping before its port can pass. Later-version ports remain pending.
- **Not applicable:** between-stats B/C, prototype Mock/fake payment actions, Test-mode/footer and fake phone/camera scaffolding. Native input/hold guards remain applicable; never import the review's stock-target hiding loop as a new input controller.

Per affected state, retain actual screenshot, reference side-by-side, token parity table, diff artifact/metric and residual-delta list. Keep existing production5% golden thresholds/masks where comparisons apply; the approved structural baseline makes nonstructural pixel differences advisory, not a structural PASS. Do not mask a new control, repin around failure or treat a fresh candidate as an independent pass. Structural deviations/missing flows block the affected slice; below-tier drift is recorded for disposition. The authoritative baseline explicitly has **human_gate:none**: align this plan to it rather than add a new per-cut design-review gate. Existing Release gates and publication authorization are unchanged. No new screenshot dashboard or proof framework.

## Validation and live acceptance

Run the relevant existing unit tests and one genuine affected flat/VR path on the actual candidate as early as possible. Preserve b530231's lifetime regressions. Update selectors only for intentional approved control changes while preserving the functional assertion (for example, the real Friends target must still open Friends after theme replacement). Reuse unchanged domain/source proofs; Release applies existing relevant release/performance gates without relaxing them.

The live acceptance tracker remains owned by **session-4672642e-3b18-4eaa-b364-1df9269fb221**. Its current fo38/public build is not reconfigured to a future menu merely because this plan exists. At the future execution cut, query the latest revision and use actual candidate/build/reference with stable family keys for root navigation, mode/play, settings/auth, Friends/privacy, My Music and DMCA, split functional/golden and flat/VR states as needed. Preserve existing required scope; add only the current approved version's new rows. Keep later-version scope visible in its Beads. Source/local-built evidence is never relabeled installed; screenshots alone do not prove functionality. This plan does not duplicate the live matrix or declare a percentage.

## Current0.1.2 public smoke — separate and bounded

Hash repair6a9e007 is integrated as Release7846600/BPSfkvfe. Parent reports full frozen59-command unit/provenance PASS/223 Node cases0skip and actual Spark check/tuple/build/perf4PASS. Under separate **local-only GO**, this lane runs the existing53-step MyMusic+DMCA flow against an exact copied artifact, using the API owner's sanctioned existing fixture client and no global Cognito mutation. Actual affected flow finished20:54: main52/52PASS plus the exact existing localhost-omitted published help-document predicate separately1/1PASS at20:56. Preserve the main oracle's GAP rather than claim it printed53/53. Paid/free real playback, guarded copyright rehearsal and all owned cleanup pass. Evidence is build-bound under `design/integration-goldens/runs/local-release-7846600/my-music/`. All our clients closed; browser handed back to Release for fresh784 integration163+8 goldens. **Actual staged genuine hosted login passed4/4 at21:29 after explicit Release GO.** A first1/4 CDP response-body observer gap is preserved; the unchanged original four assertions passed after a read-only Response.clone observer correction, with no response replacement/token injection/profile writes. Subsequent Release-assigned native batch passed103/103 (auth+Friends44, birthday28, SMS31) against actual staged784/testb293,17 existing comparisons ≤2.34%. Both legacy strict cleanup FAILs are preserved; measured recovery removed only two exact owned rights rows and independently proved both fixtures/indexes absent, delivery flags OFF. Browser returned21:53. Durable staged evidence is `design/integration-goldens/runs/staged-release-7846600/`. This work is0.1.2 regression proof, not a future-menu port. Details, preserved early setup failures and cleanup live in the0.1.2 plan.

Reuse the SAME prepared real-menu runner, now copied from Spark to this repo's `.tmp/real-menu-signin.mjs`. Release explicitly directs a **Pico Node client → assigned Spark CDP**; no Pico Chromium, credentials/AWS stay on Pico and only go into the intended genuine Cognito website. No secret-bearing Spark environment/files or new fixture. Preparation added `PW_CDP_ENDPOINT`→`chromium.connectOverCDP`, retained optional remote `PW_WS_ENDPOINT`, and disabled local Chromium fallback. `node --check` PASS; Pico Playwright CDP API import PASS, no browser/credentials/AWS action. Evidence is written on Pico.

All four original checks are unchanged: real hosted PKCE/token exchange; exact callback return; actual rendered Account/paid state and expected build; real profile/API+game developer flags with completed adult/handle/rights, no setup bypass and zero page/console errors. Preserve safe screenshot/no raw secret logging policy. No token injection or intercepted navigation called login. Actual staged4/4 is functional hosted-login proof, not a golden comparison or future-menu acceptance. Exact root/immutable follow-ups remain Release-owned after real promotion and explicit handoff.

## Resume point

**Design and kit intake are complete; product ports remain held until0.1.2 shipment and Coordinator integration GO.** The root/mode/auth seam mapzffk.1 and final design pin are consumed. No new auth model or future product edits have been introduced.

Final library handoff received23:21: core/neutral `2dd21c1559133384ce9dc5c8ac2b84c050e5f06c`, contracts `5b6e536edc0a3502beeb77d0b5f6bcab66aa8f1f`, Aqua `ad53b0ebf80fd733f57237400f71c2d54a4f5a37`, Aero `6d13c3a1d87b648521c07c0035187b30b2211d91`. Parent read the current canonical `src/menu/README.md` and proof `6ea891939b97dd4dd7b8a084a9dc65592aa762e1`, at `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/.ui-fidelity/evidence/menu-kit-j1w4-native-reference-0fd3efb/parent-assessment.md`. Final source plan is `7effc5532cd40a90065b7330c6329d8ea575a3fe`.

Accepted library boundary: neutral15/15; Aqua desktop83tokens/24coords and IWER24/24; Aero desktop21/21+57 own rules and IWER25/25. Native2560 framebuffer orientation is5/5 for all candidate/reference pairs with unchanged thresholds. Canonical mirror failures are retained. Aqua99/99 reference parity and0% advisory diff; Aero's intentional appearance differences remain explicit, not whole-theme golden approval. This completes **zffk.2 intake only**: local-built primitive/reference/lifecycle evidence, NOT installed72screen, physical-headset, performance or human-glass acceptance. No duplicate browser/check was run.

Use createKit(menu,pc), stablekey/fresh nativeid, completed selection, set/redraw/remove/clear/reveal/dispose, kit-bound draw/tokens and actual native inset. Host owns routing, keypad and scroll state. Geometry changes remove/add; dispose before rebinding; destruction unsubscribes. Do not hide stock controls with setHidden(true), which also hides custom input. Keep one world/XR session: the standalone end/restart SDK example is not the production recipe.

Boxing review entry9be4 is complete: original public card chain7/7 plus separate new destinationd272/Cw8/8. Height+SDK273 source integration and affected native63/63/eight-golden proof are pushed64d92da; see the runtime-bugfix-pickups plan for exact tuples and limits. Dec3 06:20 Release canceled the prepared final Root4+immutable4 again BEFORE EXECUTION: literalRoot663 startup8908ms failed despite other checks. Release owns rollback1.1job672 and recovery; no final8 browser/auth/tunnel was started here and no shipment is inferred. Original staged4/4 and native103/103 remain their actual results, not final-root acceptance. The exact Athlete client and Backend server source handoffs above are ready but unmerged/undeployed; own host integration and all genuine paid/public proof remain pending under the release hold. Future-menu ports and Issue chooserzffk.8 await shipment/Coordinator GO. Live between-song freezeP1kpb9 remains VR-owned, separate from menu design.
