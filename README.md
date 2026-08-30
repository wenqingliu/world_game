# 世界游戏大全 — Demo

类似 Switch《世界游戏大全 51》的网页合集游戏 Demo。

## 当前进度

- ✅ Vite + React + TypeScript + Phaser 3 基础架构
- ✅ 大厅 UI（6 款游戏卡牌，Tailwind 极简 2D 矢量风格）
- ✅ React ↔ Phaser 桥接（useEffect 挂载/卸载，FIT 自适应）
- ✅ 通用 `BaseScene` + `TurnManager` 游戏框架
- ✅ **五子棋** 15×15 完整可玩（2 人热座、连五判定、获胜红线、重新开始）
- ⏳ 黑白棋 / 跳棋 / 21 点 / UNO / 飞镖（v1 路线，框架已就绪）

## 启动

```bash
npm install
npm run dev
```

打开 http://localhost:5173

## 目录结构

```
src/
├── hub/                 # 大厅（React）
│   ├── Hub.tsx
│   ├── GameCard.tsx
│   └── games.ts         # 游戏目录
├── games/               # 游戏运行时（Phaser）
│   ├── GameHost.tsx     # React ↔ Phaser 桥接
│   ├── phaserConfig.ts  # Phaser 配置 + Scene 路由
│   ├── shared/          # 通用游戏框架
│   │   ├── BaseScene.ts
│   │   └── TurnManager.ts
│   └── renju/           # 五子棋
│       └── RenjuScene.ts
└── state/               # 全局状态（预留，MVP 未用）
```

## 技术栈

- **构建**：Vite 5
- **UI**：React 18 + TypeScript（strict）
- **游戏运行时**：Phaser 3.80
- **样式**：Tailwind CSS 3.4
- **状态**：Zustand（已装，MVP 未启用，W1+ 用）

## 详细规划

见 [PLAN.md](./PLAN.md)。
