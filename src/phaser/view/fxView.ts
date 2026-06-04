import Phaser from "phaser";

export function playScanFx(
  scene: Phaser.Scene,
  x: number,
  y: number,
): void {
  const beam = scene.add.triangle(x + 62, y - 50, 0, 0, 280, -86, 280, 86, 0x68dcff, 0.24);
  beam.setDepth(20);
  scene.tweens.add({
    targets: beam,
    alpha: 0,
    scaleX: 1.18,
    duration: 520,
    ease: "Sine.easeOut",
    onComplete: () => beam.destroy(),
  });
}

export function playRepairFx(scene: Phaser.Scene, x: number, y: number): void {
  const sparks = Array.from({ length: 8 }, () =>
    scene.add.circle(x, y, Phaser.Math.Between(3, 6), 0xf6c43c, 0.95).setDepth(30),
  );
  sparks.forEach((spark) => {
    scene.tweens.add({
      targets: spark,
      x: x + Phaser.Math.Between(-54, 54),
      y: y + Phaser.Math.Between(-44, 24),
      alpha: 0,
      duration: Phaser.Math.Between(260, 440),
      ease: "Quad.easeOut",
      onComplete: () => spark.destroy(),
    });
  });
}

export function playCollectFx(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
): void {
  const ring = scene.add.circle(x, y, 24, color, 0.22).setStrokeStyle(3, color, 0.9).setDepth(30);
  scene.tweens.add({
    targets: ring,
    scale: 2.4,
    alpha: 0,
    duration: 420,
    ease: "Sine.easeOut",
    onComplete: () => ring.destroy(),
  });
}
