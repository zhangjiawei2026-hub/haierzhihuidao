# Asset Production List

## 1. Asset Policy

本项目第一阶段使用已生成素材作为视觉基准与提案资产。进入 Phaser 原型时，需要把大图拆成可加载、可碰撞、可动画的游戏素材。

角色外观必须以 `assets/reference/haier-brothers-scifi-turnaround.png` 为准：

- 哥哥：金发、蓝白科幻探险装、蓝色耳机、蓝色背包、H 标识。
- 弟弟：黑发、黄白科幻探险装、黄色耳机、黄色背包、H 标识。

## 2. Existing Assets

| 文件 | 当前用途 | 可否直接使用 | 后续处理 |
| --- | --- | --- | --- |
| `assets/reference/haier-brothers-scifi-turnaround.png` | IP 形象基准 | 可直接用于美术参考 | 不进游戏运行包 |
| `assets/reference/haier-brothers-brand-guideline-2021.pdf` | IP 规范参考 | 可直接用于品牌复核 | 不进游戏运行包 |
| `assets/generated/haier-brothers-key-visual.png` | 主视觉/菜单背景 | 可用于提案与菜单草案 | 菜单版需裁切 16:9 与移动端安全区 |
| `assets/generated/haier-brothers-gameplay-screen.png` | 玩法界面概念 | 可用于研发对齐 | 不直接进游戏，按其布局重做场景层 |
| `assets/generated/haier-level1-clean-bg.png` | 首关 runtime 背景源图 | 可用于 M0 原型 | 无烘焙 HUD、文字或角色；runtime 版本为 `public/assets/runtime/level-bg.png` |
| `assets/generated/haier-brothers-sprite-source-transparent.png` | 角色动作源图 | 不能直接作为最终动画 | 需要切分、统一帧尺寸、补走跑跳循环 |
| `assets/generated/haier-brothers-sprite-source-chromakey.png` | 抠图备份 | 备份 | 仅透明版出问题时使用 |
| `assets/generated/haier-culture-icons-transparent.png` | 文化徽章源图 | 可作为首版徽章源 | 需要切成 16 个独立 PNG |
| `assets/generated/haier-culture-icons-chromakey.png` | 抠图备份 | 备份 | 仅透明版出问题时使用 |

## 3. Character Sprites

### Required For First Playable Prototype

| 角色 | 动作 | 帧数 | 用途 | 备注 |
| --- | --- | --- | --- | --- |
| 海尔哥哥 | idle | 4 | 待机 | 蓝白装，正侧面均可，脚底锚点一致 |
| 海尔哥哥 | run | 6 | 移动 | 需要左右翻转兼容 |
| 海尔哥哥 | jump | 3 | 起跳/空中/落地 | 平台跳跃必需 |
| 海尔哥哥 | scan | 6 | 扫描 | 扫描器或手势清晰，配光束 FX |
| 海尔哥哥 | shield | 4 | 安全护盾 | 可首版简化为特效叠加 |
| 海尔弟弟 | idle | 4 | 待机 | 黄白装，体型与哥哥区别稳定 |
| 海尔弟弟 | run | 6 | 移动 | 需要左右翻转兼容 |
| 海尔弟弟 | jump | 3 | 起跳/空中/落地 | 平台跳跃必需 |
| 海尔弟弟 | repair | 8 | 维修长按 | 扳手、电火花、蹲姿动作 |
| 双人 | high-five | 6 | 协同完成 | 收集链群协同徽章时播放 |

### Production Notes

- 从源图切出首版临时帧时，统一单帧尺寸建议为 `256x256`。
- Phaser 运行时使用底部中心点作为 anchor。
- 角色碰撞盒不要等于图片边界，建议 `60x120` 左右，按最终角色比例微调。
- 首版可以用静态帧 + tween 替代完整动画，但扫描、维修、胜利三类动作必须有明显反馈。

## 4. Environment Assets

### Level 1: Smart Home Island

