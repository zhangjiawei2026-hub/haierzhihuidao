import { BADGES } from "../../game/content/badges";
import type { InputAction } from "../../game/input/actions";
import type { ResultData } from "../../game/simulation/systems/scoringSystem";

export function renderResultPanel(
  root: HTMLElement,
  result: ResultData,
  onAction: (action: InputAction | "menu") => void,
): void {
  const title =
    result.rating === "excellent"
      ? "优秀交付"
      : result.rating === "passed"
        ? "达成交付"
        : "需要复盘";
  const badges = result.collectedBadges.map((id) => BADGES[id].label).join("、") || "暂无";
  const recapCards =
    result.trainingRecapItems
      ?.map((item) => {
        const badge = BADGES[item.badgeId];
        const earned = result.collectedBadges.includes(item.badgeId);
        return `
          <li class="${earned ? "earned" : "pending"}">
            <strong>${badge.label}</strong>
            <span>${item.operation}</span>
            <p>${item.culturePoint}</p>
          </li>
        `;
      })
      .join("") || result.recapLines.map((line) => `<li>${line}</li>`).join("");

  root.innerHTML = `
    <div class="result-wrap">
      <section class="result-panel">
        <h2>${title}</h2>
        <span>海尔兄弟完成智慧家庭岛交付复盘</span>
        <div class="result-grid">
          <div><span>用户满意度</span><strong>${result.satisfaction}</strong></div>
          <div><span>响应时间</span><strong>${formatTime(result.responseTimeMs)}</strong></div>
          <div><span>设备恢复率</span><strong>${result.deviceRecovery}%</strong></div>
        </div>
        <p><strong>获得徽章：</strong>${badges}</p>
        <ul class="recap-list recap-cards">${recapCards}</ul>
        <div class="result-actions">
          <button type="button" data-action="menu">返回菜单</button>
          <button type="button" data-action="interact">重玩首关</button>
        </div>
      </section>
    </div>
  `;

  root.onclick = (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-action]") : null;
    if (!(target instanceof HTMLButtonElement)) return;
    const action = target.dataset.action as InputAction | "menu" | undefined;
    if (action) onAction(action);
  };
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}
