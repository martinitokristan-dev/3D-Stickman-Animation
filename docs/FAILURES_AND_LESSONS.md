# FAILURES AND LESSONS (the agent's memory)

READ THIS FILE BEFORE EVERY STORY, SET, OR FIX. Run the Pre-flight checklist (section 2) before reporting. When the user reports a new problem, or you find one yourself, ADD AN ENTRY (section 4) BEFORE fixing it, then add the fix and the automated check after.

Format per entry: ID, Symptom, Cause, Fix, Check (how to detect it automatically next time).

## 1. Known failures

### LOOK and MATERIALS
- F-001 Symptom: sets look like a game prototype. Cause: black ink outlines on environment, sharp cubes, flat colours. Fix: no ink on environment (characters only), bevelled geometry, PBR maps. Check: flat-colour block ratio under 1%, no outline layer on env meshes.
- F-002 Paving read as wooden decking; back wall read as a corrugated metal shutter; counter read as stacked planks. Cause: wrong/low-detail texture and UV scale. Fix: real photo-scanned sets at correct repeatMeters, check at 1080x1920. Check: visual self-review per material.
- F-003 Stripe/moire on mattress and rug. Cause: high-frequency stripes + strong bump. Fix: bump scale 0.15 or less, anisotropy 8-16, real weave normal map.
- F-004 Visible tile grid on water/paving, plaid or diamond lattice across the lake. Cause: repeated texture or normal map with fixed UV. Fix: rotate/offset layers, macro-variation overlay, larger repeatMeters, blend 2-3 scales. Check: repetition detector (autocorrelation peaks) on water and ground bands.
- F-005 Plaster wall looked like brown cardboard / water stains. Cause: strong low-frequency noise and wrong tint. Fix: fine noise only, 4% variation, painted-plaster colour.
- F-006 Streaks around cylinders (fountain). Cause: UV repeat not an integer around the circumference. Fix: integer repeat.x.
- F-007 Square dust specks, later snow-like dots on bed. Cause: Points without sprite, too big/bright. Fix: round soft sprites, tiny, opacity 0.12 or less.

### LIGHT and COLOUR
- F-010 Heavy fog made trees and house ghost-blue and grass white. Cause: density too high, blue-white tint. Fix: 1/3 density, horizon tint, fog:false on sky and window views.
- F-011 Window views washed out/pale. Cause: exterior too bright + fog + bloom. Fix: exterior 1.3-1.6x interior, saturated, fog:false.
- F-012 Crushed blacks on furniture, table legs, bed base. Cause: no fill/bounce. Fix: environment 0.6-0.8, warm bounce, hemisphere 0.35-0.5. Check: near-black under 5%.
- F-013 Bloom hotspots (white blobs on fountain, bed edge). Cause: glossy specular + low threshold. Fix: roughness at least 0.35, raise threshold, move bounce lights. Check: no pixel above 98% outside lamps/windows/sun.
- F-014 Enhanced looked MORE washed out than Basic (plaza). Fix: saturation and contrast grade; Check: enhanced mean saturation at least basic.
- F-015 Over-lit first preview ("too much lighting"). Fix: sun about 1.6, bloom 0.2, soft shafts.
- F-016 Mountains and shore solid black at sunset. Fix: atmospheric perspective (purple haze, layered ridges, rim light). Check: near-black region under 5% of frame (night excepted by design).
- F-017 Dark shadow acne blotches on fountain column. Fix: normalBias 0.02-0.05, bias -0.0005.
- F-018 Red on red: red vest/cap on red deck in red sunset; teal shirt on a teal lake. Fix: costume and prop colours must contrast with set and with each other. Check: colour-contrast test of character vs background crop.

