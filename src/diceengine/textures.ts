/** SVG 矢量点数面贴图生成与颜色工具 */
import * as THREE from 'three';
import { PIP_LAYOUTS } from './constants';

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [245, 240, 232];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}
function mixHex(hex: string, target: [number, number, number], amount: number): string {
  const [r, g, b] = parseHex(hex);
  const m = (c: number, t: number) => Math.round(Math.min(255, Math.max(0, c + (t - c) * amount)));
  return `rgb(${m(r, target[0])}, ${m(g, target[1])}, ${m(b, target[2])})`;
}
function lighten(hex: string, amount: number): string { return mixHex(hex, [255, 255, 255], amount); }
function darken(hex: string, amount: number): string { return mixHex(hex, [0, 0, 0], amount); }
/**
 * 宝石感骰面：中心偏亮的橙红 → 边缘深红（模拟内部透光与厚边吸收），
 * 白色实心点数，暖金内描边。不依赖 WebGL 透射，透明画布下也稳定。
 */
function buildFaceSvg(value: number, bodyColor: string, pipColor: string): string {
  const spread = 235;
  const r = 72;
  const pips = PIP_LAYOUTS[value].map(([px, py]) => {
    const x = 512 + px * spread;
    const y = 512 + py * spread;
    return `
      <circle cx="${x}" cy="${y}" r="${r + 8}" fill="rgba(0,0,0,0.28)" />
      <circle cx="${x}" cy="${y}" r="${r}" fill="url(#pipGrad)" />
      <ellipse cx="${x - r * 0.24}" cy="${y - r * 0.28}" rx="${r * 0.22}" ry="${r * 0.15}" fill="rgba(255,255,255,0.55)" />
    `;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <defs>
      <radialGradient id="bodyGrad" cx="34%" cy="28%" r="82%">
        <stop offset="0%" stop-color="${lighten(bodyColor, 0.14)}" />
        <stop offset="42%" stop-color="${bodyColor}" />
        <stop offset="100%" stop-color="${darken(bodyColor, 0.42)}" />
      </radialGradient>
      <radialGradient id="pipGrad" cx="34%" cy="30%" r="78%">
        <stop offset="0%" stop-color="${lighten(pipColor, 0.08)}" />
        <stop offset="100%" stop-color="${pipColor}" />
      </radialGradient>
    </defs>
    <rect width="1024" height="1024" fill="url(#bodyGrad)" />
    <rect x="28" y="28" width="968" height="968" rx="120" fill="none"
      stroke="rgba(255,210,150,0.28)" stroke-width="12" />
    ${pips}
  </svg>`;
}

function loadSvgTexture(svg: string, anisotropy: number): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('2D context unavailable')); return; }
      ctx.drawImage(img, 0, 0, 1024, 1024);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = anisotropy;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      resolve(texture);
    };
    img.onerror = () => reject(new Error('Failed to load SVG face texture'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

/** 按 FACE_VALUES 顺序生成 6 个面的高清材质 */
export async function createFaceMaterials(
  faceValues: readonly number[],
  bodyColor: string,
  pipColors: readonly string[],
  anisotropy: number,
  emissiveIntensity: number
): Promise<THREE.MeshPhysicalMaterial[]> {
  const textures = await Promise.all(
    faceValues.map((value, i) => loadSvgTexture(buildFaceSvg(value, bodyColor, pipColors[i]), anisotropy))
  );
  return textures.map((map) => new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.1,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    specularColor: new THREE.Color('#ffe4b8'),
    specularIntensity: 1.0,
    envMapIntensity: 1.25,
    emissive: new THREE.Color(bodyColor),
    emissiveIntensity,
  }));
}
