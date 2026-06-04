import type { BadgeId } from "../simulation/state";

export interface BadgeDefinition {
  id: BadgeId;
  label: string;
  culturePoint: string;
  assetKey: string;
}

export const BADGES: Record<BadgeId, BadgeDefinition> = {
  userValue: {
    id: "userValue",
    label: "用户价值",
    culturePoint: "先理解用户需求，再行动。",
    assetKey: "badge.userValue",
  },
  fastResponse: {
    id: "fastResponse",
    label: "快速响应",
    culturePoint: "黄金时间内完成关键维修。",
    assetKey: "badge.fastResponse",
  },
  chainCollaboration: {
    id: "chainCollaboration",
    label: "链群协同",
    culturePoint: "激活伙伴节点完成协同交付。",
    assetKey: "badge.chainCollaboration",
  },
};

export const LEVEL_1_BADGES: BadgeId[] = [
  "userValue",
  "fastResponse",
  "chainCollaboration",
];