| 资产 | 数量 | 规格 | 说明 |
| --- | --- | --- | --- |
| 远景滨海智慧城市 | 1 | 1920x1080 | 云、海岸、城市、灯塔、智能建筑 |
| 中景智慧社区建筑 | 3-5 组 | 分层 PNG | 空调、净水、洗衣、厨房区域 |
| 前景平台 tiles | 12-18 块 | 128x128 或 256x128 | 地面、桥梁、坡道、边缘 |
| 能源中枢设备 | 1 | 512x512 | 可损坏、维修中、恢复后三状态 |
| 用户需求节点 | 1 | 256x256 | 红色异常、蓝色已识别、金色完成三状态 |
| 生态伙伴节点 | 1 | 256x256 | 未激活、可激活、已协同三状态 |
| 服务机器人 | 1 | 256x256 | 进入、维修桥梁、待机三动作 |

## 5. UI Assets

| 资产 | 数量 | 用途 | 备注 |
| --- | --- | --- | --- |
| 角色头像 | 2 | HUD 左上 | 哥哥蓝框，弟弟黄框 |
| 满意度仪表 | 1 | 右上 | 0-100，颜色从红到蓝 |
| 响应计时器 | 1 | 右上 | 蓝/黄/红三区 |
| 目标芯片 | 1 | 顶部中间 | DOM 组件，可用 CSS 实现 |
| 文化徽章 | 3 首关必需，16 总清单 | 收集与结算 | 从徽章图集切出 |
| 能力按钮 | 4 | 扫描、维修、护盾、协同 | 桌面显示键位，移动端显示按钮 |
| 结果面板 | 1 | 结算页 | DOM 组件，不进 Canvas |

## 6. Culture Badge Cut List

从 `assets/generated/haier-culture-icons-transparent.png` 切出 16 个徽章：

1. `badge-user-value.png`：用户价值，首关必需。
2. `badge-rendanheyi.png`：人单合一。
3. `badge-chain-collaboration.png`：链群协同，首关必需。
4. `badge-service-sincerity.png`：诚信服务。
5. `badge-fast-response.png`：快速响应，首关必需。
6. `badge-original-tech.png`：原创科技。
7. `badge-smart-home.png`：智慧家庭。
8. `badge-clean-air.png`：清洁空气。
9. `badge-water-purification.png`：水净化。
10. `badge-laundry-care.png`：洗护。
11. `badge-smart-kitchen.png`：智慧厨房。
12. `badge-health-shield.png`：健康守护。
13. `badge-robot-factory.png`：机器人/灯塔工厂。
14. `badge-green-energy.png`：绿色能源。
15. `badge-global-ecosystem.png`：全球生态。
16. `badge-science-compass.png`：科学知识。

## 7. FX Requirements

| 特效 | 触发 | 视觉 | 技术建议 |
| --- | --- | --- | --- |
| 扫描光束 | 哥哥扫描 | 蓝色扇形光、线索轮廓亮起 | Phaser Graphics + sprite particles |
| 维修电火花 | 弟弟维修能源中枢 | 黄色火花变少，设备由红变蓝 | 粒子发射器 + 状态贴图 |
| 徽章收集 | 触碰徽章 | 徽章飞向 HUD | Phaser tween 到屏幕坐标 |
| 伙伴连线 | 激活生态节点 | 蓝色线条连接机器人与设备 | Graphics curve + glow |
| 满意度提升 | 完成节点 | 家庭设备逐个点亮 | 局部 bloom 风格贴图或 alpha tween |

## 8. Audio Requirements

| 音频 | 数量 | 用途 |
| --- | --- | --- |
| BGM | 1 | 明亮科技冒险，90-120 秒循环 |
| 移动/跳跃 | 2 | 基础操作反馈 |
| 扫描 | 1 | 蓝色科技感上升音 |
| 维修 | 1 | 轻快工具音，不刺耳 |
| 徽章收集 | 1 | 清脆奖励音 |
| 伙伴协同 | 1 | 节点连接成功 |
| 结果页 | 1 | 满意度结算完成 |

## 9. First Prototype Asset Minimum

若要最快做出首关可玩原型，最低素材包为：

- 哥哥 idle/run/jump/scan。
- 弟弟 idle/run/jump/repair。
- 一个智慧家庭岛背景。
- 一组平台 tiles。
- 一个能源中枢设备三状态。
- 三枚徽章：用户价值、快速响应、链群协同。
- 扫描、维修、徽章收集三类 FX。
- DOM HUD，不需要额外切复杂 UI 大图。
