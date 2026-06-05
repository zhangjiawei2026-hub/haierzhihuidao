import { BADGES, LEVEL_1_BADGES } from "../../game/content/badges";
import type { InputAction } from "../../game/input/actions";
import type { BadgeId } from "../../game/simulation/state";
import type { HudState, TrainingProgressStepId } from "./hudState";

const BADGE_IMAGE: Record<BadgeId, string> = {
  userValue: "/assets/runtime/badge-user-value.png",
  fastResponse: "/assets/runtime/badge-fast-response.png",
  chainCollaboration: "/assets/runtime/badge-chain-collaboration.png",
};

interface BadgeSlotRefs {
  slot: HTMLElement;
  earned: boolean | undefined;
}

export interface CulturePulse {
  title: string;
  message: string;
  tone: "user" | "speed" | "collab" | "success";
}

/**
 * Renders the in-level HUD once as a stable DOM skeleton, then performs
 * targeted node updates each frame. This avoids tearing down and rebuilding
 * the whole tree (which thrashes layout, recreates badge <img> nodes, and
 * spams screen readers). Live regions are scoped to the objective and hint
 * so only meaningful changes are announced.
 */
export class HudController {
  private holdTimer: number | undefined;
  private culturePulseTimer: number | undefined;

  private heroAvatar!: HTMLElement;
  private heroName!: HTMLElement;
  private heroRole!: HTMLElement;
  private objectiveLabel!: HTMLElement;
  private actionStatus!: HTMLElement;
  private satisfactionValue!: HTMLElement;
  private satisfactionBar!: HTMLElement;
  private timerValue!: HTMLElement;
  private timerBar!: HTMLElement;
  private scanButton!: HTMLButtonElement;
  private hintEl!: HTMLElement;
  private culturePulseEl!: HTMLElement;
  private badgeSlots = new Map<BadgeId, BadgeSlotRefs>();
  private progressSteps = new Map<TrainingProgressStepId, HTMLElement>();

  private last: Partial<{
    activeCharacter: HudState["activeCharacter"];
    activeCharacterName: string;
    activeCharacterRole: string;
    objectiveLabel: string;
    actionStatus: string;
    satisfaction: number;
    responseTimeMs: number;
    timerClass: string;
    scanEnabled: boolean;
    hint: string;
    progressSignature: string;
  }> = {};

  constructor(
    private readonly root: HTMLElement,
    private readonly onAction: (action: InputAction) => void,
  ) {
    this.buildSkeleton();
    this.root.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("pointerup", this.handlePointerUp);
    window.addEventListener("pointercancel", this.handlePointerUp);
  }

  destroy(): void {
    this.root.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("pointerup", this.handlePointerUp);
    window.removeEventListener("pointercancel", this.handlePointerUp);
    this.clearHold();
    this.clearCulturePulse();
    this.badgeSlots.clear();
    this.progressSteps.clear();
    this.last = {};
    this.root.innerHTML = "";
  }

  hide(): void {
    this.clearHold();
    this.clearCulturePulse();
    this.badgeSlots.clear();
    this.progressSteps.clear();
    this.last = {};
    this.root.innerHTML = "";
  }

