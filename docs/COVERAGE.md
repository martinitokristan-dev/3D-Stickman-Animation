# COVERAGE TABLE & FILIPINO PROPS PACK PLAN (`docs/COVERAGE.md`)

## 1. New-Category Gate Rule (Mandatory)
> **Rule:** If a story requires a category marked **Missing** or **Approximate** below, tag it **`NEW CATEGORY`** in the Scene Manifest, render **ONE test still** for user approval BEFORE running the full scene build, and once approved, register the finished reusable module in this table and in `environment/story/CATALOG.md`.

---

## 2. Engine Category Coverage Table (Synced with `docs/3D_REALISM_PLAYBOOK.md` §9)

| Category | Status | Reusable Modules Available | Known Limits / Upgrade Notes |
| :--- | :---: | :--- | :--- |
| **Interiors (Bedroom)** | **Done** *(Golden `golden_refs/bedroom_golden.png`)* | `assets/loader.mjs` (glTF + photo PBR + HDRI), `props/library.mjs`, `sets/bedroom.mjs` | Approved golden (`>= 35 dB` PSNR). Living Room, Consultation Room & Grocery Aisle remain **Approximate** until full glTF/photo-PBR rollout. |
| **Exteriors (Plaza / Park)** | **Done** *(Golden `golden_refs/plaza_fountain_golden.png`)* | `sets/plazaFountain.mjs` (F-063 cobblestone paving), `props/library.mjs` | Approved golden (`>= 35 dB` PSNR). Nipa huts & leaf-card palms remain **Approximate** until Filipino Props Pack is built. |
| **Lake Water with Boat** | **Done** *(Golden `golden_refs/lawa_ng_mainit_calm_golden.png`)* | `story/modules/ocean.mjs`, `buoyancy.mjs`, `wake.mjs`, `bangka.mjs`, `sets/lawaNgMainit.mjs` | Approved Round 6.2 golden (`>= 35 dB` PSNR). **Open sea**, **giant fish detail**, and **flooding** remain **Approximate**. |
| **Extras & Cast System** | **Done** | `styx/characters.mjs`, `environment/cast/REGISTRY.md`, `tools/motion-lint.mjs` | 29 looks, unique cast rule (`>= 4/6` traits), seeded non-cloned extras, `21/21` motion-lint PASS. |
| **Motion Lint & QA** | **Done** | `tools/motion-lint.mjs`, `tools/static-seed-scan.mjs`, `tools/mutation-test-lint.mjs`, `tools/phase-corr-face-qa.mjs` | `21/21 PASS` (including `kitVersionMarker`), `8/8` mutations caught, `golden_refs/` `>= 35 dB` PSNR gate. |
| **Open Sea / Flooding** | **Approximate** | `story/modules/ocean.mjs` (`sea.state`) | Breaking waves, big splashes, and urban/interior flooding require `NEW CATEGORY` 1-still approval. |
| **Nipa Huts & Palms** | **Approximate** | `sets/lawaNgMainit.mjs` | Until Filipino Props Pack (#2 Bahay Kubo, #8 3D Leaf-Card Palms) is built. |
| **Giant Fish Detail** | **Approximate** | `sets/lawaNgMainit.mjs` (`fishGroup`) | Close-up hero fish anatomy/scales remain Approximate until upgraded. |
| **Weather** | **Approximate** | `story/modules/weather.mjs` (deterministic `InstancedMesh` rain streaks, reflective puddles + splash ripple rings, roof eaves drips, `rain\|clear_morning\|golden_sunset` modes) | Built for *Hanggang Sa Isip Ko*; snow/blizzard remains `NEW CATEGORY`. |
| **Crowds (≤ 5,000 vs > 5,000)** | **Approximate** | `story/modules/duckModel.mjs` (Near/Far LOD + distance-faded ink hull) | Crowds above 5,000 (impostor tier) and full boids/avoidance require `NEW CATEGORY` test still. |
| **Fire / Smoke** | **Approximate** | Steam wisps & dust sprites in `materials/factory.mjs` & `sets/bedroom.mjs` | No volumetric/layered campfire, stove flame, or thick rising smoke module yet. |
| **Food / Liquids** | **Approximate** | Mug + rising steam in `bedroom.mjs`, fruit crates in `groceryAisle.mjs` | Needs Filipino plates (*silog*, *sinigang* pot, *halo-halo*, pouring liquid). |
| **Underwater** | **Approximate** | None (partial water shader base) | Requires `NEW CATEGORY` 1-still approval (caustics, volumetric light shafts, bubbles, kelp). |
| **Destruction** | **Approximate** | None | Requires `NEW CATEGORY` 1-still approval (fractured rigid-body baked sim, debris particles). |
| **Vehicles (Jeepney, Tricycle)** | **Missing** | `story/modules/bangka.mjs` (watercraft only) | Land vehicles (jeepney, tricycle, car, bus) are **Missing** until Filipino Props Pack (#5–#6) is built (`NEW CATEGORY` still required). |
| **Fantasy / Sci-Fi / Historical** | **Missing** | None | Requires `NEW CATEGORY` 1-still approval before building until asset packs exist. |

---

## 3. One-Time Filipino Props Pack Plan (Asset Ladder & Build Order)

Every prop is built once into `environment/props/filipino/` (reusable across all Filipino stories, zero outlines, beveled + `>= 2` PBR materials, logged in `assets/LICENSES.md`):

| Build Order | Prop | Asset Ladder Rung | Target Use / Stories |
| :---: | :--- | :--- | :--- |
| **1** | **Bangka + *Katig* + *Sagwan* + *Salakot*** | **Done** (`story/modules/bangka.mjs`, Rung 3 + Rung 1 oak PBR) | Lake/river/coastal fishing stories (*Ang Huling Huli ni Mang Tonyo*) |
| **2** | **Bahay Kubo (Nipa Hut)** | **Rung 3 + Rung 2** (CC0 bamboo/thatch PBR + beveled stilts, *sawali* walls, *capiz*/nipa window shutters, lantern) | Provincial & lakeside barangay exteriors |
| **3** | **Monobloc Chair + Plastic Table** | **Rung 3 + Rung 1** (sculpted stackable plastic chair + table, roughness `0.42`, multiple colors) | Sari-sari store, carinderia, barangay gatherings |
| **4** | **Sari-Sari Store Facade** | **Rung 3 + Rung 2** (counter grill, hanging snack sachets `InstancedMesh`, Coke/soda crate, hand-painted signage, corrugated awning) | Every Philippine neighborhood street story |
| **5** | **Philippine Tricycle** | **Rung 3 + Rung 1** (motorcycle + sidecar with painted canopy, headlight practical, wheel spin, passenger anchors) | Barangay streets, commutes, arrivals |
| **6** | **Philippine Jeepney** | **Rung 3 + Rung 1** (chrome hood, colorful painted body, route signboard, open rear bench, wheel spin) | Manila/city commutes, jeepney stops |
| **7** | **Electric Stand Fan + *Tsinelas* + *Tabo* & *Timba*** | **Rung 3 + Rung 1** (spinning oscillating fan blades driven by `t`, rubber flip-flops, bathroom pail & dipper) | Authentic Filipino home interiors |
| **8** | **Coconut & Banana Trees (3D Leaf-Card)** | **Rung 3 + Rung 2** (curved bark trunk + alpha-cutout palm fronds with wind sway) | Every Philippine exterior |
