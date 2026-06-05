import { BADGES, LEVEL_1_BADGES } from "../../game/content/badges";
import { CHARACTERS } from "../../game/content/characters";
import {
  getResponseTimerZone,
  OBJECTIVE_LABELS,
  type BadgeId,
  type CharacterId,
  type LevelState,
} from "../../game/simulation/state";

export interface HudState {
  activeCharacter: CharacterId;
  activeCharacterName: string;
  activeCharacterRole: string;
  objectiveLabel: string;
  satisfaction: number;
  responseTimeMs: number;
  responseTimerZone: "blue" | "yellow" | "red" | "stopped";
  badges: BadgeId[];
  badgeLabels: Record<BadgeId, string>;
  scanEnabled: boolean;
  repairEnabled: boolean;
  repairProgress: number;
  hint: string;
  actionStatus: string;
  progressSteps: TrainingProgressStep[];
}

export type TrainingProgressStepId = "need" | "response" | "collab" | "delivery";

export interface TrainingProgressStep {
  id: TrainingProgressStepId;
  label: string;
  status: "locked" | "active" | "done";
}

export function toHudState(
  state: LevelState,
  sceneHint = "",
  actionStatus = buildActionStatus(state),
): HudState {
  const activeCharacter = CHARACTERS[state.activeCharacter];
  return {
    activeCharacter: state.activeCharacter,
    activeCharacterName: activeCharacter.name,
    activeCharacterRole: activeCharacter.role,
    objectiveLabel: OBJECTIVE_LABELS[state.objective],
    satisfaction: state.satisfaction,
    responseTimeMs: state.responseTimeMs,
    responseTimerZone: getResponseTimerZone(state),
    badges: [...state.collectedBadges],
    badgeLabels: LEVEL_1_BADGES.reduce(
      (labels, id) => {
        labels[id] = BADGES[id].label;
        return labels;
      },
      {} as Record<BadgeId, string>,
    ),
    scanEnabled: state.activeCharacter === "brotherBlue",
    repairEnabled: state.activeCharacter === "brotherYellow",
    repairProgress: state.energyHubRepair,
    hint: sceneHint || buildHint(state),
    actionStatus,
    progressSteps: buildTrainingProgressSteps(state),
  };
}

function buildTrainingProgressSteps(state: LevelState): TrainingProgressStep[] {
  const needDone = state.scannedClues.length > 0 || state.collectedBadges.includes("userValue");
  const responseDone = state.energyHubRepair >= 100 || state.collectedBadges.includes("fastResponse");
  const collabDone = state.partnerNodeActive || state.collectedBadges.includes("chainCollaboration");
  const deliveryDone = state.objective === "result";

  return [
    {
      id: "need",
      label: "需求",
      status: needDone ? "done" : state.objective === "receiveNeed" || state.objective === "scanNeed" ? "active" : "locked",
    },
    {
      id: "response",
      label: "响应",
      status: responseDone
        ? "done"
        : state.objective === "repairEnergyHub" || state.objective === "collectFastResponse"
          ? "active"
          : "locked",
    },
    {
      id: "collab",
      label: "协同",
      status: collabDone
        ? "done"
        : state.objective === "activatePartner" || state.objective === "collectCollaboration"
          ? "active"
          : "locked",
    },
    {
      id: "delivery",
      label: "交付",
      status: deliveryDone ? "done" : state.objective === "restoreSmartHome" ? "active" : "locked",
    },
  ];
}

function buildHint(state: LevelState): string {
  if (state.objective === "receiveNeed") return "靠近红色需求节点后点击扫描";
  if (state.objective === "repairEnergyHub") return "切换弟弟，靠近能源中枢后点击互动维修";
  if (state.objective === "activatePartner") return "靠近生态伙伴节点后点击互动协同";
  if (state.objective === "restoreSmartHome") return "前往终点后点击互动完成交付";
  return "跟随目标节点推进，必要时切换兄弟协作";
}

function buildActionStatus(state: LevelState): string {
  if (state.objective === "receiveNeed") return "可扫描";
  if (state.objective === "repairEnergyHub") {
    return state.activeCharacter === "brotherYellow" ? "可维修" : "请切换弟弟";
  }
  if (state.objective === "activatePartner") return "可协同";
  if (state.objective === "restoreSmartHome") return "可提交";
  return "推进目标";
}
