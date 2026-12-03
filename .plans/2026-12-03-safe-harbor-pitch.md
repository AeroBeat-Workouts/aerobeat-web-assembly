# AeroBeat Free / $5 Pro — team discussion pitch

Status: product direction adopted by Derrick at 11:16 ET December 3, 2026, through Coordinator session-43415b9f-d800-4133-977e-393b093a76a8. Release design and implementation cut still require approval. This durable revision supersedes /tmp/aerobeat-safe-harbor-pitch.md.

## The pitch

**Free is a complete Flow workout experience. $5/month adds more ways to train, starting with Boxing and manual difficulty.** Music discovery is not the subscription unlock.

| Area | Free | Pro direction |
|---|---|---|
| Community discovery | Popular, For You, Newest, Top Rated; full public community/BeatSaver browser | Same content access |
| Gameplay | Flow, automatic difficulty | Boxing; selectable/locked difficulty |
| Creation | Limited uploads; **5 saved playlists** | **Unlimited saved playlists**; future smart builder/priority generation; YouTube conveniences require counsel review |
| Social | Basic friends and sharing | Future multiplayer hosting and friend challenges; allow free friends to join where feasible |
| Ghosts / avatars | Future personal-best silhouette; a few avatar choices | Future friend ghosts and full avatar set |
| Fitness | Session summary and **7-day calendar stamps** | Workout history, graphs and wearables; proposed webcam workout recording with posture pointers and progress over time |
| Visual progression | Every signed-in athlete earns achievements | **Activating theme rewards**; future additional original cosmetics/vault |

Boxing moves to Pro **in the same release as the new Home**, not earlier. Mixed Flow/Boxing workouts are a promising future differentiator, not a launch promise. Existing friends remain free; do not impose a new four-friend limit. Accessibility and safety controls remain free as they become available.

Feature policies above reflect Derrick's 15:07 ET decisions. They are not claims that roadmap features have shipped. Account-based cloud sync already exists and is **not** a new Pro benefit. All official modes must support webcam **and** VR (“workout anywhere”). Candidates: hand-tracking/Flux-style, claps, hole-in-the-wall, rails, and Pro 90°/360° modes using 12 clock-position lanes with heuristic transitions. Phones are conditional on MediaPipe performance. “Next” designs may be designed soon after launch; implementation still needs scope approval. Seated and One-handed remain open and are not implemented.

## The smallest credible offer

Launch with a reliable free Flow experience and a clear Pro offer: Boxing, fixed difficulty, and existing approved paid visual features. Discuss whether this alone supports $5 before promising multiplayer, ghosts, wearables or unlimited storage. Those features have separate engineering, privacy, performance and cost requirements. Apple Health/Health Connect generally need native integration; no web-only delivery promise is made.

Questions for coworkers: Would you subscribe for Boxing and training control? Does a Mixed Mode prototype materially change your answer? Which one future feature would make you keep subscribing?

## Architecture direction

Stop new company-curated dailies. Leave existing scheduled playlists serving for now. Replace the Daily hero with user-signal-based community discovery after design approval. BeatSaver audio continues to come from BeatSaver; do not activate the proposed shared audio store. Keep reporting, takedowns and private-library authorization intact.

## Legal qualification — important correction to the original conversation

This is a risk-reduction product strategy, **not a safe-harbor certification**. Earlier chat/pitch statements that curation automatically forfeits protection, algorithms guarantee protection, recognizable songs establish infringement knowledge, or free music guarantees no financial benefit were too categorical. Section 512 eligibility is fact-specific and can differ by activity. Subscriptions are not categorically forbidden; free content does not eliminate financial-benefit or knowledge issues. Linking can still raise liability. Platform-generated maps and third-party fetching also need review.

Obtain counsel review of the actual flows, repeat-infringer enforcement, counter-notices, marketing and billing before proceeding with billing under the new offer. Original generic artwork is not automatically free of IP risk. Competitor prices, exclusivity claims and the earlier Beat Saber Flux report have not been independently verified for this proposal and are not relied upon.
