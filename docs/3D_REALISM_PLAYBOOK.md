# 3D REALISM PLAYBOOK (pure Three.js)

Everything that actually improved the look of the stickman engine, organised so any story can reuse it. Read together with FAILURES_AND_LESSONS.md, CHARACTER_ANIMATION_SKILLS.md, NEEDS_INFERENCE.md and STORY_TO_SCENE_PROMPT.md. No Blender needed: everything below is Three.js (core + examples/jsm) plus the existing postprocessing chain.

## 0. The ten principles
1. Quality comes from real assets, good light, life, colour and discipline, not from more primitive boxes.
2. Realistic world, toon actors: sets use PBR/HDRI lighting and have NO ink outlines. Characters, extras and anything that acts keep the toon + ink look and off-white faces.
3. The background supports the face: character zone luminance 35-60%, clothes and props contrast with the set (no red on red, no teal on a teal lake).
4. Every animation is a pure function of timeline time t, seeded, never wall-clock or position-seeded randomness. Same frame twice = identical pixels.
5. Every story gets its own new, non-repeating setting and its own story map (layout of locations, character zone and camera positions). Reuse modules, not whole sets. Keep a set registry like the cast registry.
6. Measure, never claim: a PASS needs a measured value. Mutation-test every test (inject a bug, the test must fail).
7. Numbers are not realism: always add the visual self-review checklist and look at the stills.
8. Every failure becomes a log entry plus an automated check, so it cannot return (FAILURES_AND_LESSONS.md).
9. Protect what is approved: golden gallery with at least 35 dB PSNR unless the user approves a change.
10. Say what is Approximate. The first version of any new category is weaker; flag it, show a test still, then promote it after approval.

## 1. Pipeline for every story
Understand (language, culture, setting, beats with timestamps) -> Needs List (explicit, implied, ambient, cast) -> story map -> new unique cast (registry) -> set from reusable modules -> life (extras, animals, ambient motion) -> self-review checklist -> motion-lint + gates -> review package (beat stills, 3 s clips, metrics, confidence report, lessons added) -> user review -> RENDER FULL (draft, standard or hero tier).

## 2. Look system (all sets)
- Renderer: HDR (HalfFloat) with MSAA targets, sRGB output, tone mapping only once (in the existing grade pass), pixel ratio capped for preview.
- Light rig: warm shadow-casting sun about 1.4-1.8 through REAL window openings or sky, soft shadows (shadow.radius, normalBias 0.02-0.05, bias about -0.0005, tight shadow camera, static shadow bake for static lights); HDRI (Poly Haven) as environment with intensity 0.5-0.8; hemisphere 0.35-0.5 warm ground; warm coloured bounce (about 0.3-0.5, no shadow) near lit patches; practical lamps as real lights plus emissive (1.5-2.5); cool window RectAreaLight indoors.
- Bloom only on true emitters (lamps, windows, sun): strength 0.15-0.25, high threshold. No hotspot above 98% luminance elsewhere. Glossy surfaces roughness at least 0.35.
- Colour: dominant + secondary + one accent per set; warm key vs cool fill; atmospheric perspective (distance = lighter and bluer but still saturated, never grey-white); S-curve contrast, true blacks, vibrance up, saturation +10-20%; enhanced must never look more washed out than basic. Per-set grade presets (home warm, clinic teal, shop neutral, outdoor saturated).
- Fog: light, horizon-tinted, never on the sky or on things seen through windows.
- Materials: photo-scanned PBR (albedo, normal, roughness, AO) at the correct repeatMeters (512-1024 px per metre); the material must read as what it is (outdoor plaza = stone/brick, never planks). Fabric = sheen + weave normal, bump 0.15 or less, anisotropy 8-16. Wood = clearcoat 0.1-0.3. No flat-colour surfaces over 5% of the frame. Fine plaster noise only (4% variation), corner AO gradients.
- Geometry: bevelled (RoundedBoxGeometry), real window/door openings with depth (reveals), skirting, trim, real glTF props from Poly Haven/Quaternius/Kenney (CC0), license log kept.
- Post: contact AO (n8ao), light depth of field focused on the character distance, vignette, static or frame-index-seeded grain at most 2% (never per-frame random), SMAA. Ink strokes at least 2 px at 1080 wide.
- Always give 3 depth layers (soft foreground element, mid, background haze) and at least 6 animated elements.

