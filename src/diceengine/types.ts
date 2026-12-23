import type * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';

export interface EngineDiceBoxOptions {
  container: string | HTMLElement;
  /** 单颗骰子边长（CSS px）：直接缩放骰子本体，仅在超出视窗可容纳范围时自动收敛 */
  diceSize?: number;
  /** 配色方案：ruby=红色骰子，ivory=白色骰子 */
  colorScheme?: 'ruby' | 'ivory';
  themeColor?: string;
  pipColor?: string;
  /** 物理兜底超时（ms），默认 14000 */
  maxRollMs?: number;
}

export interface EngineRoll {
  sides: number;
  dieType: string;
  groupId: number;
  rollId: number;
  theme: string;
  themeColor: string;
  value: number;
}

export interface EngineRollResult {
  qty: number;
  modifier: number;
  sides: number;
  id: number;
  value: number;
  rolls: EngineRoll[];
}

/** 骰子穿透 / 相融事件 */
export interface DiceOverlapEvent {
  type: 'dice-overlap';
  diceIndices: [number, number];
  penetration: number;
  penetrationRatio: number;
  timeMs: number;
  phase: 'rolling' | 'settling';
}

/** 投掷开始事件 */
export interface DiceRollStartEvent {
  notation: string;
  diceSize: number;
  diceCount: number;
}

export interface DieEntry {
  mesh: THREE.Mesh;
  body: RAPIER.RigidBody;
  sides: number;
}