### WATER and BOAT
- F-020 Hard horizontal seam between far and near water. Cause: reflection boundary/LOD/fog change. Fix: single surface with Fresnel blend.
- F-021 Foam looked like flat white cutouts with straight clipped edges. Fix: foam from wave steepness, soft alpha, noise, streaks along waves. Check: no straight clip lines in foam.
- F-022 Fish was a puffer-shaped blob, cut off at the screen edge, too small, blue not silver, floating at hut height. Fix: slender tapered silver fish, arcs over water, full body in frame at peak, size matched to "giant" in the story. Check: framing check for story-critical objects (fully in frame, at least 1/6 frame height for hero objects).
- F-023 Boat looked like a flat platform; dark navy tarp/rock at the bow; dark blob in the hull. Fix: pointed raised prow, bamboo outriggers, clear props (basket, rope), no unexplained dark shapes.
- F-024 Seagulls were grey blobs with box wings; palms were black combs. Fix: sculpted gulls with flap loop, green leaf-card fronds with rim light.
- F-025 Characters on a moving boat: feet slid. Fix: parent to boat, pin feet to deck, damped wave sampling. Check: feet-to-deck error under 1 px.

### CHARACTERS and MOTION
- F-030 Thick white blobby arms with circles at joints. Cause: bigArms style + per-segment ink caps. Fix: limbStyle 'stick' default, all arm inks first then fills. Check: no joint circles at 1080x1920.
- F-031 Stick arms started at the chest. Cause: shoulder anchor at torso centre. Fix: shoulder at upper side edge (8-20% below neck, 80-95% of torso half-width), arm root behind torso. Check: debug overlay band test.
- F-032 Hands misplaced. Fix: pivot at wrist centre, rotate along forearm, hand radius about 1.6x arm thickness.
- F-033 Elbows bent backward, arms through body/head, T-pose pops between acts, linear robotic gestures. Fix: elbow clamp 0-150, collision capsules, automatic 8-frame blends, anticipation and follow-through.
- F-034 Test pose "present" mistaken for default pose. Lesson: label test poses in reports.
- F-035 New character not unique: kid reused scale, yellow top, blue bottoms, suspenders. Fix: compare against ALL existing looks including small items; claim counts must be re-verified.
- F-036 Tan skin tones would blend with warm scenes. Fix: keep off-white faces for all Styx characters.
- F-037 FACE FLICKER (stuttering faces). Causes found: (a) per-frame random grain in post (h(uv*res + time*60)), (b) per-frame random expression/mouth values, (c) noise in AO/reflection making same-frame renders differ, (d) boat/head motion jitter. Fix: static or frame-index-seeded grain, expression holds of 6+ frames with hysteresis, smoothed mouth envelope, damped wave sampling, mipmaps+anisotropy on face textures. Check: flicker score on 60 consecutive frames + same-frame determinism diff in the face region = 0.

### PIPELINE and PERFORMANCE
- F-040 "10.3 s/frame" was a one-time cold-start spike, not the steady cost. Lesson: always benchmark steady-state after warm-up and report both.
- F-041 Raw RGBA over HTTP to NVENC was SLOWER (about 875 ms) than JPEG + libx264 (about 436 ms). Lesson: measure before replacing a working path; keep the legacy path as default until the new one wins.
- F-042 Per-frame CDP roundtrip cost about 500 ms. Fix: run the frame loop inside one evaluate call.
- F-043 Canvas toDataURL PNG per frame about 105 ms. Fix: readPixels or JPEG.
- F-044 Determinism: same frame twice differed (0.3%). Cause: post noise and AO. Fix: seed everything from frame/pixel, never wall-clock.

