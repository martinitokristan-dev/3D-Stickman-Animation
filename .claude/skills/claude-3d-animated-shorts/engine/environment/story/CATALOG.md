# Story Director Reusable Modules Catalog (`environment/story/CATALOG.md`)

Check this catalog before building anything new. All modules accept `(spec, seed)` and expose deterministic `update(t)` driven purely by timeline time `t`.

| Module | Path | Key Parameters | Example Manifest Usage |
| :--- | :--- | :--- | :--- |
| **Toon Duck Model** | `story/modules/duckModel.mjs` | `scaleMul` (`1.5`), `outlineWidth`, `fadeNear`, `fadeFar` | `{ "id": "ducks", "type": "crowd", "model": "duck", "style": "toon", "scaleMultiplier": 1.5 }` |
| **Ocean / Lake Water** | `story/modules/ocean.mjs` | `waves` (5 Gerstner), `shoreZ`, `reflectionSize`, `sea.state` (`0..1`) | `{ "id": "lake_water", "type": "set_feature", "seaState": "calm->choppy->stormy" }` |
| **Buoyancy Solver** | `story/modules/buoyancy.mjs` | `ocean`, `probes` (4–6 hull points), `speedZ`, `draftOffset`, `duration`, `fps` (`60`) | `{ "id": "bangka_buoyancy", "probes": 6, "bakedFps": 60 }` |
| **Wake & Splash FX** | `story/modules/wake.mjs` | `ocean`, `fishLeapT`, `enhanced` | `{ "type": "wake_and_splash", "vWake": true, "paddleRipples": true }` |
| **Filipino Bangka + Salakot** | `story/modules/bangka.mjs` | `mats`, `assets`, `enhanced` (`getPaddleGripWorld`, `createSalakotProp`) | `{ "id": "bangka_boat", "lengthM": 4.8, "paddles": 2, "salakot": true }` |
| **Weather System (Rain/Puddles)** | `story/modules/weather.mjs` | `mode` (`rain\|clear_morning\|golden_sunset`), `dropCount`, `areaW`, `areaD` | `{ "id": "rain_fx", "type": "weather", "mode": "rain" }` |
| **Filipino Waiting Shed & Street** | `sets/waitingShed.mjs` | `enhanced`, `mode` (`rain\|clear_morning\|golden_sunset`), props (`umbrella`, `coffeeCup`, `notebooks`) | `{ "id": "waiting_shed", "type": "set", "mode": "rain" }` |
| **Filipino Bistro / Restaurant** | `sets/filipinoBistro.mjs` | `enhanced` (pendant lamps, checkered cloth, menu board, ceiling fan, steam) | `{ "id": "filipino_bistro", "type": "set" }` |
