# Cast Registry (`environment/cast/REGISTRY.md`)

Tracks every story-created character design so no two stories ever recycle a look. Every new character must differ from **ALL existing looks** (all 21 built-in `LOOKS` + all previously logged characters) in **at least 4 of**: hair, headwear, outfit colours, body shape/height, accessory, face features.

All Styx characters keep the standard **off-white face (`#fdf9f6`)**; age and Filipino character identity are conveyed through hair, eyebrows, mustache, headwear, outfit, and props.

---

## Story: *Ang Huling Huli ni Mang Tonyo* (Lawa ng Mainit, Golden Hour → Sunset)

### 1. `mang_tonyo` — Mang Tonyo (68, Veteran Lake Mainit Fisherman)
- **Age / Role:** 68 years old, grandfather & veteran Lake Mainit fisherman.
- **Personality:** Calm, warm, weathered, steady under rough waves.
- **Face:** Standard Styx off-white (`#fdf9f6`) + silver-grey eyebrows & mustache (`mustache: true`).
- **Silhouette / Height:** Broad stocky elder (`scale: 1.02`, `wide: 1.14`).
- **Hair & Headwear:** Silver-grey parted hair (`#c8c6c2`, `hairStyle: "part"`) + **NEW Filipino conical `salakot` hat prop** (`#c9a664` woven bamboo with `#5e3e22` band, attached read-only to `head` anchor; `hat: null` on Styx card).
- **Outfit & Colour Palette:** `outfit: "vest"` in **faded brick-rust** (`main: "#8c4a3e"`, toned down from bright orange-red so it contrasts calmly against both the coastal blue/white/yellow *bangka*, blue-gold lake, and tan *salakot*), cream undershirt (`second: "#e8dcc4"`), dark navy-slate trousers (`pants: "#2c3642"`), dark sandals (`shoe: "#3b2f26"`).
- **Signature Prop:** Adult carved wooden **`sagwan`** (paddle) gripped via `propAnchor` IK.
- **3 Mannerisms:** (1) Steadies the *salakot* when wind picks up, (2) shifts weight smoothly against boat roll, (3) nods calmly toward the sunset horizon.
- **Expression Range (all built-in `EXPR`):** `happy`, `proud`, `neutral`, `surprised`, `smirk`.
- **Uniqueness Check vs ALL 21 Existing Looks:**
  - Closest looks: `rancher` (brown hair, fedora, brown vest, `wide: 1.1`), `oldman` (`scale: 0.95`, cap, brown vest, glasses, no mustache), `shopper2` (black hair, fedora, suit, standard width).
  - Differences vs `rancher`: **5/6** (silver-grey hair, `salakot` headwear, brick-red/rust + navy palette, stockier `1.02/1.14` silhouette, `sagwan` prop).
  - Differences vs `oldman`: **6/6** (`salakot` headwear, brick-red/rust palette, `1.02/1.14` silhouette, mustache + no glasses, `sagwan` prop, darker hair contrast).
  - Differences vs `shopper2`: **5/6** (silver-grey hair, `salakot` headwear, `vest` vs `suit`, `1.02/1.14` silhouette, `sagwan` prop).
  - **Passes `>= 4` differences vs ALL 21 looks ✅.**

