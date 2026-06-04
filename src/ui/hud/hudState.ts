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
  };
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
