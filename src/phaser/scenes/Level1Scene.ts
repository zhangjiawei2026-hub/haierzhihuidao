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
import type { BadgeId, CharacterId, ObjectiveId } from "../../game/simulation/state";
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
import { HudController, type CulturePulse } from "../../ui/hud/hudController";
import { toHudState } from "../../ui/hud/hudState";
import { actionForKeyCode, isHandledKeyCode } from "../../game/input/bindings";
import { renderMissionBriefing } from "../../ui/overlays/missionBriefing";
import { renderPausePanel } from "../../ui/overlays/pausePanel";

type CompletionMarkerId = "demand" | "energyHub" | "partner" | "end";

export class Level1Scene extends Phaser.Scene {
  private bridge = new SceneBridge();
  private hud?: HudController;
  private player!: Phaser.Physics.Arcade.Sprite;
  private companion!: Phaser.GameObjects.Sprite;
  private activeRing!: Phaser.GameObjects.Ellipse;
  private companionRing!: Phaser.GameObjects.Ellipse;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private badges!: Record<BadgeId, Phaser.Physics.Arcade.Image>;
  private demandMarker!: Phaser.GameObjects.Arc;
  private energyCore!: Phaser.GameObjects.Arc;
  private partnerMarker!: Phaser.GameObjects.Arc;
  private endMarker!: Phaser.GameObjects.Rectangle;
  private energyFill!: Phaser.GameObjects.Rectangle;
  private energyPercentLabel!: Phaser.GameObjects.Text;
  private partnerLine!: Phaser.GameObjects.Graphics;
  private routeProgress!: Phaser.GameObjects.Graphics;
  private completionMarks!: Record<CompletionMarkerId, Phaser.GameObjects.Container>;
  private robot!: Phaser.GameObjects.Container;
  private objectiveArrow!: Phaser.GameObjects.Container;
  private objectiveArrowTriangle!: Phaser.GameObjects.Triangle;
  private objectiveArrowLabel!: Phaser.GameObjects.Text;
  private interactionPrompt!: Phaser.GameObjects.Container;
  private interactionPromptBg!: Phaser.GameObjects.Rectangle;
  private interactionPromptText!: Phaser.GameObjects.Text;
  private scanClues: Phaser.GameObjects.Container[] = [];
  private mobileRepairPulseMs = 0;
  private mobileMoveDirection = 0;
  private mobileMoveMs = 0;
  private jumpBufferMs = 0;
  private coyoteMs = 0;
  private repairFxMs = 0;
  private hudMs = 0;
  private sceneHint = "";
  private sceneHintMs = 0;
  private energyCompletedFxPlayed = false;
  private deliveryStarted = false;
  private missionStarted = false;
  private heldKeys = new Set<string>();
  private isPaused = false;
  private disposeMissionBriefing?: () => void;
  private disposePausePanel?: () => void;
  private readonly jumpVelocity = -540;
  private readonly jumpBufferWindowMs = 140;
  private readonly coyoteWindowMs = 120;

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
    this.createMissionBriefing();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.shutdown());
    configureLevelCamera(this, this.player, LEVEL_1_WORLD.width, LEVEL_1_WORLD.height);
  }

  update(_time: number, delta: number): void {
    if (this.isPaused) return;
    if (!this.missionStarted) {
      this.updateDebugState();
      return;
    }
    this.bridge.update(delta);
    this.updateJumpAssist(delta);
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
      .setAlpha(0.82)
      .setDepth(-20);

    this.add.rectangle(LEVEL_1_WORLD.width / 2, 360, LEVEL_1_WORLD.width, 720, 0x05243b, 0.18).setDepth(-19);

    this.platforms = this.physics.add.staticGroup();
    LEVEL_1_PLATFORMS.forEach((platform) => {
      const block = this.add
        .rectangle(platform.x, platform.y, platform.width, platform.height, 0x0a2e48, 0.92)
        .setStrokeStyle(2, 0x68dcff, 0.66)
        .setDepth(-5);
      this.add
        .rectangle(platform.x, platform.y - platform.height / 2 + 4, platform.width, 8, 0xc9f8ff, 0.64)
        .setDepth(-4);
      this.add
        .rectangle(platform.x, platform.y + platform.height / 2 - 8, platform.width, 12, 0x041525, 0.42)
        .setDepth(-4);
      this.physics.add.existing(block, true);
      this.platforms.add(block);
    });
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

    this.activeRing = this.add
      .ellipse(this.player.x, this.player.y - 7, 82, 19, 0x68dcff, 0.18)
      .setStrokeStyle(3, 0x68dcff, 0.8)
      .setDepth(18);
    this.companionRing = this.add
      .ellipse(this.companion.x, this.companion.y - 7, 68, 15, 0xf6c43c, 0.08)
      .setStrokeStyle(2, 0xf6c43c, 0.42)
      .setDepth(17);

    this.physics.add.collider(this.player, this.platforms);
  }

  private createObjects(): void {
    createSensorZone(this, LEVEL_1_SENSORS.demand);
    createSensorZone(this, LEVEL_1_SENSORS.energyHub);
    createSensorZone(this, LEVEL_1_SENSORS.partner);
    createSensorZone(this, LEVEL_1_SENSORS.end);

    this.add
      .rectangle(LEVEL_1_SENSORS.demand.x, LEVEL_1_SENSORS.demand.y + 76, 132, 16, 0x092f4b, 0.9)
      .setStrokeStyle(2, 0x68dcff, 0.5)
      .setDepth(5);
    this.add.circle(LEVEL_1_SENSORS.demand.x, LEVEL_1_SENSORS.demand.y, 62, 0x092f4b, 0.38).setDepth(6);
    this.demandMarker = this.add
      .circle(LEVEL_1_SENSORS.demand.x, LEVEL_1_SENSORS.demand.y, 42, 0xff4f66, 0.85)
      .setStrokeStyle(4, 0xffffff, 0.72)
      .setDepth(8);
    this.add
      .text(LEVEL_1_SENSORS.demand.x, LEVEL_1_SENSORS.demand.y + 1, "!", {
        fontFamily: "Inter, PingFang SC, Microsoft YaHei, sans-serif",
        fontSize: "44px",
        color: "#ffffff",
        fontStyle: "900",
      })
      .setOrigin(0.5)
      .setDepth(9);
    createWorldLabel(this, LEVEL_1_SENSORS.demand.x, LEVEL_1_SENSORS.demand.y - 72, LEVEL_1_SENSORS.demand.label);

    this.add
      .rectangle(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y + 82, 176, 18, 0x062442, 0.94)
      .setStrokeStyle(2, 0x68dcff, 0.56)
      .setDepth(5);
    this.add
      .rectangle(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y, 146, 132, 0x06345d, 0.96)
      .setStrokeStyle(4, 0x68dcff, 0.86)
      .setDepth(6);
    this.add.rectangle(LEVEL_1_SENSORS.energyHub.x - 52, LEVEL_1_SENSORS.energyHub.y - 24, 28, 44, 0x0b8ee8, 0.72).setDepth(7);
    this.add.rectangle(LEVEL_1_SENSORS.energyHub.x + 52, LEVEL_1_SENSORS.energyHub.y - 24, 28, 44, 0x0b8ee8, 0.72).setDepth(7);
    this.energyCore = this.add
      .circle(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y, 36, 0xf6c43c, 0.9)
      .setDepth(7);
    this.add
      .rectangle(LEVEL_1_SENSORS.energyHub.x - 56, LEVEL_1_SENSORS.energyHub.y + 78, 112, 12, 0x03182a, 0.78)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0x68dcff, 0.46)
      .setDepth(8);
    this.energyFill = this.add
      .rectangle(LEVEL_1_SENSORS.energyHub.x - 56, LEVEL_1_SENSORS.energyHub.y + 78, 0, 10, 0x68dcff)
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

    this.add
      .rectangle(LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y + 82, 156, 16, 0x062442, 0.88)
      .setStrokeStyle(2, 0x68dcff, 0.54)
      .setDepth(5);
    this.add.circle(LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y, 70, 0x062442, 0.36).setDepth(6);
    this.partnerMarker = this.add
      .circle(LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y, 48, 0x0d6ed0, 0.82)
      .setStrokeStyle(4, 0x68dcff, 0.9)
      .setDepth(8);
    this.add.circle(LEVEL_1_SENSORS.partner.x - 18, LEVEL_1_SENSORS.partner.y - 8, 8, 0x68dcff, 0.95).setDepth(9);
    this.add.circle(LEVEL_1_SENSORS.partner.x + 18, LEVEL_1_SENSORS.partner.y - 8, 8, 0xf6c43c, 0.95).setDepth(9);
    this.add.rectangle(LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y + 18, 54, 8, 0xf4fbff, 0.86).setDepth(9);
    createWorldLabel(this, LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y - 80, LEVEL_1_SENSORS.partner.label);

    this.robot = this.createRobot(LEVEL_1_SENSORS.partner.x + 150, LEVEL_1_SENSORS.partner.y + 74);
    this.robot.setVisible(false);
    this.partnerLine = this.add.graphics().setDepth(8);

    this.add
      .rectangle(LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y + 82, 154, 18, 0x062442, 0.88)
      .setStrokeStyle(2, 0x7ee081, 0.56)
      .setDepth(5);
    this.endMarker = this.add
      .rectangle(LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y, 120, 146, 0x7ee081, 0.22)
      .setStrokeStyle(4, 0x7ee081, 0.74)
      .setDepth(8);
    this.add.circle(LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y, 34, 0x7ee081, 0.2).setStrokeStyle(3, 0xf4fbff, 0.72).setDepth(9);
    this.add.rectangle(LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y, 66, 8, 0xf4fbff, 0.86).setDepth(10);
    this.add.rectangle(LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y, 8, 66, 0xf4fbff, 0.86).setDepth(10);
    createWorldLabel(this, LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y - 92, LEVEL_1_SENSORS.end.label);

    this.badges = {
      userValue: this.createBadge("userValue"),
      fastResponse: this.createBadge("fastResponse"),
      chainCollaboration: this.createBadge("chainCollaboration"),
    };
    this.createTrainingProgressVisuals();
    this.createObjectiveArrow();
    this.createInteractionPrompt();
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

  private createObjectiveArrow(): void {
    const halo = this.add.circle(0, 0, 24, 0x041525, 0.72).setStrokeStyle(2, 0x68dcff, 0.72);
    this.objectiveArrowTriangle = this.add.triangle(0, 0, -8, -13, -8, 13, 16, 0, 0xfff0a6, 1);
    this.objectiveArrowLabel = this.add
      .text(0, -34, "", {
        fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
        fontSize: "14px",
        color: "#fff4c9",
        fontStyle: "700",
      })
      .setOrigin(0.5)
      .setStroke("#041525", 4);
    this.objectiveArrow = this.add
      .container(this.player.x, this.player.y - 178, [halo, this.objectiveArrowTriangle, this.objectiveArrowLabel])
      .setDepth(44);
    this.tweens.add({
      targets: this.objectiveArrowTriangle,
      x: 6,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  private createTrainingProgressVisuals(): void {
    this.routeProgress = this.add.graphics().setDepth(11);
    this.completionMarks = {
      demand: this.createCompletionMark(LEVEL_1_SENSORS.demand.x + 66, LEVEL_1_SENSORS.demand.y - 48, "已诊断"),
      energyHub: this.createCompletionMark(
        LEVEL_1_SENSORS.energyHub.x + 80,
        LEVEL_1_SENSORS.energyHub.y - 76,
        "已修复",
      ),
      partner: this.createCompletionMark(LEVEL_1_SENSORS.partner.x + 74, LEVEL_1_SENSORS.partner.y - 54, "已协同"),
      end: this.createCompletionMark(LEVEL_1_SENSORS.end.x + 68, LEVEL_1_SENSORS.end.y - 58, "已交付"),
    };
  }

  private createCompletionMark(x: number, y: number, label: string): Phaser.GameObjects.Container {
    const ring = this.add.circle(0, 0, 16, 0x7ee081, 0.9).setStrokeStyle(2, 0xf4fbff, 0.86);
    const check = this.add
      .text(0, -1, "✓", {
        fontFamily: "Inter, PingFang SC, Microsoft YaHei, sans-serif",
        fontSize: "18px",
        color: "#041525",
        fontStyle: "900",
      })
      .setOrigin(0.5);
    const text = this.add
      .text(0, 27, label, {
        fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
        fontSize: "13px",
        color: "#b9ffc1",
        fontStyle: "800",
      })
      .setOrigin(0.5)
      .setStroke("#041525", 4);
    return this.add.container(x, y, [ring, check, text]).setDepth(22).setVisible(false).setAlpha(0.96);
  }

  private createInteractionPrompt(): void {
    this.interactionPromptBg = this.add
      .rectangle(0, 0, 128, 32, 0x041525, 0.86)
      .setStrokeStyle(2, 0xfff0a6, 0.82);
    this.interactionPromptText = this.add
      .text(0, 0, "", {
        fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
        fontSize: "15px",
        color: "#fff4c9",
        fontStyle: "800",
      })
      .setOrigin(0.5)
      .setStroke("#041525", 3);
    this.interactionPrompt = this.add
      .container(0, 0, [this.interactionPromptBg, this.interactionPromptText])
      .setDepth(46)
      .setVisible(false);
  }

  private revealScanClues(): void {
    if (this.scanClues.length > 0) return;
    const clues = [
      { label: "气", x: LEVEL_1_SENSORS.demand.x + 84, y: LEVEL_1_SENSORS.demand.y - 76, color: 0x68dcff },
      { label: "水", x: LEVEL_1_SENSORS.demand.x + 168, y: LEVEL_1_SENSORS.demand.y - 36, color: 0x70e6ff },
      { label: "能", x: LEVEL_1_SENSORS.demand.x + 252, y: LEVEL_1_SENSORS.demand.y - 76, color: 0xf6c43c },
    ];

    this.scanClues = clues.map((clue, index) => {
      const ring = this.add.circle(0, 0, 20, clue.color, 0.2).setStrokeStyle(3, clue.color, 0.95);
      const dot = this.add.circle(0, 0, 9, clue.color, 1);
      const text = this.add
        .text(0, 0, clue.label, {
          fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
          fontSize: "14px",
          color: "#041525",
          fontStyle: "900",
        })
        .setOrigin(0.5);
      const clueNode = this.add.container(clue.x, clue.y + 14, [ring, dot, text]).setAlpha(0).setDepth(21);
      this.tweens.add({
        targets: clueNode,
        alpha: 1,
        y: clue.y,
        delay: index * 120,
        duration: 320,
        ease: "Back.easeOut",
      });
      this.tweens.add({
        targets: ring,
        scale: 1.28,
        alpha: 0.46,
        delay: index * 120,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
      return clueNode;
    });
  }

  private createHud(): void {
    const hudRoot = document.getElementById("hud-root");
    if (!hudRoot) throw new Error("Missing #hud-root");
    this.hud = new HudController(hudRoot, (action) => this.handleAction(action));
    this.hud.update(toHudState(this.bridge.state, "", this.getActionStatus()));
  }

  private createMissionBriefing(): void {
    const hudRoot = document.getElementById("hud-root");
    if (!hudRoot) throw new Error("Missing #hud-root");
    this.disposeMissionBriefing = renderMissionBriefing(hudRoot, () => this.startMission());
  }

  private startMission(): void {
    if (this.missionStarted) return;
    this.missionStarted = true;
    this.disposeMissionBriefing?.();
    this.disposeMissionBriefing = undefined;
    document.body.tabIndex = -1;
    document.body.focus({ preventScroll: true });
  }

  private createInput(): void {
    window.addEventListener("keydown", this.handleWindowKeyDown, { passive: false });
    window.addEventListener("keyup", this.handleWindowKeyUp, { passive: false });
    window.addEventListener("blur", this.handleWindowBlur);
  }

  private showCulturePulse(pulse: CulturePulse): void {
    this.hud?.showCulturePulse(pulse);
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
    this.updateCharacterRings(active);

    if (this.mobileMoveMs > 0) {
      this.mobileMoveMs = Math.max(0, this.mobileMoveMs - delta);
    }

    if (this.sceneHintMs > 0) {
      this.sceneHintMs = Math.max(0, this.sceneHintMs - delta);
      if (this.sceneHintMs === 0) this.sceneHint = "";
    }
  }

  private handleAction(action: InputAction): void {
    if (!this.missionStarted) return;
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
    if (action === "jump") this.queueJump();
    if (action === "scan") this.tryScan();
    if (action === "switchCharacter") this.switchCharacter();
    if (action === "interact") {
      this.tryAction();
    }
  }

  private readonly handleWindowKeyDown = (event: KeyboardEvent): void => {
    if (!isHandledKeyCode(event.code)) return;

    if (!this.missionStarted) {
      if (event.code === "Enter" || event.code === "Space") {
        event.preventDefault();
        this.startMission();
      }
      return;
    }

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

    if (event.code === "ArrowUp" || event.code === "KeyW") {
      this.queueJump();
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
    const active = this.bridge.state.activeCharacter;
    this.updateCharacterRings(active);
    this.activeRing.setScale(1);
    this.tweens.add({
      targets: this.activeRing,
      scaleX: 1.32,
      scaleY: 1.32,
      alpha: 0.86,
      duration: 110,
      yoyo: true,
      ease: "Sine.easeInOut",
    });
    this.setSceneHint(`切换为${CHARACTERS[active].name}：${CHARACTERS[active].role}`);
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
    this.jumpBufferMs = 0;
    this.coyoteMs = 0;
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
      this.revealScanClues();
      this.showCulturePulse({
        title: "用户价值",
        message: "先扫描用户需求，再决定解决方案。",
        tone: "user",
      });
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
        this.showCulturePulse({
          title: "链群协同",
          message: "调动生态伙伴，一起恢复智慧家庭联动。",
          tone: "collab",
        });
        this.setSceneHint("生态伙伴节点已激活");
        playCollectFx(this, LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y, 0x68dcff);
      }
      return;
    }

    if (this.isNearSensor("end") && canFinishLevel(this.bridge.state) && !this.deliveryStarted) {
      this.deliveryStarted = true;
      if (this.bridge.finish()) {
        this.heldKeys.clear();
        this.player.setVelocityX(0);
        this.showCulturePulse({
          title: "交付闭环",
          message: "需求、响应、协同完成闭环，进入培训复盘。",
          tone: "success",
        });
        this.setSceneHint("智慧家庭联动恢复，交付完成");
        this.cameras.main.flash(260, 126, 224, 129, false);
        playCollectFx(this, LEVEL_1_SENSORS.end.x, LEVEL_1_SENSORS.end.y, 0x7ee081);
        this.time.delayedCall(540, () => {
          this.scene.start("ResultScene", { result: buildResultData(this.bridge.state) });
        });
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
        this.showCulturePulse({
          title: "快速响应",
          message: "海尔弟弟在黄金时间内完成关键维修。",
          tone: "speed",
        });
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
        if (badgeId === "userValue") {
          this.showCulturePulse({
            title: "用户价值徽章",
            message: "扫描需求节点后行动，用户价值被记录。",
            tone: "user",
          });
        }
        if (badgeId === "chainCollaboration") {
          this.showCulturePulse({
            title: "链群协同徽章",
            message: "伙伴节点协作完成，协同交付被记录。",
            tone: "collab",
          });
        }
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
    this.scanClues.forEach((clue) => clue.setVisible(state.scannedClues.length > 0 && state.objective !== "result"));

    this.energyFill.width = Math.max(1, Math.min(112, state.energyHubRepair * 1.12));
    this.energyFill.setFillStyle(state.energyHubRepair >= 100 ? 0x7ee081 : 0x68dcff, 0.95);
    this.energyPercentLabel
      .setText(`维修 ${Math.round(state.energyHubRepair)}%`)
      .setColor(state.energyHubRepair >= 100 ? "#7ee081" : "#dff8ff")
      .setVisible(state.objective === "repairEnergyHub");
    this.updateInteractionHighlights();
    this.updateObjectiveArrow();
    this.updateInteractionPrompt();
    this.updateTrainingProgressVisuals();
    this.playEnergyCompleteFxOnce();

    this.partnerLine.clear();
    if (state.partnerNodeActive) {
      this.partnerLine.lineStyle(5, 0x68dcff, 0.9);
      this.partnerLine.beginPath();
      this.partnerLine.moveTo(LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y);
      this.partnerLine.lineTo(LEVEL_1_SENSORS.energyHub.x, LEVEL_1_SENSORS.energyHub.y);
      this.partnerLine.strokePath();
      this.partnerLine.lineStyle(2, 0xf6c43c, 0.74);
      this.partnerLine.strokeCircle(LEVEL_1_SENSORS.partner.x, LEVEL_1_SENSORS.partner.y, 68);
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

  private queueJump(): void {
    this.jumpBufferMs = this.jumpBufferWindowMs;
  }

  private updateJumpAssist(delta: number): void {
    if (this.jumpBufferMs > 0) {
      this.jumpBufferMs = Math.max(0, this.jumpBufferMs - delta);
    }

    if (this.player.body?.blocked.down) {
      this.coyoteMs = this.coyoteWindowMs;
    } else if (this.coyoteMs > 0) {
      this.coyoteMs = Math.max(0, this.coyoteMs - delta);
    }

    if (this.jumpBufferMs <= 0 || this.coyoteMs <= 0) return;
    this.player.setVelocityY(this.jumpVelocity);
    this.jumpBufferMs = 0;
    this.coyoteMs = 0;
  }

  private updateCharacterRings(active: CharacterId): void {
    const activeColor = active === "brotherBlue" ? 0x68dcff : 0xf6c43c;
    const companionColor = active === "brotherBlue" ? 0xf6c43c : 0x68dcff;

    this.activeRing
      .setPosition(this.player.x, this.player.y - 7)
      .setFillStyle(activeColor, 0.18)
      .setStrokeStyle(3, activeColor, 0.8);
    this.companionRing
      .setPosition(this.companion.x, this.companion.y - 7)
      .setFillStyle(companionColor, 0.08)
      .setStrokeStyle(2, companionColor, 0.42);
  }

  private updateTrainingProgressVisuals(): void {
    const state = this.bridge.state;
    const demandDone = state.scannedClues.length > 0 || state.collectedBadges.includes("userValue");
    const energyDone = state.energyHubRepair >= 100 || state.collectedBadges.includes("fastResponse");
    const partnerDone = state.partnerNodeActive || state.collectedBadges.includes("chainCollaboration");
    const endDone = state.objective === "result" || this.deliveryStarted;

    this.completionMarks.demand.setVisible(demandDone);
    this.completionMarks.energyHub.setVisible(energyDone);
    this.completionMarks.partner.setVisible(partnerDone);
    this.completionMarks.end.setVisible(endDone);

    const points = [
      { x: LEVEL_1_SENSORS.demand.x + 44, y: 604 },
      { x: LEVEL_1_SENSORS.energyHub.x, y: 604 },
      { x: LEVEL_1_SENSORS.partner.x, y: 604 },
      { x: LEVEL_1_SENSORS.end.x - 44, y: 604 },
    ];

    this.routeProgress.clear();
    this.routeProgress.lineStyle(5, 0x041525, 0.44);
    this.routeProgress.beginPath();
    this.routeProgress.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach((point) => this.routeProgress.lineTo(point.x, point.y));
    this.routeProgress.strokePath();

    const completedSegments = [state.collectedBadges.includes("userValue"), energyDone, partnerDone];
    completedSegments.forEach((completed, index) => {
      if (!completed) return;
      this.routeProgress.lineStyle(6, index === 1 ? 0xf6c43c : 0x68dcff, 0.78);
      this.routeProgress.beginPath();
      this.routeProgress.moveTo(points[index].x, points[index].y);
      this.routeProgress.lineTo(points[index + 1].x, points[index + 1].y);
      this.routeProgress.strokePath();
    });
  }

  private updateObjectiveArrow(): void {
    const target = this.getObjectiveTarget(this.bridge.state.objective);
    const deltaX = target.x - this.player.x;
    const distance = Math.abs(deltaX);
    const visible = !this.deliveryStarted && this.bridge.state.objective !== "result" && distance > 150;
    this.objectiveArrow.setVisible(visible);
    if (!visible) return;

    this.objectiveArrow.setPosition(
      this.player.x + Phaser.Math.Clamp(deltaX, -86, 86),
      this.player.y - 178,
    );
    this.objectiveArrowTriangle.setRotation(deltaX >= 0 ? 0 : Math.PI);
    this.objectiveArrowLabel.setText(target.label);
  }

  private updateInteractionPrompt(): void {
    const prompt = this.getInteractionPrompt();
    this.interactionPrompt.setVisible(Boolean(prompt));
    if (!prompt) return;

    this.interactionPrompt.setPosition(prompt.x, prompt.y);
    this.interactionPromptText.setText(prompt.text);
    this.interactionPromptBg.setDisplaySize(Math.max(128, this.interactionPromptText.width + 34), 34);
  }

  private getInteractionPrompt(): { text: string; x: number; y: number } | undefined {
    if (this.deliveryStarted) return undefined;
    const state = this.bridge.state;

    if (state.objective === "receiveNeed" && this.isNearSensor("demand")) {
      const text = state.activeCharacter === "brotherBlue" ? "Space 扫描需求" : "Tab 切换哥哥";
      return { text, x: LEVEL_1_SENSORS.demand.x, y: LEVEL_1_SENSORS.demand.y - 122 };
    }
    if (state.objective === "collectUserValue" && this.badges.userValue.visible && this.isNearBadge(this.badges.userValue)) {
      return { text: "收集 用户价值", x: this.badges.userValue.x, y: this.badges.userValue.y - 70 };
    }
    if (state.objective === "repairEnergyHub" && this.isNearSensor("energyHub")) {
      const text = state.activeCharacter === "brotherYellow" ? "按住 E 维修" : "Tab 切换弟弟";
      return { text, x: LEVEL_1_SENSORS.energyHub.x, y: LEVEL_1_SENSORS.energyHub.y - 124 };
    }
    if (
      state.objective === "collectFastResponse" &&
      this.badges.fastResponse.visible &&
      this.isNearBadge(this.badges.fastResponse)
    ) {
      return { text: "收集 快速响应", x: this.badges.fastResponse.x, y: this.badges.fastResponse.y - 70 };
    }
    if (state.objective === "activatePartner" && this.isNearSensor("partner")) {
      return { text: "E 协同伙伴", x: LEVEL_1_SENSORS.partner.x, y: LEVEL_1_SENSORS.partner.y - 122 };
    }
    if (
      state.objective === "collectCollaboration" &&
      this.badges.chainCollaboration.visible &&
      this.isNearBadge(this.badges.chainCollaboration)
    ) {
      return { text: "收集 链群协同", x: this.badges.chainCollaboration.x, y: this.badges.chainCollaboration.y - 70 };
    }
    if (state.objective === "restoreSmartHome" && this.isNearSensor("end")) {
      return { text: "E 提交交付", x: LEVEL_1_SENSORS.end.x, y: LEVEL_1_SENSORS.end.y - 132 };
    }
    return undefined;
  }

  private getObjectiveTarget(objective: ObjectiveId): { x: number; y: number; label: string } {
    if (objective === "receiveNeed" || objective === "scanNeed") {
      return { ...LEVEL_1_SENSORS.demand, label: "需求" };
    }
    if (objective === "collectUserValue") {
      return { ...LEVEL_1_BADGE_POSITIONS.userValue, label: "用户徽章" };
    }
    if (objective === "repairEnergyHub") {
      return { ...LEVEL_1_SENSORS.energyHub, label: "能源中枢" };
    }
    if (objective === "collectFastResponse") {
      return { ...LEVEL_1_BADGE_POSITIONS.fastResponse, label: "快速徽章" };
    }
    if (objective === "activatePartner") {
      return { ...LEVEL_1_SENSORS.partner, label: "伙伴节点" };
    }
    if (objective === "collectCollaboration") {
      return { ...LEVEL_1_BADGE_POSITIONS.chainCollaboration, label: "协同徽章" };
    }
    return { ...LEVEL_1_SENSORS.end, label: "交付终点" };
  }

  private updateInteractionHighlights(): void {
    const state = this.bridge.state;
    const demandReady = this.isNearSensor("demand") && state.objective === "receiveNeed";
    const energyReady = this.isNearSensor("energyHub") && state.objective === "repairEnergyHub";
    const partnerReady = this.isNearSensor("partner") && state.objective === "activatePartner";
    const endReady = this.isNearSensor("end") && state.objective === "restoreSmartHome";
    const demandScanned = state.scannedClues.length > 0;
    const energyFixed = state.energyHubRepair >= 100;
    const endActive = state.objective === "restoreSmartHome" || this.deliveryStarted;

    this.demandMarker
      .setFillStyle(demandScanned ? 0x68dcff : 0xff4f66, demandReady ? 0.95 : 0.82)
      .setScale(demandReady ? 1.2 : 1)
      .setAlpha(demandReady ? 1 : 0.78)
      .setStrokeStyle(demandReady ? 7 : 4, demandReady ? 0xfff0a6 : 0xffffff, demandReady ? 1 : 0.72);
    this.energyCore
      .setFillStyle(energyFixed ? 0x7ee081 : 0xf6c43c, energyReady ? 1 : 0.9)
      .setScale(energyReady ? 1.22 : 1)
      .setAlpha(energyReady ? 1 : 0.9)
      .setStrokeStyle(energyReady ? 6 : 0, 0xffffff, energyReady ? 0.92 : 0);
    this.partnerMarker
      .setFillStyle(state.partnerNodeActive ? 0x7ee081 : 0x0d6ed0, partnerReady ? 0.95 : 0.82)
      .setScale(partnerReady ? 1.2 : 1)
      .setAlpha(partnerReady ? 1 : 0.82)
      .setStrokeStyle(partnerReady ? 7 : 4, partnerReady ? 0xfff0a6 : 0x68dcff, partnerReady ? 1 : 0.9);
    this.endMarker
      .setFillStyle(0x7ee081, this.deliveryStarted ? 0.58 : endActive ? 0.36 : 0.22)
      .setScale(endReady ? 1.12 : 1)
      .setAlpha(this.deliveryStarted ? 0.62 : endReady ? 0.46 : 0.26)
      .setStrokeStyle(endReady ? 7 : 4, endReady ? 0xfff0a6 : 0x7ee081, endActive ? 0.9 : 0.74);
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
      missionStarted: this.missionStarted,
    };
  }

  shutdown(): void {
    window.removeEventListener("keydown", this.handleWindowKeyDown);
    window.removeEventListener("keyup", this.handleWindowKeyUp);
    window.removeEventListener("blur", this.handleWindowBlur);
    this.heldKeys.clear();
    this.disposeMissionBriefing?.();
    this.disposeMissionBriefing = undefined;
    this.disposePausePanel?.();
    this.disposePausePanel = undefined;
    this.missionStarted = false;
    this.isPaused = false;
    this.hud?.destroy();
    const debugWindow = window as typeof window & {
      __HAIER_DEBUG__?: unknown;
    };
    delete debugWindow.__HAIER_DEBUG__;
  }
}
