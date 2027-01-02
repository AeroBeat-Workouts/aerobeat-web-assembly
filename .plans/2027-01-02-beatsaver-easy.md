# BeatSaver Easy — wjxyb

In progress. Coordinator bb75 approved Jan 2. Derrick clarified at 8:45 AM ET: always show Easy, disable without a stored original like other levels. Next: test readiness and picker selection for 26f95. Owner pico/session-35d53c5f-53f6-4d0f-b3d0-355ef2e23814; acceptance keys easy-playlist, easy-song, easy-provider. Server 4397v/#2587 must pass smoke before 81cf rolls out.

UI coder 756faaa9-d664-4f99-8b53-3530b191ac14 delivered ad2018d, source menu-kit passed. Pico linked an old theme snapshot (49429e0 vs gameplay pin 3d13200); missing guardSongRating prevented three suites loading, not a picker assertion. With isolated pinned gameplay, contracts and related modules, 399/400 passed. The sole queued-start source regex failure also reproduced on untouched 012ee369c. UI pin 842caf3 includes README correction. Next: Chip slot 1, 9:10–9:55 AM ET, offline IWER.

1. Start from Latest 012ee369c and UI b84fd121 on feat/easy-wjxyb. Preserve unrelated work.
2. UI Preview and menu tests: show all five supported levels, approved hover copy only on enabled levels. Assembly integration and tests: include 1 in stored availability, playlist union, song overrides, package requests. Keep AeroBeat fallback and Flow behavior. Check relevant README guidance.
3. Exercise actual build with IWER, including Easy-only, mixed and unavailable, compare layout and obtain fresh screenshot review. Follow verification standard and release process in .plans.
4. Hand off exact pins to integration; verify Latest game and UI, record results, push and close. No RC or Live promotion.
