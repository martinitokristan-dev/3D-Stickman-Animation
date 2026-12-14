# STORY → SCENE Master Prompt (`3d-stickman-animation-engine`)

Whenever a user pastes a story (even 2 lines) or invokes `/story`, execute this exact self-loading pipeline:

## 1. Mandatory Pre-Flight Reading (Before Writing Any Code or Plan)
Read and apply ALL four documents in full:
1. `docs/FAILURES_AND_LESSONS.md` — known failures (`F-001` through `F-071+`) and Section 2 Pre-Flight Checklist.
2. `docs/CHARACTER_ANIMATION_SKILLS.md` — precise animation rules, thresholds, and Section 10 Motion Lint requirements.
3. `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md` — 4-layer story-to-scene needs extraction (Location, Weather/Time, Cast, Props/Actions).
4. `.claude/skills/claude-3d-animated-shorts/engine/environment/cast/REGISTRY.md` — existing cast looks (every new character must be unique in `>= 4/6` traits vs all registered looks; always keep off-white Styx faces).

## 2. Extract 4-Layer Needs Manifest & Beat List
From the pasted story, output:
- **Layer 1 — Locations & Sets:** Reuse approved sets (`waitingShed`, `filipinoBistro`, `livingRoom`, `groceryAisle`, `bedroom`, `plazaFountain`, `consultationRoom`, `lawaNgMainit`) or flag any **NEW CATEGORY** set. Never loop backgrounds or treadmill-walk characters.
- **Layer 2 — Time of Day, Weather & Mood:** Deterministic lighting/weather (`day`, `golden`, `evening`, `night`, `rain`), near-black `< 5%`, hotspots `< 2%`.
- **Layer 3 — Cast & Extras:** Unique looks (including extras with distinct seeded phases, never cloned/mirrored).
- **Layer 4 — Props, Hand-Offs & Story Beats:** 1:1 Story-to-Visual coverage ("Sinasabi = Ipinapakita"), `propAnchor` IK grips (`<= 0.5 cm` attach error), grounded seating (`pelvis-to-seat <= 1 cm`), strict narrator closed-mouth rule.

## 3. Mandatory 4-Gate Workflow (Stop and Wait for Approval at Each Gate)
- **Gate 1 — World Plan + Beat/Action List:** Top-down spatial map, cast looks, weather/time script, beat-by-beat visual coverage audit. **Wait for approval.**
- **Gate 2 — Location Stills:** Render and inspect one still per location + Section 6 QA gates. **Wait for approval.**
- **Gate 3 — Motion & Lip-Sync Sample + Motion Lint:** Run `node tools/motion-lint.mjs` (must exit `0`, `20/20 PASS`) + low-res preview sample with real audio & lip-sync. **Wait for approval.**
- **Gate 4 — Full Render:** Only after Gates 1–3 are approved.

## 4. Hard Guardrails
- Do NOT touch camera cuts, export pipeline (`engine/production/*`), `addStyxLighting`, or `post.js` structure unless explicitly requested.
- Keep heavy review/render outputs (`*.mp4`, `*.png`, `*.jpg`, QA JSONs) out of Git (`review/` is gitignored).
- Never mark PASS without a measured value; append any new failure to `docs/FAILURES_AND_LESSONS.md`.