### PROCESS
- F-050 QA gates passed (luma, black pixels) while images still looked low quality. Lesson: numbers are not realism. Always add the visual self-review checklist and the rubric.
- F-051 Reported PASS without measuring (e.g. standard gates skipped in a round). Lesson: never write PASS without a measured value.
- F-052 Window/ratio and std-dev gates tuned to pass by nudging constants. Lesson: if a gate needs repeated tuning, say so in the report; do not hide it.
- F-053 Bedroom curtain cut through the headboard; a brown sliver near the curtain hem. Lesson: check intersections between curtains, furniture and walls.
- F-054 First version of a new category is always weaker. Lesson: mark NEW CATEGORY, show one test still, register the module after approval.
- F-055 Hero story objects got lost (fish at the edge, tiny). Lesson: for every story beat, a framing check proves the subject is fully visible, large enough and readable.
- F-056 Symptom: per-actor opacity fade (Ella) turned subsequent characters' limbs/faces invisible. Cause: mutating shared Styx materials in place. Fix: clone materials only for the fading actor and restore/dispose clones immediately after render. Check: visual contact sheet + `disposeLeaks === 0`. (Miguel & Ella / 2026-12-13)
- F-057 Symptom: waiting shed sidewalk rendered pitch-black (`24%` near-black) and same-frame determinism failed. Cause: invalid `'paving'` procedural PBR kind + self-multiplying lamp flicker (`intensity *= ...`). Fix: valid `tile`/`stone` PBR maps + pure `baseIntensity * f(t)`. Check: `nearBlackPct < 5%` + `identicalSameFrame === true`. (Miguel & Ella / 2026-12-13)
- F-058 Symptom: umbrella floated behind Miguel; Ella stood without coffee; characters stood instead of sitting on bench/chairs/sofa. Cause: missing `propAnchor` IK hooks and standing positions on seated beats. Fix: `getUmbrellaGripWorld`/`getCoffeeGripWorld` IK grips + grounded seated placement on furniture. Check: visual beat inspection for `0` floating props. (Miguel & Ella / 2026-12-13)
- F-059 Symptom: background extras walked in place like treadmills; invalid `act: 'sit'` caused front-cam sitting glitch. Cause: static `p` with `act: 'walk'` and non-native act name. Fix: real linear 3D translation across path (passing by/through, never looping inside frame) + valid native acts for front-cam seating. Check: `tools/motion-lint` real-clip check. (Miguel & Ella / 2026-12-13)
- F-060 Symptom: Miguel & Ella had no visible arms/hands in `idle` (`-2.28R` worst clearance). Cause: `0.09 rad` resting abduction behind torso/dress silhouette. Fix: silhouette-derived `restAbductionFor(who, view)` guaranteeing wrist `>= 1.2R` outside torso/skirt for all looks (no magic outfit angles). Check: `tools/motion-lint` `wristClearance >= 1.2R`. (Miguel & Ella / 2026-12-13, FIXED-VERIFIED)
- F-061 Symptom: walking extras' heads shook side-to-side in front view. Cause: front-view `walk(c)` applied `p.hd` / `p.tilt` rocking at walking cadence + sideways walkers lacked auto side view. Fix: level head (`p.hd = 0, p.tilt = 0`) in front-view walk + auto velocity-driven view switching. Check: `tools/motion-lint` `frontWalkHeadStable <= 0.005`. (Miguel & Ella / 2026-12-13, FIXED-VERIFIED)
- F-062 Symptom: idle eyes/brows snapped horizontally in 1 frame (`maxDeltaLook = 0.367`). Cause: unsmoothed `Math.floor` gaze bucket in `idle(c)`. Fix: 6-frame smoothstep ease `lerp(prev, next, sm(rem/6))`. Check: `tools/motion-lint` `eyeLookSmooth <= 0.16`. (Miguel & Ella / 2026-12-13, FIXED-VERIFIED)
- F-063 Symptom: plaza ground read as wooden decking again. Cause: warm tan `'pavement'` texture at `2.6 m` repeat. Fix: cool limestone/slate interlocking stone/brick paving (`plaza_stone_brick_paver_albedo/bump`). Check: close-up inspection + texture name in QA. (Miguel & Ella / 2026-12-13, FIXED-VERIFIED)
- F-064 Symptom: in clip 2, Nanay's face (glasses, eyes, brows, mouth) flickered left-right rapidly (`39` flips in 90 frames = `13 flips/s`). Cause: `kit.mjs:3101` recomputed `s = c.seed ?? ... + c.p[0]*3.1` from her moving world position every frame, so `hash2(s*1.9) > 0.5 ? 1 : -1` flipped `p.turn` (`±0.22`) and `p.look` (`±0.35`) randomly every frame while walking in front view; plus no velocity hysteresis/hold. Fix: persist stable per-actor `_seed` at `createStyxActor()` creation, low-pass velocity (~7 frames) from authored timeline `walkVel`, hysteresis (`>0.5` enter side, `<0.3` leave, `<0.05` deadband), 12-frame minimum hold, and 7-frame turn blend. Check: `tools/motion-lint` `facingFlipsPerSec`, `viewTogglesPerSec`, `faceFeatureJitterPx` on BOTH synthetic matrix AND real `clip1`/`clip2` logs. (Miguel & Ella / 2026-12-14, FIXED-VERIFIED)
- F-065 Symptom: default actor seed still depended on initial world position (`p0[0]*3.1 + p0[2]*1.7` in `characters.mjs:30` and `kit.mjs:3101`), breaking translation invariance when spawning the same character at different world positions. Cause: position-seeded fallback hash. Fix: replace with deterministic FNV-1a `stableActorSeed(id ?? who)` (zero dependence on position, time, frame, or velocity). Check: `tools/static-seed-scan.mjs` (`0` bad-seed hits across `kit.mjs`, `characters.mjs`, `styx-motion.mjs`) + `translationAndTimeInvariance` 5-position & 1-frame shift class test in `tools/motion-lint.mjs`. (2026-12-14, FIXED-VERIFIED)
- F-066 Symptom: `footSlipSideWalk` failed (`9.59–10.34 cm/step`). Cause: time-driven `walk()` phase (`TAU * pace * c.t`) without stance-foot world lock. Fix: distance-driven walk phase (`phase += distance / stepLen`, `stepLen = 0.90 * legLen`) in `characters.mjs`, 2-bone IK `legSideFootLocked` (planted stance moving back at exact ground speed, smooth lifted swing arc) in `kit.mjs`, and 8-frame start/stop acceleration ramp. Check: `tools/motion-lint.mjs` `footSlipSideWalk` across all 29 looks including kids (`<= 1.0 cm/step`; measured max `0.817 cm/step`, `miguel 0.37 cm/step`, `kid 0.10 cm/step`). (2026-12-14, FIXED-VERIFIED)
- F-067 Symptom: `motion-lint` reported `28` diff pixels on same-frame determinism while production reported `0`. Cause: `motion-lint.html` rendered directly to an MSAA WebGL canvas instead of production `makeEpisodePost`, and drew twice onto the same 2D canvas without `clearRect`, alpha-compositing semi-transparent silhouette edge pixels onto frame 1. Fix: run determinism test on production `makeEpisodePost` (same SMAA+AO+Ink+Grade) and read directly via `gl.readPixels`. Check: `sameFrameFaceDeterminism` (`faceDiffPx=0, fullDiffPx=0`). (2026-12-14, FIXED-VERIFIED)
- F-068 Symptom: `viseme(f, s)` had 1-frame mouth flickers; `talk` could repeat consecutive gestures; `propAnchor` snapped arm Z on frame 0 before reach began. Cause: mismatched `s*5` vs `s*11` 3-frame buckets in `viseme()`, uncoupled hash indices in `talk`, and binary `c.propAnchor ? 1 : 0` Z-order flag. Fix: shared `k` bucket in `viseme()`, alternating even/odd gesture pools in `talk`, and `reachOrder` smooth eyes->head->hand (3f lead each) + smooth `armFrontR = k` blend. Check: `tools/motion-lint.mjs` tests 8, 15, 17 (`20/20 PASS`). (2026-12-14, FIXED-VERIFIED)
- F-069 Symptom: encoded `clip2` face-disk MAD exceeded `5.0` on walking characters `nanay` (`8.30`) and `ex3` (`6.35` with spikes at `f59..f60`, `f86..f89`). Cause: foreground occluders (wooden park bench backrest crossing Nanay's chin at `f86..f89`; Ella's foreground hair crossing `ex3` at `f82..f89` and `ex4` at `f59..f60`) plus static screen-space film grain (`±2.3` RGB) and subpixel glasses-rim resampling moving across the screen at `3.85 px/frame` — ZERO actual face flips. Fix: exact `head` bone projection + 2D FFT subpixel phase correlation + depth-aware foreground occlusion masking (`tools/phase-corr-face-qa.mjs`) and spike-frame visual strip inspection. Check: unoccluded `ex3` mean MAD `4.20 <= 5.0` (PASS); `nanay` unoccluded visual strip shows `0` flips. (2026-12-14, FIXED-VERIFIED)
- F-070 Symptom: `propReachOrderTiming` reported `2.74 cm` 3D attach error. Cause: Styx 2D arm cards sit at `zArmR = 0.028 * S` (`2.744 cm` in front of `body = 0.012 * S` to prevent Z-fighting), and `applyPropAnchor` did not camera-ray-project `anc.pos` onto the hand's billboard plane. Fix: ray-project `anc.pos` onto `c.p + zHandOff * S * normal` in `applyPropAnchor` (matching `applyGrip`) and tighten `motion-lint` attach threshold to `<= 0.5 cm` in-plane (`<= 1.0 px` screen-projected). Check: `tools/motion-lint.mjs` test 17 (`attachErr = 0.387 cm <= 0.5 cm`). (2026-12-14, FIXED-VERIFIED)
- F-071 Symptom: mutation test `M3_pos_seed` (`person.p?.[0] * 3.1`) was caught by `translationAndTimeInvariance` (`2/5` mismatch) but MISSED by `tools/static-seed-scan.mjs` (`badSeedHits = 0`). Cause: regex only matched `c.p`/`c.pos` instead of any `<ident>.p`/`<ident>.pos`. Fix: broaden regex to `\b\w+\.p\b|\b\w+\.pos\b`. Check: `tools/mutation-test-lint.mjs` (`8/8` mutations caught). (2026-12-14, FIXED-VERIFIED)
- F-072 Symptom: seated characters (Miguel & Ella on the park bench in `clip2_park_ella_fade_3s`, plus `b02/b03/b04/b07/b08/b09`) look like they are floating/glitching instead of actually sitting — straight legs slice through the solid bench/chair seat plank and ground shadows float above the floor. Cause: (1) `miguel-ella-review.html` lifted `p.y = 0.20..0.22` without setting `sit: true` or `seatY`, and (2) `kit.mjs` `c.sit` hardcoded `SEAT_HIP = 0.5 * S` (ignoring actual `seatY`, sinking kids `17.5 cm` and Ella `3 cm` into a `0.495 m` bench) and placed seated front-view legs at `Z.lL = -0.008` behind the body card so a 3D seat plank at the actor's Z slices right across the shins. Fix: add `c.seatY` + `c.seatDepth` support in `kit.mjs` `c.sit` so pelvis/body bottom lands flush on `seatY` (`<= 0.5 cm` across all 29 looks including kids), push seated front-view legs forward in local Z (`+seatDepth / S`) so knees/shins drop cleanly in front of the seat edge, keep feet grounded at `y >= 0`, keep blob shadow at floor `y = 0.006`, and pass `sit: true, seatY, seatDepth` in `miguel-ella-review.html`. Check: extend `tools/motion-lint.html` test 16 (`seatedPelvisToSeat`) to test a real fixed `0.495 m` bench across all 29 looks (pelvis-to-seat `<= 1.0 cm`, leg Z-clearance in front of bench edge `> 0`, floor foot contact `>= -0.5 cm`) + mutation test `M9_seated_bench_clip` in `tools/mutation-test-lint.mjs` (both `M7` & `M9` caught). (2026-12-14, FIXED-VERIFIED)

