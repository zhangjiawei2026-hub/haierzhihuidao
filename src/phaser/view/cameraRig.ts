import Phaser from "phaser";

export function configureLevelCamera(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.GameObject,
  worldWidth: number,
  worldHeight: number,
): void {
  const camera = scene.cameras.main;
  camera.setBounds(0, 0, worldWidth, worldHeight);
  camera.startFollow(target, true, 0.08, 0.08);
  camera.setDeadzone(180, 80);
}
