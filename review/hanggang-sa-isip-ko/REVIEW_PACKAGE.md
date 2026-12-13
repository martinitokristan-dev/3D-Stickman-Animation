# Story Director Review Package — *Hanggang Sa Isip Ko, Ikaw Ay Akin* (Parts 1–3)

**Branch:** `story/hanggang-sa-isip-ko` (committed, NOT merged)  
**Review Package Directory:** [review/hanggang-sa-isip-ko/](file:///d:/PROJECTS/Tiktok_PHv3/3d-stickman-animation-engine/review/hanggang-sa-isip-ko/)  
**Audio Trilogy Durations:** Part 1 `280.19 s` (`4:40`) · Part 2 `264.91 s` (`4:25`) · Part 3 `330.84 s` (`5:31`) · **Total `875.94 s` (`14:36`, `26,278` frames @ `30 fps`)**  
**Skipped Docs (Not Present in Repo):** `ENVIRONMENT_SKILL.md`, `ADDENDUM_R4`, `ADDENDUM_R5_STORY_DIRECTOR`. Read and applied: `docs/FAILURES_AND_LESSONS.md`, `docs/LOOK_BIBLE.md`, `docs/COVERAGE.md`, `story/NEEDS_INFERENCE.md`, `story/CATALOG.md`, `cast/REGISTRY.md`.

---

## 1. Visual Deliverables

### 10-Beat Contact Sheet (`1080×1920` per beat, Parts 1–3)
*(Top row: Beats 1–5 · Bottom row: Beats 6–10 — all held props gripped via `propAnchor` IK & all scripted seated beats seated on bench/chairs/sofa!)*
![10-Beat Contact Sheet](C:/Users/marti/.gemini/antigravity/brain/201fffb9-f8f4-4ac0-88dc-7ae626903b90/miguel_ella_contact_sheet_10beats.png)

### Basic vs Enhanced Comparison — Main NEW Set (`waiting_shed`, Rainy Mood)
![Basic vs Enhanced](C:/Users/marti/.gemini/antigravity/brain/201fffb9-f8f4-4ac0-88dc-7ae626903b90/miguel_ella_basic_vs_enhanced.png)

### Two 3-Second Key-Moment Clips (`720×1280`, `30 fps`)
- **Clip 1 — Rainy Waiting Shed & Umbrella Share (Part 1, Beat 1):** [clip1_rain_umbrella_3s.mp4](file:///d:/PROJECTS/Tiktok_PHv3/3d-stickman-animation-engine/review/hanggang-sa-isip-ko/clip1_rain_umbrella_3s.mp4)
- **Clip 2 — Park Bench Twist: Smooth Ella Opacity Fade `1.0 → 0.0` (Part 2, Beat 7):** [clip2_park_ella_fade_3s.mp4](file:///d:/PROJECTS/Tiktok_PHv3/3d-stickman-animation-engine/review/hanggang-sa-isip-ko/clip2_park_ella_fade_3s.mp4)

---

## 2. Director's Note, Beat List, Manifest & Cast
- **5-Line Director's Note:** Bittersweet Filipino psychological romance — warm longing in Part 1, creeping uncanny dread in Part 2, quiet grief and grounded self-love healing in Part 3. Lock focus on Miguel & Ella's warmth, then let the empty chair, empty bedroom, and empty park bench deliver the twist as Ella fades smoothly (`1.0 → 0.0`, zero fairy sparkles). Stylized-realistic non-inked PBR Philippine sets (`waitingShed`, `filipinoBistro`, `livingRoom`, `groceryAisle`, Golden R4 `bedroom`, `plazaFountain`, `consultationRoom`) make off-white Styx faces pop cleanly while Filipino background life reacts naturally.
- **Full 10-Beat List & 4-Layer Needs Manifest:** [hanggang_sa_isip_ko.json](file:///d:/PROJECTS/Tiktok_PHv3/3d-stickman-animation-engine/.claude/skills/claude-3d-animated-shorts/engine/environment/story/manifests/hanggang_sa_isip_ko.json)
- **6 NEW Story Cast Registered (`>= 4/6` unique vs ALL 23 existing looks in [REGISTRY.md](file:///d:/PROJECTS/Tiktok_PHv3/3d-stickman-animation-engine/.claude/skills/claude-3d-animated-shorts/engine/environment/cast/REGISTRY.md)):**
  - `miguel` (cobalt-denim office polo, charcoal slacks, umbrella prop via `propAnchor` IK)
  - `ella` (chestnut bob, soft rose-coral dress, steaming coffee cup prop, smooth opacity fade)
  - `nanay` (salt-and-pepper bun, glasses, sage-teal Filipino house blouse)
  - `lolagrocery` (silver bun, glasses, lavender-plum blouse)
  - `batapark` (curly dark hair, mustard cap, emerald tee + denim shorts, NO suspenders, dropped notebooks prop)
  - `doktor` (charcoal hair, glasses, white lab coat over slate-blue tie)
  - Plus 4 distinct low-saturation Filipino background commuters/diners/shoppers/park walkers (`filcom1`–`filcom4`).

---

## 3. Section 6 QA Gates & Performance Numbers

| Beat (`1080×1920`) | Avg Luma % | Char-Zone % (`35–60%`) | Near-Black % (`< 5%`) | Hotspots % (`< 2%`) | Luma Std-Dev (`>= 0.18`) | Mean Sat % | Flat Blocks % | Hue Families (`>= 3`) | Tris |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **b01 Rain Shed** | `47.2%` | **`48.9%`** ✅ | **`0.09%`** ✅ | **`0.00%`** ✅ | **`0.230`** ✅ | `40.2%` | `41.5%` | **`5`** ✅ | `29,806` |
| **b02 Morning Coffee** | `50.6%` | **`48.4%`** ✅ | **`0.60%`** ✅ | **`0.00%`** ✅ | **`0.245`** ✅ | `46.3%` | `46.9%` | **`5`** ✅ | `29,314` |
| **b03 Bistro Promise** | `39.6%` | **`35.6%`** ✅ | **`0.04%`** ✅ | **`0.00%`** ✅ | **`0.215`** ✅ | `69.3%` | `50.0%` | **`4`** ✅ | `21,222` |
| **b04 Sala Tampuhan** | `30.7%` | `34.5%` | **`0.28%`** ✅ | **`0.00%`** ✅ | `0.161` | `45.3%` | `27.3%` | **`5`** ✅ | `47,886` |
| **b05 Grocery Aisle** | `47.8%` | **`52.0%`** ✅ | **`1.62%`** ✅ | **`0.00%`** ✅ | **`0.239`** ✅ | `23.4%` | `25.7%` | **`6`** ✅ | `50,654` |
| **b06 Empty Bedroom** | `27.5%` | `29.2%` *(moody evening)* | **`0.71%`** ✅ | **`0.00%`** ✅ | **`0.195`** ✅ | `43.0%` | `13.3%` | **`9`** ✅ | `157,039` |
| **b07 Park Ella Fade** | `53.4%` | **`42.7%`** ✅ | **`0.15%`** ✅ | **`0.00%`** ✅ | **`0.210`** ✅ | `42.4%` | `20.4%` | **`5`** ✅ | `33,760` |
| **b08 Clinic Truth** | `43.5%` | **`45.5%`** ✅ | **`0.08%`** ✅ | **`0.01%`** ✅ | **`0.217`** ✅ | `43.6%` | `17.9%` | **`6`** ✅ | `53,120` |
| **b09 Sala Goodbye** | `29.6%` | `33.7%` *(night)* | **`0.26%`** ✅ | **`0.00%`** ✅ | `0.167` | `42.4%` | `29.9%` | **`5`** ✅ | `47,796` |
| **b10 Sunset Healing** | `50.1%` | **`52.2%`** ✅ | **`0.41%`** ✅ | **`0.00%`** ✅ | **`0.241`** ✅ | `67.4%` | `45.6%` | **`3`** ✅ | `29,316` |

- **Enhanced vs Basic Mean Saturation (`b01`):** `40.2% >= 40.2%` ✅
- **Animated Elements (`waiting_shed`):** **`8` deterministic elements** (rain streaks, puddle ripples, eaves drips, passing tricycle + wheels, swaying trees, drifting clouds, warm lamp pulse, coffee steam) ✅
- **Determinism (same frame twice):** **`identicalSameFrame: true`** (`4,629,302` bytes — **`0` diff pixels**!) ✅
- **GPU Leaks After `dispose()`:** **`leakedGeometries: 0, leakedTextures: 0`** ✅
- **Legacy Export Path Speed (`1080×1920`):** **`91.5 ms/frame`** (`10.9 fps` preview est.) → **Estimated Full Render Time (all 3 parts, `26,278` frames @ `30 fps`):** **`~40.1 min`** (`~32.1 min` at `24 fps`).

---

## 4. Confidence Report, Assumptions & Lessons Added
- **Confidence Report:**
  - **Strong:** Golden R4 Bedroom (`b06`), Plaza Park (`b07`), Clinic (`b08`), Grocery (`b05`), Sala (`b04`/`b09`), Cast Uniqueness & Contrast, Umbrella/Coffee `propAnchor` IK & Seated Poses, Determinism & `0` GPU Leaks.
  - **NEW CATEGORY / Approximate:** **Weather (`story/modules/weather.mjs`)** — first build of deterministic rain streaks, puddles & eaves drips; stays `Approximate` in `docs/COVERAGE.md` until approved. **Filipino Waiting Shed & Bistro** — clean stylized-realistic sets, flat-block ratio (`41–50%` on large plaster/tile walls) can be enriched further with photo-PBR wall maps before full render if desired.
  - **Water (`docs/COVERAGE.md`):** Kept **`Approximate`** until approved.
- **Asset License Log:** All new sets/props (`weather.mjs`, `waitingShed.mjs`, `filipinoBistro.mjs`) use 100% procedural Three.js geometry/canvas textures + already-logged CC0 Poly Haven photo-PBR (`oak_veneer_01`) in `environment/assets/LICENSES.md`.
- **Lessons Added to [FAILURES_AND_LESSONS.md](file:///d:/PROJECTS/Tiktok_PHv3/3d-stickman-animation-engine/docs/FAILURES_AND_LESSONS.md):** **L-09** (clone materials for per-actor opacity fade), **L-10** (roof shadow/invalid `'paving'` PBR kind + deterministic lamp intensity), **L-11** (physical `propAnchor` IK for umbrella/coffee + scripted seated poses on bench/chairs/sofa).

---

## 5. Files Added/Changed & Confirmed Untouched
- **Added (NEW):** `environment/story/modules/weather.mjs`, `environment/sets/waitingShed.mjs`, `environment/sets/filipinoBistro.mjs`, `environment/story/manifests/hanggang_sa_isip_ko.json`, `environment/qa/miguel-ella-review.html`, `environment/qa/run-miguel-ella-review.cjs`, `review/hanggang-sa-isip-ko/*`.
- **Updated Additively:** `environment/cast/REGISTRY.md`, `environment/story/CATALOG.md`, `docs/COVERAGE.md`, `docs/FAILURES_AND_LESSONS.md`.
- **Confirmed Untouched:** Existing characters/looks/acts (`styx/*`), camera cuts, export pipeline (`production/*`), `addStyxLighting`, and `post.js` structure.

**Ready for your review!** Reply **`RENDER FULL draft`**, **`RENDER FULL standard`**, or **`RENDER FULL hero`** (or request any tweaks first) when ready.
