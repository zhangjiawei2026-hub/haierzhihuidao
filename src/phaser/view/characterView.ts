import { CHARACTERS, otherCharacter } from "../../game/content/characters";
import type { CharacterId } from "../../game/simulation/state";

export function textureForCharacter(
  characterId: CharacterId,
  isMoving: boolean,
  isActing: boolean,
): string {
  const character = CHARACTERS[characterId];
  if (isActing) return character.actionAssetKey;
  return isMoving ? character.runAssetKey : character.idleAssetKey;
}

export function textureForCompanion(activeCharacter: CharacterId): string {
  return CHARACTERS[otherCharacter(activeCharacter)].idleAssetKey;
}

export function companionOffset(activeCharacter: CharacterId): number {
  return activeCharacter === "brotherBlue" ? -70 : 70;
}
