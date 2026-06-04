import Phaser from "phaser";

export class MenuScene extends Phaser.Scene {
  private startButton?: HTMLButtonElement;

  constructor() {
    super("MenuScene");
  }

  create(): void {
    const hudRoot = document.getElementById("hud-root");
    if (hudRoot) this.renderMenuOverlay(hudRoot);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.clearMenuOverlay());

    const { width, height } = this.scale;
    this.add.image(width / 2, height / 2, "background.menu").setDisplaySize(width, height);
    this.add.rectangle(width / 2, height / 2, width, height, 0x031326, 0.26);
    this.input.keyboard?.once("keydown-ENTER", () => this.startLevel());
  }

  private startLevel(): void {
    this.scene.start("Level1Scene");
  }

  private renderMenuOverlay(hudRoot: HTMLElement): void {
    hudRoot.innerHTML = `
      <div class="menu-overlay">
        <section class="menu-panel">
          <h1>海尔兄弟：智慧生态岛</h1>
          <p>解决用户需求，完成智慧生活交付</p>
          <button type="button" id="start-level">开始首关</button>
        </section>
      </div>
    `;
    this.startButton = hudRoot.querySelector<HTMLButtonElement>("#start-level") ?? undefined;
    this.startButton?.addEventListener("click", this.handleStartClick);
  }

  private readonly handleStartClick = (): void => {
    this.startLevel();
  };

  private clearMenuOverlay(): void {
    this.startButton?.removeEventListener("click", this.handleStartClick);
    this.startButton = undefined;
    const hudRoot = document.getElementById("hud-root");
    if (hudRoot) hudRoot.innerHTML = "";
  }
}
