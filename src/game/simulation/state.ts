export type CharacterId = "brotherBlue" | "brotherYellow";

export type ObjectiveId =
  | "receiveNeed"
  | "scanNeed"
  | "collectUserValue"
  | "repairEnergyHub"
  | "collectFastResponse"
  | "activatePartner"
  | "collectCollaboration"
  | "restoreSmartHome"
  | "result";

export type BadgeId = "userValue" | "fastResponse" | "chainCollaboration";

export interface LevelState {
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

export const OBJECTIVE_LABELS: Record<ObjectiveId, string> = {
  receiveNeed: "靠近用户需求节点",
  scanNeed: "用海尔哥哥扫描空气、水和能源异常",
  collectUserValue: "收集“用户价值”徽章",
  repairEnergyHub: "切换海尔弟弟，维修智慧家庭能源中枢",
  collectFastResponse: "收集“快速响应”徽章",
  activatePartner: "激活生态伙伴节点",
  collectCollaboration: "收集“链群协同”徽章",
  restoreSmartHome: "到达家庭联动终点并提交交付",
  result: "查看培训结算",
};

export function createInitialLevelState(): LevelState {
  return {
    activeCharacter: "brotherBlue",
    objective: "receiveNeed",
    satisfaction: 50,
    responseTimeMs: 0,
    responseTimerActive: false,
    energyHubRepair: 0,
    scannedClues: [],
    collectedBadges: [],
    partnerNodeActive: false,
    smartHomeRestored: false,
    mistakes: [],
  };
}

export function getResponseTimerZone(
  state: LevelState,
): "blue" | "yellow" | "red" | "stopped" {
  if (!state.responseTimerActive && state.responseTimeMs === 0) return "stopped";
  if (!state.responseTimerActive) return "stopped";
  if (state.responseTimeMs <= 30_000) return "blue";
  if (state.responseTimeMs <= 45_000) return "yellow";
  return "red";
}
