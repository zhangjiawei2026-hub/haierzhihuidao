import Phaser from "phaser";
import { BADGES } from "../../game/content/badges";
import { CHARACTERS } from "../../game/content/characters";
import {
  LEVEL_1_BADGE_POSITIONS,
  LEVEL_1_PLATFORMS,
  LEVEL_1_SENSORS,
  LEVEL_1_WORLD,
} from "../../game/content/levels/level1";
import type { InputAction } from "../../game/input/actions";
import type { BadgeId } from "../../game/simulation/state";
import { buildResultData } from "../../game/simulation/systems/scoringSystem";
import {
  canActivatePartner,
  canFinishLevel,
  canRepairEnergyHub,
  canScanDemand,
} from "../../game/simulation/systems/interactionSystem";
import { SceneBridge } from "../adapters/sceneBridge";
import { configureLevelCamera } from "../view/cameraRig";
import { companionOffset, textureForCharacter, textureForCompanion } from "../view/characterView";
import { playCollectFx, playRepairFx, playScanFx } from "../view/fxView";
import { createSensorZone, createWorldLabel } from "../view/interactionView";
import { HudController } from "../../ui/hud/hudController";
import { toHudState } from "../../ui/hud/hudState";
import { actionForKeyCode, isHandledKeyCode } from "../../game/input/bindings";
import { renderPausePanel } from "../../ui/overlays/pausePanel";

export class Level1Scene extends Phaser.Scene {
  private bridge = new SceneBridge();
  private hud?: HudController;
  private player!: Phaser.Physics.Arcade.Sprite;
  private companion!: Phaser.GameObjects.Sprite;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private badges!: Record<BadgeId, Phaser.Physics.Arcade.Image>;
  private demandMarker!: Phaser.GameObjects.Arc;
  private energyCore!: Phaser.GameObjects.Arc;
  private partnerMarker!: Phaser.GameObjects.Arc;
  private endMarker!: Phaser.GameObjects.Rectangle;
  private energyFill!: Phaser.GameObjects.Rectangle;
  private energyPercentLabel!: Phaser.GameObjects.Text;
  private partnerLine!: Phaser.GameObjects.Graphics;
  private robot!: Phaser.GameObjects.Container;
  private mobileRepairPulseMs = 0;
  private mobileMoveDirection = 0;
  private mobileMoveMs = 0;
  private repairFxMs = 0;
  private hudMs = 0;
  private sceneHint = "";
  private sceneHintMs = 0;
  private energyCompletedFxPlayed = false;
  private heldKeys = new Set<string>();
  private isPaused = false;
  private disposePausePanel?: () => void;

  constructor() {
    super("Level1Scene");
  }