  private buildSkeleton(): void {
    const badgeHtml = LEVEL_1_BADGES.map((id) => {
      const badge = BADGES[id];
      return `<div class="badge-slot" data-badge="${id}" title="${badge.label}"></div>`;
    }).join("");
    const progressHtml = [
      ["need", "需求"],
      ["response", "响应"],
      ["collab", "协同"],
      ["delivery", "交付"],
    ]
      .map(
        ([id, label]) => `
          <div class="training-step" data-progress="${id}">
            <i></i><span>${label}</span>
          </div>
        `,
      )
      .join("");

    this.root.innerHTML = `
      <div class="hud">
        <div class="hud-top">
          <section class="hud-panel hero-panel">
            <div class="hero-main">
              <div class="hero-avatar" data-ref="avatar"></div>
              <div>
                <strong data-ref="heroName"></strong>
                <span data-ref="heroRole"></span>
              </div>
            </div>
            <button class="hero-pause" type="button" data-action="pause" aria-label="暂停">Ⅱ</button>
          </section>
          <section class="objective-chip">
            <small>当前目标</small>
            <strong data-ref="objective" aria-live="polite"></strong>
            <em data-ref="actionStatus"></em>
            <div class="training-steps" aria-label="培训闭环进度">${progressHtml}</div>
            <div class="desktop-keymap" aria-label="键盘操作提示">
              <span><kbd>A/D</kbd>移动</span>
              <span><kbd>W</kbd>跳跃</span>
              <span><kbd>Space</kbd>扫描</span>
              <span><kbd>E</kbd>互动</span>
              <span><kbd>Tab</kbd>切换</span>
              <span><kbd>Esc</kbd>暂停</span>
            </div>
            <div class="hint" data-ref="hint" role="status" aria-live="polite"></div>
          </section>
          <section class="meters">
            <div class="hud-panel meter">
              <div class="meter-row"><span>满意度</span><strong data-ref="satisfaction"></strong></div>
              <div class="bar" data-ref="satisfactionBar"><i></i></div>
            </div>
            <div class="hud-panel meter">
              <div class="meter-row"><span>响应时间</span><strong data-ref="timer"></strong></div>
              <div class="bar timer" data-ref="timerBar"><i></i></div>
            </div>
          </section>
        </div>
        <div class="culture-pulse" data-ref="culturePulse" role="status" aria-live="polite"></div>
        <div class="badge-rail" aria-label="文化徽章">${badgeHtml}</div>
        <div class="control-dock" aria-label="能力按钮">
          <div class="control-cluster move-cluster">
            <button type="button" data-action="moveLeft" aria-label="左移">←</button>
            <button type="button" data-action="moveRight" aria-label="右移">→</button>
            <button type="button" data-action="jump">跳跃</button>
          </div>
          <div class="control-cluster action-cluster">
            <button type="button" data-action="scan" data-ref="scan">扫描</button>
            <button type="button" data-action="interact">互动</button>
            <button type="button" data-action="switchCharacter">切换</button>
          </div>
        </div>
      </div>
    `;

    const ref = (name: string): HTMLElement => {
      const el = this.root.querySelector<HTMLElement>(`[data-ref="${name}"]`);
      if (!el) throw new Error(`Missing HUD ref: ${name}`);
      return el;
    };

    this.heroAvatar = ref("avatar");
    this.heroName = ref("heroName");
    this.heroRole = ref("heroRole");
    this.objectiveLabel = ref("objective");
    this.actionStatus = ref("actionStatus");
    this.satisfactionValue = ref("satisfaction");
    this.satisfactionBar = ref("satisfactionBar");
    this.timerValue = ref("timer");
    this.timerBar = ref("timerBar");
    this.scanButton = ref("scan") as HTMLButtonElement;
    this.hintEl = ref("hint");
    this.culturePulseEl = ref("culturePulse");

    LEVEL_1_BADGES.forEach((id) => {
      const slot = this.root.querySelector<HTMLElement>(`[data-badge="${id}"]`);
      if (slot) this.badgeSlots.set(id, { slot, earned: undefined });
    });
    (["need", "response", "collab", "delivery"] as TrainingProgressStepId[]).forEach((id) => {
      const step = this.root.querySelector<HTMLElement>(`[data-progress="${id}"]`);
      if (step) this.progressSteps.set(id, step);
    });
  }

