export interface ImageAsset {
  key: string;
  path: string;
}

export const IMAGE_ASSETS: ImageAsset[] = [
  { key: "background.menu", path: "/assets/runtime/menu-bg.png" },
  { key: "background.level1", path: "/assets/runtime/level-bg.png" },
  { key: "character.blue.idle", path: "/assets/runtime/brother-blue-idle.png" },
  { key: "character.blue.run", path: "/assets/runtime/brother-blue-run.png" },
  { key: "character.blue.repair", path: "/assets/runtime/brother-blue-repair.png" },
  { key: "character.yellow.idle", path: "/assets/runtime/brother-yellow-idle.png" },
  { key: "character.yellow.run", path: "/assets/runtime/brother-yellow-run.png" },
  { key: "character.yellow.repair", path: "/assets/runtime/brother-yellow-repair.png" },
  { key: "badge.userValue", path: "/assets/runtime/badge-user-value.png" },
  { key: "badge.fastResponse", path: "/assets/runtime/badge-fast-response.png" },
  { key: "badge.chainCollaboration", path: "/assets/runtime/badge-chain-collaboration.png" },
];