### 2. `bebot` — Bebot (9, Curious Grandson on His First Fishing Trip)
- **Age / Role:** 9 years old, Mang Tonyo's energetic grandson.
- **Personality:** Curious, expressive, startled by sudden waves, thrilled by adventure.
- **Face:** Standard Styx off-white (`#fdf9f6`), big expressive eyes (`surprised`, `worried`, `happy`, `grin`).
- **Silhouette / Height:** Distinct taller/slimmer child build (`scale: 0.74`, `headK: 1.06`, `wide: 0.88`) — visibly distinct from built-in `kid` & `paperboy` (`scale: 0.64`, `headK: 1.12`, `wide: 1.0`).
- **Hair & Headwear:** Jet-black `slick` hair (`#1a1715`) + bright red cotton cap (`hat: "cap"`, `hatCol: "#c94032"`).
- **Outfit & Colour Palette:** `outfit: "vest"` (**NO suspenders** — removed shared `kid` suspenders!) styled as a **crisp off-white sando** (`main: "#f2f0ea"`, `second: "#f2f0ea"`) + **olive/khaki shorts** (`pants: "#6b7348"`) + red trim (`accent: "#c94032"`) + blue *tsinelas* (`shoe: "#366b8a"`).
- **Signature Prop:** Child-sized wooden **`sagwan`** (paddle) gripped via `propAnchor` IK.
- **3 Mannerisms:** (1) Grips gunwale/paddle tightly when waves pitch, (2) points excitedly at the leaping fish, (3) leans toward the water peering over the bow.
- **Expression Range (all built-in `EXPR`):** `happy`, `worried`, `surprised`, `grin`, `neutral`.
- **Uniqueness Check vs ALL 21 Existing Looks (Round 6.1 Recount Including Suspenders):**
  - **vs built-in `kid`:** **6/6 real differences** — (1) height/silhouette `0.74 / 1.06 / 0.88` vs `0.64 / 1.12 / 1.0`, (2) jet-black `slick` hair vs brown `#7a4a2a` `kid` hair, (3) red cap vs teal cap, (4) `outfit: "vest"` (NO suspenders!) vs `outfit: "kid"` (suspenders), (5) off-white sando + olive/khaki shorts + blue shoes vs yellow top + blue bottom + brown shoes, (6) child `sagwan` prop.
  - **vs built-in `paperboy`:** **5/6 real differences** — (1) height/silhouette `0.74 / 1.06 / 0.88` vs `0.64 / 1.12 / 1.0`, (2) jet-black `slick` hair vs brown `#5a3a22` `kid` hair, (3) `outfit: "vest"` (NO suspenders!) vs `outfit: "kid"` (suspenders), (4) off-white sando + olive/khaki shorts + blue shoes vs cream top + grey `#6e7280` bottom + brown shoes, (5) child `sagwan` prop.
  - **vs all other 19 adult looks:** **5–6/6 differences**.
  - **Passes `>= 4` differences vs ALL 21 looks ✅.**

---

## Engine Capability Audit (Already Exists vs Must Build New)

| Feature | Status | Details |
| :--- | :---: | :--- |
| Expressions (`happy`, `worried`, `surprised`, `proud`, `neutral`, `grin`, `smirk`, `sad`, `angry`, `tired`, `shock`) | **ALREADY EXISTS** | All 17 presets built into `EXPR` in `styx/local/kit.mjs` (lines 2130–2147). |
| Hats (`fedora`, `boater`, `cloche`, `cap`) | **ALREADY EXISTS** | Built into `hatTex()` in `kit.mjs`. |
| Filipino conical **`salakot`** hat | **MUST BUILD NEW** | Does NOT exist in `kit.mjs`. Will build as a 3D woven conical bamboo hat prop attached read-only to Mang Tonyo's `head` anchor (no edits to character/rig files). |
| Stooped elder posture | **NOT A `LOOKS` PARAM** | No `stoop` field in `LOOKS`. Will keep Mang Tonyo in natural standing/paddling acts (`idle`, `open`, `point`, `proud`) with subtle boat-roll tilt compensation on the parented actor group. |
| Seamless stick arms, `propAnchor` IK, per-look shoulders | **ALREADY EXISTS** | Present on current branch (`fix/arm-anatomy-anchors`, inherited into `feat/r6-water-boat-mainit`). |
| `ocean.mjs` (Gerstner waves + planar reflections), `buoyancy.mjs`, `wake.mjs`, `bangka.mjs`, leaping fish, seagulls, shoreline nipa village | **DONE (R6.3)** | Reusable Round 6 Story Director modules in `environment/story/modules/`. |

---

## Story: *Hanggang Sa Isip Ko, Ikaw Ay Akin* (Parts 1–3, Contemporary Philippines)

