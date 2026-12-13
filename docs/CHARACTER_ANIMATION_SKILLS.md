# CHARACTER ANIMATION SKILLS (precise rules + tests)

Read with FAILURES_AND_LESSONS.md before touching any character, act, view or extra. These rules apply to ALL looks (main cast and extras), ALL views (front, side, back) and ALL outfits (shirt, polo, dress, overalls...).

## 0. Enforcement (why this exists)
Text rules alone did not prevent regressions: a fix for one look broke another (arms hidden behind a dress). Therefore:
1. Every rule below has a TEST. Implement the tests in a motion lint tool (section 10).
2. Run the full test matrix (every look x every act x every view, 2 s each) before ANY merge that touches kit.mjs, characters.mjs or styx-motion.mjs, and before every story report.
3. A fix is not done until the matrix shows no new failures. Report the matrix summary, not just the scene you fixed.
4. Never use magic constants per outfit (for example "14 degrees for dresses"). Derive from geometry (silhouette widths) so new looks work automatically.

## 1. Visibility and stance (idle)
- Hands and forearms are visible in front view in every pose unless the pose deliberately hides them. Rule: compute the torso/outfit silhouette half-width at the wrist height, then set the resting arm abduction so the wrist is at least 1.2 hand-radii outside the silhouette. This is automatic per look.
- Shoulder root stays at the upper side edge (80-95% of torso half-width, 8-20% below the neck). The arm root is drawn behind the torso, but the lower arm and hand must be in front of any flared skirt/shirt edge when needed (z-order by silhouette overlap, with smooth blends).
- Rest pose: elbow bend 10-20 degrees, forearms slightly forward, hand about at hip height, never a T-pose, never straight like planks.
- Idle life: breathing 0.2-0.3 Hz, 0.5-1% scale; weight shift every 3-6 s over 20-30 frames; head micro motion at most 1 degree; blink every 2-6 s (seeded), 3-4 frames; each character has a different phase and a mannerism from its Character Sheet.
- TEST: hand-visibility ratio (arm mask pixels outside torso mask / hand mask pixels) at least 0.85 in idle for every look and view. Bone length error at most 1%.

## 2. Hands and gestures
- Gesture timeline: anticipation 4-6 frames (small counter move), stroke 6-10 frames (ease out), hold 6-12 frames, overshoot at most 8% then settle 4-6 frames, return 10-14 frames (ease in-out). Total 1.0-1.6 s.
- Speech: one gesture per phrase (2-4 s), on the stressed word; alternate hands; never the same gesture twice in a row; rest pose between gestures; no constant arm flailing.
- Limits: elbow 0-150 degrees (one-way bend), wrist plus/minus 45, no angular jump above 25 degrees per frame except deliberate snaps (hit, slap) marked as such. Arms never pass through the face or torso unless the act requires it (cross, think, facepalm) and then with a defined draw order.
- Hand shapes: relaxed fist, open palm, point, thumb-up, grip (prop). Change shapes over 3-4 frames, never pop. Hand pivot at the wrist centre; rotate along the forearm direction; hand radius about 1.6x arm thickness.
- Library to maintain (each with a keyframe table): beat, open palm, point, count 1-3, wave, shrug, cross arms, hands on hips, scratch head, wipe face, clap, cheer, beckon, stop palm, think (chin), facepalm, give, take, push, pull, carry, hold object, pick up, put down, open/release.
- TEST: elbow range, angular velocity peak (at most 900 deg/s), jerk spikes, face/torso penetration frames = 0, gesture timing bands, repeated-gesture check.

## 3. Walking and locomotion
- Step rate 1.6-2.2 steps/s (walk), 2.8-3.4 (run), proportional to speed. Stride length matches speed so feet do not slide: stance-foot slip at most 1 cm per step (world space).
- Body: vertical bob at most 2% of height, lowest at contact, highest at mid-stance. Torso lean at most 3 degrees. Arm swing opposite to legs: 20-35 degrees in SIDE view; in FRONT/BACK view, almost none (small forward/back scale change and slight hand offset).
- HEAD STAYS LEVEL: head world rotation variation at most 1 degree and vertical bob only. Never apply side-to-side tilt or head roll at walking cadence in front view (this caused the "head shaking" extras).
- VIEW FROM VELOCITY: the view is derived automatically from the velocity direction relative to the camera, not set by hand in a test file. Lateral speed above 0.5 of total = side view (flip by sign), toward/away = front/back. View changes use a 6-8 frame turn blend (no instant flip). Facing always matches travel direction (no moonwalking) unless a strafe is explicit.
- Start/stop: acceleration 6-10 frames, settle with feet together 6-8 frames.
- Extras: random phase and speed variation plus/minus 10%, never synchronised or mirrored.
- TEST: foot slip, head rotation spectrum (no energy above 1 degree at cadence), view-vs-velocity consistency, step rate band, turn blend length.

