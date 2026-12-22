# 骰子游戏 (Dice Game)

基于 React + TypeScript + Vite 的 3D 掷骰子投注演示项目。  
页面分为庄家区、3D 骰子结果区、玩家区，支持多人下注、自动结算、历史记录与本地会话恢复。

## 功能概览

- 3D 骰子投掷（`@3d-dice/dice-box`）
- 庄家资金管理与回合状态（下注中 / 投掷中）
- 多玩家管理（新增玩家、下注、注资）
- 13 种玩法与赔率结算
- 玩家上局结果、总盈亏与历史记录展示
- `localStorage` 自动持久化，刷新后可恢复游戏进度

## 技术栈

- React 19
- TypeScript
- Vite（`rolldown-vite`）
- ESLint
- `@3d-dice/dice-box`

## 快速开始

### 环境要求

- Node.js 18+（建议使用 LTS）
- npm / yarn / pnpm

### 安装依赖

```bash
npm install
```

### 启动开发环境

```bash
npm run dev
```

默认访问地址：`http://localhost:5173`

### 构建生产包

```bash
npm run build
```

构建产物输出到 `dist/` 目录。

### 本地预览生产包

```bash
npm run preview
```

## 发布到 GitHub Pages

仓库包含 GitHub Actions 部署工作流。将代码推送到 `master` 或 `main` 分支后，工作流会按仓库名称设置资源路径、构建并发布到 GitHub Pages。

首次发布前，在仓库 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions**。当前仓库名为 `dice-game`，因此默认地址是 `https://jianghenet.github.io/dice-game/`。若希望地址为 `https://jianghenet.github.io/dice/`，需要先将 GitHub 仓库重命名为 `dice`；工作流会自动跟随仓库名调整资源路径。

GitHub Pages 仅托管静态文件。游戏状态保存在每位访客自己的浏览器 `localStorage` 中，不会在用户或设备之间同步。

## 可用脚本

- `npm run dev`：启动开发服务器
- `npm run build`：类型检查并打包
- `npm run preview`：预览生产构建
- `npm run lint`：执行 ESLint

## 项目结构

```text
dice-game/
├── index.html
├── src/
│   ├── main.tsx                     # 应用入口，挂载庄家/结果/玩家三块 UI
│   ├── pages/
│   │   ├── zhuangjia-page.tsx       # 庄家面板
│   │   ├── dice-result-page.tsx     # 本局骰子结果展示
│   │   └── players-page.tsx         # 玩家列表、下注与注资
│   ├── types/
│   │   ├── dice-game-pannel.ts      # 游戏核心流程（回合、结算、庄家资金）
│   │   ├── player.ts                # 玩家与玩法规则定义
│   │   └── keep-session.ts          # 本地会话保存与恢复
│   ├── public/assets/themes/default # dice-box 主题资源
│   └── dice-box.d.ts                # 第三方库类型声明
├── package.json
└── vite.config.ts
```

## 游戏规则（当前实现）

项目使用 3 颗骰子，支持以下玩法：

1. 大（11~17）- 1 赔 1
2. 小（4~10）- 1 赔 1
3. 对子（至少两颗相同）- 1 赔 4
4. 指定对子（至少两颗为指定点数）- 1 赔 12
5. 顺子（三颗连续）- 1 赔 5
6. 豹子（三颗相同）- 1 赔 16
7. 点数和 4/17 - 1 赔 20
8. 点数和 5/16 - 1 赔 18
9. 点数和 6/15 - 1 赔 14
10. 点数和 7/14 - 1 赔 12
11. 点数和 8/13 - 1 赔 8
12. 点数和 9/11 - 1 赔 6
13. 点数和 10/12 - 1 赔 6

结算规则说明：

- 中奖：玩家增加 `下注金额 * 赔率`，庄家扣除对应金额
- 未中奖：玩家扣除下注金额，庄家增加对应金额
- 每回合结算后会清空本局下注，并保留“上局结果”和“历史记录”

## 状态持久化

游戏状态以 `dice-game-storage` 为 key 存入 `localStorage`，主要包含：

- 玩家信息、当前下注、上局结果、历史记录
- 庄家资金
- 当前回合数与游戏状态

在页面初始化时会自动尝试恢复这些状态。

## 已知说明

- 首次进入页面会自动触发一次掷骰流程
- 项目使用内联样式，适合演示与快速迭代
- 若你在公司网络或离线环境下运行，3D 资源加载可能受外部 CDN 可用性影响