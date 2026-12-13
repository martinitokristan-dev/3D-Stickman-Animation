# CHARACTER ANIMATION SKILLS (`docs/CHARACTER_ANIMATION_SKILLS.md`)

Standing animation rules for all Styx 2D-card characters (`styx/local/kit.mjs`, `styx/characters.mjs`, `styx/styx-motion.mjs`). Every change to these files MUST pass `tools/motion-lint` before any render or report.

---

## 1. Silhouette-Derived Resting Arm Clearance (No Magic Outfit Angles)
- Never hardcode per-outfit magic angles (e.g. `14°` for polo, `17°` for dress).
- Derive resting shoulder abduction directly from the character's actual torso/skirt silhouette (`sackFor(who, view)`) evaluated at wrist height:
  - Wrist center X MUST sit **`>= 1.2 × HAND_RADIUS`** outside the torso/skirt outer edge at wrist height.
  - Applies automatically to **every look** (standard, wide, slim, `dress`, `suit`, `vest`, `kid`, custom registered cast) and to **seated poses** (hands resting cleanly outside torso/lap/bench edge, always visible).

## 2. Automatic Velocity-Driven View Switching (6–8 Frame Turn Blend)
- View selection (`front` / `side` / `back`) is derived automatically from character velocity inside `characters.mjs` + `Character()` — callers NEVER manually hardcode `view: 'side'` for walking characters.
- When lateral screen-space speed exceeds **`0.5 m/s`**, `Character` switches automatically to `side` view with a smooth **6–8 frame turn blend** (`p.turn` eased across the transition, zero single-frame pop).

## 3. Level Front-View Walking Head
- In `front` view `walk(c)`, remove horizontal head roll (`p.hd = 0`) and torso rock (`p.tilt = 0`). The head stays level with subtle vertical walking bob (`p.y`) only — eliminating 2D-card head shaking.

## 4. Smooth Eased Eye Look & Expression Hold
- `idle(c)` eye look (`p.look`) MUST ease smoothly over **`6 frames`** (`sm(elapsed / 6)`) between gaze targets — never an instant 1-frame jump.
- Expression changes hold at least `6 frames` (`>= 0.20 s`); blinks hold `3–4 frames`.

## 5. Anatomical Limits & Prop Anchors
- Elbow flexion strictly clamped to **`0° – 150°`** globally after pose computation (`enforceArmLimits`).
- Held props attach via `propAnchor` 2-bone IK with zero floating gap; shoulder roots sit at `80–95%` torso half-width and `8–20%` below neck base (`shoulderFor`).

---

## Section 10 — Automated Motion Linter (`tools/motion-lint.mjs`)
- **Mandatory Gate:** Run `node tools/motion-lint.mjs` before any story report and after any edit to `kit.mjs`, `characters.mjs`, or `styx-motion.mjs`.
- **Coverage:** Every look (all built-in + registered cast) × every core act (`idle`, `walk`, `talk`, `point`, `wave`, `present`, `cross`, `think`) × every view (`front`, `side`, `back`) over **60 consecutive frames** (`30 fps`).
- **Metrics Checked:**
  1. `wristClearance`: wrist center `>= 1.2` hand-radii outside `sackFor(who, view)` silhouette at wrist height during `idle` (`front` view).
  2. `frontWalkHeadStable`: max `|p.hd|` and `|p.tilt|` `<= 0.005 rad` during `front`-view `walk`.
  3. `eyeLookSmooth`: max frame-to-frame `|Δp.look|` `<= 0.16` across 60 frames of `idle`.
  4. `elbowLimits`: `0° <= elbow <= 150°` across all looks × acts × views × 60 frames.
  5. `autoSideViewFromVel`: lateral velocity `> 0.5 m/s` automatically selects `side` view with smooth turn blend.
- **Output:** PASS/FAIL table to stdout, contact sheet PNG of any failing poses (`review/motion_lint_failures.png`), and **non-zero exit code (`1`)** on any failure.
