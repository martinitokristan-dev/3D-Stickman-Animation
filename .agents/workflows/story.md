---
description: Run a pasted story, script, stickman, 3D animated short, or Filipino story video end to end to a review package in review/<slug>/ (stops ONLY for a NEW CATEGORY test still, story contradiction, or gate still failing after 2 auto-fix rounds; excludes all other video/storyboard skills)
---

> **Skill Guard:** Use ONLY `claude-3d-animated-shorts` / `3d-stickman-animation-engine` (Three.js + Styx). Do NOT load or switch to any other video, Blender, CapCut, or 2D storyboard skill while this workflow is active.

# Story Commands
- **`/story`** *(this command)* — Runs **end to end** from the pasted story to the **review package in `review/<slug>/`** (beat stills contact sheet, 3 s clips, metrics, confidence report, lessons added, assumptions). Stops **ONLY** for: (1) a missing mandatory doc/registry, (2) a **NEW CATEGORY** set test still, (3) a **contradiction in the story**, or (4) a **failed gate that still fails after 2 automatic diagnose-fix-rerun rounds**. Full render happens **ONLY** when the user replies `RENDER FULL <draft|standard|hero>`.
- **`/story careful`** (`.agents/workflows/story-careful.md`) — Same self-loading pipeline, automatic 2-round gate fixes, and review-package endpoint, **and ALSO stops after the 4-Layer Needs Manifest, Story Map, Set Registry & Cast** for approval before building scenes.
- **`/storybug`** (`.agents/workflows/storybug.md`) — Free-text English/Taglish bug triage & root-cause fix (reproduce before fix → log next `F-NNN` first → class test across all looks → mutation-test check → fix → `motion-lint` + `>= 35 dB` golden regression → re-render ONLY affected clip).
- **`/storyapprove <slug>`** (`.agents/workflows/storyapprove.md`) — Freezes reviewed beat stills into `golden_refs/<slug>/` (`>= 35 dB`), updates `SET_REGISTRY.md`, `cast/REGISTRY.md`, `CATALOG.md`, and `COVERAGE.md`, extends `regression-check.cjs`, commits, tags `story-<slug>-approved`, and pushes.

---

## Mandatory Pre-Flight Load (Hard Stop If Any File Is Missing)
Read ALL 5 mandatory files and 3 registries FIRST before replying:
1. `docs/FAILURES_AND_LESSONS.md`
2. `docs/CHARACTER_ANIMATION_SKILLS.md`
3. `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md`
4. `docs/STORY_TO_SCENE_PROMPT.md`
5. `docs/3D_REALISM_PLAYBOOK.md`
6. `docs/COVERAGE.md`
7. `docs/SET_REGISTRY.md`
8. `.claude/skills/claude-3d-animated-shorts/engine/environment/cast/REGISTRY.md`

- **First reply rule:** Your VERY FIRST line must be a single line listing the exact files actually loaded (e.g., `Loaded: FAILURES_AND_LESSONS.md, CHARACTER_ANIMATION_SKILLS.md, NEEDS_INFERENCE.md, STORY_TO_SCENE_PROMPT.md, 3D_REALISM_PLAYBOOK.md, COVERAGE.md, SET_REGISTRY.md, cast/REGISTRY.md`).
- **Missing-file guard:** If ANY of the 8 files above is missing or unreadable, **STOP immediately** and tell the user which file is missing. Do NOT continue without it.

## Execution Steps
The story is the text the user pastes immediately after `/story` in their chat message (in Antigravity, read the user's message text directly following `/story`; no `$ARGUMENTS` substitution is performed). If the user typed `/story careful ...`, follow `.agents/workflows/story-careful.md` and also stop after the Manifest, Story Map, Set Registry & Cast.

1. **Preflight Gate:** Run `node tools/motion-lint.mjs --tag story_preflight` (`21/21 PASS`, including `kitVersionMarker`).
2. **Manifest, Story Map & Registries:** Produce the 4-Layer Needs Manifest, **Story Map**, **`docs/SET_REGISTRY.md` uniqueness check** (new non-repeating setting; reuse modules only), **Unique Cast** (`environment/cast/REGISTRY.md`), **Beat List**, and **Contradiction Check**. **Stop if any contradiction exists.**
3. **Sets & QA Stills:** Build/configure sets from reusable modules and run Section 6 Environment QA + golden regression (`>= 35 dB` PSNR against `golden_refs/`). **Stop if a `NEW CATEGORY` test still needs approval.**
4. **Auto-Fix Loop on Any Failed Gate (Max 2 Rounds):** If `motion-lint`, Environment QA, golden regression (`< 35 dB`), or flicker QA fails, **diagnose, fix, and re-run automatically up to 2 rounds**. Stop ONLY if it still fails after 2 rounds, reporting the exact measured numbers.
5. **Review Package (Endpoint):** Deliver the complete review package in `review/<slug>/`:
   - beat stills contact sheet
   - 3 s preview clips
   - measured metrics (`motion-lint`, Environment QA, golden regression, flicker QA)
   - confidence report (flagging any Approximate items)
   - lessons added & assumptions
6. **Post-Story Sync (Every Story):** Append new lessons to `docs/FAILURES_AND_LESSONS.md`, new reusable modules to `.claude/skills/claude-3d-animated-shorts/engine/environment/story/CATALOG.md`, category updates to `docs/COVERAGE.md`, the new setting to `docs/SET_REGISTRY.md`, and new characters to `environment/cast/REGISTRY.md`.
7. **STOP at the Review Package:** Do NOT start a full render until the user explicitly replies `RENDER FULL <draft|standard|hero>`.
