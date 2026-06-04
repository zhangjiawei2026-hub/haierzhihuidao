# Phaser Development Spec

## 1. Stack

未来可玩原型采用：

- Phaser 3
- TypeScript
- Vite
- DOM HUD overlay

Phaser 负责游戏世界、角色动画、碰撞、摄像机、粒子和关卡对象。DOM 负责目标文本、满意度、计时器、徽章列表、暂停菜单和结果页。

## 2. Directory Shape

```text
src/
  game/
    simulation/
      state.ts
      systems/
        objectiveSystem.ts
        scoringSystem.ts
        interactionSystem.ts
    content/
      levels/
        level1.ts
      badges.ts
      characters.ts
    input/
      actions.ts
      bindings.ts
    assets/
      manifest.ts
  phaser/
    scenes/
      BootScene.ts
      PreloadScene.ts
      MenuScene.ts
      Level1Scene.ts
      ResultScene.ts
    view/
      characterView.ts
      interactionView.ts
      fxView.ts
      cameraRig.ts
    adapters/
      sceneBridge.ts
  ui/
    hud/
      hudController.ts
      hudState.ts
    overlays/
      resultPanel.ts
main.ts
```

## 3. Scene Responsibilities

### BootScene

- Initialize Phaser config-level services.
- Read viewport size and pixel ratio.
- Move immediately to `PreloadScene`.

### PreloadScene

- Load assets through stable manifest keys, not scattered file paths.
- Show minimal loading progress.
- After loading, start `MenuScene`.

### MenuScene

- Display key visual and title.
- Provide start action.
- Mention training goal in one short line: “解决用户需求，完成智慧生活交付。”
- Start `Level1Scene`.

### Level1Scene

- Build the side-scrolling smart home island.
- Own Phaser sprites, camera, collision bodies, emitters and tweens.
- Read gameplay state from simulation systems through `sceneBridge`.
- Emit input actions to systems, never store game rules only in sprite flags.

### ResultScene

- Display final score data and culture recap.
- Allow replay Level 1 or return to Menu.
- Result panel can be DOM-rendered while Phaser shows restored smart home background.

## 4. Simulation State

```ts
type CharacterId = "brotherBlue" | "brotherYellow";
type ObjectiveId =
  | "receiveNeed"
  | "scanNeed"
  | "collectUserValue"
  | "repairEnergyHub"
  | "collectFastResponse"
  | "activatePartner"
  | "collectCollaboration"
  | "restoreSmartHome"
  | "result";

type BadgeId = "userValue" | "fastResponse" | "chainCollaboration";

interface LevelState {
  activeCharacter: CharacterId;
  objective: ObjectiveId;
  satisfaction: number;
  responseTimeMs: number;
  responseTimerActive: boolean;
  energyHubRepair: number;
  scannedClues: string[];
  collectedBadges: BadgeId[];
  partnerNodeActive: boolean;
  smartHomeRestored: boolean;
  mistakes: string[];
}
```

## 5. Input Action Map

| Action | Keyboard | Mobile HUD | Behavior |
| --- | --- | --- | --- |
| moveLeft | A / ArrowLeft | virtual left | Move active character left |
| moveRight | D / ArrowRight | virtual right | Move active character right |
| jump | W / ArrowUp | jump button | Platform jump |
| interact | E / Enter | context button | Repair, confirm, activate node |
| scan | Space | scan button | Brother Blue scan ability |
| switchCharacter | Tab / Q | character toggle | Toggle active brother |
| pause | Esc | pause button | Pause and show overlay |

Rules:

- If active character is brotherBlue, `scan` is enabled and `repair` is disabled.
- If active character is brotherYellow, `repair` interactions are enabled and `scan` shows disabled feedback.
- Mobile controls must fit bottom corners and not cover the center or lower-middle playfield.

## 6. Level Objects

| Object | Collider | Interaction | State Impact |
| --- | --- | --- | --- |
| Player duo | Dynamic body | Movement, jump, switch | Updates active character |
| User demand node | Sensor | Scan | Adds clues, unlocks user value badge |
| User value badge | Sensor | Touch collect | `collectedBadges += userValue`, satisfaction +10 |
| Energy hub | Static body + sensor | Repair hold | Increases `energyHubRepair` |
| Fast response badge | Sensor | Touch collect | Awarded if repair completed in time |
| Partner node | Sensor | Interact | Activates service robot if conditions met |
| Collaboration badge | Sensor | Touch collect | satisfaction +15 |
| End node | Sensor | Confirm | Requires restored smart home |

