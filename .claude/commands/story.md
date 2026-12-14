---
description: Turn any pasted story into a validated 3D Stickman Animation scene plan (auto-loads FAILURES_AND_LESSONS, CHARACTER_ANIMATION_SKILLS, NEEDS_INFERENCE, and runs motion-lint)
---

Read and follow these 4 mandatory files FIRST before replying:
1. `docs/FAILURES_AND_LESSONS.md`
2. `docs/CHARACTER_ANIMATION_SKILLS.md`
3. `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md`
4. `docs/STORY_TO_SCENE_PROMPT.md`

Then apply `docs/STORY_TO_SCENE_PROMPT.md` to the user's pasted story:
1. Produce the **4-Layer Needs Manifest** (Locations, Weather/Time, Unique Cast vs `environment/cast/REGISTRY.md`, Props/Actions) and **Gate 1 World Plan + Beat List**.
2. Run `node tools/motion-lint.mjs --tag story_preflight` to verify the engine passes `20/20` motion/determinism/foot-lock/invariance checks before any scene work.
3. **Stop at Gate 1** (do NOT run a full render) and wait for approval.

Story input:
$ARGUMENTS
