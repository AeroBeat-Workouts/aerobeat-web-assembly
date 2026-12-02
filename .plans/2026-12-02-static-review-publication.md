# Queued static theme preview publication

Status: HOLD pending explicit Theme-kit public-test freeze-clear. Owner: bsgen/API publisher session6364dc40. Requesting Lead: menu themes f68f86c2; freeze owner: theme kit92c70166. Planned test stop15:50 ET is not itself clearance.

## Approved narrow scope

Publish exact assembly208575b175d30be77853119e73652ea9d0409539 only:
- design/theme-demo/frutiger-aero/
- design/theme-demo/aero-360/
- design/theme-demo/frutiger-aqua/
- design/theme-demo/aqua-360/
- design/theme-demo/theme-demo.js

Never publish historical frutiger-aero-cards or frutiger-aero-recommended. Do not touch Winter/NY folders, other review paths, goldens or a release tuple. No global theme-demo deletion. Source pins reported: helperf60130b, Aeroc8cd105, Aqua196a4d4. Requesting Lead reports64/64 source checks; this is not public installed acceptance.

## Next steps

1. Wait for Theme-kit explicit clearance of75f4d78 public tests; requested15:33 ET.
2. Archive exact208575b into owned temporary staging; inspect runtime dependencies and preserve required existing runtime assets.
3. Sync only four folder destinations plus root helper; invalidate only those paths.
4. Verify public entry/helper bytes against archive and required runtime files. Report exact revision/time to requesting Lead.
5. Requesting Lead runs actual public Aero compatibility/Aqua/picker journeys. Publisher does not claim those pass from HTTP checks.
6. Record result, remove own staging, commit/push this plan. Winter/NY revised publication remains a separate request owned by Theme-kit.
