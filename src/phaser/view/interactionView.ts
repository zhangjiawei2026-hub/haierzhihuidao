import Phaser from "phaser";
import type { SensorSpec } from "../../game/content/levels/level1";

export function createSensorZone(
  scene: Phaser.Scene,
  spec: SensorSpec,
): Phaser.GameObjects.Zone {
  const zone = scene.add.zone(spec.x, spec.y, spec.width, spec.height);
  scene.physics.add.existing(zone, true);
  const body = zone.body as Phaser.Physics.Arcade.StaticBody;
  body.setSize(spec.width, spec.height);
  body.updateFromGameObject();
  return zone;
}

export function createWorldLabel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, label, {
      fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
      fontSize: "18px",
      color: "#f4fbff",
      backgroundColor: "rgba(4, 20, 42, 0.62)",
      padding: { x: 10, y: 5 },
    })
    .setOrigin(0.5)
    .setDepth(15);
}
