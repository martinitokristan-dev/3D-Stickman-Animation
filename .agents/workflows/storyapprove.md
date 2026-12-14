---
description: Approve and freeze a reviewed story, script, stickman, 3D animated short, or Filipino story video — freezes beat stills into golden_refs/<slug>/ (>=35 dB), registers set/cast/modules/coverage, extends regression-check.cjs, commits, tags story-<slug>-approved & pushes (excludes all other video/storyboard skills)
---

> **Skill Guard:** Use ONLY `claude-3d-animated-shorts` / `3d-stickman-animation-engine` (Three.js + Styx). Do NOT load or switch to any other video, Blender, CapCut, or 2D storyboard skill while this workflow is active.

# Story Commands
- **`/story`** (`.agents/workflows/story.md`) — Runs a pasted story end to end to the review package in `review/<slug>/`.
- **`/story careful`** (`.agents/workflows/story-careful.md`) — Also stops after the Manifest, Story Map, Set Registry & Cast.
- **`/storybug`** (`.agents/workflows/storybug.md`) — Free-text English/Taglish bug triage & root-cause fix.
- **`/storyapprove <slug>`** *(this command)* — Freezes approved beat stills into `golden_refs/<slug>/` (`>= 35 dB`), updates all 4 registries (`SET_REGISTRY.md`, `cast/REGISTRY.md`, `CATALOG.md`, `COVERAGE.md`), extends `regression-check.cjs`, commits, tags `story-<slug>-approved`, and pushes.

---

## Mandatory Pre-Flight Load (Hard Stop If Any File Is Missing)
Read these files FIRST before replying:
1. `docs/FAILURES_AND_LESSONS.md`
2. `docs/3D_REALISM_PLAYBOOK.md`
3. `docs/COVERAGE.md`
4. `docs/SET_REGISTRY.md`
5. `.claude/skills/claude-3d-animated-shorts/engine/environment/cast/REGISTRY.md`
6. `.claude/skills/claude-3d-animated-shorts/engine/environment/story/CATALOG.md`
7. `golden_refs/manifest.json`

- **First reply rule:** Your VERY FIRST line must be a single line listing the exact files actually loaded.
- **Missing-file guard:** If ANY file above OR `review/<slug>/` is missing, **STOP immediately** and tell the user which one is missing.

## Execution Steps
The target `<slug>` (and any optional promotion instructions such as `promote Vehicles:Tricycle to Approximate`) is the text pasted immediately after `/storyapprove` in the user's chat message (in Antigravity, read the user's message text directly following `/storyapprove`; no `$ARGUMENTS` substitution is performed).

1. **Freeze Beat Stills into `golden_refs/<slug>/`:**
   - Save small, compressed beat stills (`540×960` or `1080×1920` JPEG/PNG — **NEVER video / `.mp4`**) from `review/<slug>/` into tracked `golden_refs/<slug>/`.
   - Write `golden_refs/<slug>/manifest.json` containing: `slug`, `approvedBy: "user"`, `approvedDate` (YYYY-MM-DD), `baselineCommit` (current `HEAD`), `minPsnrDb: 35.0`, and per-still metadata (`file`, `resolution`, `url`, `t`, `sha256`, `beat`).
2. **Update All 4 Registries & Coverage:**
   - **Set:** Register the story's setting & Story Map in `docs/SET_REGISTRY.md` so no future story reuses it.
   - **Cast:** Register every new character look in `.claude/skills/claude-3d-animated-shorts/engine/environment/cast/REGISTRY.md`.
   - **Modules:** Register any new reusable modules in `.claude/skills/claude-3d-animated-shorts/engine/environment/story/CATALOG.md`.
   - **Coverage:** Update `docs/COVERAGE.md`. **Promote a `NEW CATEGORY` to `Approximate` or `Done` ONLY if the user explicitly said so** in this `/storyapprove` command; otherwise leave its status unchanged and note it in the report.
3. **Extend & Run `regression-check.cjs` (`>= 35 dB` PSNR):**
   - Extend `.claude/skills/claude-3d-animated-shorts/engine/environment/qa/regression-check.cjs` so it automatically checks **every approved story's stills in `golden_refs/<slug>/`** (alongside the 3 baseline goldens) against the **`>= 35.0 dB` PSNR** rule unless the user explicitly approves a change.
   - Run `regression-check.cjs` and confirm **`EXIT=0`** (all baseline + approved story stills `>= 35.0 dB`).
4. **Commit, Tag & Push:**
   - Stage ONLY tracked files (`golden_refs/<slug>/`, `docs/SET_REGISTRY.md`, `cast/REGISTRY.md`, `CATALOG.md`, `docs/COVERAGE.md`, `regression-check.cjs`) — keep `review/` and all videos out of Git.
   - Commit cleanly on `main`, create annotated tag **`story-<slug>-approved`**, and push `main` and `story-<slug>-approved` to `backup` (no force push, no branch deletion).
   - Confirm protected files (`camera cuts`, `export pipeline`, `addStyxLighting`, `post.js` structure) were untouched.
