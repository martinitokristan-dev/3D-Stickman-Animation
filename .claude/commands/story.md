---
description: Run a pasted story end to end through the self-loading 3D Stickman pipeline (stops ONLY for a NEW CATEGORY test still, a story contradiction, or a failed gate)
---

# Story Commands
- **`/story`** *(this command)* — Runs **end to end** from pasted story to final render. Stops **ONLY** for: (1) a **NEW CATEGORY** set test still, (2) a **contradiction in the story**, or (3) a **failed gate** (`motion-lint`, Environment QA, golden regression `< 35 dB`, or flicker QA).
- **`/story careful`** (`.claude/commands/story-careful.md`) — Same self-loading pipeline and automatic gates, **and ALSO stops after the 4-Layer Needs Manifest and Cast** so you can approve the cast and world plan before scene build/rendering.

---

Read and follow these 5 mandatory files (+ registries) FIRST before replying:
1. `docs/FAILURES_AND_LESSONS.md`
2. `docs/CHARACTER_ANIMATION_SKILLS.md`
3. `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md`
4. `docs/STORY_TO_SCENE_PROMPT.md`
5. `docs/3D_REALISM_PLAYBOOK.md` (with `docs/COVERAGE.md`, `docs/SET_REGISTRY.md`, and `environment/cast/REGISTRY.md`)

Then execute `docs/STORY_TO_SCENE_PROMPT.md` in **`/story` (End-to-End)** mode on the user's pasted story (unless `$ARGUMENTS` starts with `careful`, in which case follow `/story careful` and also stop after the Manifest, Story Map, Set Registry & Cast):
1. Run `node tools/motion-lint.mjs --tag story_preflight` (`21/21 PASS`, including `kitVersionMarker`). **Stop immediately if FAIL.**
2. Produce the **4-Layer Needs Manifest**, **Story Map**, **`docs/SET_REGISTRY.md` entry** (unique setting, reuse modules only), **Cast** (`environment/cast/REGISTRY.md`), and **Beat List**, and run the **Contradiction Check**. **Stop if any contradiction exists.**
3. Build/configure sets and run Section 6 QA stills. **Stop ONLY if a NEW CATEGORY set test still needs approval or any QA gate fails.**
4. Run preview + lip-sync + flicker QA. **Stop if any gate fails.**
5. Render the final `1080×1920 @ 30 fps` MP4 and deliver with measured QA results.

Story input:
$ARGUMENTS
