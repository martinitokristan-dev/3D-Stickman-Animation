# LOOK BIBLE — Locked Visual Rules (`3d-stickman-animation-engine`)

Single locked visual reference for every set and story scene in this engine. No approved look may regress below this floor.

## 1. Toon-vs-Realistic Split & Outline Rules
- **Characters & Story Actors (Toon + Ink):** Styx 2D-card characters keep off-white faces (`#fdf9f6`), 2-band cel shading, painted dark ink outlines, seamless `limbStyle: 'stick'` dark arms matching legs, per-look shoulder anchors (`15%` below neck, `88%` torso half-width), behind-torso default draw order, and `0°–150°` elbow limits. Story creatures/crowds (e.g. toon ducks) use 2-band cel fill + distance-faded back-face ink hull (`fadeNear = 6 m → fadeFar = 22 m`) so far flocks never become black blobs.
- **Environments (Stylized Realism, ZERO Outlines):** Every environment mesh sits on `NOINK_LAYER = 3` (with `sun.shadow.camera.layers.enable(3)` so shadows still render). Never apply ink outlines to walls, floors, furniture, terrain, water, or foliage.
- **Realism Dial:** `realism: 1` (Basic comparison), `2` (stylized realism), `3` (realistic movie-level default: real CC0 glTF props, photo-scanned 1k–2k PBR maps, real HDRI PMREM, beveled geometry, zero sharp cubes).

## 2. Lighting, Reflections & Zero Bloom Hotspots
- **Key vs Fill:** Warm key sun (`~3500K`, `PCFShadowMap` + `shadow.radius = 3.2–3.6`, `normalBias = 0.03`, `bias = -0.0005`) vs cool sky/window `RectAreaLight` fill (`~7000K`) + real Poly Haven `.hdr` PMREM (`environmentIntensity = 0.50–0.65`) + warm colored bounce light placed in open air (never within 0.3 m of a surface).
- **Window Exteriors:** Always real cut-out wall openings with recessed frame depth (`10–14 cm`), `fog: false` on exterior vista, saturated branching trees/sky/hills calibrated to **`1.3–1.6×` interior luminance**.
- **No Bloom Hotspots:** `bloomThreshold >= 1.35–1.48`, `bloomStrength <= 0.16`, clamp non-metal roughness `>= 0.38–0.40`. **Hard Gate:** `< 2%` pixels above `98%` luminance outside lamps/windows/sun (target `0.00%`).
- **Character Readability Guard:** Background luminance in the character zone stays **`35–60%`** so white toon faces pop cleanly.

## 3. Texture Density & Material Realism
- Always scale textures in metres via **`repeatMeters`** (never raw UV guesses), `anisotropy = 12`, real photo-scanned CC0 PBR maps (`albedo + normal + ARM/roughness + AO`) for hero surfaces.
- Flat-color blocks (`local stdDev < 0.006`) must stay **`< 5%`** of the frame.

## 4. Colour Grade & Contrast
- Per-set color grade in `environment/presets/grade.mjs` fed into existing `post.js` `GradeEffect` (NEVER add a second tonemapper or second `EffectComposer`; renderer stays `NoToneMapping`, `outputColorSpace = SRGBColorSpace`).
- Vivid 3-color system per set (dominant + secondary + accent; never monochrome). **Hard Gate:** `Enhanced` mean saturation `>= Basic`, global luminance std-dev `>= 0.18`, `>= 3` distinct hue families, `< 5%` near-black pixels (`< 3%`).

## 5. Life & Determinism Requirements
- Every set must have **`>= 6` deterministic animated elements** driven purely by timeline time `t` (`set.update(t)` — zero `Date.now()`, zero unseeded `Math.random()`).
- **Background Life (Layer 4):** Every scene includes fitting secondary background actors/animals (1–2 private interior, 4–8 park/pond, 3–6 shop, 6–12 street/plaza) with activity loops and story-beat reactions.

## 6. Approved Golden Reference Stills
- **Golden Bedroom (Characterless & With Styx Character):**
  - `productions/exports/environment_r5_gate1/r4_bedroom_fixed_compare.png`
  - `productions/exports/environment_r5_gate1/r4_bedroom_fixed_char_compare.png`
  - `productions/exports/speed_prod_reconcile/prod_old_vs_new_bedroom_char.png` (sill-length curtains + delicate round dust motes + seamless stick arms)
- **Round 3 Verified Baselines (Awaiting Round 4 Asset Rollout):**
  - `productions/exports/environment_stills_r3/r3_plaza_fountain_compare.png`
  - `productions/exports/environment_stills_r3/r3_living_room_compare.png`
  - `productions/exports/environment_stills_r3/r3_consultation_room_compare.png`
  - `productions/exports/environment_stills_r3/r3_grocery_aisle_compare.png`
- **Round 6 Water + Boat (*Ang Huling Huli ni Mang Tonyo* — Lawa ng Mainit):**
  - `productions/exports/round6_lawa_ng_mainit/r6_lawa_states_triptych.png`
