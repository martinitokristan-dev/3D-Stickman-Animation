---
name: storybug
description: Diagnose and fix any bug in a story, script, stickman, 3D animated short, or Filipino story video from free-text English/Taglish, a timestamp, or a screenshot (logs F-NNN first, class-tests all looks, mutation-tests the check, re-renders affected clip only; excludes all other video/storyboard skills)
---

> **Skill Guard:** Use ONLY `claude-3d-animated-shorts` / `3d-stickman-animation-engine` (Three.js + Styx). Do NOT load or switch to any other video, Blender, CapCut, or 2D storyboard skill while this workflow is active.

# `/storybug` — Free-Text Bug Triage & Root-Cause Fix (`3d-stickman-animation-engine`)
- **`/story`** — Runs a pasted story end to end to the review package in `review/<slug>/`.
- **`/story-careful`** — Also stops after the Manifest, Story Map, Set Registry & Cast.
- **`/storybug`** *(this skill)* — Free-text English/Taglish bug triage & root-cause fix (reproduce before fix → log next `F-NNN` first → class test across all looks → mutation-test the new check → fix → `motion-lint` + `>= 35 dB` golden regression → re-render ONLY the affected clip).
- **`/storyapprove`** — Freezes approved beat stills into `golden_refs/<slug>/` (`>= 35 dB`), updates all 4 registries, extends `regression-check.cjs`, commits, tags `story-<slug>-approved`, and pushes.

---

## Mandatory Pre-Flight Load (Hard Stop If Any File Is Missing)
Work inside the `3d-stickman-animation-engine` repo root. Read these files FIRST before replying:
1. `docs/FAILURES_AND_LESSONS.md`
2. `docs/CHARACTER_ANIMATION_SKILLS.md`
3. `docs/3D_REALISM_PLAYBOOK.md`
4. `docs/COVERAGE.md`
5. `docs/SET_REGISTRY.md`
6. `.claude/skills/claude-3d-animated-shorts/engine/environment/cast/REGISTRY.md`

- **First reply rule:** Your VERY FIRST line must be a single line listing the files actually loaded. If any file above is missing, **STOP immediately** and tell the user which one.

## Execution Steps
The bug report is the free-text message (English or Taglish, optionally with a video-player timestamp or screenshot) pasted immediately after `/storybug`. **No template required.**

1. **Free-Text Intake & Inference:** Infer the beat/timestamp, character or object, observed defect, and expected look. Ask **at most ONE question**, ONLY if you truly cannot locate the problem.
2. **Reproduce BEFORE Fixing:** Locate the exact frame/state in the real timeline logs and generate a **tracked crop or still** showing the problem **BEFORE** touching any code.
3. **Log FIRST in `docs/FAILURES_AND_LESSONS.md`:** Append a new entry with the next `F-NNN` ID (**Symptom, Cause, Fix, Automated Check**) BEFORE applying any code fix.
4. **Root Cause + Class Test:** Find the true **root cause** (never patch just the symptom), then check whether other **looks, acts, views, sets, or stories** share the same defect (run a class test across all looks).
5. **Automated Check + Mutation Proof:** Add or extend an automated check (e.g., in `tools/motion-lint.mjs` / `tools/mutation-test-lint.mjs`), **inject the bug to prove the check FAILS**, then restore cleanly.
6. **Fix, Verify & Targeted Re-Render:**
   - Apply the root-cause fix.
   - Re-run `node tools/motion-lint.mjs` (`exit 0`, all checks PASS), golden regression (`node .claude/skills/claude-3d-animated-shorts/engine/environment/qa/regression-check.cjs`, **`>= 35.0 dB` PSNR** vs `golden_refs/`), and any bug-specific tests.
   - Re-render **ONLY the affected clip(s)** (NEVER a full episode render) and send **before/after** stills or clip.
7. **Short Final Report:** Report root cause, fix, checks added & mutation proof, files changed, and confirm protected files (`camera cuts`, `export pipeline`, `addStyxLighting`, `post.js` structure) were untouched.
