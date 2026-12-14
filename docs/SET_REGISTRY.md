# Set Registry (`docs/SET_REGISTRY.md`)

Tracks every story-created setting and its story map so **no two stories ever reuse a whole setting** (`docs/3D_REALISM_PLAYBOOK.md` Principle 5).
- **Rule:** Reuse **reusable modules** (ocean, weather, street blocks, furniture kits, lighting rigs), **never whole settings**.
- Every new story MUST:
  1. Write a **Story Map** (top-down layout of all locations, character zones, walk paths, and camera positions).
  2. Check this registry to confirm its setting is **unique** (distinct layout, architectural composition, landmarks, palette, and lighting mood vs all registered settings below).
  3. Register its new set entry here once approved/built.

---

## Golden Reference / Engine Demo Sets (Non-Story Baselines)

| Set ID | Type | Location / Composition | Palette & Mood | Golden Ref |
| :--- | :--- | :--- | :--- | :--- |
| `office_click` | Interior demo | Modern office with standing desks & sun-shaft windows | Warm afternoon sun (`#ffd29a`), cool fill | Demo (`office-click.mp4`) |
| `bedroom_golden` | Interior baseline | Single bedroom with blue-curtained window, oak bed, wall clock, framed sunset art, rug | Warm daylight, muted oak & sky blue | `golden_refs/bedroom_golden.png` |
| `plaza_fountain_golden` | Exterior baseline | Open stone-paved town plaza with 2-tier limestone fountain, yellow stucco building, potted cacti | Bright saturated daylight, grey-blue cobblestone | `golden_refs/plaza_fountain_golden.png` |

---

## Story Settings (Claimed — Do NOT Reuse Whole Setting)

### 1. *Ang Huling Huli ni Mang Tonyo*
- **Set ID:** `lawa_ng_mainit_sunset`
- **Locations & Layout:** Open Lake Mainit water surface (`z = 0..-30`) with coastal teal/ochre *bangka* + bamboo *katig*, distant shoreline nipa huts (`z = -28`), curved coconut palms, layered purple sunset mountains.
- **Time / Weather:** Golden hour → sunset, calm → choppy → stormy (`sea.state`).
- **Golden Ref:** `golden_refs/lawa_ng_mainit_calm_golden.png` (Round 6.2).
- **Reusable Modules Extracted:** `ocean.mjs`, `buoyancy.mjs`, `wake.mjs`, `bangka.mjs`.

### 2. *Hanggang Sa Isip Ko, Ikaw Ay Akin* (Parts 1–3)
- **Set IDs:** `hsi_rainy_waiting_shed`, `hsi_filipino_bistro_night`, `hsi_quiet_park_bench_golden`
- **Locations & Layout:**
  - *Waiting Shed:* Covered concrete Philippine street waiting shed beside wet asphalt road, warm streetlamp pool, passing pedestrians.
  - *Filipino Bistro:* Warm timber-lined neighborhood eatery with pendant lights, corner table for two, window view to night street.
  - *Quiet Park Bench:* Sunlit neighborhood park walkway (`x = -12..+12`) with wooden park bench under shade trees, walking paths for Nanay, Bata, and passersby.
- **Time / Weather:** Heavy evening rain (`rain`) → warm night interior → clear golden afternoon (`golden_sunset`).
- **Reusable Modules Extracted:** `weather.mjs` (deterministic rain + puddles + ripples).
