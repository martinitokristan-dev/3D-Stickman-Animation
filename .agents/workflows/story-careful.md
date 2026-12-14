---
description: Careful story-to-scene mode — auto-loads all 4 docs, runs motion-lint, and ALWAYS stops after the Needs Manifest and Cast (plus any NEW CATEGORY still, contradiction, or failed gate)
---

# Story Commands
- **`/story`** (`.agents/workflows/story.md`) — Runs **end to end** from pasted story to final render. Stops **ONLY** for: (1) a **NEW CATEGORY** set test still, (2) a **contradiction in the story**, or (3) a **failed gate**.
- **`/story careful`** *(this command)* — Same self-loading pipeline and automatic gates, **and ALSO stops after the 4-Layer Needs Manifest and Cast** so you can approve the manifest, cast looks, and world plan before building scenes or rendering.

---

1. Read these 5 mandatory documents (+ registries) before doing anything else:
   - `docs/FAILURES_AND_LESSONS.md`
   - `docs/CHARACTER_ANIMATION_SKILLS.md`
   - `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md`
   - `docs/STORY_TO_SCENE_PROMPT.md`
   - `docs/3D_REALISM_PLAYBOOK.md` (with `docs/COVERAGE.md`, `docs/SET_REGISTRY.md`, and `environment/cast/REGISTRY.md`)
2. Run `node tools/motion-lint.mjs --tag story_preflight` (`21/21 PASS`, including `kitVersionMarker`). **Stop if FAIL.**
3. Extract the 4-Layer Needs Manifest, **Story Map**, **`docs/SET_REGISTRY.md` uniqueness check & entry**, Unique Cast (`environment/cast/REGISTRY.md`), Contradiction Check, and Beat List.
4. **STOP after the Manifest, Story Map, Set Registry & Cast** and wait for user approval before building scenes or rendering.
5. After approval, continue end to end, stopping only for a **NEW CATEGORY** test still, a **story contradiction**, or a **failed gate**.