### 3. `miguel` — Miguel (27, Filipino Office Worker / Protagonist)
- **Age / Role:** 27 years old, quiet hardworking Filipino office employee.
- **Personality:** Gentle, devoted, lonely beneath his calm smile, deeply loving.
- **Face:** Standard Styx off-white (`#fdf9f6`), expressive brows (`happy`, `sad`, `worried`, `surprised`, `neutral`).
- **Silhouette / Height:** Slim-medium young adult (`scale: 0.98`, `wide: 0.96`).
- **Hair & Headwear:** Neat dark-espresso parted hair (`#261e1a`, `hairStyle: "part"`), no hat (`hat: null`).
- **Outfit & Colour Palette:** `outfit: "vest"` styled as a **cobalt-denim office button-down** (`main: "#3b6ea5"`, `second: "#e8edf2"`, `accent: "#2c4c70"`), charcoal slacks (`pants: "#34383d"`), brown leather shoes (`shoe: "#4a3728"`). Contrasts cleanly against warm rainy streetlamp amber, bistro wood, and Ella's rose-coral dress.
- **Signature Prop:** Open/folded **navy-and-gold umbrella** (`NEW` 3D prop).
- **3 Mannerisms:** (1) Tilts umbrella gently over Ella in the rain, (2) holds hand to chest when emotional, (3) looks softly up at the golden sky.
- **Uniqueness Check vs ALL 23 Existing Looks (21 built-in + `mangtonyo` + `bebot`):** Differs `>= 5/6` from `man`, `youngman`, `mechanic`, `mangtonyo` (espresso hair, cobalt-denim + charcoal palette, slim `0.98/0.96` build, no hat, umbrella prop, clean-shaven). **PASS ✅.**

### 4. `ella` — Ella (25, Warm Ethereal Girlfriend — Imagined Presence)
- **Age / Role:** 25 years old, warm playful companion who exists only in Miguel's mind.
- **Personality:** Affectionate, teasing, comforting, gently luminous.
- **Face:** Standard Styx off-white (`#fdf9f6`), warm smile (`happy`, `grin`, `smirk`, `sad`, `neutral`).
- **Silhouette / Height:** Graceful slender build (`scale: 0.93`, `wide: 0.88`).
- **Hair & Headwear:** Soft chestnut-brown wavy bob (`#4e3226`, `hairStyle: "bob"`), no hat (`hat: null`).
- **Outfit & Colour Palette:** `outfit: "dress"` in **soft rose-coral** (`main: "#d96b7c"`, `second: "#f7e6e0"`, `accent: "#c9a058"`), warm cocoa flats (`shoe: "#5c3c36"`). Pops cleanly against rainy blue-grey asphalt, green park foliage, and Miguel's cobalt-denim shirt.
- **Signature Prop:** Warm **takeaway coffee cup** (`NEW` 3D prop).
- **3 Mannerisms:** (1) Cradles coffee cup with both hands, (2) tilts head playfully when teasing Miguel, (3) fades smoothly to `0%` opacity when reality intrudes.
- **Uniqueness Check vs ALL 24 Existing Looks:** Differs `>= 5/6` from `woman`, `girl`, `lady` (chestnut bob, rose-coral + cream + gold palette, slender `0.93/0.88` build, coffee cup prop, no hat/glasses). **PASS ✅.**

### 5. `nanay` — Nanay Rosa (56, Miguel's Loving Mother)
- **Age / Role:** 56 years old, devoted Filipino mother growing terrified for her son.
- **Personality:** Warm, observant, heartbroken, fiercely protective.
- **Face:** Standard Styx off-white (`#fdf9f6`), `glasses: true`, expressive worried/caring eyes.
- **Silhouette / Height:** Shorter, warm motherly build (`scale: 0.91`, `wide: 1.06`).
- **Hair & Headwear:** Salt-and-pepper neat bun (`#6b6662`, `hairStyle: "bun"`), no hat.
- **Outfit & Colour Palette:** `outfit: "dress"` in **muted sage-teal house blouse** (`main: "#4d7c73"`, `second: "#ece5d6"`, `accent: "#8c6e4e"`), brown slippers (`shoe: "#4d3b2e"`).
- **Uniqueness Check vs ALL 25 Existing Looks:** Differs `>= 5/6` from `oldwoman`, `woman`, `ella` (salt-and-pepper bun, glasses, sage-teal + cream palette, `0.91/1.06` silhouette, motherly mannerisms). **PASS ✅.**

