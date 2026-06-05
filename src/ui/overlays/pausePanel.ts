export type PauseAction = "resume" | "restart" | "menu";

/**
 * Renders the pause overlay into the HUD root and wires button actions.
 * The overlay behaves as a modal dialog: it auto-focuses the resume button,
 * traps Tab focus inside the panel, and restores the previously focused
 * element when disposed.
 * Returns a disposer that removes the overlay and its listeners.
 */
export function renderPausePanel(
  root: HTMLElement,
  onAction: (action: PauseAction) => void,
): () => void {
  const previouslyFocused =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const overlay = document.createElement("div");
  overlay.className = "pause-wrap";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "游戏已暂停");
  overlay.innerHTML = `
    <section class="pause-panel">
      <h2>已暂停</h2>
      <span>智慧家庭岛 · 首关训练</span>
      <div class="pause-help">
        <strong>操作与培训目标</strong>
        <p class="desktop-help">A/D 移动，W 跳跃，Space 扫描，E 互动，Tab 切换角色。</p>
        <p class="mobile-help">左侧移动和跳跃，右侧扫描、互动、切换角色。</p>
        <p>先理解用户需求，再快速维修，并通过伙伴协同完成交付。</p>
      </div>
      <div class="pause-actions">
        <button type="button" data-pause-action="resume">继续游戏</button>
        <button type="button" data-pause-action="restart">重新开始</button>
        <button type="button" data-pause-action="menu">返回菜单</button>
      </div>
    </section>
  `;

  const handleClick = (event: MouseEvent): void => {
    const target =
      event.target instanceof Element ? event.target.closest("[data-pause-action]") : null;
    if (!(target instanceof HTMLButtonElement)) return;
    const action = target.dataset.pauseAction as PauseAction | undefined;
    if (action) onAction(action);
  };

  const focusable = (): HTMLButtonElement[] =>
    Array.from(overlay.querySelectorAll<HTMLButtonElement>("[data-pause-action]"));

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Tab") return;
    const buttons = focusable();
    if (buttons.length === 0) return;
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  overlay.addEventListener("click", handleClick);
  overlay.addEventListener("keydown", handleKeyDown);
  root.appendChild(overlay);

  focusable()[0]?.focus();

  return () => {
    overlay.removeEventListener("click", handleClick);
    overlay.removeEventListener("keydown", handleKeyDown);
    overlay.remove();
    previouslyFocused?.focus({ preventScroll: true });
  };
}
