# Camera-based 2D concept conditioning

Saber uses the actual existing-asset panels and measured400pixels/WU camera bases from `../layout-003/attempt-002/`. Panels are copied1:1. Its end-on TOP is rolled180degrees in image space to put world+Y screen-up; this changes neither viewing axis nor scale.

The substantial strap is a **2D reference drawing**, not a new3Dmesh or accepted fit. Its clear opening is0.24WU along hilt ×0.16WU outward, band0.03WU, edge thickness0.008WU. The same camera bases project its drawing in all five views. Front/back show the broad loop, side its edge, TOP a narrow bar. Existing GLB bytes are unchanged.

Repo script `scripts/turnaround-layout-004.py` prepares the guides and crops the plain actual002 front for object/finish identity. It does not use the original ornate three-quarter as a second geometry reference. Original renders remain the style provenance.

Glove input is not ready: the first native guide used the wrong distal axis. Parent is correcting only the existing object's temporary orientation and whole-object envelope before using it. No final art approval is claimed.
