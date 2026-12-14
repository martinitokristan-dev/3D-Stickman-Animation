---
name: 3d-stickman-animation-engine
description: Create, revise, preview, and render local 3D animated shorts with the Styx character and effects pipeline, including narration, captions, character animation, camera, and sound. Trigger keywords: story, script, stickman, 3D animated short, Filipino story video, /story. EXCLUSIVE GUARD: while this workflow is active, do NOT pick or mix any other video, Blender, CapCut, or 2D storyboard skill (no ai-antigravity-video-skill, ricks-clips-animation, capcut-2d-storyboard-studio, cinematic-2d-storytelling-animator, toon2d-explainer-shorts, or humble-duck-cartoon-shorts).
---

# 3D Stickman Animation Engine

Work from the repository root. For EVERY new or revised story, ALWAYS load these 5 mandatory docs first (or invoke `/story` / `/story careful` via `.claude/commands/` or `.agents/workflows/`):
1. [FAILURES_AND_LESSONS.md](../../../docs/FAILURES_AND_LESSONS.md)
2. [CHARACTER_ANIMATION_SKILLS.md](../../../docs/CHARACTER_ANIMATION_SKILLS.md)
3. [NEEDS_INFERENCE.md](../../../.claude/skills/claude-3d-animated-shorts/engine/environment/story/NEEDS_INFERENCE.md)
4. [STORY_TO_SCENE_PROMPT.md](../../../docs/STORY_TO_SCENE_PROMPT.md)
5. [3D_REALISM_PLAYBOOK.md](../../../docs/3D_REALISM_PLAYBOOK.md) (with [COVERAGE.md](../../../docs/COVERAGE.md) & [SET_REGISTRY.md](../../../docs/SET_REGISTRY.md))

Each story MUST also produce a **Story Map** and register its new setting in `docs/SET_REGISTRY.md` (no two stories reuse a whole setting; reuse modules only). Run `node tools/motion-lint.mjs` (`21/21 PASS`) and keep `golden_refs/` `>= 35 dB` PSNR before any merge or story report.

- For installation and the first render in Antigravity, follow the [Windows setup guide](../../../ANTIGRAVITY.md).
- For an existing episode, locate its scene entry page, production plan, and narration or mix before editing. Preserve the user's source recording and prior exports.
- For a new short, create an external workspace with `engine/production/new-episode.cjs` and use its Styx scene and plan. Keep episode code, narration, caches and renders outside the Git checkout. Keep acting, camera, effects, captions, and sound on the same frame timeline. Render a preview and verify the final MP4 before handing it over.
- **Big Non-Looping 3D Worlds (Required):** Never loop walking backgrounds or treadmill-march characters in place. Always build expansive, continuous, traversable 3D maps (varied 3D houses, streets, intersections, parks, and landmarks) where characters genuinely walk from Point A to Point B with synced stride speed and side/3-4 parallax tracking.
- **Strict Lip-Sync Rule (Required):** Keep all character mouths strictly closed during third-person narration (`talk: false`, closed-mouth expressions only), and drive dialogue lip-sync strictly from aligned audio timestamps + RMS gating on the active speaker only. NEVER bind camera positions or cuts to per-frame RMS/talk booleans (use stable explicit time windows ≥ 1.8s so cameras never strobe/blink). Always run a post-render visual & flicker QA check across all dialogue scenes and fix any defect immediately before handoff.
- **Strict 1:1 Story-to-Visual Precision (Required):** Every action, place, and prop mentioned by the narrator MUST be literally built and shown in 3D on screen ("Sinasabi = Ipinapakita") — never leave characters generically sitting/talking while the narrator describes a different location or activity (e.g., cinema, cooking at a stove, hurrying home down a street, jeepney passing, watching TV with a remote, POV reveals where an imagined character is visible then vanishes, or eavesdropping with both characters visible in frame). Audit every single transcript line against the scene timeline and visually inspect an 8-beat contact sheet BEFORE rendering. Never block characters behind foreground furniture or props (TVs, passing vehicles, tall dining bowls, chair backs); always zoom out or frame cleanly so all characters stay 100% unobstructed.
- **Episode Scene Realism & Seated-Pose Guardrails (`F-072`–`F-075`, Required):**
  - Put ALL 3D set and prop meshes on `NOINK_LAYER = 3` (`camera.layers.enable(3)`) so ONLY Styx characters have toon outlines (`F-001`/`F-073`), use `THREE.SRGBColorSpace` + `THREE.NoToneMapping` (single tone mapping in `post.js`), and call `updateStyxCharacters(scene, camera, seconds, 'day', 0)` **exactly once** per frame right before prop anchoring & `post.render`.
  - For EVERY seated character (dining chairs, benches, sofas, beds, cinema seats), always pass `sit: true, seatY: <exact seat-top Y>, seatDepth: <seat front clearance>` at the exact seat center — never fake sitting by lifting `p.y`! When tilting/leaning on a `+X`-facing seat, use `rotation.x` (never `rotation.z`).
  - Populate streets, parks, and public interiors with seeded, non-cloned background extras in real 3D traversal.
