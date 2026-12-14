# STORY → SCENE Master Prompt (`3d-stickman-animation-engine`)

## Commands & Stop Policy
- **`/story` (Default — End-to-End to Review Package):** Auto-loads the 5 mandatory docs + 3 registries below, prints a one-line list of loaded files (stopping immediately if any file is missing), runs `motion-lint.mjs` (`21/21 PASS`), and executes the pipeline **end to end to the review package in `review/<slug>/`** (beat stills contact sheet, 3 s clips, metrics, confidence report, lessons added, assumptions). It stops **ONLY** for:
  1. A missing mandatory doc or registry,
  2. A **NEW CATEGORY** set test still (any location/category marked `Missing` or `Approximate` in `docs/COVERAGE.md`),
  3. A **contradiction in the story** (conflicting plot/timeline/location/cast details that require user clarification), or
  4. A **failed gate** (`motion-lint.mjs`, Section 6 Environment QA, golden regression `< 35 dB` PSNR, or flicker QA) **that still fails after 2 automatic diagnose-fix-rerun rounds**.
  - **Full render happens ONLY when the user explicitly replies `RENDER FULL <draft|standard|hero>`.**
- **`/story careful` (Careful / Review-First):** Same self-loading pipeline, 2-round automatic gate fixes, and review-package endpoint, **and ALSO stops after the 4-Layer Needs Manifest, Story Map, Set Registry & Cast** so you can review and approve them before scene build begins.
- **`/storybug` (Free-Text Bug Triage & Root-Cause Fix):** Accepts free-text English/Taglish (with optional timestamp or screenshot), reproduces the bug before fixing, logs the next `F-NNN` entry in `docs/FAILURES_AND_LESSONS.md` first, class-tests all looks, mutation-tests the new check, fixes & verifies (`motion-lint` + `>= 35 dB` golden regression), and re-renders ONLY the affected clip.
- **`/storyapprove <slug>` (Post-Review Approval & Freeze):** Freezes compressed beat stills (`540×960` or `1080×1920` JPEG/PNG, no video) into `golden_refs/<slug>/` with commit hash & date, updates `SET_REGISTRY.md`, `cast/REGISTRY.md`, `CATALOG.md`, and `COVERAGE.md` (promoting a `NEW CATEGORY` only if explicitly instructed), extends `regression-check.cjs` (`>= 35 dB`), commits, tags `story-<slug>-approved`, and pushes.

---

## 1. Mandatory Pre-Flight Reading (Before Writing Any Code or Plan)
Read and apply ALL five core documents plus both registries in full:
1. `docs/FAILURES_AND_LESSONS.md` — known failures (`F-001` through `F-071+`) and Section 2 Pre-Flight Checklist.
2. `docs/CHARACTER_ANIMATION_SKILLS.md` — precise animation rules, thresholds, and Section 10 Motion Lint requirements.
3. `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md` — 4-layer story-to-scene needs extraction (Location, Weather/Time, Cast, Props/Actions).
4. `docs/3D_REALISM_PLAYBOOK.md` — pure Three.js look, light rig, PBR materials, water, crowds, stability, and Category Status (§9 synced with `docs/COVERAGE.md`).
5. `docs/COVERAGE.md`, `docs/SET_REGISTRY.md`, and `.claude/skills/claude-3d-animated-shorts/engine/environment/cast/REGISTRY.md` — category readiness (`Done` / `Approximate` / `Missing`), claimed story settings (no two stories reuse a setting), and claimed character looks (`>= 4/6` traits unique; off-white Styx faces).

## 2. Extract 4-Layer Needs Manifest, Story Map & Set Registry Check
From the pasted story, output:
- **Layer 1 — Locations, Story Map & Set Registry Check:**
  - Check `docs/SET_REGISTRY.md` to confirm the story gets its own **new, non-repeating setting** (reuse modules, never whole settings). Register the new setting entry in `docs/SET_REGISTRY.md`.
  - Write a **Story Map** (top-down layout of all locations, character zones, walk paths, foreground/mid/background depth layers, and camera positions). Never loop backgrounds or treadmill-walk characters.
  - Check `docs/COVERAGE.md` (§9 of `3D_REALISM_PLAYBOOK.md`): flag any `Approximate` or `Missing` category as **`NEW CATEGORY`** (triggers mandatory 1-still stop).
- **Layer 2 — Time of Day, Weather & Mood:** Deterministic lighting/weather (`day`, `golden`, `evening`, `night`, `rain`), near-black `< 5%`, hotspots `< 2%`.
- **Layer 3 — Cast & Extras:** Unique looks (including extras with distinct seeded phases, never cloned/mirrored).
- **Layer 4 — Props, Hand-Offs & Story Beats:** 1:1 Story-to-Visual coverage ("Sinasabi = Ipinapakita"), `propAnchor` IK grips (`<= 0.5 cm` attach error), grounded seating (`pelvis-to-seat <= 1 cm`), strict narrator closed-mouth rule.
- **Contradiction Check:** Verify there are no timeline, spatial, cast, or prop contradictions in the story. If any exist, **STOP** and ask the user to resolve them.

## 3. Pipeline Stages & Automatic Gates
1. **Preflight Gate (Automatic):** Run `node tools/motion-lint.mjs --tag story_preflight` (`21/21 PASS`, including `kitVersionMarker`). **Stop if FAIL.**
2. **Manifest, Story Map, Set Registry & Cast Stage:** Produce the 4-Layer Needs Manifest, **Story Map**, **`docs/SET_REGISTRY.md` uniqueness check & entry**, Cast table (`cast/REGISTRY.md`), and Beat List.
   - In **`/story careful`**: **STOP here** and wait for user approval before building scenes.
   - In **`/story`**: Proceed automatically unless a **story contradiction** was found.
3. **Set & Location Stills Stage:** Build/configure sets and run Section 6 Environment QA gates on one still per location.
   - If any location is a **NEW CATEGORY** set: **STOP** and show the test still for approval.
   - If any QA gate fails: **STOP** and report the measured failure.
   - Otherwise in `/story`: Proceed automatically.
4. **Motion, Lip-Sync, Flicker QA & Auto-Fix Loop:** Build 3 s preview clips + run `motion-lint`, Environment QA, golden regression (`>= 35 dB` PSNR), and flicker scan. On any failed gate, **diagnose, fix, and re-run automatically up to 2 rounds**; stop only if still failing after 2 rounds, with measured numbers.
5. **Review Package & Post-Story Sync (Endpoint):** Output the complete review package in `review/<slug>/` (beat stills contact sheet, 3 s clips, metrics, confidence report, lessons added, assumptions). Append new lessons to `docs/FAILURES_AND_LESSONS.md`, new reusable modules to `.claude/skills/claude-3d-animated-shorts/engine/environment/story/CATALOG.md`, category updates to `docs/COVERAGE.md`, and register the setting/cast in `docs/SET_REGISTRY.md` & `environment/cast/REGISTRY.md`.
6. **Full Render (User-Triggered Only):** Execute full `1080×1920 @ 30 fps` render **ONLY** when the user replies `RENDER FULL <draft|standard|hero>`.

## 4. Hard Guardrails
- Do NOT touch camera cuts, export pipeline (`engine/production/*`), `addStyxLighting`, or `post.js` structure unless explicitly requested.
- Approved golden sets must stay **`>= 35 dB` PSNR** unless the user explicitly approves a look change.
- Keep heavy review/render outputs (`*.mp4`, `*.png`, `*.jpg`, QA JSONs) out of Git (`review/` is gitignored).
- Never mark PASS without a measured value; append any new failure to `docs/FAILURES_AND_LESSONS.md`.