  update(state: HudState): void {
    if (this.last.activeCharacter !== state.activeCharacter) {
      this.heroAvatar.textContent = state.activeCharacter === "brotherBlue" ? "哥" : "弟";
      this.heroAvatar.classList.toggle("yellow", state.activeCharacter === "brotherYellow");
      this.last.activeCharacter = state.activeCharacter;
    }
    if (this.last.activeCharacterName !== state.activeCharacterName) {
      this.heroName.textContent = state.activeCharacterName;
      this.last.activeCharacterName = state.activeCharacterName;
    }
    if (this.last.activeCharacterRole !== state.activeCharacterRole) {
      this.heroRole.textContent = state.activeCharacterRole;
      this.last.activeCharacterRole = state.activeCharacterRole;
    }
    if (this.last.objectiveLabel !== state.objectiveLabel) {
      this.objectiveLabel.textContent = state.objectiveLabel;
      this.last.objectiveLabel = state.objectiveLabel;
    }
    if (this.last.actionStatus !== state.actionStatus) {
      this.actionStatus.textContent = state.actionStatus;
      this.last.actionStatus = state.actionStatus;
    }

    const satisfaction = Math.round(state.satisfaction);
    if (this.last.satisfaction !== satisfaction) {
      this.satisfactionValue.textContent = String(satisfaction);
      this.satisfactionBar.style.setProperty("--value", `${state.satisfaction}%`);
      this.last.satisfaction = satisfaction;
    }

    if (this.last.responseTimeMs !== state.responseTimeMs) {
      const timerValue = Math.min(100, (state.responseTimeMs / 60_000) * 100);
      this.timerValue.textContent = formatTime(state.responseTimeMs);
      this.timerBar.style.setProperty("--value", `${timerValue}%`);
      this.last.responseTimeMs = state.responseTimeMs;
    }

    const timerClass = state.responseTimerZone === "red" ? "red" : "";
    if (this.last.timerClass !== timerClass) {
      this.timerBar.classList.toggle("red", timerClass === "red");
      this.last.timerClass = timerClass;
    }

    if (this.last.scanEnabled !== state.scanEnabled) {
      this.scanButton.disabled = !state.scanEnabled;
      this.last.scanEnabled = state.scanEnabled;
    }

    const hintText =
      state.hint +
      (state.repairProgress > 0 && state.repairProgress < 100
        ? ` · 维修 ${Math.round(state.repairProgress)}%`
        : "");
    if (this.last.hint !== hintText) {
      this.hintEl.textContent = hintText;
      this.last.hint = hintText;
    }

    this.updateBadges(state.badges);
    this.updateTrainingProgress(state);
  }

  private updateTrainingProgress(state: HudState): void {
    const signature = state.progressSteps.map((step) => `${step.id}:${step.status}`).join("|");
    if (this.last.progressSignature === signature) return;
    this.last.progressSignature = signature;

    state.progressSteps.forEach((step) => {
      const el = this.progressSteps.get(step.id);
      if (!el) return;
      el.classList.toggle("active", step.status === "active");
      el.classList.toggle("done", step.status === "done");
      el.classList.toggle("locked", step.status === "locked");
      el.setAttribute("aria-current", step.status === "active" ? "step" : "false");
    });
  }

  showCulturePulse(pulse: CulturePulse): void {
    this.clearCulturePulse();
    this.culturePulseEl.className = `culture-pulse show ${pulse.tone}`;
    this.culturePulseEl.innerHTML = `<strong>${pulse.title}</strong><span>${pulse.message}</span>`;
    this.culturePulseTimer = window.setTimeout(() => {
      this.culturePulseEl.className = "culture-pulse";
      this.culturePulseEl.textContent = "";
      this.culturePulseTimer = undefined;
    }, 2_800);
  }

  private updateBadges(earnedBadges: BadgeId[]): void {
    this.badgeSlots.forEach((refs, id) => {
      const earned = earnedBadges.includes(id);
      if (refs.earned === earned) return;
      refs.earned = earned;
      const badge = BADGES[id];
      refs.slot.classList.toggle("earned", earned);
      refs.slot.innerHTML = earned
        ? `<img src="${BADGE_IMAGE[id]}" alt="${badge.label}" />`
        : `<span>${badge.label.slice(0, 2)}</span>`;
    });
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    const target = event.target instanceof Element ? event.target.closest("[data-action]") : null;
    if (!(target instanceof HTMLButtonElement)) return;
    if (target.disabled) return;
    const action = target.dataset.action as InputAction | undefined;
    if (!action) return;
    event.preventDefault();
    this.onAction(action);
    this.restoreGameFocus(target);
    window.setTimeout(() => this.restoreGameFocus(target), 0);
    if (action === "moveLeft" || action === "moveRight") {
      this.clearHold();
      this.holdTimer = window.setInterval(() => this.onAction(action), 80);
    }
  };

  private readonly handlePointerUp = (): void => {
    this.clearHold();
  };

  private clearHold(): void {
    if (this.holdTimer !== undefined) {
      window.clearInterval(this.holdTimer);
      this.holdTimer = undefined;
    }
  }

  private clearCulturePulse(): void {
    if (this.culturePulseTimer !== undefined) {
      window.clearTimeout(this.culturePulseTimer);
      this.culturePulseTimer = undefined;
    }
  }

  private restoreGameFocus(button: HTMLButtonElement): void {
    button.blur();
    document.body.tabIndex = -1;
    document.body.focus({ preventScroll: true });
  }
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}
