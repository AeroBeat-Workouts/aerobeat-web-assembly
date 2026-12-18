# Ship Quest AR passthrough

In progress • aerobeat-web-assembly-24n9o • session-1d13a416-4b71-4124-9ee0-313d276a4f59 • goal cap Maximum safe integer

Use the existing renderer contract at 714cc5db, docs/decisions/quest-ar-passthrough.md. Next: build Game with the Pro-only UI and exercise actual alpha-blended entry. 467 owns Latest; Derrick checks physical Quest. Live tracker keys: nav, menu, lane, vr, latest. No new design reference; preserve existing approved baseline except requested icon.

1. Checkpoint isolated review/24n9o-ar topics from assembly 65a02659 and UI 2bcbd1dd. Keep shared trees untouched.
2. Connect web-ui navigation and assembly host. Require Pro, real immersive-ar, transparent clear and startup guard. Separate all environment draws from foreground only in AR. Hide the menu theme and feather gameplay around the lane. Restore VR on explicit entry. Document use and limitations.
3. Run focused checks and Spark-D software IWER on the real build. Local-only Pro fixture, no live Pro accounts. Capture PNGs and WebM on Cookie; fresh independent review. Follow assembly verification standard and release process.
4. Push topics, hand off to 467 and verify Latest Game/UI within account limits. Record results and close only after delivery.
