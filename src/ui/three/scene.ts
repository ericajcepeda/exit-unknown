import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createRng } from '../../engine/rng';
import type { Scenario } from '../../engine/types';
import { add, ball, box, cyl, group, ring, turned } from './kit';
import { buildProp, chair, frame } from './props';
import { createMaterials, portraitTexture, type Materials } from './textures';

const HALF = 7;
const HEIGHT = 6.4;
const SLOT_X = [-3.9, 0, 3.9];
/** Wall 0..3 sits towards -z, +x, +z, -x. */
const yawOf = (wall: number) => -wall * (Math.PI / 2);

function shell(scene: THREE.Scene, m: Materials, seed: string, flames: THREE.Object3D[]) {
  add(scene, new THREE.PlaneGeometry(HALF * 2, HALF * 2), m.floor, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  add(scene, new THREE.CircleGeometry(3.7, 64), m.rug, [0, 0.012, 0], [-Math.PI / 2, 0, 0]);
  add(scene, new THREE.PlaneGeometry(HALF * 2, HALF * 2), m.darkWood, [0, HEIGHT, 0], [Math.PI / 2, 0, 0]);
  for (let i = -HALF; i <= HALF; i += 2.8) { box(scene, m.wood, [HALF * 2, 0.24, 0.3], [0, HEIGHT - 0.12, i]); box(scene, m.wood, [0.22, 0.18, HALF * 2], [i, HEIGHT - 0.09, 0]); }

  for (let wall = 0; wall < 4; wall++) {
    const w = group(scene, [0, 0, 0], yawOf(wall));
    const g = group(w, [0, 0, -HALF]);
    add(g, new THREE.PlaneGeometry(HALF * 2, HEIGHT), m.plaster, [0, HEIGHT / 2, 0]);
    box(g, m.stone, [HALF * 2, 1.15, 0.12], [0, 0.57, 0.02]);
    box(g, m.wood, [HALF * 2, 0.11, 0.2], [0, 1.19, 0.06]);
    box(g, m.darkWood, [HALF * 2, 0.2, 0.2], [0, 0.1, 0.08]);
    // Display shelf: the only place counted objects appear.
    box(g, m.gold, [HALF * 2 - 1.6, 0.08, 0.42], [0, 3.55, 0.21]);
    for (const x of [-5.4, -1.95, 1.95, 5.4]) { box(g, m.wood, [0.16, 0.34, 0.34], [x, 3.34, 0.16]); ball(g, m.gold, 0.08, [x, 3.14, 0.24]); }
    // Arch and painting above the centre.
    ring(g, m.stone, 1.75, 0.17, [0, 4.15, 0.06], undefined, Math.PI).scale.y = 1.12;
    for (const x of [-1.75, 1.75]) box(g, m.stone, [0.42, 0.55, 0.3], [x, 3.95, 0.1]);
    frame(g, m, portraitTexture(`${seed}:wall${wall}`), 1.35, 1.6, 4.9, 0.06);
    // Carved trophies and lamps above the side bays.
    for (const x of [-3.9, 3.9]) {
      const crest = group(g, [x, 4.8, 0.08]);
      cyl(crest, m.wood, 0.52, 0.52, 0.12, [0, 0, 0], [Math.PI / 2, 0, 0], 8);
      ring(crest, m.gold, 0.45, 0.04, [0, 0, 0.08]);
      ball(crest, m.wood, 0.22, [0, -0.03, 0.12], [1, 1.2, 0.8]); ball(crest, m.wood, 0.11, [0, -0.2, 0.28], [1, 0.8, 1.2]);
      for (const s of [-1, 1]) { ring(crest, m.gold, 0.2, 0.035, [s * 0.24, 0.2, 0.14], [0, 0, s > 0 ? -0.4 : 2], 2.1); cyl(crest, m.wood, 0, 0.07, 0.2, [s * 0.17, 0.16, 0.18], [0, 0, -s * 0.7]); }
    }
    for (const x of [-1.95, 1.95]) {
      const lamp = group(g, [x, 2.5, 0]);
      cyl(lamp, m.gold, 0.14, 0.14, 0.04, [0, 0, 0.02], [Math.PI / 2, 0, 0]);
      ring(lamp, m.gold, 0.2, 0.025, [0, -0.02, 0.2], [0, Math.PI / 2, 0], Math.PI).rotation.z = Math.PI;
      const globe = ball(lamp, m.lamp, 0.11, [0, 0.14, 0.4], [1, 1.35, 1]); globe.castShadow = false; flames.push(globe);
      cyl(lamp, m.gold, 0.09, 0.05, 0.1, [0, -0.04, 0.4]);
      const pool = new THREE.PointLight(0xffa24d, 3.2, 4.2, 2); pool.position.set(0, 0.2, 0.6); lamp.add(pool);
    }
    // Corner columns.
    turned(w, m.stone, [[0.55, 0], [0.55, 0.3], [0.34, 0.45], [0.3, 4.9], [0.42, 5.2], [0.55, 5.5], [0.55, HEIGHT]], [-HALF + 0.25, 0, -HALF + 0.25]);
  }

  // Fireplaces in two opposite corners.
  for (const [x, z, yaw] of [[-5.75, -5.75, Math.PI / 4], [5.75, 5.75, (-3 * Math.PI) / 4]] as const) {
    const f = group(scene, [x, 0, z], yaw);
    for (const s of [-1, 1]) box(f, m.stone, [0.45, 1.9, 0.7], [s * 1, 0.95, 0]);
    box(f, m.stone, [2.7, 0.45, 0.85], [0, 2.1, 0]); box(f, m.wood, [2.9, 0.12, 0.95], [0, 2.37, 0]);
    box(f, m.stone, [1.9, 3.8, 0.4], [0, 4.3, -0.2]);
    add(f, new THREE.PlaneGeometry(1.6, 1.9), m.black, [0, 0.95, -0.25]);
    for (let i = 0; i < 4; i++) cyl(f, m.darkWood, 0.09, 0.09, 1.1, [0, 0.14 + (i % 2) * 0.14, -0.02 + i * 0.05], [0, (i - 1.5) * 0.35, Math.PI / 2], 10);
    for (let i = 0; i < 7; i++) { const flame = add(f, new THREE.ConeGeometry(0.1, 0.3 + (i % 3) * 0.18, 8), m.fire, [-0.42 + i * 0.14, 0.45 + (i % 3) * 0.08, 0]); flame.castShadow = false; flames.push(flame); }
    const fire = new THREE.PointLight(0xff6a1c, 11, 9, 1.8); fire.position.set(0, 0.8, 0.6); f.add(fire); flames.push(fire);
  }
}

/** Round banquet table. It carries no candles, masks, roses or goblets, so it never affects counting. */
function banquet(scene: THREE.Scene, m: Materials) {
  const t = group(scene);
  cyl(t, m.cloth, 1.35, 1.55, 0.72, [0, 0.5, 0], undefined, 48);
  cyl(t, m.cloth, 1.39, 1.39, 0.07, [0, 0.89, 0], undefined, 48);
  ring(t, m.gold, 1.36, 0.018, [0, 0.86, 0], [Math.PI / 2, 0, 0]);
  const plate = (x: number, z: number, r: number) => { const p = group(t, [x, 0.93, z]); cyl(p, m.silver, r, r * 0.8, 0.035, [0, 0, 0], undefined, 32); ring(p, m.silver, r, 0.014, [0, 0.02, 0], [Math.PI / 2, 0, 0]); return p; };
  turned(t, m.silver, [[0, 0], [0.16, 0.02], [0.06, 0.08], [0.2, 0.26], [0.18, 0.4], [0.07, 0.52], [0.11, 0.6], [0, 0.62]], [0, 0.93, 0]);
  ring(t, m.silver, 0.13, 0.02, [0.22, 1.28, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, p = plate(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.28);
    if (i % 3 === 0) {
      cyl(p, m.bread, 0.23, 0.19, 0.11, [0, 0.07, 0], undefined, 32); ring(p, m.bread, 0.22, 0.035, [0, 0.13, 0], [Math.PI / 2, 0, 0]);
      for (let k = -2; k <= 2; k++) { box(p, m.bread, [0.4 - Math.abs(k) * 0.07, 0.025, 0.028], [0, 0.135, k * 0.075]); box(p, m.bread, [0.028, 0.025, 0.4 - Math.abs(k) * 0.07], [k * 0.075, 0.14, 0]); }
    } else if (i % 3 === 1) {
      for (let k = 0; k < 9; k++) ball(p, k % 4 ? m.apple : m.bread, 0.085, [Math.cos(k * 2.4) * 0.16 * (k < 6 ? 1 : 0.3), k < 6 ? 0.09 : 0.2, Math.sin(k * 2.4) * 0.16 * (k < 6 ? 1 : 0.3)]);
    } else {
      for (let k = 0; k < 42; k++) ball(p, m.grape, 0.042, [Math.cos(k * 2.4) * (k / 42) * 0.2, 0.05 + (1 - k / 42) * 0.14, Math.sin(k * 2.4) * (k / 42) * 0.2]);
      for (let k = 0; k < 4; k++) ball(p, m.leaf, 0.09, [Math.cos(k * 1.7) * 0.2, 0.04, Math.sin(k * 1.7) * 0.2], [1, 0.15, 0.6]);
    }
  }
  const cake = plate(-0.35, -0.3, 0.3);
  cyl(cake, m.cocoa, 0.24, 0.24, 0.17, [0, 0.1, 0]); cyl(cake, m.cocoa, 0.16, 0.16, 0.14, [0, 0.26, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ball(cake, m.ivory, 0.022, [Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2]); }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    chair(group(scene, [Math.sin(a) * 2.25, 0, Math.cos(a) * 2.25], a + Math.PI), m);
  }
}

/** The counted collection, laid out along each wall's display shelf. */
function collection(scene: THREE.Scene, m: Materials, scenario: Scenario, flames: THREE.Object3D[]) {
  scenario.decor.forEach((counts, wall) => {
    const kinds = createRng(`${scenario.seed}:shelf${wall}`).shuffle(Object.entries(counts).flatMap(([k, n]) => Array<string>(n).fill(k)));
    const root = group(scene, [0, 0, 0], yawOf(wall));
    const step = Math.min(0.68, 11.8 / Math.max(1, kinds.length));
    kinds.forEach((kind, i) => {
      const o = group(root, [(i - (kinds.length - 1) / 2) * step, 3.59, -HALF + 0.26]);
      o.scale.setScalar(Math.min(1, step / 0.55));
      if (kind === 'candles') {
        cyl(o, m.gold, 0.1, 0.15, 0.06, [0, 0.03, 0]); cyl(o, m.ivory, 0.055, 0.06, 0.42, [0, 0.27, 0], undefined, 14);
        const f = add(o, new THREE.ConeGeometry(0.045, 0.17, 10), m.flame, [0, 0.58, 0]); f.castShadow = false; flames.push(f);
      } else if (kind === 'masks') {
        cyl(o, m.gold, 0.08, 0.11, 0.05, [0, 0.025, 0]); cyl(o, m.gold, 0.015, 0.015, 0.22, [0, 0.14, 0]);
        add(o, new THREE.SphereGeometry(0.22, 24, 16, 0, Math.PI), m.porcelain, [0, 0.36, -0.02], [0, 0, 0], [1.05, 0.68, 0.55]);
        for (const x of [-0.08, 0.08]) ball(o, m.black, 0.045, [x, 0.37, 0.095], [1.25, 0.65, 0.4]);
        ring(o, m.gold, 0.225, 0.014, [0, 0.36, -0.02]).scale.y = 0.66;
      } else if (kind === 'roses') {
        turned(o, m.glass, [[0, 0], [0.09, 0.01], [0.11, 0.14], [0.04, 0.24], [0.06, 0.28]], [0, 0, 0], 18);
        cyl(o, m.leaf, 0.012, 0.012, 0.3, [0, 0.4, 0]);
        for (let p = 0; p < 7; p++) { const a = p * 2.4, r = p ? 0.065 : 0; ball(o, m.red, 0.062, [Math.cos(a) * r, 0.58 - (p ? 0.025 : 0), Math.sin(a) * r], [1, 0.8, 1]); }
        for (const s of [-1, 1]) ball(o, m.leaf, 0.07, [s * 0.08, 0.38, 0], [1.2, 0.18, 0.6]);
      } else {
        turned(o, m.gold, [[0, 0], [0.11, 0.01], [0.025, 0.05], [0.025, 0.2], [0.07, 0.24], [0.14, 0.34], [0.15, 0.48], [0.13, 0.48], [0.11, 0.36], [0, 0.29]], [0, 0, 0]);
        ring(o, m.red, 0.147, 0.012, [0, 0.42, 0], [Math.PI / 2, 0, 0]);
      }
    });
  });
}

export interface Anchor { id: string; x: number; y: number; visible: boolean }

export class GalleryScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(48, 1.6, 0.1, 60);
  private composer: EffectComposer;
  private materials: Materials;
  private props = new Map<string, { root: THREE.Group; open: boolean }>();
  private flames: THREE.Object3D[] = [];
  private frameId = 0;
  private yaw = 0;
  private targetYaw = 0;
  private look = { x: 0, y: 0 };
  private zoom = 1;
  private observer: ResizeObserver;
  calm = false;
  onAnchors: (anchors: Anchor[]) => void = () => {};

  private host: HTMLElement;
  private scenario: Scenario;

  constructor(host: HTMLElement, scenario: Scenario) {
    this.host = host;
    this.scenario = scenario;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.domElement.setAttribute('aria-hidden', 'true');
    host.prepend(r.domElement);

    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.12;
    pmrem.dispose();
    this.scene.background = new THREE.Color(0x0b0706);

    const m = (this.materials = createMaterials());
    shell(this.scene, m, scenario.seed, this.flames);
    banquet(this.scene, m);
    collection(this.scene, m, scenario, this.flames);

    this.scene.add(new THREE.HemisphereLight(0xd9c4b0, 0x140a06, 0.22));
    // One shadow-casting chandelier light, plus soft fills so each wall reads clearly.
    const key = new THREE.SpotLight(0xffc58a, 34, 22, 1.3, 0.85, 1.5);
    key.position.set(0, HEIGHT - 0.6, 0); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
    this.scene.add(key, key.target);
    for (let wall = 0; wall < 4; wall++) {
      const a = yawOf(wall), fill = new THREE.PointLight(0xff9d4d, 7, 10, 1.8);
      fill.position.set(-Math.sin(a) * 4.6, 3, -Math.cos(a) * 4.6);
      this.scene.add(fill);
    }
    const chandelier = group(this.scene, [0, HEIGHT - 1.05, 0]);
    cyl(chandelier, m.iron, 0.02, 0.02, 1, [0, 0.55, 0]); ring(chandelier, m.gold, 0.8, 0.04, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ball(chandelier, m.lamp, 0.07, [Math.cos(a) * 0.8, 0.12, Math.sin(a) * 0.8]).castShadow = false; }

    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.32, 0.55, 1.15));
    this.composer.addPass(new OutputPass());

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    this.frameId = requestAnimationFrame(this.render);
  }

  setWall(wall: number, instant = false) {
    const next = yawOf(wall);
    // Turn the short way round.
    this.targetYaw += Math.atan2(Math.sin(next - this.targetYaw), Math.cos(next - this.targetYaw));
    if (instant || this.calm) this.yaw = this.targetYaw;
    this.resetView();
  }

  setOpened(opened: string[]) {
    for (const t of this.scenario.things) {
      // The lens stand empties once its item is taken.
      const open = opened.includes(t.id);
      const current = this.props.get(t.id);
      if (current?.open === open) continue;
      if (current) { this.scene.remove(current.root); disposeGeometry(current.root); }
      const wall = group(new THREE.Group(), [0, 0, 0], yawOf(t.wall));
      const root = wall.parent as THREE.Group;
      const prop = buildProp(t, open, this.materials, this.scenario.seed);
      prop.position.set(SLOT_X[t.slot]!, 0, -HALF + (t.prop === 'door' ? 0.22 : 0.62));
      prop.userData.thingId = t.id;
      wall.add(prop);
      this.scene.add(root);
      this.props.set(t.id, { root, open });
    }
  }

  pan(dx: number, dy: number) {
    // Slower when zoomed in, so small details stay easy to frame.
    this.look.x = THREE.MathUtils.clamp(this.look.x + (dx * 0.004) / this.zoom, -0.6, 0.6);
    this.look.y = THREE.MathUtils.clamp(this.look.y + (dy * 0.004) / this.zoom, -0.25, 0.3);
  }
  zoomBy(factor: number) { this.zoom = THREE.MathUtils.clamp(this.zoom * factor, 1, 3.5); }
  resetView() { this.zoom = 1; this.look = { x: 0, y: 0 }; }

  pick(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), this.camera);
    let node: THREE.Object3D | null = ray.intersectObjects(this.scene.children, true)[0]?.object ?? null;
    while (node && !node.userData.thingId) node = node.parent;
    return (node?.userData.thingId as string) ?? null;
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    // Keep all three bays of a wall in view, even on tall phone screens.
    this.camera.userData.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(5.2 / 11.6 / this.camera.aspect)), 46, 92);
  }

  private render = (time: number) => {
    this.frameId = requestAnimationFrame(this.render);
    const d = Math.atan2(Math.sin(this.targetYaw - this.yaw), Math.cos(this.targetYaw - this.yaw));
    this.yaw += this.calm ? d : d * 0.11;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const back = 5.4;
    this.camera.position.set(-fx * back, 2.75, -fz * back);
    const distance = back + HALF;
    this.camera.lookAt(fx * HALF + Math.cos(this.yaw) * this.look.x * distance, 2.35 - this.look.y * distance, fz * HALF - Math.sin(this.yaw) * this.look.x * distance);
    this.camera.fov = (this.camera.userData.fov ?? 48) / this.zoom;
    this.camera.updateProjectionMatrix();
    if (!this.calm) this.flames.forEach((f, i) => {
      const k = 1 + Math.sin(time * 0.006 + i * 1.7) * 0.07 + Math.sin(time * 0.017 + i) * 0.05;
      if (f instanceof THREE.PointLight) f.intensity = 11 * k; else f.scale.y = k;
    });
    this.composer.render();
    this.publishAnchors();
  };

  private publishAnchors() {
    const { clientWidth: w, clientHeight: h } = this.host;
    this.onAnchors(this.scenario.things.map((t) => {
      const prop = this.props.get(t.id)?.root.children[0]?.children[0];
      if (!prop) return { id: t.id, x: 0, y: 0, visible: false };
      const p = prop.getWorldPosition(new THREE.Vector3());
      p.y = 0.12;
      p.project(this.camera);
      return { id: t.id, x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, visible: p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(d(this.targetYaw, yawOf(t.wall))) < 0.1 };
    }));
  }

  dispose() {
    cancelAnimationFrame(this.frameId);
    this.observer.disconnect();
    disposeGeometry(this.scene);
    this.materials.textures.forEach((t) => t.dispose());
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

const d = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const disposeGeometry = (root: THREE.Object3D) => root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
