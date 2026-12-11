# Actual 5E source decoder failure — causal diagnosis

Bead: aerobeat-web-assembly-6l0f1, discovered from aerobeat-web-assembly-jwr2w. Owner: codec-399809a0. Current branch: menu-integration, baseline c6c112c9. Only codec module, its existing tests and this diagnosis are owned; dependency edits require parent coordination. Parent owns full RC build and actual browser verification.

## Exact observed failure

The actual RC1 IWER cached5E journey reached genuine Preview → Expert → Workout, then failed convert with `Unable to decode Ogg Vorbis source`. Log: `.tmp/paired-option-a-rc1-cached-5e-live.log` lines128–131. This is not a playback success.

Read-only ordinary installed `GET https://api.aerobeat-workouts.com/v1/maps/beatsaver/5e/package` supplies the exact source manifest. The existing `acquireBeatSaverSourceAudio` downloads the official ZIP directly, validates archive SHA, Published hash, Info-declared entry and audio SHA. It acquired `song.egg`, 3,340,629 bytes, SHA256 `439bccdbfdf1ba14abe955dc6faf67b9c011183b9dec639630d0af0935b31561`. No `/audio`, preview, new pick or model job was used.

Calling the unmodified adapter on those bytes under Node reproduces the exact error. Its cause is `Failed to decode Ogg Vorbis stream` from stb-vorbis0.0.8. Reproduction inputs/results remain local in `.tmp/codec-5e-diagnosis/`; original music is not added to Git.

## Expected behavior and execution path

Verified original Vorbis → actual decoder PCM at source rate → SDK lead/gain edits once → real quality6 Vorbis → native package/hash bindings. A valid full decode must not be discarded solely because the final container position exceeds the actual decoded frame count. Do not pad invented samples, mutate verified source headers or change package validation to make it pass.

Actual path: package audioManifest → existing verified-source acquisition → generated-audio-codecs.decode → StbVorbis.decode → WASM vorbis_decode → wrapper rejects result → generic adapter error → foreground convert failure. SDK source calls the injected decoder before its existing edits; no SDK or acquisition change is required for this failure.

## Root cause (confirmed before product edits)

The container's final granule declares 9,146,623 frames (207.406417s at44100Hz), but successful decoding produces 9,146,560 frames, a63-frame difference. Upstream stb_vorbis native diagnostic reports sample rate44100, channels2, expected9146623, decoded9146560, decoder error0. Independent FFmpeg emits73,172,480 bytes of stereo float32, exactly9,146,560 frames. Actual metadata identifies Vorbis encoded by VLC media player.

The stb-vorbis0.0.8 C wrapper explicitly returns NULL whenever `expected_samples != 0 && sample_count < expected_samples`, even with no decode error. Its public JS wrapper converts that NULL into the observed generic failure. Source inspected: upstream wasm/vorbis_wrapper.c lines166–191 (upstream current source matches the reproduced behavior). Independent actual libvorbis WASM via @wasm-audio-decoders/ogg-vorbis0.1.20 returns44100Hz/stereo/9146560frames/errors[] on the same original bytes.

## Alternative hypotheses and prior coverage

- Fixed/default heap ceiling: disproved. Initial heap is17,891,328bytes, but a210-second synthetic44100Hz stereo file decodes9,261,000frames successfully and heap grows to203,423,744bytes. Manually growing memory diagnostically also does not fix5E. No private-export memory workaround is proposed.
- Browser loader failure: not necessary to explain this failure; Node reproduces it on exact verified source bytes. Actual RC2 remains required to verify browser integration.
- Unsupported codec/extension: disproved by Vorbis metadata and successful independent decodes. `.egg` is a filename, not a different codec.
- Corrupted acquisition: archive/version/audio SHA all validate through the existing vendor path; independent decoders emit actual PCM.
- Earlier short synthetic tests: they generated end granules matching decoded lengths, so they could not exercise this valid-source/container discrepancy. No earlier attempted product fix exists in this pass.

## Minimal reproduction and proposed verification

Run the unchanged adapter on the exact locally acquired5E source. It fails. Use a bounded synthetic actual-Ogg regression with an end granule exceeding the physically decoded sample count, matching this container condition without redistributing the music. The regression must fail before the fix, then decode nonzero aligned PCM afterward without fabricating granule-length padding. Retain existing real encoder/decoder, quality6 and caller-abort tests. Re-run exact original bytes after correction and record rate/channels/frame count plus output encode/decode results. Parent then runs a fresh RC2 and the same real cached5E native journey.

## Recommended smallest correction / unknowns