  create(): void {
    this.bridge = new SceneBridge();
    this.createWorld();
    this.createPlayer();
    this.createObjects();
    this.createHud();
    this.createInput();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.shutdown());
    configureLevelCamera(this, this.player, LEVEL_1_WORLD.width, LEVEL_1_WORLD.height);
  }

  update(_time: number, delta: number): void {
    if (this.isPaused) return;
    this.bridge.update(delta);
    this.handleMovement(delta);
    this.handleRepair(delta);
    this.handleBadgeOverlaps();
    this.updateSceneVisuals();
    this.updateHud(delta);
    this.updateDebugState();
  }

  private createWorld(): void {
    this.physics.world.setBounds(0, 0, LEVEL_1_WORLD.width, LEVEL_1_WORLD.height);
    this.add
      .image(LEVEL_1_WORLD.width / 2, LEVEL_1_WORLD.height / 2, "background.level1")
      .setDisplaySize(LEVEL_1_WORLD.width, LEVEL_1_WORLD.height)
      .setAlpha(0.48)
      .setDepth(-20);

    this.add.rectangle(LEVEL_1_WORLD.width / 2, 360, LEVEL_1_WORLD.width, 720, 0x062442, 0.44).setDepth(-19);

    this.platforms = this.physics.add.staticGroup();
    LEVEL_1_PLATFORMS.forEach((platform) => {
      const block = this.add
        .rectangle(platform.x, platform.y, platform.width, platform.height, 0xdff8ff, 0.88)
        .setStrokeStyle(2, 0x68dcff, 0.86);
      this.physics.add.existing(block, true);
      this.platforms.add(block);
    });

    this.add
      .text(120, 72, "智慧家庭岛 · M0 原型", {
        fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
        fontSize: "22px",
        color: "#dff8ff",
      })
      .setScrollFactor(0)
      .setDepth(40);
  }

  private createPlayer(): void {
    this.player = this.physics.add
      .sprite(LEVEL_1_WORLD.startX, LEVEL_1_WORLD.startY, CHARACTERS.brotherBlue.idleAssetKey)
      .setOrigin(0.5, 1)
      .setScale(0.72)
      .setDepth(20);
    this.player.setCollideWorldBounds(true);
    this.player.setDragX(1400);
    this.player.body?.setSize(72, 150);
    this.player.body?.setOffset(92, 94);

    this.companion = this.add
      .sprite(this.player.x - 70, this.player.y, CHARACTERS.brotherYellow.idleAssetKey)
      .setOrigin(0.5, 1)
      .setScale(0.64)
      .setAlpha(0.9)
      .setDepth(19);

    this.physics.add.collider(this.player, this.platforms);
  }

  private createObjects(): void {
    createSensorZone(this, LEVEL_1_SENSORS.demand);
    createSensorZone(this, LEVEL_1_SENSORS.energyHub);
    createSensorZone(this, LEVEL_1_SENSORS.partner);
    createSensorZone(this, LEVEL_1_SENSORS.end);

    this.demandMarker = this.add
      .circle(LEVEL_1_SENSORS.demand.x, LEVEL_1_SENSORS.demand.y, 42, 0xff4f66, 0.85)
      .setStrokeStyle(4, 0xffffff, 0.72)
      .setDepth(8);
    createWorldLabel(this, LEVEL_1_SENSORS.demand.x, LEVEL_1_SENSORS.demand.y - 72, LEVEL_1_SENSORS.demand.label);

    this.add
      .rectangle(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y, 120, 116, 0x06345d, 0.96)
      .setStrokeStyle(4, 0x68dcff, 0.86)
      .setDepth(6);
    this.energyCore = this.add
      .circle(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y, 36, 0xf6c43c, 0.9)
      .setDepth(7);
    this.energyFill = this.add
      .rectangle(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y + 78, 0, 10, 0x68dcff)
      .setOrigin(0, 0.5)
      .setDepth(9);
    this.energyPercentLabel = this.add
      .text(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y + 100, "维修 0%", {
        fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
        fontSize: "16px",
        color: "#dff8ff",
        fontStyle: "700",
      })
      .setOrigin(0.5, 0.5)
      .setStroke("#06345d", 4)
      .setDepth(16);
    createWorldLabel(this, LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y - 86, LEVEL_1_SENSORS.energyHub.label);

    this.partnerMarker = this.add
      .circle(LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y, 48, 0x0d6ed0, 0.82)
      .setStrokeStyle(4, 0x68dcff, 0.9)
      .setDepth(8);
    createWorldLabel(this, LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y - 80, LEVEL_1_SENSORS.partner.label);

    this.robot = this.createRobot(LEVEL_1_SENSORS.partner.x + 150, LEVEL_1_SENSORS.partner.y + 74);
    this.robot.setVisible(false);
    this.partnerLine = this.add.graphics().setDepth(8);

    this.endMarker = this.add
      .rectangle(LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y, 110, 140, 0x7ee081, 0.26)
      .setStrokeStyle(4, 0x7ee081, 0.74)
      .setDepth(8);
    createWorldLabel(this, LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y - 92, LEVEL_1_SENSORS.end.label);

    this.badges = {
      userValue: this.createBadge("userValue"),
      fastResponse: this.createBadge("fastResponse"),
      chainCollaboration: this.createBadge("chainCollaboration"),
    };
  }

  private createRobot(x: number, y: number): Phaser.GameObjects.Container {
    const body = this.add.rectangle(0, 0, 58, 52, 0xf4fbff, 0.96).setStrokeStyle(3, 0x68dcff, 0.88);
    const eyeLeft = this.add.circle(-14, -6, 5, 0x0876d8, 1);
    const eyeRight = this.add.circle(14, -6, 5, 0x0876d8, 1);
    const base = this.add.rectangle(0, 34, 74, 12, 0x06345d, 0.88);
    return this.add.container(x, y, [body, eyeLeft, eyeRight, base]).setDepth(12);
  }

  private createBadge(badgeId: BadgeId): Phaser.Physics.Arcade.Image {
    const position = LEVEL_1_BADGE_POSITIONS[badgeId];
    const badge = this.physics.add.staticImage(position.x, position.y, BADGES[badgeId].assetKey);
    badge.setScale(0.56).setDepth(24).refreshBody();
    return badge;
  }

  private createHud(): void {
    const hudRoot = document.getElementById("hud-root");
    if (!hudRoot) throw new Error("Missing #hud-root");
    this.hud = new HudController(hudRoot, (action) => this.handleAction(action));
    this.hud.update(toHudState(this.bridge.state, "", this.getActionStatus()));
  }

  private createInput(): void {
    window.addEventListener("keydown", this.handleWindowKeyDown, { passive: false });
    window.addEventListener("keyup", this.handleWindowKeyUp, { passive: false });
    window.addEventListener("blur", this.handleWindowBlur);
  }

  private handleMovement(delta: number): void {
    const left = this.heldKeys.has("ArrowLeft") || this.heldKeys.has("KeyA");
    const right = this.heldKeys.has("ArrowRight") || this.heldKeys.has("KeyD");
    const mobileLeft = this.mobileMoveMs > 0 && this.mobileMoveDirection < 0;
    const mobileRight = this.mobileMoveMs > 0 && this.mobileMoveDirection > 0;
    const speed = 260;

    if (left || mobileLeft) {
      this.player.setVelocityX(-speed);
      this.player.setFlipX(true);
    } else if (right || mobileRight) {
      this.player.setVelocityX(speed);
      this.player.setFlipX(false);
    } else {
      this.player.setVelocityX(0);
    }

    const active = this.bridge.state.activeCharacter;
    const isRepairing = this.isRepairInputDown() && this.isNearSensor("energyHub");
    this.player.setTexture(textureForCharacter(active, Math.abs(this.player.body?.velocity.x ?? 0) > 8, isRepairing));

    const offset = companionOffset(active);
    this.companion.setTexture(textureForCompanion(active));
    this.companion.setPosition(this.player.x + offset * (this.player.flipX ? -1 : 1), this.player.y);
    this.companion.setFlipX(this.player.flipX);

    if (this.mobileMoveMs > 0) {
      this.mobileMoveMs = Math.max(0, this.mobileMoveMs - delta);
    }

    if (this.sceneHintMs > 0) {
      this.sceneHintMs = Math.max(0, this.sceneHintMs - delta);
      if (this.sceneHintMs === 0) this.sceneHint = "";
    }
  }

  private handleAction(action: InputAction): void {
    if (action === "pause") {
      this.togglePause();
      return;
    }
    if (this.isPaused) return;
    if (action === "moveLeft") {
      this.mobileMoveDirection = -1;
      this.mobileMoveMs = 140;
    }
    if (action === "moveRight") {
      this.mobileMoveDirection = 1;
      this.mobileMoveMs = 140;
    }
    if (action === "jump" && this.player.body?.blocked.down) this.player.setVelocityY(-540);
    if (action === "scan") this.tryScan();
    if (action === "switchCharacter") this.switchCharacter();
    if (action === "interact") {
      this.tryAction();
    }
  }

  private readonly handleWindowKeyDown = (event: KeyboardEvent): void => {
    if (!isHandledKeyCode(event.code)) return;

    if (actionForKeyCode(event.code) === "pause") {
      event.preventDefault();
      if (!event.repeat) this.togglePause();
      return;
    }

    // While paused, let the pause overlay own keyboard interaction
    // (focus trap, Tab navigation) instead of swallowing keys here.
    if (this.isPaused) return;

    event.preventDefault();
    this.heldKeys.add(event.code);
    if (event.repeat) return;

    if ((event.code === "ArrowUp" || event.code === "KeyW") && this.player.body?.blocked.down) {
      this.player.setVelocityY(-540);
      return;
    }
    if (event.code === "Space") this.tryScan();
    if (event.code === "Tab" || event.code === "KeyQ") this.switchCharacter();
    if (event.code === "KeyE" || event.code === "Enter") this.tryAction();
  };

  private readonly handleWindowKeyUp = (event: KeyboardEvent): void => {
    if (!isHandledKeyCode(event.code)) return;
    event.preventDefault();
    this.heldKeys.delete(event.code);
  };

  private readonly handleWindowBlur = (): void => {
    if (!this.isPaused) this.pauseGame();
  };

  private switchCharacter(): void {
    this.bridge.switchCharacter();
    this.cameras.main.flash(120, 104, 220, 255, false);
  }

  private togglePause(): void {
    if (this.isPaused) {
      this.resumeGame();
    } else {
      this.pauseGame();
    }
  }

  private pauseGame(): void {
    if (this.isPaused) return;
    this.isPaused = true;
    this.heldKeys.clear();
    this.mobileMoveMs = 0;
    this.mobileRepairPulseMs = 0;
    this.player.setVelocityX(0);
    this.physics.world.pause();

    const hudRoot = document.getElementById("hud-root");
    if (hudRoot) {
      this.disposePausePanel = renderPausePanel(hudRoot, (action) => {
        if (action === "resume") this.resumeGame();
        if (action === "restart") this.restartLevel();
        if (action === "menu") this.returnToMenu();
      });
    }
  }

  private resumeGame(): void {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.disposePausePanel?.();
    this.disposePausePanel = undefined;
    this.physics.world.resume();
  }

  private restartLevel(): void {
    this.resumeGame();
    this.scene.restart();
  }

  private returnToMenu(): void {
    this.resumeGame();
    this.scene.start("MenuScene");
  }

  private tryScan(): void {
    if (!this.isNearSensor("demand")) {
      this.setSceneHint("靠近用户需求节点后再扫描");
      return;
    }
    if (!canScanDemand(this.bridge.state)) {
      this.setSceneHint("请切换海尔哥哥扫描");
      return;
    }
    if (this.bridge.scanNeed()) {
      playScanFx(this, this.player.x, this.player.y - 68);
      this.setSceneHint("发现空气、水路、能源三条异常线索");
    }
  }

  private tryAction(): void {
    if (this.tryStartRepair()) return;
    this.tryInteract();
  }

  private tryStartRepair(): boolean {
    const isRepairObjective = this.bridge.state.objective === "repairEnergyHub";
    if (!isRepairObjective) return false;

    if (this.bridge.state.activeCharacter !== "brotherYellow") {
      this.setSceneHint("请切换海尔弟弟维修");
      return true;
    }

    if (!this.isNearSensor("energyHub")) {
      this.setSceneHint("靠近能源中枢后按 E 维修");
      return true;
    }

    if (!canRepairEnergyHub(this.bridge.state)) return false;
    this.mobileRepairPulseMs = Math.max(this.mobileRepairPulseMs, 3_900);
    this.setSceneHint("正在维修能源中枢");
    return true;
  }

  private tryInteract(): void {
    if (this.isNearSensor("demand")) {
      this.tryScan();
      return;
    }

    if (this.isNearSensor("partner") && canActivatePartner(this.bridge.state)) {
      if (this.bridge.activatePartner()) {
        this.robot.setVisible(true);
        this.setSceneHint("生态伙伴节点已激活");
        playCollectFx(this, LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y, 0x68dcff);
      }
      return;
    }

    if (this.isNearSensor("end") && canFinishLevel(this.bridge.state)) {
      if (this.bridge.finish()) {
        this.scene.start("ResultScene", { result: buildResultData(this.bridge.state) });
      }
      return;
    }

    if (this.bridge.state.objective === "activatePartner") this.setSceneHint("靠近生态伙伴节点后按 E 协同");
    if (this.bridge.state.objective === "restoreSmartHome") this.setSceneHint("靠近交付终点后按 E 提交");
  }

  private handleRepair(delta: number): void {
    if (this.mobileRepairPulseMs > 0) {
      this.mobileRepairPulseMs = Math.max(0, this.mobileRepairPulseMs - delta);
    }

    if (!this.isRepairInputDown()) return;
    if (!this.isNearSensor("energyHub")) return;
    if (!canRepairEnergyHub(this.bridge.state)) return;

    if (this.bridge.repair(delta)) {
      this.repairFxMs += delta;
      if (this.repairFxMs > 180) {
        this.repairFxMs = 0;
        playRepairFx(this, LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y);
      }
      if (this.bridge.state.energyHubRepair >= 100) {
        this.mobileRepairPulseMs = 0;
        this.setSceneHint("能源中枢恢复完成，收集快速响应徽章");
      }
    }
  }

  private handleBadgeOverlaps(): void {
    (Object.keys(this.badges) as BadgeId[]).forEach((badgeId) => {
      const badge = this.badges[badgeId];
      if (!badge.visible) return;
      if (!this.isNearBadge(badge)) return;
      if (this.bridge.collectBadge(badgeId)) {
        this.setSceneHint(`获得${BADGES[badgeId].label}徽章`);
        playCollectFx(this, badge.x, badge.y, 0xf6c43c);
      }
    });
  }

  private updateSceneVisuals(): void {
    const state = this.bridge.state;
    this.badges.userValue.setVisible(state.objective === "collectUserValue" && !state.collectedBadges.includes("userValue"));
    this.badges.fastResponse.setVisible(state.objective === "collectFastResponse" && !state.collectedBadges.includes("fastResponse"));
    this.badges.chainCollaboration.setVisible(state.objective === "collectCollaboration" && !state.collectedBadges.includes("chainCollaboration"));

    this.energyFill.width = Math.max(1, Math.min(112, state.energyHubRepair * 1.12));
    this.energyFill.setFillStyle(state.energyHubRepair >= 100 ? 0x7ee081 : 0x68dcff, 0.95);
    this.energyPercentLabel
      .setText(`维修 ${Math.round(state.energyHubRepair)}%`)
      .setColor(state.energyHubRepair >= 100 ? "#7ee081" : "#dff8ff")
      .setVisible(state.objective === "repairEnergyHub");
    this.updateInteractionHighlights();
    this.playEnergyCompleteFxOnce();

    this.partnerLine.clear();
    if (state.partnerNodeActive) {
      this.partnerLine.lineStyle(4, 0x68dcff, 0.88);
      this.partnerLine.beginPath();
      this.partnerLine.moveTo(LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y);
      this.partnerLine.lineTo(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y);
      this.partnerLine.strokePath();
    }
  }

  private updateHud(delta: number): void {
    this.hudMs += delta;
    if (this.hudMs < 80) return;
    this.hudMs = 0;
    this.hud?.update(toHudState(this.bridge.state, this.sceneHint, this.getActionStatus()));
  }

  private isRepairInputDown(): boolean {
    return this.heldKeys.has("KeyE") || this.heldKeys.has("Enter") || this.mobileRepairPulseMs > 0;
  }

  private isNearBadge(badge: Phaser.Physics.Arcade.Image): boolean {
    return Phaser.Math.Distance.Between(this.player.x, this.player.y - 80, badge.x, badge.y) <= 165;
  }

  private isNearSensor(sensorId: keyof typeof LEVEL_1_SENSORS): boolean {
    const sensor = LEVEL_1_SENSORS[sensorId];
    const horizontalRange = sensor.width / 2 + 120;
    const verticalRange = sensor.height / 2 + 170;
    return (
      Math.abs(this.player.x - sensor.x) <= horizontalRange &&
      Math.abs(this.player.y - sensor.y) <= verticalRange
    );
  }

  private updateInteractionHighlights(): void {
    const state = this.bridge.state;
    const demandReady = this.isNearSensor("demand") && state.objective === "receiveNeed";
    const energyReady = this.isNearSensor("energyHub") && state.objective === "repairEnergyHub";
    const partnerReady = this.isNearSensor("partner") && state.objective === "activatePartner";
    const endReady = this.isNearSensor("end") && state.objective === "restoreSmartHome";

    this.demandMarker
      .setScale(demandReady ? 1.2 : 1)
      .setAlpha(demandReady ? 1 : 0.78)
      .setStrokeStyle(demandReady ? 7 : 4, demandReady ? 0xfff0a6 : 0xffffff, demandReady ? 1 : 0.72);
    this.energyCore
      .setScale(energyReady ? 1.22 : 1)
      .setAlpha(energyReady ? 1 : 0.9)
      .setStrokeStyle(energyReady ? 6 : 0, 0xffffff, energyReady ? 0.92 : 0);
    this.partnerMarker
      .setScale(partnerReady ? 1.2 : 1)
      .setAlpha(partnerReady ? 1 : 0.82)
      .setStrokeStyle(partnerReady ? 7 : 4, partnerReady ? 0xfff0a6 : 0x68dcff, partnerReady ? 1 : 0.9);
    this.endMarker
      .setScale(endReady ? 1.12 : 1)
      .setAlpha(endReady ? 0.46 : 0.26)
      .setStrokeStyle(endReady ? 7 : 4, endReady ? 0xfff0a6 : 0x7ee081, endReady ? 1 : 0.74);
  }

  private playEnergyCompleteFxOnce(): void {
    if (this.energyCompletedFxPlayed || this.bridge.state.energyHubRepair < 100) return;
    this.energyCompletedFxPlayed = true;
    this.tweens.add({
      targets: this.energyCore,
      scale: 1.35,
      alpha: 0.72,
      duration: 180,
      yoyo: true,
      repeat: 2,
      ease: "Sine.easeInOut",
    });
    playCollectFx(this, LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y, 0x7ee081);
  }

  private setSceneHint(message: string): void {
    this.sceneHint = message;
    this.sceneHintMs = 2_200;
    this.hud?.update(toHudState(this.bridge.state, this.sceneHint, this.getActionStatus()));
  }

  private getActionStatus(): string {
    const { state } = this.bridge;
    if (state.objective === "receiveNeed") {
      if (this.isNearSensor("demand")) return state.activeCharacter === "brotherBlue" ? "可扫描" : "请切换哥哥";
      return "靠近需求";
    }
    if (state.objective === "collectUserValue") return "收集徽章";
    if (state.objective === "repairEnergyHub") {
      if (state.activeCharacter !== "brotherYellow") return "请切换弟弟";
      return this.isNearSensor("energyHub") ? "可维修" : "靠近中枢";
    }
    if (state.objective === "collectFastResponse") return "收集徽章";
    if (state.objective === "activatePartner") return this.isNearSensor("partner") ? "可协同" : "靠近伙伴";
    if (state.objective === "collectCollaboration") return "收集徽章";
    if (state.objective === "restoreSmartHome") return this.isNearSensor("end") ? "可提交" : "前往终点";
    return "查看结果";
  }

  private updateDebugState(): void {
    if (!import.meta.env.DEV) return;
    const debugWindow = window as typeof window & {
      __HAIER_DEBUG__?: unknown;
    };
    debugWindow.__HAIER_DEBUG__ = {
      state: {
        ...this.bridge.state,
        collectedBadges: [...this.bridge.state.collectedBadges],
        scannedClues: [...this.bridge.state.scannedClues],
        mistakes: [...this.bridge.state.mistakes],
      },
      player: {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        velocityX: Math.round(this.player.body?.velocity.x ?? 0),
        velocityY: Math.round(this.player.body?.velocity.y ?? 0),
      },
      near: {
        demand: this.isNearSensor("demand"),
        energyHub: this.isNearSensor("energyHub"),
        partner: this.isNearSensor("partner"),
        end: this.isNearSensor("end"),
      },
      heldKeys: [...this.heldKeys],
      hint: this.sceneHint,
    };
  }

  shutdown(): void {
    window.removeEventListener("keydown", this.handleWindowKeyDown);
    window.removeEventListener("keyup", this.handleWindowKeyUp);
    window.removeEventListener("blur", this.handleWindowBlur);
    this.heldKeys.clear();
    this.disposePausePanel?.();
    this.disposePausePanel = undefined;
    this.isPaused = false;
    this.hud?.destroy();
    const debugWindow = window as typeof window & {
      __HAIER_DEBUG__?: unknown;
    };
    delete debugWindow.__HAIER_DEBUG__;
  }
}
