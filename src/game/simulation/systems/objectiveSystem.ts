import type { BadgeId, CharacterId, LevelState } from "../state";

const BADGE_SCORE: Record<BadgeId, number> = {
  userValue: 10,
  fastResponse: 15,
  chainCollaboration: 15,
};

export function switchActiveCharacter(state: LevelState): void {
  state.activeCharacter = state.activeCharacter === "brotherBlue" ? "brotherYellow" : "brotherBlue";
}

export function updateResponseTimer(state: LevelState, deltaMs: number): void {
  if (state.responseTimerActive) {
    state.responseTimeMs += deltaMs;
  }
}

export function scanUserNeed(state: LevelState): boolean {
  if (state.activeCharacter !== "brotherBlue") {
    state.mistakes.push("扫描需要海尔哥哥完成。");
    return false;
  }

  if (state.objective !== "receiveNeed" && state.objective !== "scanNeed") return false;

  state.objective = "collectUserValue";
  state.scannedClues = ["空气质量异常", "水路通道堵塞", "能源中枢离线"];
  return true;
}

export function repairEnergyHub(state: LevelState, deltaMs: number): boolean {
  if (state.activeCharacter !== "brotherYellow") {
    state.mistakes.push("能源中枢维修需要海尔弟弟完成。");
    return false;
  }

  if (state.objective !== "repairEnergyHub") return false;

  state.energyHubRepair = Math.min(100, state.energyHubRepair + deltaMs / 34);
  if (state.energyHubRepair >= 100) {
    state.objective = "collectFastResponse";
    state.responseTimerActive = false;
  }
  return true;
}

export function collectBadge(state: LevelState, badgeId: BadgeId): boolean {
  if (state.collectedBadges.includes(badgeId)) return false;

  const allowed =
    (badgeId === "userValue" && state.objective === "collectUserValue") ||
    (badgeId === "fastResponse" && state.objective === "collectFastResponse") ||
    (badgeId === "chainCollaboration" && state.objective === "collectCollaboration");

  if (!allowed) return false;

  state.collectedBadges.push(badgeId);
  state.satisfaction = Math.min(100, state.satisfaction + BADGE_SCORE[badgeId]);

  if (badgeId === "userValue") {
    state.objective = "repairEnergyHub";
    state.responseTimerActive = true;
  }

  if (badgeId === "fastResponse") {
    state.objective = "activatePartner";
  }

  if (badgeId === "chainCollaboration") {
    state.objective = "restoreSmartHome";
    state.smartHomeRestored = true;
  }

  return true;
}

export function activatePartnerNode(state: LevelState): boolean {
  if (state.objective !== "activatePartner") return false;
  if (!state.collectedBadges.includes("userValue")) return false;
  state.partnerNodeActive = true;
  state.objective = "collectCollaboration";
  return true;
}

export function completeLevel(state: LevelState): boolean {
  if (state.objective !== "restoreSmartHome") return false;
  state.smartHomeRestored = true;
  state.objective = "result";
  return true;
}

export function canUseCharacterForCurrentObjective(
  state: LevelState,
  characterId: CharacterId,
): boolean {
  if (state.objective === "scanNeed" || state.objective === "receiveNeed") {
    return characterId === "brotherBlue";
  }
  if (state.objective === "repairEnergyHub") {
    return characterId === "brotherYellow";
  }
  return true;
}
