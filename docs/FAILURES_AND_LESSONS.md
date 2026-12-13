# FAILURES & LESSONS LOG (`docs/FAILURES_AND_LESSONS.md`)

> **Standing Rule:** Read this file at the start of EVERY story, set, or fix. Run the **Pre-flight Checklist** below before reporting any render. Whenever a problem is reported or discovered, **append an entry BEFORE fixing it**, then record the fix and its automated check.

---

## Pre-Flight Checklist (Run Before Every Report)
- [ ] **No Solid-Black / Crushed Silhouettes:** Near-black pixels `< 5%` across all states (distant mountains/trees use atmospheric perspective + rim light).
- [ ] **Character Zone Readability:** Mean luma in character zone `35–60%`, hot pixels (excl. sky/sun) `< 2%`, distinct hue families `>= 3`.
- [ ] **No Planar / Texture Seams or Repeating Lattices:** Planar reflections hide sky dome & distant shore; water/ground normals rotate & blend 2–3 incommensurate scales (tile-repetition autocorrelation `< 0.55`).
- [ ] **No Unintended Dark Blobs / Clipping Props:** Every prop on deck/floor/wall has clear silhouette & material contrast; zero dark ovals/blobs reading as rocks/tarps; curtains/props never clip furniture.
- [ ] **Hero Story Beat Framing:** Key story object (e.g. leaping fish, released ducks) is `100%` inside frame (`fullyInFrame: true`), clearly scaled & readable at phone size, with reaction cues.
- [ ] **Cast Uniqueness & Contrast:** Every new character differs in `>= 4/6` traits from ALL existing looks (including suspenders/hats/props) in `cast/REGISTRY.md`, and contrasts against boat/set colors.
- [ ] **Temporal Stability & Determinism:** Zero per-frame wall-clock grain; same-frame render gives `0` diff pixels in character & water regions; expression changes hold `>= 6 frames`.
- [ ] **Realistic Walking & Glitch-Free Sitting:** Every walking character (main OR extra) physically translates across the 3D path (`p` advances linearly with `t * speed`, passing through from off-screen to off-screen — NEVER walking in place or looping inside frame). Front-cam seated characters rest stably on bench/chair/sofa with zero leg/hip glitching or seat clipping.
- [ ] **Untouched Scope Verified:** `git status --short` confirms zero unauthorized edits to characters, rig, animation, dialogue, camera cuts, export, `addStyxLighting`, or `post.js`.

---

## Logged Failures, Fixes & Automated Checks

### L-01 — Solid-Black Distant Mountains & Crushed Shadows (Round 6)
- **Failure:** Distant Lake Mainit mountain spheres rendered near-black (`> 18%` near-black pixels) with no atmospheric depth.
- **Fix:** Replaced with 3 layered atmospheric sunset ridge meshes (`z = -72, -88, -106`) in dusty plum/lavender/rose-violet (`14–26%` luma) with warm golden sun rim lighting.
- **Automated Check:** `standardGates.*.nearBlackPct < 5.0` in `qa/lawa-qa.html`.

### L-02 — Hard Horizontal Water Seam from Planar Reflection (Round 6)
- **Failure:** `ocean.renderReflection()` rendered the sky dome + dark mountains into `reflectionRT` with `alpha = 1`, projecting a sharp horizontal seam across mid-lake.
- **Fix:** Hide `[skyDome, shoreGroup, ...clouds]` during reflection pass, clear `reflectionRT` to transparent `(0,0,0,0)`, and smoothly attenuate planar reflection by distance (`nearPlanarMask`).
- **Automated Check:** Visual triptych inspection + `waterModuleDiffPixels === 0`.

### L-03 — Flat Cutout / Snow-Blanket Wave Foam (Round 6 / 6.1)
- **Failure:** Foam appeared first as flat cutout patches, then as overly dense snowdrifts on stormy waves.
- **Fix:** 3-octave FBM noise + wave-aligned streaks driven by steepness + crest height with calibrated threshold (`smoothstep(0.32, 0.62, ...)`).
- **Automated Check:** `standardGates.stormy_fish.nearWhiteExclPct < 2.0` + visual triptych check.

### L-04 — Dark Navy Bow Mass & Dark Oval in Hull (Round 6.1 / 6.2)
- **Failure (logged before fix):** (a) Backlit dark navy bow cone read like a rock/tarp; (b) squashed dark-teal sphere (`netMat` `#4c6d6a`) inside the hull read as an unidentifiable dark oval on the deck.
- **Fix:** (a) Built open curved pointed raised coastal *bangka* prow in sky-teal/white/yellow; (b) Removed the dark-teal squashed oval net sphere (`bangka.mjs:86`) cleanly from the deck so the open wood deck & woven basket read unmistakably clear.
- **Automated Check:** Visual bow/deck inspection at `1080×1920` + near-black gate `< 5%`.

