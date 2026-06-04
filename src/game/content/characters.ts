import type { CharacterId } from "../simulation/state";

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  role: string;
  color: "blue" | "yellow";
  idleAssetKey: string;
  runAssetKey: string;
  actionAssetKey: string;
}

export const CHARACTERS: Record<CharacterId, CharacterDefinition> = {
  brotherBlue: {
    id: "brotherBlue",
    name: "海尔哥哥",
    role: "扫描诊断",
    color: "blue",
    idleAssetKey: "character.blue.idle",
    runAssetKey: "character.blue.run",
    actionAssetKey: "character.blue.repair",
  },
  brotherYellow: {
    id: "brotherYellow",
    name: "海尔弟弟",
    role: "快速维修",
    color: "yellow",
    idleAssetKey: "character.yellow.idle",
    runAssetKey: "character.yellow.run",
    actionAssetKey: "character.yellow.repair",
  },
};

export function otherCharacter(id: CharacterId): CharacterId {
  return id === "brotherBlue" ? "brotherYellow" : "brotherBlue";
}
