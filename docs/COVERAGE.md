# COVERAGE TABLE & FILIPINO PROPS PACK PLAN (`docs/COVERAGE.md`)

## 1. New-Category Gate Rule (Mandatory)
> **Rule:** If a story requires a category marked **Missing** or **Approximate** below, tag it **`NEW CATEGORY`** in the Scene Manifest, render **ONE test still** for user approval BEFORE running the full scene build, and once approved, register the finished reusable module in this table and in `environment/story/CATALOG.md`.

---

## 2. Engine Category Coverage Table

| Category | Status | Reusable Modules Available | Known Limits / Upgrade Notes |
| :--- | :---: | :--- | :--- |
| **Interiors** | **Done** (Bedroom Golden) / **Approximate** (Living, Clinic, Shop) | `assets/loader.mjs` (glTF + photo PBR + HDRI), `props/library.mjs`, `sets/bedroom.mjs` | Bedroom is at Round 4 movie-level; Living Room, Consultation Room & Grocery Aisle await Round 4 glTF/photo-PBR rollout. |
| **Exteriors** | **Approximate** | `sets/plazaFountain.mjs`, `sets/lawaNgMainit.mjs`, `props/library.mjs` | Needs instanced wind-grass (`InstancedMesh`) and full 3D leaf-card trees (planned for `pond_park` & Plaza R4). |
| **Water** | **Approximate** | `story/modules/ocean.mjs` (5 Gerstner waves, seamless planar boat/char reflections, Fresnel, glints, FBM crest foam, `sea.state`), `story/modules/buoyancy.mjs`, `story/modules/wake.mjs` | Round 6.1 fixes applied (seam removed, FBM foam, atmospheric shore, slim blue/white/yellow bangka, silvery fish climax); stays `Approximate` until user approves Round 6.1. |
| **Weather** | **Approximate** *(NEW CATEGORY)* | `story/modules/weather.mjs` (deterministic `InstancedMesh` rain streaks, reflective puddles + splash ripple rings, roof eaves drips, `rain\|clear_morning\|golden_sunset` modes) | Built for *Hanggang Sa Isip Ko*; stays `Approximate` until user approves review package. |
| **Crowds** | **Approximate** | `story/modules/duckModel.mjs` (Near/Far LOD + distance-faded ink hull) | Full 1,000-instance `story/modules/crowd.mjs` (boids, ballistic arcs, avoidance, pre-baked cache) ready to build upon duck close-up OK. |
| **Vehicles** | **Approximate** | `story/modules/bangka.mjs` (4.8 m Filipino wooden bangka + *katig* + *sagwan*) | Land vehicles (jeepney, tricycle, car, bus) not yet built as reusable modules (see Filipino Props Pack below). |
| **Fire / Smoke** | **Approximate** | Steam wisps & dust sprites in `materials/factory.mjs` & `sets/bedroom.mjs` | No volumetric/layered campfire, stove flame, or thick rising smoke module yet. |
| **Food / Liquids** | **Approximate** | Mug + rising steam in `bedroom.mjs`, fruit crates in `groceryAisle.mjs` | Needs Filipino plates (*silog*, *sinigang* pot, *halo-halo*, pouring liquid). |
| **Fantasy / Sci-Fi / Historical** | **Missing** | None | Requires `NEW CATEGORY` 1-still approval before building. |
| **Underwater** | **Missing** | None | Requires `NEW CATEGORY` 1-still approval (caustics, volumetric light shafts, bubbles, kelp). |
| **Destruction** | **Missing** | None | Requires `NEW CATEGORY` 1-still approval (fractured rigid-body baked sim, debris particles). |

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