### L-05 — Backlit Black-Comb Palm Fronds & Blocky Seagulls (Round 6.1)
- **Failure:** Dark green palm fronds backlit by sunset read as black combs; box-wing gulls read as blocky grey blobs.
- **Fix:** Lighter lush sunlit-green leaf-card fronds with warm sunset rim/emissive translucency; sculpted gulls with tapered white body, thin neck, yellow beak, curved grey wings & black tips.
- **Automated Check:** Visual shore/sky inspection at `1080×1920`.

### L-06 — Per-Frame Random Grain & Same-Frame Non-Determinism in `post.js` (Round 6.2)
- **Failure (logged before fix):** 60-frame isolation test proved `post.js:49` (`c += (h(uv * uRes + uTime * 60.0) - 0.5) * 0.03;`) injects temporal white noise onto white stickman faces every frame, and a stateful pass in `post.js` caused `1,115–1,175` pixels in the face region to differ when rendering the exact same frame twice (`e_post_off` dropped it to `1 px`).
- **Fix:** Applied approved 2-line `post.js` fix: static pixel-seeded grain at `1.8%` (`h(uv * uRes) * 0.018`, line 49) + fixed `composer.render(1 / 30)` (line 93). Look verified unchanged via `post_before_vs_after.png` (all 7 QA gates identical to the decimal place) and `settledFullFrameIdentical: true` (`0` diff px across all `2,073,600` pixels). Remaining `11.454` raw crop MAD on choppy waves is planned boat heave + moving water/Styx head-bob.
- **Automated Check:** `sameFrameFaceDiffPx === 0` and `afterFlicker.flickerScoreCombined <= baseline / 4` in `qa/lawa-qa.html`.

### L-07 — Plaid / Diamond Lattice Repetition on Lake Surface (Round 6.2)
- **Failure (logged before fix):** Two axis-aligned scrolling normal map layers (`uv1`, `uv2`) on `ocean.mjs` created a visible diagonal plaid/diamond lattice pattern on the lake surface.
- **Fix:** Replaced `generatePBRMaps('waterNormal')` with an 8-direction non-orthogonal procedural normal map (`makeIsotropicWaterNormalMap`) and sampled 3 rotated/offset incommensurate scales (`0° * 0.14`, `37° * 0.29`, `-61° * 0.57`) in `ocean.mjs`. Verified `waterRepetitionMaxCorr: 0.502` (`< 0.55`).
- **Automated Check:** Automated 2D water-patch tile-repetition / autocorrelation check (`maxPeriodicCorr < 0.55`) in `qa/lawa-qa.html`.

### L-08 — Undersized Leaping Fish Too Far From Boat (Round 6.2)
- **Failure (logged before fix):** Slender silver *bangus* (`1.08 m` at `z = st.z - 5.2`) read too small at phone scale (`205×115 px`, distant from boat).
- **Fix:** Scaled fish `2.25×` larger with bright metallic silver (`#eef6fa` + cool silver sheen `#b4c9d8` + golden sun specular), arcing closer to the boat and clearing Mang Tonyo's *salakot*. Verified `fishFullyInFrame: true`, `523×286 px` at `1080×1920`.
- **Automated Check:** `fishPeakCheck.fishFullyInFrame === true` AND `fishWidthPx >= 340` at `1080×1920`.

### L-09 — Mutating Shared Styx Materials for Per-Actor Opacity Fade (Miguel & Ella Review R1)
- **Failure (logged before fix):** `setActorOpacity(ella, 0.32)` mutated Styx's shared limb/face materials in place, turning subsequent actors' limbs and faces invisible in Beats 8–10 and Basic comparison.
- **Fix:** Clone materials strictly for the fading actor (`orig.clone()`) and restore + dispose clones immediately after each frame render (`clearFadeClones()`).
- **Automated Check:** Visual 10-beat contact sheet inspection + `disposeLeaks: { leakedGeometries: 0, leakedTextures: 0 }`.

### L-10 — Roof Shadow Crushing Sidewalk to Black + Self-Multiplying Lamp Flicker (`waitingShed.mjs`)
- **Failure (logged before fix):** (a) Shed roof cast a solid shadow crushing the sidewalk to `24%` near-black; (b) `shedLamp.intensity = shedLamp.intensity * (...)` decayed lamp intensity across repeated calls, breaking same-frame determinism (`identicalSameFrame: false`).
- **Fix:** (a) Disabled harsh roof shadow cast + raised hemisphere ground fill + open-air street fill + pulled camera back to frame full `JEEPNEY STOP` sign and wet street; (b) compute lamp pulse from `baseLampIntensity * (...)` as a pure function of `t`.
- **Automated Check:** `nearBlackPct < 5%` on all 10 beats + `determinism.identicalSameFrame === true`.

### L-11 — Floating Held Props & Characters Standing When Script Says Sitting (Miguel & Ella Review)
- **Failure (logged before fix):** (a) Umbrella floated in mid-air behind Miguel instead of being gripped in his hand via `propAnchor` IK; (b) Ella stood in front of the waiting shed bench without holding her coffee cup; (c) Miguel & Ella stood instead of sitting on chairs (bistro), sofa (sala), and bench (park) when the script explicitly describes them seated.
- **Fix:** (a) Expose `getUmbrellaGripWorld()` and `getCoffeeGripWorld()` in `waitingShed.mjs` and attach Miguel's right hand to the umbrella handle (`propAnchor` IK) and Ella's hand to the coffee cup; (b) position seated characters cleanly on the bench/chairs/sofa (feet grounded, bodies resting on seat height, knees under bistro table, hands resting on table/props); (c) add a wooden park bench in Beat 7 so Miguel & fading Ella sit on it as scripted.
- **Automated Check:** Visual inspection of every beat still confirming `0` floating held props and every scripted seated beat has characters physically seated on furniture.

