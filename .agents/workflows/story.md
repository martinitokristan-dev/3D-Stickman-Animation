---
description: Run a pasted story end to end through the self-loading 3D Stickman pipeline (stops ONLY for a NEW CATEGORY test still, a story contradiction, or a failed gate)
---

# Story Commands
- **`/story`** *(this command)* — Runs **end to end** from pasted story to final render. Stops **ONLY** for: (1) a **NEW CATEGORY** set test still, (2) a **contradiction in the story**, or (3) a **failed gate** (`motion-lint`, Environment QA, golden regression `< 35 dB`, or flicker QA).
- **`/story careful`** (`.agents/workflows/story-careful.md`) — Same self-loading pipeline and automatic gates, **and ALSO stops after the 4-Layer Needs Manifest and Cast** so you can approve the cast and world plan before scene build/rendering.

---

1. Read these 4 mandatory documents before doing anything else:
   - `docs/FAILURES_AND_LESSONS.md`
   - `docs/CHARACTER_ANIMATION_SKILLS.md`
   - `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md`
   - `docs/STORY_TO_SCENE_PROMPT.md`
2. If the user invoked `/story careful`, follow `.agents/workflows/story-careful.md` and stop after the Manifest and Cast.
3. Run `node tools/motion-lint.mjs --tag story_preflight` (`21/21 PASS`, including `kitVersionMarker`). **Stop if FAIL.**
4. Extract the 4-Layer Needs Manifest, Cast (vs `environment/cast/REGISTRY.md`), Beat List, and Contradiction Check. **Stop if any contradiction exists.**
5. Build/configure sets and run Section 6 QA stills. **Stop ONLY for a NEW CATEGORY test still or a failed gate.**
6. Render preview + lip-sync + flicker QA (**stop if any gate fails**), then render and deliver the final `1080×1920 @ 30 fps` MP4.