### 6. `lolagrocery` — Aling Nena (68, Curious Elderly Grocery Shopper)
- **Age / Role:** 68 years old, neighborhood lola shopping in the grocery aisle.
- **Face:** Standard Styx off-white (`#fdf9f6`), `glasses: true`.
- **Silhouette / Height:** Petite elder (`scale: 0.86`, `wide: 0.98`).
- **Hair & Headwear:** Silver-white bun (`#d4d0c8`, `hairStyle: "bun"`).
- **Outfit & Colour Palette:** `outfit: "dress"` in **warm lavender-plum** (`main: "#7d5a82"`, `second: "#f0e8f2"`, `accent: "#c4a668"`), dark flats (`shoe: "#3d3330"`).
- **Uniqueness Check vs ALL 26 Existing Looks:** Differs `>= 5/6` from `oldwoman`, `nanay`, `ella`. **PASS ✅.**

### 7. `batapark` — Toto (8, Candid Park Kid & Dropped-Notebooks Kid)
- **Age / Role:** 8 years old, innocent neighborhood boy at the park & street.
- **Face:** Standard Styx off-white (`#fdf9f6`), wide curious eyes.
- **Silhouette / Height:** Distinct child build (`scale: 0.68`, `headK: 1.08`, `wide: 0.92`).
- **Hair & Headwear:** Dark-brown curly hair (`#362820`, `hairStyle: "curly"`) + **mustard-gold cap** (`hat: "cap"`, `hatCol: "#d99e2b"`).
- **Outfit & Colour Palette:** `outfit: "vest"` (**NO suspenders!**) in **emerald-green tee** (`main: "#3b8c5a"`, `second: "#3b8c5a"`) + denim shorts (`pants: "#3a5778"`) + brick sneakers (`shoe: "#8c3d35"`).
- **Signature Prop:** Stack of **dropped school notebooks** (`NEW` 3D prop).
- **Uniqueness Check vs ALL 27 Existing Looks (including `kid`, `paperboy`, `bebot`):** Differs **6/6** from `kid` & `paperboy` (no suspenders, `0.68` build, curly dark hair, mustard cap, emerald+denim palette, notebooks prop) and **5/6** from `bebot` (curly brown hair vs slick black, mustard cap vs red cap, emerald tee vs white sando, denim vs olive shorts, notebooks vs paddle). **PASS ✅.**

### 8. `doktor` — Dr. Reyes (44, Compassionate Hospital Psychiatrist)
- **Age / Role:** 44 years old, calm empathetic doctor explaining Miguel's condition.
- **Face:** Standard Styx off-white (`#fdf9f6`), `glasses: true`, calm reassuring expression.
- **Silhouette / Height:** Tall composed adult (`scale: 1.04`, `wide: 1.02`).
- **Hair & Headwear:** Neat charcoal parted hair (`#2d3036`, `hairStyle: "part"`), no hat.
- **Outfit & Colour Palette:** `outfit: "suit"` styled as **crisp white lab coat over slate-blue tie** (`main: "#f2f5f7"`, `second: "#3a668c"`, `accent: "#284561"`, `pants: "#353d47"`, `shoe: "#262320"`).
- **Signature Prop:** Wooden **medical clipboard**.
- **Uniqueness Check vs ALL 28 Existing Looks:** Differs `>= 5/6` from `banker`, `goldman`, `miguel`, `mangtonyo`. **PASS ✅.**
