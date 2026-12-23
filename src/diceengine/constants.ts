/** 骰子引擎的常量配置与基础几何数据 */

export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
export type BodyPose = { pos: Vec3; quat: Quat };

/** BoxGeometry 面顺序：+X, -X, +Y, -Y, +Z, -Z；相对面之和为 7 */
export const FACE_VALUES = [3, 4, 1, 6, 2, 5] as const;
export const FACE_NORMALS: Vec3[] = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
];

/** 两套经典配色；红身底色刻意压深，经灯光照亮后才会呈现饱满正红 */
export const DICE_PALETTES = {
  ruby: {
    bodyColor: '#b80f08',
    pipColor: () => '#fffaf0',
    emissiveIntensity: 0.04,
  },
  ivory: {
    bodyColor: '#d9cfba',
    pipColor: (value: number) => (value === 1 || value === 4 ? '#d41a0d' : '#1d4c96'),
    emissiveIntensity: 0.0,
  },
} as const;

export const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
};

// 相机固定：diceSize 只改变骰子本体尺寸，绝不通过移动相机来“假装”改变大小
export const CAMERA_DIST = 9.0;
export const CAMERA_FOV = 32;
export const GRAVITY = -12;
export const PLAYBACK_RATE = 1.2;
export const ROUND_RADIUS = 0.12; // 与 RoundedBoxGeometry 一致
export const FIXED_STEP = 1 / 120;

export const MIN_VIEWPORT_WIDTH = 280;
export const MIN_VIEWPORT_HEIGHT = 200;
export const MIN_DICE_PX = 24;
export const MAX_DICE_WIDTH_RATIO = 0.16;
export const MAX_DICE_HEIGHT_RATIO = 0.24;
