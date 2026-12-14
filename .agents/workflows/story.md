---
description: Turn any pasted story into a validated 3D Stickman Animation scene plan (auto-loads FAILURES_AND_LESSONS, CHARACTER_ANIMATION_SKILLS, NEEDS_INFERENCE, and runs motion-lint)
---

# `/story` — Self-Loading Story-to-Scene Workflow

1. Read these 4 mandatory documents before doing anything else:
   - `docs/FAILURES_AND_LESSONS.md`
   - `docs/CHARACTER_ANIMATION_SKILLS.md`
   - `.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md`
   - `docs/STORY_TO_SCENE_PROMPT.md`
2. Extract the 4-layer Needs Manifest (Location, Weather/Time, Unique Cast vs `environment/cast/REGISTRY.md`, Props/Actions) and Gate 1 World Plan + Beat List from the user's pasted story.
3. Run `node tools/motion-lint.mjs --tag story_preflight` to verify `20/20 PASS` on the engine before starting Gate 2.
4. Stop at Gate 1 and wait for user approval (no full render).