Replace the overly strict public decoder implementation with an actual browser decoder that exposes successful PCM and error reporting for this source condition. Do not weaken source hashes, native validation or DSP. The tested libvorbis WASM replacement works, but its codec-parser dependency is LGPL-3.0-or-later (wrapper MIT/libvorbis BSD), so dependency ownership and that concrete distribution tradeoff are pending parent decision before product edits. Avoid private exports, patched verified input, fake PCM or a new worker protocol.

No browser/hardware run is authorized here. Full-song decode still has significant memory and synchronous work; no Quest heap/frame-time budget is established. This diagnosis disproves the fixed17MB-heap hypothesis rather than turning it into a new limit.

## Debugging record

Problem: real verified5E cannot enter source preparation.
Observed symptom: adapter throws Unable to decode Ogg Vorbis source; cause Failed to decode Ogg Vorbis stream.
Root cause: stb-vorbis0.0.8 rejects successful PCM when actual decoded count is63frames below container end granule.
Evidence: exact SHA input; native stb error0/9146560frames; independent FFmpeg and browser-capable libvorbis WASM agree.
Failed approaches: diagnostic heap growth does not fix5E; matched long synthetic stream succeeds.
Corrective action: pending coordinated actual-decoder replacement, not source/PCM padding.
Verification test: bounded mismatched-end-granule real Ogg regression, exact5E before/after and existing codec/cancellation tests; parent realRC2.
Related files/components: generated-audio-codecs.js, generated-audio-codecs.test.js, stb-vorbis public wrapper.
Remaining uncertainty at diagnosis: dependency/license approval, final regression implementation, actual browser and Quest performance.

## Correction and observed after-results (07:08ET)

Parent approved minimal dependency ownership after the capability failure was established. Replaced stb-vorbis completely with pinned @wasm-audio-decoders/ogg-vorbis0.1.20 and its actual libvorbis WASM decodeFile API. There is no legacy fallback, private-export call, source-header rewrite or PCM padding in production. Decoder errors remain failures and per-call decoder state is freed in finally. Encoder, SDK, acquisition, DSP, AbortSignal and supplier pins are unchanged. npm used only --ignore-scripts --no-audit --no-fund; unrelated renderer lock metadata churn was removed.

License: decoder/common wrappers MIT; libvorbis BSD; codec-parser2.5.0 LGPL-3.0-or-later; @eshaz/web-worker Apache-2.0; simple-yenc MIT. These are locally bundled public dependencies, not a runtime CDN. Parent release documentation must carry appropriate upstream license/source/relink notices; README ownership remains with parent. No new COOP/COEP, browser FFmpeg or worker protocol is required.

Actual-format regression constructs a bounded synthetic real libvorbis Ogg and adjusts only its test end granule/CRC to63frames beyond the physically decodable count, matching the5E failure condition. The focused regression FAILED before the fix with exactly Unable to decode Ogg Vorbis source, and PASSES afterward with33344actual frames, not33407padded frames. It checks aligned nonzero stereo PCM. The full existing codec suite PASSES7/7 with zero skips, including independent FFmpeg and real encoder cancellation. JSDoc and public-import checks PASS.

Exact original source after-fix: SHA439bccdbfdf1ba14abe955dc6faf67b9c011183b9dec639630d0af0935b31561, sample rate44100Hz, channels2, decoded9146560frames. The source container duration remains9146623/44100; that metadata is not rewritten. This63frame (1.429ms) difference is agreed by native stb, FFmpeg and libvorbis, so padding to9146623would fabricate samples.

Ran the existing SDK applyGeneratedAudioEdits on actual decoded PCM with lead0.5/gain3.2 once:22050lead frames, resulting9168610frames. Actual quality6 encode returned3,911,718Ogg bytes; its actual SHA in this run is846197b8990cc6ddeea1ad82fec337ea886b493428d93d31426b4e149c4c5d96. Decoding that output returns exactly9168610frames. Results: `.tmp/codec-5e-diagnosis/after-result.json`. Ogg serial variation means future output SHA need not match this observation. This Node run took4.79s; it is not a Quest throughput or frame-budget measurement.

Actual source and decoded music remain ignored under .tmp only; no copyrighted audio is committed. Because heap is not the cause, adding a long allocator regression would not protect this failure. The210-second synthetic diagnostic already disproved the proposed fixed-heap limit. Full-song memory constraints remain: multiple full PCM copies, decoder WASM/parser scratch, DSP and encoded output may coexist. Do not infer safe Quest limits from this local pass.

Next executable check: parent builds freshRC2 through normal supplier staging and repeats genuine cached5E Preview→Expert→Workout→native Play; if successful, submits the single approved EC2cold case. No browser, hardware, model, server or supplier changes were performed by this coder.
