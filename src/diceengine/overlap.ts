/** OBB 分离轴定理（SAT）穿透检测 */
import * as THREE from 'three';
import type { BodyPose } from './constants';

/** 两个旋转立方体的穿透深度；返回 0 表示未相交 */
export function obbPenetration(a: BodyPose, b: BodyPose, half: number): number {
  const qa = new THREE.Quaternion(...a.quat);
  const qb = new THREE.Quaternion(...b.quat);
  const ex = new THREE.Vector3(1, 0, 0);
  const ey = new THREE.Vector3(0, 1, 0);
  const ez = new THREE.Vector3(0, 0, 1);
  const axesA = [ex.clone().applyQuaternion(qa), ey.clone().applyQuaternion(qa), ez.clone().applyQuaternion(qa)];
  const axesB = [ex.clone().applyQuaternion(qb), ey.clone().applyQuaternion(qb), ez.clone().applyQuaternion(qb)];
  const delta = new THREE.Vector3(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]);
  let minPenetration = Infinity;

  const testAxis = (axis: THREE.Vector3): boolean => {
    if (axis.lengthSq() < 1e-8) return true;
    const l = axis.clone().normalize();
    const distance = Math.abs(delta.dot(l));
    const radius = half * (
      Math.abs(axesA[0].dot(l)) + Math.abs(axesA[1].dot(l)) + Math.abs(axesA[2].dot(l)) +
      Math.abs(axesB[0].dot(l)) + Math.abs(axesB[1].dot(l)) + Math.abs(axesB[2].dot(l))
    );
    const penetration = radius - distance;
    if (penetration <= 0) return false;
    minPenetration = Math.min(minPenetration, penetration);
    return true;
  };

  for (const axis of [...axesA, ...axesB]) {
    if (!testAxis(axis)) return 0;
  }
  for (const u of axesA) {
    for (const v of axesB) {
      if (!testAxis(u.clone().cross(v))) return 0;
    }
  }
  return minPenetration;
}
