/**
 * EngineDiceBox — Three.js + Rapier3D 的可控尺寸高清矢量 3D 骰子主类。
 *
 * 架构见同目录：constants / types / textures / overlap；本文件负责场景、物理与回合流程。
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import RAPIER from '@dimforge/rapier3d-compat';

import {
  CAMERA_DIST, CAMERA_FOV, DICE_PALETTES, FACE_NORMALS, FACE_VALUES, FIXED_STEP, GRAVITY,
  MAX_DICE_HEIGHT_RATIO, MAX_DICE_WIDTH_RATIO, MIN_DICE_PX, MIN_VIEWPORT_HEIGHT,
  MIN_VIEWPORT_WIDTH, PLAYBACK_RATE, ROUND_RADIUS,
  type BodyPose, type Vec3,
} from './constants';
import type {
  DiceOverlapEvent, DiceRollStartEvent, DieEntry,
  EngineDiceBoxOptions, EngineRollResult,
} from './types';
import { createFaceMaterials } from './textures';
import { obbPenetration } from './overlap';

export class EngineDiceBox {
  onRollStart?: (event: DiceRollStartEvent) => void;
  onRollComplete?: (results: EngineRollResult[]) => void;
  onOverlap?: (event: DiceOverlapEvent) => void;

  private container: HTMLElement;
  private options: EngineDiceBoxOptions;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world?: RAPIER.World;
  private boundaries: RAPIER.RigidBody[] = [];
  private shadowFloor: THREE.Mesh;
  private envMap: THREE.Texture;
  private geometry: RoundedBoxGeometry;
  private dice: DieEntry[] = [];
  private materials?: THREE.MeshPhysicalMaterial[];
  private textureKey = '';
  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private width = 1;
  private height = 1;
  private rollStart = 0;
  private restTime = 0;
  private rolling = false;
  private correcting = false;
  private correctionStart = 0;
  private lastRollDurationMs = 0;
  private lastOverlapAt = new Map<string, number>();
  private pendingResolve?: (results: EngineRollResult[]) => void;
  private currentResults: EngineRollResult[] = [];
  private resizeObserver?: ResizeObserver;
  private corrections: Array<{
    die: DieEntry;
    fromPos: Vec3;
    toPos: Vec3;
    fromQ: THREE.Quaternion;
    toQ: THREE.Quaternion;
  }> = [];

  constructor(options: EngineDiceBoxOptions) {
    this.options = { ...options, diceSize: options.diceSize ?? 44 };
    const el = typeof options.container === 'string'
      ? document.querySelector<HTMLElement>(options.container)
      : options.container;
    if (!el) throw new Error(`EngineDiceBox: container not found: ${String(options.container)}`);
    this.container = el;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    // 程序生成的影棚环境贴图：给清漆层提供真实柔和的高光反射，不依赖外部 HDR 文件
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.65;
    pmrem.dispose();
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
    this.camera.position.set(0, CAMERA_DIST * 0.82, CAMERA_DIST * 0.57);
    this.camera.lookAt(0, 0, 0);

    // 环境光：地面反射改为中性暖灰，避免绿呢反光把红骰子染成灰褐色
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x3d352c, 0.45);
    this.scene.add(hemi);
    // 左上主光：暖白，投射柔和阴影
    const keyLeft = new THREE.DirectionalLight(0xfff4e2, 1.6);
    keyLeft.position.set(-6, 8, 4);
    keyLeft.castShadow = true;
    keyLeft.shadow.mapSize.set(1024, 1024);
    keyLeft.shadow.camera.near = 1;
    keyLeft.shadow.camera.far = 24;
    keyLeft.shadow.camera.left = -5;
    keyLeft.shadow.camera.right = 5;
    keyLeft.shadow.camera.top = 5;
    keyLeft.shadow.camera.bottom = -5;
    keyLeft.shadow.bias = -0.0005;
    keyLeft.shadow.radius = 4;
    this.scene.add(keyLeft);
    // 右上辅助光：略弱、偏中性，形成左右双高光与中间明暗层次
    const keyRight = new THREE.DirectionalLight(0xf2f6ff, 1.05);
    keyRight.position.set(6, 8, 4);
    this.scene.add(keyRight);

    this.shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.ShadowMaterial({ opacity: 0.42 })
    );
    this.shadowFloor.rotation.x = -Math.PI / 2;
    this.shadowFloor.receiveShadow = true;
    this.scene.add(this.shadowFloor);

    this.geometry = new RoundedBoxGeometry(1, 1, 1, 5, ROUND_RADIUS);
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    } else {
      window.addEventListener('resize', this.resize);
    }
  }

  /** 初始化 Rapier 物理世界、高清矢量纹理与渲染循环 */
  async init(): Promise<void> {
    await RAPIER.init();
    if (!this.world) {
      this.world = new RAPIER.World({ x: 0, y: GRAVITY, z: 0 });
      this.world.timestep = FIXED_STEP;
      this.updateBoundaries();
    }
    await this.ensureMaterials();
    this.resize();
    if (!this.rafId) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  get rollDurationMs(): number { return this.lastRollDurationMs; }

  /** 当前生效的骰子屏幕边长（CSS px） */
  get adaptiveDiceSize(): number {
    const capW = this.width * MAX_DICE_WIDTH_RATIO;
    const capH = this.height * MAX_DICE_HEIGHT_RATIO;
    return Math.max(MIN_DICE_PX, Math.min(this.options.diceSize ?? 64, Math.min(capW, capH)));
  }

  private get pixelsPerUnit(): number {
    const visiblePerDist = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV) / 2);
    return this.height / (visiblePerDist * CAMERA_DIST);
  }

  private get worldSize(): number {
    return this.adaptiveDiceSize / this.pixelsPerUnit;
  }

  updateConfig(patch: Partial<EngineDiceBoxOptions>): void {
    Object.assign(this.options, patch);
    this.resize();
    if (patch.diceSize !== undefined) this.applyDiceSize();
    if (patch.colorScheme || patch.themeColor || patch.pipColor) {
      void this.ensureMaterials().then((materials) => {
        this.dice.forEach((die) => { die.mesh.material = materials; });
      });
    }
  }

  clear(): void {
    this.resolvePending([]);
    for (const die of this.dice) {
      this.scene.remove(die.mesh);
      this.world?.removeRigidBody(die.body);
    }
    this.dice = [];
    this.rolling = false;
    this.correcting = false;
    this.corrections = [];
  }

  dispose(): void {
    this.clear();
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.resize);
    this.geometry.dispose();
    this.envMap.dispose();
    this.materials?.forEach((m) => { m.map?.dispose(); m.transmissionMap?.dispose(); m.dispose(); });
    this.world?.free();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  async roll(notation: string | string[]): Promise<EngineRollResult[]> {
    await this.init();
    const input = Array.isArray(notation) ? notation : [notation];
    const results: EngineRollResult[] = [];

    for (const expr of input) {
      const match = /^\s*(\d*)\s*d\s*(\d+)\s*([+-]\s*\d+)?\s*$/i.exec(String(expr));
      if (!match) throw new Error(`EngineDiceBox: unsupported notation "${expr}"`);
      const qty = Math.max(1, Math.min(20, Number.parseInt(match[1] || '1', 10)));
      const sides = Math.max(2, Math.min(100, Number.parseInt(match[2], 10)));
      const modifier = match[3] ? Number.parseInt(match[3].replace(/\s/g, ''), 10) : 0;
      results.push({
        qty, modifier, sides, id: 0, value: modifier,
        rolls: Array.from({ length: qty }, (_, i) => ({
          sides, dieType: `d${sides}`, groupId: 0, rollId: i,
          theme: this.options.colorScheme ?? 'ruby',
          themeColor: this.options.themeColor ?? DICE_PALETTES[this.options.colorScheme ?? 'ruby'].bodyColor,
          value: 1,
        })),
      });
    }

    this.resolvePending([]);
    this.currentResults = results;
    const sidesList = results.flatMap((r) => r.rolls.map((roll) => roll.sides));
    const startEvent: DiceRollStartEvent = {
      notation: input.join(' '),
      diceSize: this.adaptiveDiceSize,
      diceCount: sidesList.length,
    };
    this.onRollStart?.(startEvent);
    this.container.dispatchEvent(new CustomEvent<DiceRollStartEvent>('dice-roll-start', { detail: startEvent }));
    this.spawnDice(sidesList);
    return new Promise((resolve) => { this.pendingResolve = () => resolve(this.currentResults); });
  }

  private async ensureMaterials(): Promise<THREE.MeshPhysicalMaterial[]> {
    const preset = DICE_PALETTES[this.options.colorScheme ?? 'ruby'];
    const bodyColor = this.options.themeColor ?? preset.bodyColor;
    const pipColors = FACE_VALUES.map((v) =>
      this.options.pipColor ?? preset.pipColor(v)
    );
    const emissiveIntensity = this.options.themeColor ? 0.04 : preset.emissiveIntensity;
    const key = `${bodyColor}|${pipColors.join(',')}|${emissiveIntensity}`;
    if (this.materials && this.textureKey === key) return this.materials;

    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const materials = await createFaceMaterials(FACE_VALUES, bodyColor, pipColors, anisotropy, emissiveIntensity);
    this.materials?.forEach((m) => { m.map?.dispose(); m.transmissionMap?.dispose(); m.dispose(); });
    this.materials = materials;
    this.textureKey = key;
    this.dice.forEach((die) => { die.mesh.material = this.materials!; });
    return this.materials;
  }

  private resize = (): void => {
    if (!this.container.style.minWidth) this.container.style.minWidth = `${MIN_VIEWPORT_WIDTH}px`;
    if (!this.container.style.minHeight) this.container.style.minHeight = `${MIN_VIEWPORT_HEIGHT}px`;
    this.width = Math.max(MIN_VIEWPORT_WIDTH, this.container.clientWidth);
    this.height = Math.max(MIN_VIEWPORT_HEIGHT, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.updateBoundaries();
    if (!this.rolling) this.applyDiceSize();
  };

  /** 桌面 / 天花板 / 四周围栏：与骰子尺寸成比例，相机固定 */
  private updateBoundaries(): void {
    if (!this.world) return;
    const s = this.worldSize;
    const half = s / 2;
    this.shadowFloor.position.y = -half;

    for (const body of this.boundaries) this.world.removeRigidBody(body);
    this.boundaries = [];
    const add = (body: RAPIER.RigidBody) => {
      this.world!.createCollider(
        RAPIER.ColliderDesc.cuboid(10, 0.1, 10).setFriction(0.04).setRestitution(0.90),
        body
      );
      this.boundaries.push(body);
    };

    add(this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -half - 0.1, 0)));
    add(this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, half + s * 2.3 + 0.1, 0)));

    const wallX = s * 2.2 + 0.15;
    const wallZ = s * 1.3 + 0.15;
    const wallDefs: Array<{ pos: Vec3; halfExt: Vec3 }> = [
      { pos: [-wallX - 0.15, 0, 0], halfExt: [0.15, s * 4, s * 2.2] },
      { pos: [wallX + 0.15, 0, 0], halfExt: [0.15, s * 4, s * 2.2] },
      { pos: [0, 0, -wallZ - 0.15], halfExt: [wallX, s * 4, 0.15] },
      { pos: [0, 0, wallZ + 0.15], halfExt: [wallX, s * 4, 0.15] },
    ];
    for (const def of wallDefs) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...def.pos));
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(...def.halfExt).setFriction(0.01).setRestitution(0.96),
        body
      );
      this.boundaries.push(body);
    }
  }

  /** 圆角立方体刚体 + CCD 连续碰撞检测：高速落体也不会穿透另一颗骰子 */
  private createDieBody(
    s: number, pos: Vec3, vel: Vec3, angvel: Vec3,
    quat: [number, number, number, number] = [0, 0, 0, 1]
  ): RAPIER.RigidBody {
    const r = ROUND_RADIUS * s;
    const halfExtent = s / 2 - r;
    const desc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(...pos)
      .setRotation({ x: quat[0], y: quat[1], z: quat[2], w: quat[3] })
      .setLinvel(...vel)
      .setAngvel({ x: angvel[0], y: angvel[1], z: angvel[2] })
      .setLinearDamping(0.003)
      .setAngularDamping(0.005)
      .setCcdEnabled(true);
    const body = this.world!.createRigidBody(desc);
    this.world!.createCollider(
      RAPIER.ColliderDesc.roundCuboid(halfExtent, halfExtent, halfExtent, r)
        .setRestitution(0.90)
        .setFriction(0.02)
        .setDensity(1),
      body
    );
    return body;
  }

  private pose(body: RAPIER.RigidBody): BodyPose {
    const t = body.translation();
    const q = body.rotation();
    return { pos: [t.x, t.y, t.z], quat: [q.x, q.y, q.z, q.w] };
  }

  private applyDiceSize(): void {
    const s = this.worldSize;
    const total = this.dice.length;
    this.dice.forEach((die, i) => {
      const pose = this.pose(die.body);
      this.world!.removeRigidBody(die.body);
      const body = this.createDieBody(s, [(i - (total - 1) / 2) * s * 1.2, 0, 0], [0, 0, 0], [0, 0, 0], pose.quat);
      die.body = body;
      die.mesh.scale.setScalar(s);
      die.mesh.position.set(body.translation().x, 0, 0);
      die.mesh.quaternion.set(pose.quat[0], pose.quat[1], pose.quat[2], pose.quat[3]);
    });
  }

  private spawnDice(sidesList: number[]): void {
    this.clear();
    this.updateBoundaries();
    const s = this.worldSize;
    const half = s / 2;
    const count = sidesList.length;
    const material = this.materials!;

    sidesList.forEach((sides, i) => {
      const mesh = new THREE.Mesh(this.geometry, material);
      mesh.scale.setScalar(s);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      const energy = 1.2 + Math.random() * 0.35;
      const startX = (i - (count - 1) / 2) * s * 0.95 + (Math.random() - 0.5) * s * 0.3;
      const quat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2)
      );
      const body = this.createDieBody(
        s,
        [startX, half + s * (1.0 + Math.random() * 0.6), (Math.random() - 0.5) * s * 0.5],
        [
          ((Math.random() - 0.5) * 6.0 - startX * 0.4) * energy,
          (9 + Math.random() * 4) * energy,
          (Math.random() - 0.5) * 4.5 * energy,
        ],
        [
          (Math.random() - 0.5) * 54 * energy,
          (Math.random() - 0.5) * 54 * energy,
          (Math.random() - 0.5) * 54 * energy,
        ],
        [quat.x, quat.y, quat.z, quat.w]
      );
      this.dice.push({ mesh, body, sides });
    });

    this.rollStart = performance.now();
    this.lastOverlapAt.clear();
    this.restTime = 0;
    this.accumulator = 0;
    this.rolling = true;
    this.correcting = false;
    this.corrections = [];
  }

  private tick = (): void => {
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.rolling && this.world) {
      // 恒定物理参数 + Rapier CCD，能量只在真实碰撞与摩擦中耗散
      this.accumulator += dt * PLAYBACK_RATE;
      let steps = 0;
      while (this.accumulator >= FIXED_STEP && steps < 12) {
        this.world.timestep = FIXED_STEP;
        this.world.step();
        this.accumulator -= FIXED_STEP;
        steps++;
      }
      this.syncMeshes();
      this.checkOverlaps(now);
      this.checkSettled(now);
    } else if (this.correcting) {
      this.stepCorrection(now);
      this.checkOverlaps(now);
    }

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private syncMeshes(): void {
    for (const die of this.dice) {
      const t = die.body.translation();
      const q = die.body.rotation();
      die.mesh.position.set(t.x, t.y, t.z);
      die.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    }
  }

  /** 用 OBB 分离轴检测骰子相融，并通过回调与 DOM 事件上报 */
  private checkOverlaps(now: number): void {
    const s = this.worldSize;
    const coreHalf = s / 2 - ROUND_RADIUS * s; // 与 roundCuboid 实际碰撞形状对齐
    const threshold = s * 0.06;
    for (let i = 0; i < this.dice.length; i++) {
      for (let j = i + 1; j < this.dice.length; j++) {
        const penetration = obbPenetration(this.pose(this.dice[i].body), this.pose(this.dice[j].body), coreHalf);
        if (penetration <= threshold) continue;
        const key = `${i}-${j}`;
        const last = this.lastOverlapAt.get(key) ?? -Infinity;
        if (now - last < 250) continue;
        this.lastOverlapAt.set(key, now);
        const event: DiceOverlapEvent = {
          type: 'dice-overlap',
          diceIndices: [i, j],
          penetration,
          penetrationRatio: penetration / s,
          timeMs: now - this.rollStart,
          phase: this.rolling ? 'rolling' : 'settling',
        };
        this.onOverlap?.(event);
        this.container.dispatchEvent(new CustomEvent<DiceOverlapEvent>('dice-overlap', { detail: event }));
      }
    }
  }

  private checkSettled(now: number): void {
    const allCalm = this.dice.every((d) => {
      const v = d.body.linvel();
      const w = d.body.angvel();
      return Math.hypot(v.x, v.y, v.z) < 0.06 && Math.hypot(w.x, w.y, w.z) < 0.12;
    });
    if (allCalm) {
      this.restTime += 1 / 60;
    } else {
      this.restTime = 0;
    }
    const timedOut = now - this.rollStart > (this.options.maxRollMs ?? 14000);
    if (this.restTime > 0.4 || timedOut) {
      this.rolling = false;
      this.beginCorrection();
    }
  }

  private bestFace(body: RAPIER.RigidBody): { index: number; dot: number } {
    const q = body.rotation();
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    let bestIndex = 0;
    let bestDot = -Infinity;
    FACE_NORMALS.forEach((n, i) => {
      const y = new THREE.Vector3(...n).applyQuaternion(quat).y;
      if (y > bestDot) { bestDot = y; bestIndex = i; }
    });
    return { index: bestIndex, dot: bestDot };
  }

  private beginCorrection(): void {
    const s = this.worldSize;
    const half = s / 2;
    const occupied: Array<{ x: number; z: number }> = [];
    const corrections: typeof this.corrections = [];
    const ordered = [...this.dice].sort((a, b) => b.body.translation().y - a.body.translation().y);

    for (const die of ordered) {
      const best = this.bestFace(die.body);
      const t = die.body.translation();
      const stacked = t.y > half + s * 0.35;
      const cocked = best.dot < 0.988;
      if (!stacked && !cocked) {
        occupied.push({ x: t.x, z: t.z });
        continue;
      }
      const r = die.body.rotation();
      const q0 = new THREE.Quaternion(r.x, r.y, r.z, r.w);
      const up = new THREE.Vector3(...FACE_NORMALS[best.index]).applyQuaternion(q0).normalize();
      const q1 = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0)).multiply(q0);
      const spot = this.findFreeSpot([t.x, t.y, t.z], occupied, s);
      occupied.push(spot);
      corrections.push({
        die,
        fromPos: [t.x, t.y, t.z],
        toPos: [spot.x, 0, spot.z],
        fromQ: q0,
        toQ: q1,
      });
    }

    this.corrections = corrections;
    if (corrections.length > 0) {
      this.correcting = true;
      this.correctionStart = performance.now();
    } else {
      this.finishRoll();
    }
  }

  private findFreeSpot(from: Vec3, occupied: Array<{ x: number; z: number }>, s: number): { x: number; z: number } {
    const maxX = s * 2.2 - s * 0.6;
    const maxZ = s * 1.3 - s * 0.6;
    const candidates: Array<{ x: number; z: number }> = [{ x: from[0], z: from[2] }];
    for (const radius of [0.6, 1.2, 1.8, 2.4]) {
      for (let k = 0; k < 8; k++) {
        const angle = (k / 8) * Math.PI * 2 + Math.random() * 0.3;
        candidates.push({
          x: from[0] + Math.cos(angle) * radius * s,
          z: from[2] + Math.sin(angle) * radius * s,
        });
      }
    }
    for (const spot of candidates) {
      spot.x = THREE.MathUtils.clamp(spot.x, -maxX, maxX);
      spot.z = THREE.MathUtils.clamp(spot.z, -maxZ, maxZ);
      if (occupied.every((o) => Math.hypot(o.x - spot.x, o.z - spot.z) >= s * 1.75)) return spot;
    }
    return { x: THREE.MathUtils.clamp(from[0], -maxX, maxX), z: THREE.MathUtils.clamp(from[2], -maxZ, maxZ) };
  }

  private stepCorrection(now: number): void {
    const t = Math.min(1, (now - this.correctionStart) / 550);
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    for (const c of this.corrections) {
      const x = c.fromPos[0] + (c.toPos[0] - c.fromPos[0]) * eased;
      const y = c.fromPos[1] + (c.toPos[1] - c.fromPos[1]) * eased;
      const z = c.fromPos[2] + (c.toPos[2] - c.fromPos[2]) * eased;
      const q = c.fromQ.clone().slerp(c.toQ, eased);
      c.die.body.setTranslation({ x, y, z }, true);
      c.die.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      c.die.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      c.die.body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
      c.die.mesh.position.set(x, y, z);
      c.die.mesh.quaternion.copy(q);
    }
    if (t >= 1) {
      this.correcting = false;
      this.corrections = [];
      this.finishRoll();
    }
  }

  private finishRoll(): void {
    this.checkOverlaps(performance.now());
    this.lastRollDurationMs = performance.now() - this.rollStart;
    let rollIndex = 0;
    for (const group of this.currentResults) {
      group.value = group.modifier;
      for (const roll of group.rolls) {
        const die = this.dice[rollIndex++];
        if (!die) continue;
        roll.value = Math.min(roll.sides, FACE_VALUES[this.bestFace(die.body).index]);
        group.value += roll.value;
      }
    }
    this.onRollComplete?.(this.currentResults);
    this.container.dispatchEvent(new CustomEvent<EngineRollResult[]>('dice-roll-complete', { detail: this.currentResults }));
    this.resolvePending(this.currentResults);
  }

  private resolvePending(results: EngineRollResult[]): void {
    const resolve = this.pendingResolve;
    this.pendingResolve = undefined;
    resolve?.(results);
  }
}

export default EngineDiceBox;
