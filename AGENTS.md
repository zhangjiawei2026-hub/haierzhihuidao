# AGENTS.md

## Project Identity

This repository is for the new game concept **《海尔兄弟：智慧生态岛》**.

It is an independent Phaser 2D action-puzzle training game for Haier internal culture learning. Do not merge this project with the older card-game prototype in `/Users/zhangjiawei/Documents/New project 2`.

## Required Reading Order

Before planning or implementing any change, read these files in order:

1. `README.md`
2. `docs/game-design.md`
3. `docs/level-1-storyboard.md`
4. `docs/asset-production-list.md`
5. `docs/phaser-dev-spec.md`

Use these documents as the source of truth for gameplay, character identity, asset needs, and technical architecture.

## Locked Creative Direction

- The game uses the Haier Brothers sci-fi IP direction from `assets/reference/haier-brothers-scifi-turnaround.png`.
- Haier older brother: blond hair, blue-white sci-fi explorer suit, blue ear device, blue backpack, H detail.
- Haier younger brother: black hair, yellow-white sci-fi explorer suit, yellow ear device, yellow backpack, H detail.
- The first playable chapter is **智慧家庭岛**.
- The target experience is a 3-5 minute internal training level.
- The gameplay must teach culture through action, not through long text.

## Gameplay Boundaries

Build only around these verbs and systems:

- side-scrolling movement
- jumping
- scanning user needs
- repairing smart-home devices
- collecting culture badges
- activating ecosystem partner nodes
- restoring smart-home linkage
- result-page training recap

Do not introduce unrelated genre systems unless the design documents are updated first.

## Technical Direction

Future implementation should use:

- Phaser 3
- TypeScript
- Vite
- DOM HUD overlays

Phaser owns the playfield, sprites, camera, particles, collisions, and scene orchestration. DOM owns text-heavy HUD, menus, prompts, pause surfaces, and result panels.

Keep gameplay state outside Phaser scenes. Scenes should adapt simulation state into visuals and emit input actions back through a bridge.

## Architecture Rules

- Keep simulation state serializable.
- Keep asset paths centralized in a manifest.
- Use stable asset keys in gameplay code.
- Keep input mappings explicit.
- Use Arcade Physics for the first playable prototype.
- Keep HUD from covering the center and lower-middle playfield.
- Treat `docs/phaser-dev-spec.md` as the implementation contract.

## Asset Rules

- Use `assets/reference/haier-brothers-scifi-turnaround.png` as the character identity reference.
- Use `assets/generated/haier-brothers-sprite-source-transparent.png` only as a source sheet until frames are cut and normalized.
- Use `assets/generated/haier-culture-icons-transparent.png` only as a source sheet until badges are cut into individual PNG files.
- Do not ship reference PDFs or large concept-only images in the runtime bundle unless explicitly needed.
- Preserve bottom-center anchors for character frames.

## Culture Mapping

Every major mechanic should map to a Haier culture point:

- User-centered value: scan the user demand before solving.
- RenDanHeYi: match the right brother and ability to the task.
- Fast response: repair under the response timer.
- Chain-group collaboration: activate partner nodes.
- Original technology: reveal and apply scan-based solutions.
- Honest ecosystem and win-win evolution: final satisfaction and restored smart-home linkage.

## Acceptance Guardrails

A change is off-track if:

- the brothers no longer match the reference image,
- the first level cannot be understood in 3-5 minutes,
- the player cannot connect badges to concrete actions,
- the HUD blocks the playfield,
- scoring rules live only inside Phaser scene callbacks,
- the implementation ignores the documented Level 1 objective flow.

## When Unsure

Prefer the smallest change that keeps the first playable prototype aligned with:

- `docs/game-design.md` for intent,
- `docs/level-1-storyboard.md` for level flow,
- `docs/asset-production-list.md` for production needs,
- `docs/phaser-dev-spec.md` for architecture.
