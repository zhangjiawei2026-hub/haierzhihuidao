import Phaser from "phaser";
import "./styles.css";
import { BootScene } from "./phaser/scenes/BootScene";
import { Level1Scene } from "./phaser/scenes/Level1Scene";
import { MenuScene } from "./phaser/scenes/MenuScene";
import { PreloadScene } from "./phaser/scenes/PreloadScene";
import { ResultScene } from "./phaser/scenes/ResultScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game-root",
  backgroundColor: "#061728",
  width: window.innerWidth,
  height: window.innerHeight,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 1100, x: 0 },
      debug: false,
    },
  },
  scene: [BootScene, PreloadScene, MenuScene, Level1Scene, ResultScene],
};

new Phaser.Game(config);
