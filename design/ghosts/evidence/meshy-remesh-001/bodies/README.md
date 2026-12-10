# Meshy auto-rig on the remeshed bodies (4,000 tris each)
- Male and female: Meshy rigging API, biped, 5 credits each. Task IDs are in `meshy-rig-tasks.txt`.
- Result: a 24-joint Meshy/Mixamo-like skeleton: Hips, Spine02, Spine01, Spine, neck, Head (+head_end, headfront), Left/Right Shoulder/Arm/ForeArm/Hand, and Left/Right UpLeg/Leg/Foot/ToeBase. Includes 1 basic animation.
- Gap to contract-005 (31 joints): no ForeArmTwist, no Wrist, and the spine/neck names differ (Spine02/Spine01/Spine and `neck` instead of Spine/Spine1/Spine2/Neck). Mapping still to do: rename, then insert Wrist/ForeArmTwist and reweight, or have the renderer accept the Meshy names. The rest pose and the palms-down requirement are not yet checked.
- `remeshed/` holds the Meshy remesh outputs for all 12 assets (texture kept; 2K PNG, not yet compressed).
