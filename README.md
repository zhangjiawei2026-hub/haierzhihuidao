# Haier Brothers Ecosystem Game

《海尔兄弟：智慧生态岛》是一个独立的新游戏策划项目，定位为全新的动作解谜培训体验。

## Project Goal

为海尔内部文化培训设计一款 3-5 分钟首关体验的 Phaser 2D 横版动作解谜游戏。玩家操控海尔哥哥与海尔弟弟，在智慧家庭岛中接收用户需求、扫描问题、维修设备、收集企业文化徽章，并通过生态伙伴协同完成服务交付。

## Locked Direction

- IP 形象：使用 `assets/reference/haier-brothers-scifi-turnaround.png` 中的科幻风格海尔兄弟设定。
- 技术路线：未来实现采用 Phaser 2D + TypeScript + Vite，DOM 负责 HUD 与培训文本。
- 第一阶段交付：完整策划、首关分镜、素材生产清单、Phaser 研发规格。
- 明确边界：本项目只设计动作解谜、扫描维修、文化徽章和协同交付体验。

## Documents

- `docs/game-design.md`：完整玩法策划。
- `docs/level-1-storyboard.md`：首关分镜与交互流程。
- `docs/asset-production-list.md`：角色、场景、UI、特效、音效需求表。
- `docs/phaser-dev-spec.md`：后续 Phaser 原型的场景、状态、输入、碰撞、结算规则。

## Assets

- `assets/reference/haier-brothers-scifi-turnaround.png`：角色三视图基准。
- `assets/reference/haier-brothers-brand-guideline-2021.pdf`：IP 使用规范参考。
- `assets/generated/haier-brothers-key-visual.png`：主视觉探索图。
- `assets/generated/haier-brothers-gameplay-screen.png`：玩法界面概念图。
- `assets/generated/haier-level1-clean-bg.png`：首关 runtime 清洁背景源图，无烘焙 HUD、文字或角色。
- `assets/generated/haier-brothers-sprite-source-transparent.png`：角色动作源图，透明背景。
- `assets/generated/haier-culture-icons-transparent.png`：企业文化徽章图集，透明背景。

## Immediate Next Step

按文档中的首关规格创建 Phaser 工程，切分角色动作源图和文化徽章图集，制作第一关可玩原型。
