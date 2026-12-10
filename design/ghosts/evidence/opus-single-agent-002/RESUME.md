# Resume point (opus-single-agent-002)
- Live Blender: spark-b unit `aerobeat-opus-002-blender` (CPU0-7/32G), file queue at ~/aerobeat-opus-single-002/cmd. Restart: `scripts/start-blender.sh` (background), then run `scripts/setup.py`+`scripts/cam_tq.py`.
- Build: `scripts/iter4.sh <tag> scripts/params_<tag>.py`; critic pack: `scripts/pack.sh <tag>`; parts: `scripts/parts.sh <tag>`; final export: `scripts/final.sh scripts/params_<tag>.py`.
- Latest params: b81 (critic 18 on iter/b81/critic, render-primary).
- Critic 7 (b45) MAJOR: no deltoid caps / sloped yoke; cone neck + forward head. Next: fix those, then critic 8.