## 2. Pre-flight checklist (run before reporting any scene)
1. Every beat's key subject fully in frame and readable (framing check).
2. Near-black under 5%, near-white outside lamps/windows under 2%, enhanced saturation at least basic.
3. No hard seams or straight clip lines (water, ground, foam, fog, shadow).
4. No visible texture repetition, plaid or moire in the 1080x1920 frame.
5. Costume, prop and set colours contrast; faces readable.
6. Unique looks versus ALL existing looks (including hats, suspenders, accessories).
7. Nothing floating or clipping; feet and hands attached.
8. Atmospheric depth on distant objects, no black silhouettes.
9. Face flicker check on 60 consecutive frames; same-frame determinism diff = 0 in character regions.
10. Every claim in the report is a measured value or marked "not measured".
11. Any unexplained dark or odd shape in frame has been identified and fixed.

## 3. Automated checks to build (one at a time, report when added)
near-black/near-white/saturation metrics, flat-colour block ratio, seam detector (row-wise gradient discontinuity), repetition detector (autocorrelation), colour-contrast of characters vs background, framing check for story-critical objects, face flicker score, same-frame determinism, look-uniqueness comparer, steady-state benchmark.

## 4. How to add an entry
After every story and every user-reported problem, append:
`F-0xx  Symptom: ...  Cause: ...  Fix: ...  Check: ...  (story/date)`
Keep entries short and factual. If a failure repeats, increase its priority and make its check automatic. Never delete entries; mark them FIXED-VERIFIED with the date.