## 3. Interiors
Bedroom (golden set) lessons: real glTF props, painted plaster wall, muted oak, curtain that does not intersect furniture, sill-length curtains, visible window view with real leaf-card trees, ticking clock, billowing curtain, swinging pendant, steam, faint round dust, lamp breathing. Use window mullion shadows on bed and floor. Add door, plant, shelf, frames, rug, ceiling light. Consultation room: avoid single-colour blue; add warm wood, plants, coloured chair, window view with blinds, animated monitor screen. Shop: varied products on instanced shelves, signage, ceiling lights, reflective floor.

## 4. Exteriors
- Sky: HDRI plus layered cloud billboards, sun glow, drifting; horizon haze saturated.
- Ground: InstancedMesh grass (50k-200k blades, LOD, wind from seeded noise, colour variation, translucency) over a textured ground; fade to a distant tree line (no hard horizon); stone/brick paving with moss, stains, kerb; macro variation to kill repetition.
- Trees/hedges: leaf-card canopies with alpha test, bark textures, backlit translucency, sway. Hedges are leaf-card clusters, not smooth spheres. Palms: green leaf-card fronds with rim light.
- Buildings: real facade, windows with frames and shutters, door with steps, roof tiles, gutters, wall stains. Shoreline: mountains in layered purple haze with rim light, nipa huts with glowing windows, palms.
- Filipino defaults: bangka with bamboo outriggers, nipa hut, sari-sari store, jeepney, tricycle, monobloc chairs, tsinelas, askal/pusa, coconut and banana trees.

