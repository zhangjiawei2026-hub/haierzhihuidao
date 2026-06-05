export function renderMissionBriefing(root: HTMLElement, onStart: () => void): () => void {
  const previouslyFocused =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  let disposed = false;

  const overlay = document.createElement("div");
  overlay.className = "mission-wrap";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "智慧家庭岛任务简报");
  overlay.innerHTML = `
    <section class="mission-panel">
      <span>智慧家庭岛 · 首关任务</span>
      <h2>先理解需求，再完成交付</h2>
      <div class="mission-points">
        <div><strong>用户价值</strong><p>扫描用户需求节点，确认真实痛点。</p></div>
        <div><strong>快速响应</strong><p>切换海尔弟弟，限时维修能源中枢。</p></div>
        <div><strong>链群协同</strong><p>激活生态伙伴节点，恢复智慧家庭联动。</p></div>
      </div>
      <button type="button" data-mission-start>开始任务</button>
    </section>
  `;

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    overlay.removeEventListener("click", handleClick);
    overlay.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keydown", handleGlobalKeyDown);
    overlay.remove();
    previouslyFocused?.focus({ preventScroll: true });
  };

  const start = (): void => {
    if (disposed) return;
    dispose();
    onStart();
  };

  function handleClick(event: MouseEvent): void {
    const target =
      event.target instanceof Element ? event.target.closest("[data-mission-start]") : null;
    if (target instanceof HTMLButtonElement) start();
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      start();
    }
  }

  function handleGlobalKeyDown(event: KeyboardEvent): void {
    if (event.code === "Enter" || event.code === "Space") {
      event.preventDefault();
      start();
    }
  }

  overlay.addEventListener("click", handleClick);
  overlay.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keydown", handleGlobalKeyDown);
  root.appendChild(overlay);
  overlay.querySelector<HTMLButtonElement>("[data-mission-start]")?.focus();

  return dispose;
}
