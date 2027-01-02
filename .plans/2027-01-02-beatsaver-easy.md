# BeatSaver Easy — wjxyb / #2726

Complete on Latest, Jan 2 at 10:41 AM ET. Easy always appears for BeatSaver. A song needs an original Easy chart to enable it. A playlist needs at least one eligible original; other songs use AeroBeat Easy. This follows Derrick’s 8:45 AM ET clarification.

Owner pico/session-35d53c5f-53f6-4d0f-b3d0-355ef2e23814. Acceptance keys: easy-playlist, easy-song, easy-provider. Server dependency 4397v/#2587 passed its separate smoke check.

## Delivery and checks

- Assembly 39f9e9241 and UI 842caf3 on feat/easy-wjxyb added level 1 to original inventory, picker controls, song overrides and package requests. Updated menu tests and UI README. 81cf integrated after #2723 and installed e41e39fd0 with embedded UI c5aa16b, bundle BAtXzgd5, with bb75 approval. No RC or Live promotion.
- Menu kit and 217 targeted tests passed. With pinned suppliers, 399/400 broader checks passed; the queued-start source regex also failed on unchanged 012ee369c.
- Independent reviewer 63aeabb9 cleared the isolated build. Fresh reviewer 7ef2bf30 checked 15 integrated screenshots and both reports. No actionable defects. The integrated song already inherited Easy, so the installed check also started from Auto.
- Three silent emulated Quest 2 journeys loaded installed Latest Game with synthetic APIs. All 3 picker checks passed. The song override changed Auto to BeatSaver Easy and requested difficulty 1 for 26f95. Mixed and absent inventories showed the correct fallback, provider messages and disabled controls without hover. No page errors. Package requests were intercepted; no playback or physical headset claim.

Pico evidence: phone-proof-driver/bs-35d5/wjxyb under the AeroBeat workspace. See integrated-mixed, integrated-absent, installed-override, installed-mixed and installed-absent for screenshots and report.json. The separate catalog backfill pf8bp is not part of this picker change.
