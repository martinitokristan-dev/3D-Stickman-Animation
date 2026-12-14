---
description: Careful mode for a pasted story, script, stickman, 3D animated short, or Filipino story video — ends with a review package in review/<slug>/ and ALWAYS stops after Manifest, Story Map, Set Registry & Cast (excludes all other video/storyboard skills)
---

> **Skill Guard:** Use ONLY `claude-3d-animated-shorts` / `3d-stickman-animation-engine` (Three.js + Styx). Do NOT load or switch to any other video, Blender, CapCut, or 2D storyboard skill while this workflow is active.

# Story Commands
- **`/story`** (`.agents/workflows/story.md`) — Runs **end to end** to the **review package in `review/<slug>/`** (stops ONLY for a missing doc/registry, a **NEW CATEGORY** test still, a **story contradiction**, or a gate still failing after 2 auto-fix rounds). Full render happens **ONLY** on `RENDER FULL <draft|standard|hero>`.
- **`/story careful`** *(this command)* — Same self-loading pipeline, automatic 2-round gate fixes, and review-package endpoint, **and ALSO stops after the 4-Layer Needs Manifest, Story Map, Set Registry & Cast** so you can approve them before building scenes.
- **`/storybug`** (`.agents/workflows/storybug.md`) — Free-text English/Taglish bug triage & root-cause fix (reproduce before fix → log next `F-NNN` first → class test across all looks → mutation-test check → fix → `motion-lint` + `>= 35 dB` golden regression → re-render ONLY affected clip).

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

- **First reply rule:** Your VERY FIRST line must be a single line listing the exact files actually loaded.
- **Missing-file guard:** If ANY of the 8 files above is missing or unreadable, **STOP immediately** and tell the user which file is missing. Do NOT continue without it.

## Execution Steps
The story is the text the user pastes immediately after `/story careful` (or `/story-careful`) in their chat message (in Antigravity, read the user's message text directly following the command; no `$ARGUMENTS` substitution is performed).

1. **Preflight Gate:** Run `node tools/motion-lint.mjs --tag story_preflight` (`21/21 PASS`, including `kitVersionMarker`). On failure, diagnose, fix, and re-run up to 2 rounds; stop with measured numbers if still failing.
2. **Manifest, Story Map & Registries:** Produce the 4-Layer Needs Manifest, **Story Map**, **`docs/SET_REGISTRY.md` uniqueness check**, **Unique Cast** (`environment/cast/REGISTRY.md`), **Contradiction Check**, and **Beat List**.
3. **STOP after Manifest, Story Map, Set Registry & Cast** and wait for user approval before building scenes.
4. **After approval:** Build sets, run Section 6 QA / golden regression (`>= 35 dB`) / flicker QA (auto-diagnose, fix & re-run up to 2 rounds on any failed gate; stop if still failing or for a `NEW CATEGORY` test still), deliver the review package in `review/<slug>/` (beat stills contact sheet, 3 s clips, metrics, confidence report, lessons added, assumptions), and append new lessons to `docs/FAILURES_AND_LESSONS.md` and new modules to `CATALOG.md` and `COVERAGE.md`.
5. **STOP at the Review Package:** Full render happens **ONLY** when the user replies `RENDER FULL <draft|standard|hero>`.
