import { createInitialLevelState, type LevelState } from "../../game/simulation/state";
import {
  activatePartnerNode,
  collectBadge,
  completeLevel,
  repairEnergyHub,
  scanUserNeed,
  switchActiveCharacter,
  updateResponseTimer,
} from "../../game/simulation/systems/objectiveSystem";
import type { BadgeId } from "../../game/simulation/state";

export class SceneBridge {
  readonly state: LevelState = createInitialLevelState();

  update(deltaMs: number): void {
    updateResponseTimer(this.state, deltaMs);
  }

  switchCharacter(): void {
    switchActiveCharacter(this.state);
  }

  scanNeed(): boolean {
    return scanUserNeed(this.state);
  }

  repair(deltaMs: number): boolean {
    return repairEnergyHub(this.state, deltaMs);
  }

  collectBadge(badgeId: BadgeId): boolean {
    return collectBadge(this.state, badgeId);
  }

  activatePartner(): boolean {
    return activatePartnerNode(this.state);
  }

  finish(): boolean {
    return completeLevel(this.state);
  }
}
