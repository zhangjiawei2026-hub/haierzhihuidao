import type { LevelState } from "../state";

export function canScanDemand(state: LevelState): boolean {
  return state.activeCharacter === "brotherBlue" && state.objective === "receiveNeed";
}

export function canRepairEnergyHub(state: LevelState): boolean {
  return state.activeCharacter === "brotherYellow" && state.objective === "repairEnergyHub";
}

export function canActivatePartner(state: LevelState): boolean {
  return state.objective === "activatePartner" && state.collectedBadges.includes("userValue");
}

export function canFinishLevel(state: LevelState): boolean {
  return state.objective === "restoreSmartHome" && state.smartHomeRestored;
}
