import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];

export function add(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale?: V3) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...at); m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
/** Bevelled box: real furniture has no razor edges, and the bevel catches the light. */
export const box = (p: THREE.Object3D, mat: THREE.Material, size: V3, at: V3, rot?: V3) =>
  add(p, new RoundedBoxGeometry(...size, 2, Math.min(0.03, Math.min(...size) / 3)), mat, at, rot);
export const cyl = (p: THREE.Object3D, mat: THREE.Material, top: number, bottom: number, h: number, at: V3, rot?: V3, seg = 24) =>
  add(p, new THREE.CylinderGeometry(top, bottom, h, seg), mat, at, rot);
export const ball = (p: THREE.Object3D, mat: THREE.Material, r: number, at: V3, scale?: V3) =>
  add(p, new THREE.SphereGeometry(r, 20, 14), mat, at, [0, 0, 0], scale);
export const ring = (p: THREE.Object3D, mat: THREE.Material, r: number, tube: number, at: V3, rot?: V3, arc = Math.PI * 2) =>
  add(p, new THREE.TorusGeometry(r, tube, 10, 48, arc), mat, at, rot);
/** Turned shape (vases, goblets, table legs) from a [radius, height] profile. */
export const turned = (p: THREE.Object3D, mat: THREE.Material, profile: [number, number][], at: V3, seg = 28) =>
  add(p, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat, at);
export function group(parent: THREE.Object3D, at: V3 = [0, 0, 0], rotY = 0) {
  const g = new THREE.Group();
  g.position.set(...at); g.rotation.y = rotY;
  parent.add(g);
  return g;
}
