import type { BadgeId } from "../../simulation/state";

export interface PlatformSpec {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SensorSpec {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

export const LEVEL_1_WORLD = {
  width: 3100,
  height: 720,
  startX: 150,
  startY: 500,
};

export const LEVEL_1_PLATFORMS: PlatformSpec[] = [
  { x: 1550, y: 640, width: 3100, height: 52 },
];

export const LEVEL_1_SENSORS = {
  demand: { x: 520, y: 515, width: 180, height: 180, label: "用户需求" },
  energyHub: { x: 1360, y: 520, width: 300, height: 220, label: "能源中枢" },
  partner: { x: 2050, y: 520, width: 260, height: 220, label: "生态伙伴" },
  end: { x: 2860, y: 470, width: 260, height: 230, label: "交付终点" },
} satisfies Record<string, SensorSpec>;

export const LEVEL_1_BADGE_POSITIONS: Record<BadgeId, { x: number; y: number }> = {
  userValue: { x: 840, y: 475 },
  fastResponse: { x: 1605, y: 500 },
  chainCollaboration: { x: 2320, y: 500 },
};
