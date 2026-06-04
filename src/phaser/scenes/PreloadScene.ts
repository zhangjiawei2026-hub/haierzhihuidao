import Phaser from "phaser";
import { IMAGE_ASSETS } from "../../game/assets/manifest";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("PreloadScene");
  }

  preload(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    const bar = this.add.rectangle(width / 2, height / 2, 0, 8, 0x68dcff).setOrigin(0, 0.5);
    const track = this.add.rectangle(width / 2, height / 2, 360, 8, 0xffffff, 0.18);
    bar.x = width / 2 - 180;

    this.load.on("progress", (progress: number) => {
      bar.width = 360 * progress;
    });

    this.load.on("complete", () => {
      track.destroy();
      bar.destroy();
    });

    IMAGE_ASSETS.forEach((asset) => this.load.image(asset.key, asset.path));
  }

  create(): void {
    this.scene.start("MenuScene");
  }
}
