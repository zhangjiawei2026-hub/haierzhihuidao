import Phaser from "phaser";
import type { ResultData } from "../../game/simulation/systems/scoringSystem";
import { renderResultPanel } from "../../ui/overlays/resultPanel";

interface ResultSceneData {
  result: ResultData;
}

export class ResultScene extends Phaser.Scene {
  constructor() {
    super("ResultScene");
  }

  create(data: ResultSceneData): void {
    if (import.meta.env.DEV) {
      const debugWindow = window as typeof window & {
        __HAIER_DEBUG__?: unknown;
      };
      debugWindow.__HAIER_DEBUG__ = {
        state: {
          objective: "result",
          collectedBadges: [...data.result.collectedBadges],
          satisfaction: data.result.satisfaction,
          responseTimeMs: data.result.responseTimeMs,
          energyHubRepair: 100,
          smartHomeRestored: data.result.deviceRecovery === 100,
        },
        result: data.result,
      };
    }

    const { width, height } = this.scale;
    this.add.image(width / 2, height / 2, "background.level1").setDisplaySize(width, height);
    this.add.rectangle(width / 2, height / 2, width, height, 0x031326, 0.44);

    const hudRoot = document.getElementById("hud-root");
    if (!hudRoot) throw new Error("Missing #hud-root");

    renderResultPanel(hudRoot, data.result, (action) => {
      hudRoot.onclick = null;
      hudRoot.innerHTML = "";
      if (action === "menu") {
        this.scene.start("MenuScene");
      } else {
        this.scene.start("Level1Scene");
      }
    });
  }
}
