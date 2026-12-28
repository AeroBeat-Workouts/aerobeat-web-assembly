# Voice Menu Control — zh3r4

Derrick approved via bb75 at 10:38 AM ET Dec 28. Owner and acceptance tracker: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Training prep in progress; no integration until 6wvii → l9h7v → mpop7. No mockups.

At 10:44 AM ET, verified both workers running: 98a73c9e-5868-410e-a75e-23b2f6a7f1d1 (speech generation and licenses), 3bcffb2f-3702-4b09-870b-6aa97e71da15 (scratch wake training and export). Parent validated 106 distinct prompts: 4 wake variants, 48 negatives, 18 standalone commands, 36 combined commands with and without pauses. No audio yet. Wait for Backend3 and ARM before claiming D; if unavailable use A/C only after conversion ends and clearance, estimated Dec 29 3–5 PM ET.

At 10:47 AM ET, training worker finished. Parent checked manifest separation, calibration and trigger suppression; added a sliding-window evaluator. Generation dry run produced 2,862 distinct paths with 24 isolated wakes and 216 combined examples on the two held-out voices. No actual speech, training or inference yet. PyTorch is absent here; run tensor checks on the cleared Spark.

1. Check commercial use of the speech model, voices, outputs and training dependencies. Generate synthetic speech and train our own compact Hey Aero detector on an assigned Spark. Protect Backend3 and the first ARM window on D. Never B. A/C only after conversion and clearance. Remove temporary data. Tracker voice-license, voice-wake.
2. Hold out voices across rates and accents. Measure misses, false wakes per hour, command accuracy and immediate command clipping. Include near phrases, continuous speech, noise and only clearly licensed local game stock through normal gameplay. Never extract streamed audio or use hold songs 19496, 24550, 27b73. Record missing checks separately.
3. Off by default in Experiments. Explicit mic opt-in, menu only, stop when hidden or playing. No cloud fallback. Allow one unique visible enabled safe button label or applicable back, scroll up/down, next or previous per wake. Exclude payments, deletion, permissions and account changes. Show shared mic icon and exact hover phrase. Document behavior and limits.
4. Check real desktop, phone and Quest 2 runs, frame times off/on and screenshots (voice-desktop, voice-phone, voice-quest). Fresh review, bb75 GO, 81cf install, verify Latest game and UI before reporting ready (voice-installed).
