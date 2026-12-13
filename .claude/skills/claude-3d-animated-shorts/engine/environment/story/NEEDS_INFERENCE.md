# STORY → SCENE MASTER PROMPT & STANDING RULES (`NEEDS_INFERENCE.md`)

Applies to every story, set, and fix in this engine.

---

## Section 0 — Mandatory Pre-Read (Before Any Work)
Before planning, building, or fixing any story or set:
1. Read **`docs/FAILURES_AND_LESSONS.md`** fully so no past failure is ever repeated.
2. Read **`docs/LOOK_BIBLE.md`** and **`docs/COVERAGE.md`** (check if any required category is `Missing` or `Approximate` → tag `NEW CATEGORY` and get 1-still approval first).
3. If the user reports a bug or you discover a defect, **append an entry to `docs/FAILURES_AND_LESSONS.md` BEFORE fixing it**, then record the fix and its automated check.

---

## Section 1 — Three-Layer Needs Inference (Written Before Building)
1. **Three-Layer Needs List:**
   - **EXPLICIT:** everything named in the story/scene text ("pond", "1,000 ducks", "cage").
   - **IMPLIED:** things that must exist for the action to make sense or look right (e.g., ducks released from a cage → packed cage with ducks visible inside, splashes, ripples, feathers, wet bank, quacking cue; rain → wet ground, puddles, darker sky, drips, umbrellas).
   - **AMBIENT:** small details that make the place feel real and alive (at least 6 per set: plants, birds, insects, litter, signs, distant background life, wind movement).
2. **Auto-build all three layers.** Never ask about implied or ambient items. Ask at most 3 questions, only for explicit items that are ambiguous AND expensive.
3. **Cultural & linguistic inference:** Infer the setting from the story's language, names, and places. For Filipino stories, default to Philippine settings and props (barangay street, sari-sari store, jeepney/tricycle, coconut & banana trees, nipa hut, monobloc chairs, electric fan) unless specified otherwise.
4. **Focal readability:** Ambient items never clutter the character zone and never contradict the story (no rain in a sunny story).
5. **5-line Director's Note first:** emotion, viewer focus, and what must be visible at key moments.
6. **Manifest + QA:** Put the Needs List in the scene manifest with the Asset Ladder rung for each item. Every EXPLICIT and IMPLIED item must be visible or audible in at least one QA frame and reported.
7. **Reuse first:** Check `story/CATALOG.md` before building anything new, and add every new capability as a reusable module.
8. **Unknown nouns:** Follow the Asset Ladder (library → free commercial-safe download → generator → labeled `PLACEHOLDER`). Never skip silently.

---

## Section 4 — Layer 4: STANDING RULE: CAST + LIFE
1. **MAIN CAST (create from story, never recycle):**
   - Write a **Character Sheet** per major character: name, age, job/role, personality, silhouette (height, body shape), hair, headwear, outfit & colour palette, signature prop, 3 mannerisms, expression range.
   - Maintain `cast/REGISTRY.md` of every design ever used. A new design must differ from ALL existing looks in **at least 4 of**: hair, headwear, outfit colours, body shape/height, accessory, face features.
   - Inside one scene, every character must read as distinct at thumbnail size (different silhouette **AND** dominant colour) and contrast cleanly with the background.
2. **BACKGROUND LIFE:**
   - **Counts:** private interior `1–2`; street/plaza/market/school `6–12`; park/pond `4–8`; shop `3–6`.
   - **Activity & reactions:** each has a fitting activity loop and reacts to major story beats.
   - **Implementation:** Styx actors (toon + ink); above 6 extras use instanced variants; mid/background placement, slightly lower saturation & contrast, never occlude main faces, deterministic from `t`.
- **Realistic Walking & Glitch-Free Sitting (STRICT):** Whenever ANY character (main cast OR background extra) is walking (`act: 'walk'`), they MUST physically travel across the 3D world (`p` advances smoothly at `~0.7–1.2 m/s` passing by/through the scene from off-screen to off-screen — NEVER walking in place on a treadmill and NEVER teleport-looping inside the frame!). Whenever a character is seated facing the front camera (bench, chair, sofa), use a valid stable seated pose grounded cleanly on the seat with ZERO leg/hip glitching or clipping.

---

## Section 5 — Pre-Flight Verification & Review Package
Before reporting any completed scene, set, or fix:
1. **Run `node tools/motion-lint.mjs`** before any report AND after any change to `kit.mjs`, `characters.mjs`, or `styx-motion.mjs` (must exit `0` with 100% PASS).
2. **Run the full Pre-flight Checklist in `docs/FAILURES_AND_LESSONS.md`** and verify every automated gate passes (or explicitly flag any borderline/failing item).
3. **Deliver the Review Package:**
   - Key-moment stills & clip(s) at `1080×1920`
   - All numeric QA gates (standard environment gates + domain-specific physics/framing/flicker/determinism checks)
   - Updated **Confidence Report** (strong vs approximate areas with evidence)
   - **Lessons added:** list every new entry added to `docs/FAILURES_AND_LESSONS.md` (with failure, fix, and automated check)
   - Untouched-files scope confirmation (`git status --short`)