## 4. Sitting and posture
- Sit and stand transitions 20-30 frames with anticipation (lean forward, then settle). Pelvis on the seat plane within 1 cm; no clipping into the seat or backrest; knees bend 85-95 degrees where visible; feet planted (adults) or small gentle swing (kids).
- Seated arms are visible: hands on lap, thighs, bench edge, armrest or holding a prop. Never hidden behind the body.
- Seated talking uses upper-body gestures only; small posture shifts every 4-8 s.
- Draw order: backrest behind the torso, seat edge in front of the legs where it should be.
- TEST: seated hand-visibility ratio at least 0.85, pelvis-to-seat error, clipping frames = 0.

## 5. Face, eyes, head: no flicker, no stutter
- Expression changes: hold at least 6 frames, ease 4-6 frames, at most 2 changes per second. Blinks 3-4 frames. Never switch expression IDs on random per-frame values.
- Mouth: smoothed envelope from speech/viseme data, attack 2 frames, release 3 frames, each mouth shape held at least 3 frames. Never per-frame hash/random.
- Eyes: look target changes ease over 6 frames; large saccades 2 frames; eyes lead the head by 3-4 frames, then head, then body.
- Head: no oscillation above plus/minus 1.5 degrees at 1.5 Hz or faster unless intentional (laugh, shiver).
- All procedural noise is smooth (seeded Perlin/noise of time), never per-frame random.
- TEST: expression toggles per second, mouth shape hold times, head motion spectrum, face flicker score (60 frames, motion-compensated), same-frame determinism diff = 0 in face regions.

## 6. Props and hand-offs
- Reach order: eyes to the prop, then head, then hand (3-4 frame lead each). Hands attach to named prop anchors with a grip offset; attach error 0 px. Release lets go over 3-4 frames; the prop then follows physics or a defined path.
- Hand-offs: both hands contact the prop for at least 6 frames. No prop clipping through hands or body.
- TEST: attach error, clipping frames, reach-order timing.

## 7. Extras and crowds
- Extras use the same skills and the same lint as the main cast. Each has a seeded activity loop, a reaction to major story beats, and a distinct phase. Never cloned or mirrored. They stay out of the character zone and below the main cast in contrast.
- TEST: duplicate-look check, loop-phase diversity, extras pass the full motion lint.

## 8. Contact and grounding
- Feet on the ground plane at all times (except jumps); contact shadow under every character; draw order correct against benches, tables and props; characters never float above or sink into surfaces.
- TEST: foot-to-ground error at most 1 px at 1080x1920, shadow present, depth-order check.

## 9. Rendering stability (ink and faces)
- Minimum ink stroke 2 px at 1080 px width (thinner lines shimmer). Use MSAA/SMAA, mipmaps and anisotropy on card textures. No per-frame random grain, dither or noise on faces. Seed everything from pixel position or frame index. Encode with enough bitrate to avoid compression shimmer.
- TEST: stroke-width check, same-frame determinism, flicker score before and after encoding.

## 10. Motion lint and test matrix (build this first)
- Build tools/motion-lint: render every look x every act x every view for 2 s (60 frames) at 1080x1920 (can use a reduced size for most checks), extract per-frame joint, mask and face data, and compute all TEST metrics above.
- Output: a PASS/FAIL table per skill, a contact sheet of failures, and a list of the worst offenders. Exit non-zero on any FAIL so it can gate merges.
- Run it: (a) after every change to kit.mjs, characters.mjs or styx-motion.mjs, (b) before every story report. Include the summary in the review package.

## 11. Adding a skill
When a new problem appears: write the rule with numbers, add a TEST, add an entry to FAILURES_AND_LESSONS.md, run the full matrix.