## 5. WATER (lake first, sea approximate)
Surface
- Sum of 3-6 Gerstner waves, shared by CPU and GPU so buoyancy matches the mesh. Per wave: direction D (spread plus/minus 30 degrees around the wind), wavelength L (dominant wave about 0.9-2.0x the boat length), w = 2pi/L, amplitude A about L/50 (calm) to L/25 (stormy), steepness Q limited so the sum never loops (Q at most 1/(w*A*N)), phase speed from deep-water dispersion c = sqrt(g*L/2pi) scaled for style. Position: x += sum(Q*A*Dx*cos(w*D.xz + phi*t)), y = sum(A*sin(...)). Use the analytic normals from the same derivatives.
- A `sea.state` parameter (calm, choppy, stormy) keyframed on the story timeline (the story's calm -> windy -> stormy beats).
Detail and shading
- Two or three scrolling detail normal maps at different scales and rotations (angle offset about 30 degrees, scale ratios irrational such as 1:1.618), plus noise-based UV offsets, macro-variation and anisotropic filtering. This removes the plaid/diamond lattice (F-004).
- Fresnel (Schlick, F0 about 0.02) mixes deep/shallow refraction colour with the sky reflection; colour by depth (shoreline distance, shallow turquoise to deep blue); sun glints from GGX with roughness increasing with distance; crest subsurface tint.
- Reflection: planar reflection (Reflector or a custom mirrored-camera render target) with normal-based distortion, including characters (with ink), boat and shore. One continuous surface: blend reflection by Fresnel and distance so there is no hard seam between near and far water (F-020).
- Foam: from wave steepness/Jacobian above a threshold times a noise texture; soft alpha edges; streaks aligned to the wave direction; shoreline foam by depth; fades over time. Never flat white cutouts or clipped straight edges (F-021).
- Horizon: large-area LOD, fade detail amplitude with distance (kills shimmer), haze tinted to the sky horizon colour, accumulate 2+ jittered subframes at export tier to stabilise glints.
Interaction
- Buoyancy: 4-6 hull probe points sample the wave function. Heave = mean height, pitch/roll from the fitted plane, damped spring (about 2-3 rad/s, damping ratio about 0.7), baked deterministic; hull probe error at most 2 cm (measured 0.34 cm).
- Characters on the boat: parented, feet pinned to the deck (error under 1 px), small body compensation for roll, damped sampling so heads do not jitter, paddling by prop-anchor IK.
- Wake: V-wake foam ribbon, bow splash particles, paddle dips with thin fading wave-distorted ripple rings, droplets with gravity.
Life and story beats
- Seagulls with readable flap loop, fish jumps (slender silver fish about 1 m, tapered, forked tail, arcs over the water, rotates along the tangent, takeoff and landing splashes, fully in frame and large enough at the peak), distant bangkas with fishermen, shore life, floating lilies.
- Colour: boat paint must contrast with costumes and sky (blue/white/yellow/teal, not red).
Limits (state them in the Confidence Report)
- Lake and calm/choppy: good. Open sea, breaking waves, big splashes, flooding, underwater: approximate.
Checks: hull probe error, feet-to-deck error, wavelength/boat ratio 0.8-2.5, seam detector, repetition detector, foam clip-line test, horizon shimmer metric, story-critical object framing check, same-frame determinism.

## 6. Crowds, creatures, effects
- Crowd (ducks, birds, fish, sheep, people): InstancedMesh per LOD bucket, seeded per-instance variation, GPU vertex animation, behaviours (ballistic arc, splash on landing, flock/boids, avoid characters, wander), toon + ink hull instanced with outline thickness fading with distance, impostors above about 5,000. Check exact counts, timing and bounds.
- Weather: rain with wet-surface response (darker, glossier, puddles, drips), snow, fog, wind that drives grass, trees, curtains, flags. Particles pooled and seeded. Physics-lite with fixed timestep, baked to a per-frame cache so scrubbing and export are identical.
- Foreground blur elements (leaves) at the frame edges for depth.

## 7. Cast and life
- New characters per story from Character Sheets, uniqueness against ALL looks (including hats, suspenders), off-white faces, contrast with the set. 2-12 background people/animals by scene type with activity loops and a reaction to a main story beat. Extras obey the same motion lint.
- Characters keep the thin dark stick-arm style; actions and scenes get the upgrades.

## 8. Rendering stability and speed
- Flicker causes already found: per-frame random grain, position/time-seeded randomness, per-frame expression values, AO/reflection noise, motion jitter on a moving boat, view/facing flips from velocity noise. Rules: seed from stable IDs, hysteresis on view/facing changes (enter above 0.5, leave below 0.3, deadband below 0.05, 12-frame hold, 7-frame turn blend), expression holds at least 6 frames, mouth holds at least 3, smoothed noise only.
- Export: warm-up spike is one-time; benchmark steady state; do not replace a working path unless it wins (the legacy JPEG + libx264 path at about 436 ms/frame beat raw-pixel HTTP piping). Tiers: draft, standard, hero. Static shadow bake, caches computed once per set, KTX2 textures.

## 9. Category status (keep COVERAGE.md in sync)
Done: interiors (bedroom), plaza/park exteriors, lake water with a boat, extras and cast system, motion lint. Approximate: open sea, nipa huts and palms (until the props pack), giant fish detail, crowds above 5,000, fire, smoke, flooding, underwater, destruction. Missing: vehicles (jeepney, tricycle), fantasy/sci-fi/historical sets until asset packs exist.

## 10. Upgrade backlog (still pure Three.js)
1. Filipino props pack (bangka, jeepney, tricycle, sari-sari store, nipa hut, monobloc chairs).
2. Better trees and palms (leaf-card models with LOD), instanced grass tuned for the GTX 1650 Ti.
3. Water: refraction of submerged objects, caustic shimmer on shallow bottoms, foam particles, shoreline waves.
4. Volumetric-looking light shafts and sun glow, soft cloud shader.
5. Cloth for curtains, flags, banners via vertex shaders.
6. SSR for glossy floors and wet streets; SSGI if compatible with postprocessing 6.x and three 0.187 (verify first).
7. Baked ambient occlusion/lightmaps built inside Three.js for static sets.
8. Story-map tool: auto-generate the per-story map and the camera-safe framing check from the manifest.

## 11. How to extend this playbook
When something improves the look, add the technique here with numbers and a test; when something fails, add it to FAILURES_AND_LESSONS.md with its check; update COVERAGE.md; then run the full lint and the golden regression.
