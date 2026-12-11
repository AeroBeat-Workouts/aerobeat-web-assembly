# Option A client: direct BeatSaver source audio

## Approved scope and next check

C4 assigned Lead467 on December11 2026 00:24ET. Implement Content SDK and Root together; LOCAL code, unit/integration tests and a NEW local build only. No rollout, deploy, live provider/API/model work or frozen R18b QA restart. Bead `aerobeat-web-assembly-hxul5` is the client execution child of Backend2-owned umbrella `aerobeat-web-assembly-m3i4e`. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8.

Next passing check: normal Root package preparation consumes a strictly verified exact BeatSaver ZIP/audio, renders nonzero source edits once, and exports native packages bound to actual rendered bytes. Test missing/mismatched source and denial; preserve paying uploads/YouTube and conditional recipes. Source-only/local-built evidence does not imply paired installed playback. No UI design change; visual fidelity N/A for this transport/audio slice.

## Owning contract

Backend2's `.paired-014-recordings-service/.plans/2026-12-10-beatsaver-source-audio-contract.md` and `.plans/2026-12-10-beatsaver-spark-prebake.md` are the paired wire authority. Retain existing v1 schemas. Strict BeatSaver source: provider, canonical mapId, archiveSHA256, actual Published40-hex sourceVersionHash, exact sourceDownloadUrl, original full entry, serverDelivered=false; audio verify is SHA256, never duration. Source ZIP goes DIRECT to BeatSaver through existing vendor client, never AeroBeat audio proxy or preview substitution. Legacy basename resolves through matching archive Info declaration, not extension guesses.

Preserve source leadSeconds/gainDb. SDK99c97b9 uses one stored rounded-ms lead and gain rounded to two decimal dB, followed for nonzero gain by a linked-channel lookahead limiter (ceiling0.891, maximum5ms anticipatory ramp,50ms exponential release, no auto-level). It adds or drops no frames. This is not FFmpeg's adaptive state machine: the actual synthetic200-frame comparison measured maximum absolute PCM difference0.088341. Backend2 confirmed no timing/wire objection at00:46ET. No waveform or Ogg byte parity is claimed. Real bundled stb_vorbis decodes original-rate Ogg; wasm-media-encoders/libvorbis encodes quality6. Bind the actual rendered SHA and recompute native package hashes and musicalVariants bindings. Original selected bindings must validate before rebinding; legacy native audio hashes need not equal original-source SHA.

## Work lanes

1. SDK coder: `aerobeat-web-content-authoring/src/generated-assembly.js`, focused tests and SDK docs/owning plan. Validate strict BeatSaver manifest; resolve/test DSP; real render/export path and binding rehash. Current main branch; preserve unrelated `.beads.gate.lock`.
2. Browser-codec coder: Root browser decoder/Vorbis encoder adapter plus focused tests/dependencies/docs. Public interface decode(Uint8Array)→PCM and encodeVorbis(PCM,{quality})→Uint8Array matches SDK injection. Real supported encoder, no fake Ogg or unsupported WebCodecs assumption. Document Quest2 memory/performance limits without hardware claim.
3. Parent467: Root `api-content.js` acquisition/orchestration, pinned version/archive/entry/audio checks via existing provider; unchanged private providers and recipe behavior. Integrate SDK/codec, run focused cross-boundary regressions and new-output local build. Never overwrite `dist-dec10-menu-ux-r18b` or raw frozen evidence.
4. Documentation and handoff: update affected READMEs and both owning plans, commit/push explicit owned files/current branches; report exact commits, actual checks/build, codec/limiter decision and remaining paired runtime gap to C4. No extra framework/provenance gate.

## Validation and acceptance

Use existing SDK generated-assembly/selected-binding tests and Root API-content/preparation/recipe/upload tests plus regression fixtures exercising actual imported code. Codec fixture must exercise actual decode/encode implementation, not just supplied fake callbacks. Local build must consume changed SDK/codec source into a fresh named output. No browser/hardware/live AWS/provider work in this assignment. Standing145 acceptance rows and three frozenR18b findings remain unchanged; new client delivery evidence is source/local-built only, tracked by Lead467's native acceptance tracker without claiming old rows passed. Screenshot N/A for nonvisual transport assertions.

## Authorized disabled-target bridge

C4 separately approved the minimal Root bridge at00:30ET. Bead `aerobeat-web-assembly-9ruq9` owns it. The returned `addTarget` drawing handle now reads and writes the actual native hands target's `disabled` flag using Boolean coercion; disabling clears native hover and returned hover/arm. No picker, keyboard depth, scroll, layout or per-frame reset changes. Supplier Lead92 separately published `5ebed6be`; Root's existing UI supplier pin is intentionally unchanged because jumping to that supplier head also imports unrelated history. C4 owns the later paired integration decision. Source tests exercise the actual runtime method and native ray picker: a disabled nearer plane does not intercept the enabled farther target; a fresh re-enabled hold selects normally. `node --test test/menu-kit-core.test.js test/menu-hands.test.js`:75/75PASS, zero skipped, log `.tmp/option-a-disabled-bridge-tests.log`. Actual affected search/keyboard hover/hold and all frozen findings remain open.

## Local checkpoint — December11 00:56ET

- SDK worker62cfa74e, Beadfotdc: pushed99c97b9 on SDKmain; strict source, limiter and actual decode/render/Vorbis/native selected-hash tests pass. Parent coupled native check remains next.
- Codec worker399809a0, Beada5llz: pushed67121f5e;5/5 real codec/independent local FFmpeg checks pass; Bead closed. Dependencies are stb-vorbis0.0.8 and wasm-media-encoders0.7.0, no LGPL codec-parser dependency. Memory and performance limits are in Root README.
- API regression workeree604720, Bead6pteo: pushed9444aa7e;80/80 pass after normal SDK refresh. Uses real bounded ZIP, original Info declaration and independently computed archive/audio/version digests; no global acquisition shim. Upload/YouTube and conditional recipes remain covered. Bead closed.
- Parent changed direct source acquisition, API orchestration and hidden Root native preparation gate. BeatSaver source uses existing memory-family worker rebinding, never original encoded JSON; private server-final fast path remains unchanged. Authoring supplier is pinned to99c97b9/tree d0eedc064e6d4ac4380e79856af037bb8491388e through normal supplier staging.
- Actual integration Vite build succeeded in1.92s/1560modules at `.tmp/option-a-client-build-20261211-0555`. It includes actual embedded-WASM decoder/encoder chunks. Candidate is Root9444aa7e plus parent product edits; no deployment/browser/device test. Known PlayCanvas Node-worker externalization and large-chunk warnings remain.
- Exact resume: finish one nonzero real-codec API→actual Root method→native family/public ContentSDK regression using existing test seams, run impacted existing/static checks, publish separate bridge commit and final source commit, record native tracker evidence and hand exact local-only results to C4. Do not rerun frozen QA or change unrelated supplier pins.

## Startup facts

Root starts at26397549/menu-integration with only foreign013 plan, :memory:.ses and retained dist directories dirty/untracked. SDK starts main synchronized with origin, only foreign `.beads.gate.lock` untracked. FrozenQA complete157/157 and48actors clean; all owned browsers/servers/tunnels stopped; C4Spark claim untouched. A7 cold partial/corrected automated cold oracle, space-ray and clipped first-row defects remain OPEN/out of this slice; Lead92 separately owns UI-side space work.
