---
description: Careful mode for a story, script, stickman, 3D animated short, or Filipino story video — auto-loads all 5 docs, runs motion-lint, and ALWAYS stops after Manifest, Story Map, Set Registry & Cast (excludes all other video/storyboard skills)
---

> **Skill Guard:** Use ONLY `claude-3d-animated-shorts` / `3d-stickman-animation-engine` (Three.js + Styx). Do NOT load or switch to any other video, Blender, CapCut, or 2D storyboard skill while this workflow is active.

# Story Commands
- **`/story`** (`.claude/commands/story.md`) — Runs **end to end** from pasted story to final render. Stops **ONLY** for: (1) a **NEW CATEGORY** set test still, (2) a **contradiction in the story**, or (3) a **failed gate**.
- **`/story careful`** *(this command)* — Same self-loading pipeline and automatic gates, **and ALSO stops after the 4-Layer Needs Manifest and Cast** so you can approve the manifest, cast looks, and world plan before building scenes or rendering.

---

Read and follow these 5 mandatory files (+ registries) FIRST before replying:
1. `docs/FAILURES_AND_LESSONS.md`
2. `docs/CHARACTER_ANIMATION_SKILLS.md`
3. `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md`
4. `docs/STORY_TO_SCENE_PROMPT.md`
5. `docs/3D_REALISM_PLAYBOOK.md` (with `docs/COVERAGE.md`, `docs/SET_REGISTRY.md`, and `environment/cast/REGISTRY.md`)

Then execute `docs/STORY_TO_SCENE_PROMPT.md` in **`/story careful`** mode on the user's pasted story:
1. Run `node tools/motion-lint.mjs --tag story_preflight` (`21/21 PASS`, including `kitVersionMarker`). **Stop immediately if FAIL.**
2. Produce the **4-Layer Needs Manifest**, **Story Map**, **`docs/SET_REGISTRY.md` uniqueness check & entry**, **Unique Cast** (`environment/cast/REGISTRY.md`), **Contradiction Check**, and **Beat List**.
3. **STOP after the Manifest, Story Map, Set Registry & Cast** (do NOT build scenes or render yet) and wait for user approval.
4. After approval, continue through stills, preview, and final render, stopping only for a **NEW CATEGORY** test still, a **story contradiction**, or a **failed gate**.

Story input:
$ARGUMENTS
