import { BADGES } from "../../content/badges";
import type { BadgeId, LevelState } from "../state";

export interface ResultData {
  satisfaction: number;
  responseTimeMs: number;
  deviceRecovery: 100 | 0;
  collectedBadges: BadgeId[];
  recapLines: string[];
  trainingRecapItems: TrainingRecapItem[];
  rating: "excellent" | "passed" | "needsReview";
}

export interface TrainingRecapItem {
  badgeId: BadgeId;
  operation: string;
  culturePoint: string;
}

const TRAINING_RECAP_ITEMS: Record<BadgeId, Omit<TrainingRecapItem, "badgeId">> = {
  userValue: {
    operation: "扫描用户需求节点",
    culturePoint: "先理解用户需求，再行动。",
  },
  fastResponse: {
    operation: "弟弟限时维修能源中枢",
    culturePoint: "黄金时间内完成关键维修。",
  },
  chainCollaboration: {
    operation: "激活生态伙伴节点完成协同交付",
    culturePoint: "用链群资源恢复完整智慧家庭体验。",
  },
};

const RESPONSE_PENALTIES = [
  { threshold: 60_000, penalty: 15 },
  { threshold: 45_000, penalty: 10 },
  { threshold: 30_000, penalty: 5 },
];

export function calculateResponsePenalty(responseTimeMs: number): number {
  const activePenalty = RESPONSE_PENALTIES.find((item) => responseTimeMs > item.threshold);
  return activePenalty?.penalty ?? 0;
}

export function calculateFinalSatisfaction(state: LevelState): number {
  const restoredBonus = state.smartHomeRestored ? 10 : 0;
  const responsePenalty = calculateResponsePenalty(state.responseTimeMs);
  return Math.max(0, Math.min(100, state.satisfaction + restoredBonus - responsePenalty));
}

export function buildResultData(state: LevelState): ResultData {
  const satisfaction = calculateFinalSatisfaction(state);
  const rating =
    satisfaction >= 95 ? "excellent" : satisfaction >= 80 ? "passed" : "needsReview";
  const recapLines = state.collectedBadges.map((badgeId) => {
    const badge = BADGES[badgeId];
    return `${badge.label}：${badge.culturePoint}`;
  });

  if (recapLines.length === 0) {
    recapLines.push("先扫描用户需求，再匹配角色能力和伙伴资源。");
  }

  return {
    satisfaction,
    responseTimeMs: state.responseTimeMs,
    deviceRecovery: state.smartHomeRestored ? 100 : 0,
    collectedBadges: [...state.collectedBadges],
    recapLines,
    trainingRecapItems: (Object.keys(TRAINING_RECAP_ITEMS) as BadgeId[]).map((badgeId) => ({
      badgeId,
      ...TRAINING_RECAP_ITEMS[badgeId],
    })),
    rating,
  };
}
