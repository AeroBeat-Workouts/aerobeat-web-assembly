# Meshy API remesh trial (saber)
- Ran `POST /openapi/v1/remesh` with `model_url` set to the raw GLB as a data URI, `topology: triangle` and `target_polycount: 2000`. Task `01a26038-d809-75a7-9441-9525fc2e4e32`; it finished in about 20 s.
- Result: exactly 2,000 tris. It keeps Meshy's PBR texture (embedded 4.9 MB plus 2.3 MB PNGs; compressing to JPEG/KTX2 is still to do). Cost: 5 credits. Balance after: about 7,760.
- Visually it is close to the raw 166k-tri export (see `raw-vs-remesh.png`). It needed no welding or rebake on our side.
- It keeps Meshy's raw defects: garbled "AEROBEA" text, two strap loops, and the cone blade.
- Docs notes:
  - remesh accepts `input_task_id` only for tasks created with the API; otherwise it takes `model_url` (GLB/glTF/OBJ/FBX/STL ≤400 MB URL or ≤100 MB data URI). `topology` is quad or triangle; `target_polycount` is 100–300,000.
  - Rigging costs 5 credits and gives a biped or quadruped skeleton as FBX and GLB. The input must be a textured GLB of ≤380k tris.
  - Retexture costs 10. Multi-image-to-3D costs 20–35, plus 10 for `add_low_poly` (meshy-7.5).
- The account has only 2 API multi-image tasks. Last night's web-UI GLBs aren't listed as API tasks, so use `model_url`.