## 7. Objective Flow

```text
receiveNeed
  -> scanNeed when brotherBlue scans user demand node
  -> collectUserValue when scan identifies all clues
  -> repairEnergyHub when user value badge collected
  -> collectFastResponse when energyHubRepair reaches 100
  -> activatePartner when fast response result resolved
  -> collectCollaboration when partner node activated
  -> restoreSmartHome when collaboration badge collected
  -> result when player confirms at end node
```

No objective should depend on any legacy prototype state. Level 1 uses only exploration, scanning, repair, badge collection and partner collaboration.

## 8. Collision And Movement

- Use Arcade Physics for first prototype.
- Camera follows active character with horizontal smoothing.
- Both brothers can be represented by one controllable collision body in v1, with the inactive brother following as a visual companion.
- Player body recommendation: `60x120`, bottom-center aligned.
- Ground and platform tiles use static bodies.
- Sensors use non-blocking overlap zones.
- Repair and scan require overlap with correct sensor plus correct action.

## 9. HUD Data Contract

Phaser/simulation emits:

```ts
interface HudState {
  activeCharacter: CharacterId;
  objectiveLabel: string;
  satisfaction: number;
  responseTimeMs: number;
  responseTimerZone: "blue" | "yellow" | "red" | "stopped";
  badges: BadgeId[];
  scanEnabled: boolean;
  repairEnabled: boolean;
}
```

DOM HUD renders:

- Current objective chip.
- Satisfaction meter.
- Response timer.
- Badge list.
- Active character portrait.
- Ability buttons.

DOM HUD sends only input actions back to the input system. It must not mutate Phaser sprites directly.

## 10. Scoring

```ts
const baseScore = 50;
const badgeScore = {
  userValue: 10,
  fastResponse: 15,
  chainCollaboration: 15,
};
const restoredScore = 10;
```

Response penalty:

- 0-30s: no penalty, blue zone.
- 30-45s: -5, yellow zone.
- 45-60s: -10, red zone.
- 60s+: -15, red zone, show retry suggestion.

Final satisfaction is clamped from 0 to 100.

## 11. Result Data

```ts
interface ResultData {
  satisfaction: number;
  responseTimeMs: number;
  deviceRecovery: 100 | 0;
  collectedBadges: BadgeId[];
  recapLines: string[];
  rating: "excellent" | "passed" | "needsReview";
}
```

Ratings:

- excellent: satisfaction >= 95.
- passed: satisfaction >= 80.
- needsReview: satisfaction < 80.

## 12. Asset Manifest Keys

```ts
const assetKeys = {
  characterBlue: "character.blue.sheet",
  characterYellow: "character.yellow.sheet",
  bgSmartHomeIsland: "environment.smartHomeIsland.bg",
  tilesSmartHome: "environment.smartHomeIsland.tiles",
  energyHub: "object.energyHub",
  demandNode: "object.demandNode",
  partnerNode: "object.partnerNode",
  robotHelper: "object.robotHelper",
  badgeUserValue: "ui.badge.userValue",
  badgeFastResponse: "ui.badge.fastResponse",
  badgeChainCollaboration: "ui.badge.chainCollaboration",
};
```

Use manifest keys throughout code. File paths belong only in `manifest.ts`.

## 13. Pause And Failure Behavior

- Pause freezes Phaser time and hides mobile action buttons except resume.
- Browser tab blur automatically pauses.
- There is no hard game-over in the first training prototype.
- Low satisfaction sends player to result page with review messaging.
- Retry from last checkpoint is available after result or from pause menu.

## 14. Acceptance Tests

### Manual Playtest

- Boot to menu, start Level 1.
- Move, jump, scan, switch character, repair, collect badges, activate partner, reach result.
- Confirm Level 1 completes within 3-5 minutes.
- Confirm center playfield is not blocked by HUD.
- Confirm mobile viewport shows usable controls without hiding target objects.

### Content Checks

- Brother Blue remains blond with blue-white suit.
- Brother Yellow remains black-haired with yellow-white suit.
- No legacy prototype terminology appears in the player-facing experience.
- Result page links each earned badge to a concrete action.

### Technical Checks

- Simulation state is serializable.
- Phaser scenes do not own scoring rules.
- Asset paths are centralized in manifest.
- DOM HUD does not mutate Phaser objects directly.
- Viewport resize keeps camera and HUD readable.