### L-12 — Treadmill Walk-In-Place Extras & Front-Cam Sitting Glitch (Miguel & Ella Review Clips)
- **Failure (logged before fix):** (a) Background extras with `act: 'walk'` had static `p` coordinates, causing them to walk in place like a treadmill instead of physically walking past; (b) passing `act: 'sit'` (not a native Styx `ACTS` key) caused front-camera seated characters to jitter/glitch on the park bench and sofa.
- **Fix:** (a) Standing rule added to `FAILURES_AND_LESSONS.md` & `NEEDS_INFERENCE.md`: ANY walking character (main or extra) MUST translate continuously across the 3D path (`x/z = start + dir * t * speed`) passing smoothly through the scene with zero in-place treadmill loops and zero in-frame reset loops; (b) seated front-cam characters use stable native `act: 'idle'` (or `talk`/`cross`) anchored cleanly to seat height with zero leg/seat glitching.
- **Automated Check:** Automated check in `miguel-ella-review.html` verifies every `act: 'walk'` actor moves `>= 0.5 m/s` across the 3D scene and every seated actor uses a valid native Styx act with zero invalid-act fallback.

### L-13 — Hidden Arms & Hands in `idle` for Polo/Dress Looks (`styx/local/kit.mjs`)
- **Failure (logged before fix):** With shoulders at `88%` torso half-width behind the torso fill (`Z.aL/aR < Z.body`) and `idle` resting abduction at `0.09 rad` (`5°`), arms hung straight down behind the torso/skirt — hiding Miguel's arms (only fist tips visible) and 100% of Ella's arms & hands behind her A-line dress.
- **Fix:** Added `restAbductionFor(who, view)` in `kit.mjs` deriving resting shoulder abduction directly from `sackFor(who, view)` silhouette (`>= 1.95 * HAND_R` target so idle sway stays `>= 1.41R > 1.2R` for 23/23 looks, zero per-outfit magic angles).
- **Automated Check:** `tools/motion-lint.mjs` TEST 1 (`wristClearance >= 1.2 * HAND_R`) across all looks × `idle` × `front`.

### L-14 — Head Shake in Front-View `walk` & Missing Auto Velocity View Switch (`kit.mjs` / `characters.mjs`)
- **Failure (logged before fix):** Sideways-walking extras stayed in `front` view because velocity was not derived automatically in `characters.mjs`, and front-view `walk(c)` applied opposing `p.hd = 0.045 * sin(ph)` and `p.tilt = -0.035 * sin(ph)` at `~2 Hz`, causing visible side-to-side head shaking.
- **Fix:** Derived `vel` automatically in `characters.mjs` from position delta so lateral speed `> 0.5 m/s` auto-switches `Character` to `side` view; zeroed `p.hd = 0; p.tilt = 0;` in front-view `walk(c)` (vertical bob only). Verified `maxHd = 0, maxTilt = 0, sideDetected = true`.
- **Automated Check:** `tools/motion-lint.mjs` TEST 2 (`frontWalkHeadStable <= 0.005 rad`) & TEST 5 (`autoSideViewFromVel`).

### L-15 — Unsmoothed 1-Frame Eye-Look Snap in `idle` (`styx/local/kit.mjs`)
- **Failure (logged before fix):** `idle(c)` snapped `p.look` instantaneously every 70 frames (`Math.floor((f + s*40)/70)`), shifting eyes/brows/mouth horizontally in 1 frame with zero easing.
- **Fix:** Replaced 1-frame `Math.floor` snap in `idle(c)` with 6-frame smoothstep easing (`lerp(lookTarget(g-1), lookTarget(g), sm(rem/6))`). Verified `maxDeltaLook = 0.091 <= 0.16` across all 23 looks.
- **Automated Check:** `tools/motion-lint.mjs` TEST 3 (`eyeLookSmooth: max |Δp.look| <= 0.16` across 60 frames).

### L-16 — Plaza Ground Reading as Wooden Decking (`environment/sets/plazaFountain.mjs`)
- **Failure (logged before fix):** `plazaFountain.mjs` used warm tan `'pavement'` (`#c4b9a4` at `repeatMeters: 2.6`) with elongated horizontal lines that read visually as wooden decking planks.
- **Fix:** Replaced tan `'pavement'` in `plazaFountain.mjs` with procedural interlocking limestone/slate stone bricks (`plaza_stone_brick_paver_albedo` + `plaza_stone_brick_paver_bump`, `10×10` repeats over `14 m`). Verified via `plaza_stone_paving_closeup.png`.
- **Automated Check:** Close-up texture inspection + texture name reported in QA.
