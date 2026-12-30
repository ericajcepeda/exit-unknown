/** Furniture and mechanisms. Each is built with its back towards -z and its feet at y = 0. */
import * as THREE from 'three';
import { createRng } from '../../engine/rng';
import type { Thing } from '../../engine/types';
import { add, ball, box, cyl, group, ring, turned } from './kit';
import { portraitTexture, type Materials } from './textures';

export function frame(p: THREE.Object3D, m: Materials, art: THREE.Texture, w: number, h: number, y: number, z: number) {
  const canvas = new THREE.MeshStandardMaterial({ map: art, roughness: 0.75 });
  add(p, new THREE.PlaneGeometry(w, h), canvas, [0, y, z]);
  for (const s of [-1, 1]) {
    box(p, m.gold, [w + 0.24, 0.12, 0.1], [0, y + (s * (h + 0.1)) / 2, z]);
    box(p, m.gold, [0.12, h + 0.1, 0.1], [(s * (w + 0.1)) / 2, y, z]);
    for (const t of [-1, 1]) ball(p, m.gold, 0.1, [(s * (w + 0.1)) / 2, y + (t * (h + 0.1)) / 2, z + 0.03]);
  }
}

export function chair(p: THREE.Object3D, m: Materials) {
  for (const x of [-0.34, 0.34]) for (const z of [-0.3, 0.3]) turned(p, m.wood, [[0.04, 0], [0.06, 0.1], [0.035, 0.25], [0.055, 0.5]], [x, 0, z], 12);
  box(p, m.wood, [0.82, 0.1, 0.74], [0, 0.52, 0]);
  box(p, m.velvet, [0.7, 0.14, 0.62], [0, 0.6, 0.02]);
  for (const x of [-0.38, 0.38]) {
    box(p, m.wood, [0.09, 1.45, 0.09], [x, 1.25, -0.33]);
    ball(p, m.wood, 0.07, [x, 2.02, -0.33]);
    cyl(p, m.wood, 0, 0.05, 0.18, [x, 2.14, -0.33]);
  }
  box(p, m.velvet, [0.66, 1.05, 0.12], [0, 1.24, -0.33]);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3 - (r % 2); c++) ball(p, m.gold, 0.018, [(c - (2 - (r % 2)) / 2) * 0.22, 0.86 + r * 0.19, -0.265]);
  ring(p, m.wood, 0.33, 0.055, [0, 1.76, -0.33], undefined, Math.PI);
  add(p, new THREE.CircleGeometry(0.3, 32, 0, Math.PI), m.velvet, [0, 1.76, -0.3]);
}

function pedestal(p: THREE.Object3D, m: Materials, height: number) {
  box(p, m.darkWood, [0.9, 0.12, 0.7], [0, 0.06, 0]);
  box(p, m.wood, [0.72, height - 0.24, 0.55], [0, height / 2, 0]);
  box(p, m.darkWood, [0.9, 0.12, 0.7], [0, height - 0.06, 0]);
  box(p, m.darkWood, [0.45, height - 0.55, 0.03], [0, height / 2, 0.29]);
}

function lidded(p: THREE.Object3D, m: Materials, open: boolean, y: number, body: THREE.Material) {
  box(p, body, [0.74, 0.34, 0.48], [0, y + 0.17, 0]);
  for (const x of [-0.28, 0.28]) box(p, m.gold, [0.06, 0.36, 0.5], [x, y + 0.17, 0]);
  const lid = group(p, [0, y + 0.34, -0.24]);
  lid.rotation.x = open ? -1.9 : 0;
  add(lid, new THREE.CylinderGeometry(0.24, 0.24, 0.74, 28, 1, false, 0, Math.PI), body, [0, 0, 0.24], [0, 0, Math.PI / 2], [0.6, 1, 1]);
  for (const x of [-0.28, 0.28]) ring(lid, m.gold, 0.242, 0.02, [x, 0, 0.24], [0, Math.PI / 2, 0], Math.PI).scale.y = 0.6;
  if (open) ball(p, m.gold, 0.1, [0, y + 0.34, 0], [1.6, 0.4, 1.1]);
}

export function buildProp(thing: Thing, open: boolean, m: Materials, seed: string) {
  const g = new THREE.Group();
  const rng = createRng(`${seed}:${thing.id}`);
  switch (thing.prop) {
    case 'door': {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0); shape.lineTo(0.95, 0); shape.lineTo(0.95, 2.1);
      shape.absarc(0, 2.1, 0.95, 0, Math.PI / 2, false); shape.lineTo(0, 0);
      add(g, new THREE.PlaneGeometry(1.9, 3), m.black, [0, 1.5, -0.12]);
      for (const side of [-1, 1]) {
        const hinge = group(g, [side * 0.95, 0, 0]);
        hinge.rotation.y = open ? side * 1.25 : 0;
        const leaf = add(hinge, new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 }), m.wood, [-side * 0.95, 0, -0.07]);
        leaf.scale.x = side;
        for (const y of [0.7, 1.75]) box(hinge, m.darkWood, [0.62, 0.8, 0.06], [-side * 0.47, y, 0.09]);
        for (const y of [0.22, 1.24, 2.28]) box(hinge, m.iron, [0.86, 0.09, 0.04], [-side * 0.46, y, 0.11]);
        ring(hinge, m.gold, 0.11, 0.022, [-side * 0.78, 1.22, 0.17]);
      }
      ring(g, m.stone, 1.13, 0.17, [0, 2.1, 0], undefined, Math.PI);
      for (const x of [-1.13, 1.13]) { box(g, m.stone, [0.34, 2.1, 0.34], [x, 1.05, 0]); box(g, m.stone, [0.48, 0.2, 0.46], [x, 2.1, 0]); }
      if (!open) box(g, m.iron, [1.7, 0.14, 0.1], [0, 1.45, 0.17]);
      break;
    }
    case 'cabinet': case 'wardrobe': {
      box(g, m.darkWood, [1.45, 0.16, 0.72], [0, 0.08, 0]);
      box(g, m.wood, [1.3, 2.3, 0.6], [0, 1.3, 0]);
      box(g, m.darkWood, [1.55, 0.16, 0.76], [0, 2.52, 0]);
      ring(g, m.wood, 0.5, 0.07, [0, 2.6, 0], undefined, Math.PI).scale.y = 0.5;
      add(g, new THREE.PlaneGeometry(1.12, 2.05), m.black, [0, 1.3, 0.305]);
      for (const side of [-1, 1]) {
        const hinge = group(g, [side * 0.57, 0, 0.33]);
        hinge.rotation.y = open ? side * 1.7 : 0;
        box(hinge, m.wood, [0.56, 2.06, 0.05], [-side * 0.28, 1.3, 0]);
        for (const y of [0.82, 1.8]) box(hinge, m.darkWood, [0.38, 0.8, 0.04], [-side * 0.28, y, 0.035]);
        ball(hinge, m.gold, 0.04, [-side * 0.5, 1.3, 0.08]);
      }
      if (thing.prop === 'wardrobe') for (let i = 0; i < 4; i++) box(g, m.gold, [0.2, 0.12, 0.04], [-0.36 + i * 0.24, 2.36, 0.33]);
      break;
    }
    case 'desk': {
      box(g, m.wood, [1.9, 0.1, 0.86], [0, 0.93, 0]);
      for (const x of [-0.66, 0.66]) { box(g, m.wood, [0.5, 0.84, 0.72], [x, 0.46, 0]); for (const y of [0.3, 0.62]) { box(g, m.darkWood, [0.38, 0.24, 0.03], [x, y, 0.37]); ball(g, m.gold, 0.028, [x, y, 0.41]); } }
      box(g, m.darkWood, [0.74, 0.22, 0.6], [0, 0.75, open ? 0.34 : 0.04]);
      for (let i = 0; i < 4; i++) cyl(g, m.gold, 0.045, 0.045, 0.06, [-0.18 + i * 0.12, 0.75, open ? 0.66 : 0.36], [0, 0, Math.PI / 2], 16);
      box(g, m.paper, [0.42, 0.015, 0.3], [-0.4, 0.99, 0.1], [0, 0.3, 0]);
      cyl(g, m.black, 0.07, 0.08, 0.14, [0.55, 1.05, -0.1]);
      cyl(g, m.ivory, 0.005, 0.012, 0.5, [0.55, 1.3, -0.1], [0, 0, -0.5]);
      break;
    }
    case 'table': {
      cyl(g, m.wood, 0.72, 0.72, 0.09, [0, 0.9, 0], undefined, 40);
      ring(g, m.gold, 0.72, 0.022, [0, 0.9, 0], [Math.PI / 2, 0, 0]);
      turned(g, m.darkWood, [[0.4, 0], [0.34, 0.08], [0.09, 0.2], [0.16, 0.5], [0.07, 0.72], [0.22, 0.86]], [0, 0, 0]);
      if (thing.id === 'lampTable') {
        cyl(g, m.gold, 0.14, 0.18, 0.1, [0, 1, 0]); cyl(g, m.glass, 0.13, 0.13, 0.28, [0, 1.19, 0]); cyl(g, m.gold, 0.04, 0.15, 0.14, [0, 1.4, 0]); ring(g, m.gold, 0.09, 0.015, [0, 1.52, 0]);
      } else for (let i = 0; i < 4; i++) box(g, m.paper, [0.14, 0.01, 0.55], [-0.27 + i * 0.18 + rng.next() * 0.03, 0.955, rng.next() * 0.1 - 0.05], [0, rng.next() * 0.4 - 0.2, 0]);
      break;
    }
    case 'clock': {
      box(g, m.darkWood, [0.8, 0.55, 0.5], [0, 0.28, 0]);
      box(g, m.wood, [0.6, 1.5, 0.4], [0, 1.3, 0]);
      box(g, m.wood, [0.8, 0.8, 0.48], [0, 2.45, 0]);
      add(g, new THREE.CircleGeometry(0.29, 40), m.ivory, [0, 2.45, 0.245]);
      ring(g, m.gold, 0.3, 0.035, [0, 2.45, 0.25]);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; box(g, m.black, [0.015, 0.05, 0.005], [Math.sin(a) * 0.24, 2.45 + Math.cos(a) * 0.24, 0.252], [0, 0, -a]); }
      box(g, m.black, [0.022, 0.2, 0.01], [0, 2.54, 0.26]); box(g, m.black, [0.03, 0.14, 0.01], [0.05, 2.45, 0.262], [0, 0, -Math.PI / 2]);
      add(g, new THREE.PlaneGeometry(0.34, 1.05), m.black, [0, 1.3, 0.205]);
      cyl(g, m.gold, 0.008, 0.008, 0.68, [0, 1.45, 0.22]); cyl(g, m.gold, 0.12, 0.12, 0.03, [0, 1.05, 0.23], [Math.PI / 2, 0, 0]);
      ring(g, m.wood, 0.36, 0.06, [0, 2.86, 0], undefined, Math.PI).scale.y = 0.55; ball(g, m.gold, 0.08, [0, 3.12, 0]);
      break;
    }
    case 'mirror': {
      const oval = group(g, [0, 1.6, 0]);
      add(oval, new THREE.CircleGeometry(0.6, 48), m.glass, [0, 0, 0.02], [0, 0, 0], [1, 1.55, 1]);
      ring(oval, m.gold, 0.63, 0.085, [0, 0, 0.03]).scale.y = 1.55;
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; ball(oval, m.gold, 0.055, [Math.cos(a) * 0.7, Math.sin(a) * 1.08, 0.03]); }
      for (const x of [-0.62, 0.62]) { cyl(g, m.wood, 0.05, 0.07, 1.6, [x, 0.8, -0.08]); box(g, m.wood, [0.14, 0.08, 0.7], [x, 0.04, 0]); }
      break;
    }
    case 'portrait': {
      box(g, m.wood, [1.5, 0.8, 0.55], [0, 0.4, 0]); box(g, m.darkWood, [1.65, 0.1, 0.66], [0, 0.84, 0]);
      frame(g, m, portraitTexture(`${seed}:dancers`), 1.25, 1.55, 1.95, -0.05);
      turned(g, m.porcelain, [[0, 0], [0.1, 0.02], [0.16, 0.2], [0.05, 0.36], [0.09, 0.42]], [0.5, 0.89, 0.05]);
      break;
    }
    case 'case': {
      pedestal(g, m, 1.05);
      lidded(g, m, open, 1.05, thing.id === 'jewelcase' ? m.black : m.darkWood);
      if (thing.id === 'coffer') for (let i = 0; i < 3; i++) cyl(g, m.silver, 0.05, 0.05, 0.08, [-0.13 + i * 0.13, 1.2, 0.26], [0, 0, Math.PI / 2], 16);
      else if (thing.id === 'reliquary') for (let i = 0; i < 4; i++) cyl(g, m.gold, 0.045, 0.045, 0.04, [-0.18 + i * 0.12, 1.2, 0.26], [Math.PI / 2, 0, 0], 6);
      else { cyl(g, m.gold, 0.02, 0.02, 0.22, [0, 1.22, 0.29]); ball(g, m.gold, 0.05, [0, 1.34, 0.29]); }
      break;
    }
    case 'safe': {
      box(g, m.wood, [1.4, 0.85, 0.6], [0, 0.43, 0]); box(g, m.darkWood, [1.55, 0.1, 0.7], [0, 0.9, 0]);
      box(g, m.iron, [1.15, 1.15, 0.4], [0, 1.65, -0.08]);
      add(g, new THREE.PlaneGeometry(0.88, 0.88), m.black, [0, 1.65, 0.125]);
      const door = group(g, [-0.46, 1.65, 0.16]);
      door.rotation.y = open ? -1.9 : 0;
      box(door, m.iron, [0.92, 0.92, 0.09], [0.46, 0, 0]);
      cyl(door, m.silver, 0.2, 0.22, 0.09, [0.46, 0, 0.08], [Math.PI / 2, 0, 0], 40);
      box(door, m.black, [0.025, 0.13, 0.02], [0.46, 0.1, 0.135]);
      for (let i = 0; i < 3; i++) cyl(door, m.gold, 0.016, 0.016, 0.16, [0.74, 0, 0.09], [0, 0, (i / 3) * Math.PI], 8);
      for (const x of [0.07, 0.85]) for (const y of [-0.39, 0.39]) ball(door, m.silver, 0.028, [x, y, 0.05]);
      break;
    }
    case 'stand': {
      turned(g, m.wood, [[0.36, 0], [0.3, 0.06], [0.07, 0.16], [0.1, 0.5], [0.05, 0.9], [0.09, 1.18]], [0, 0, 0]);
      if (thing.id === 'maskStand') {
        cyl(g, m.velvet, 0.34, 0.42, 0.16, [0, 1.24, 0]);
        if (!open) { add(g, new THREE.CircleGeometry(0.13, 32), m.violet, [0, 1.47, 0]); ring(g, m.silver, 0.135, 0.022, [0, 1.47, 0]); }
      } else {
        const top = group(g, [0, 1.28, 0]); top.rotation.x = 0.55;
        box(top, m.wood, [0.82, 0.06, 0.6], [0, 0, 0]);
        for (const x of [-0.19, 0.19]) { box(top, m.paper, [0.36, 0.035, 0.48], [x, 0.05, 0], [0, 0, x > 0 ? 0.06 : -0.06]); for (let i = 0; i < 6; i++) box(top, m.cocoa, [0.26, 0.004, 0.012], [x, 0.075, -0.17 + i * 0.065]); }
      }
      break;
    }
    case 'bookshelf': {
      box(g, m.darkWood, [1.5, 2.6, 0.12], [0, 1.3, -0.2]);
      for (const x of [-0.72, 0.72]) box(g, m.wood, [0.1, 2.6, 0.45], [x, 1.3, 0]);
      for (const y of [0.1, 0.72, 1.34, 1.96, 2.56]) box(g, m.wood, [1.5, 0.08, 0.46], [0, y, 0]);
      const leathers = [0x4a1520, 0x1c2c45, 0x2c3d22, 0x5a4218, 0x3a1c12].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.65 }));
      for (const [row, y] of [0.14, 0.76, 1.38, 2].entries()) {
        let x = -0.66;
        while (x < 0.6) {
          const w = 0.05 + rng.next() * 0.07, h = 0.34 + rng.next() * 0.17;
          if (!(open && row === 1 && x > -0.3 && x < 0.2)) {
            const book = rng.pick(leathers);
            box(g, book, [w, h, 0.3], [x + w / 2, y + h / 2, 0.02]);
            box(g, m.gold, [w * 0.9, 0.018, 0.005], [x + w / 2, y + h * 0.75, 0.173]);
          }
          x += w + 0.008;
        }
      }
      ring(g, m.wood, 0.55, 0.07, [0, 2.62, 0], undefined, Math.PI).scale.y = 0.4;
      if (open) box(g, m.gold, [0.44, 0.44, 0.03], [-0.05, 0.99, -0.12]);
      break;
    }
    case 'armchair': {
      chair(g, m); g.scale.set(1.15, 1, 1);
      for (const x of [-0.42, 0.42]) { box(g, m.wood, [0.1, 0.09, 0.66], [x, 0.93, 0]); cyl(g, m.wood, 0.035, 0.045, 0.34, [x, 0.74, 0.27]); ball(g, m.gold, 0.055, [x, 0.95, 0.34]); }
      box(g, m.paper, [0.26, 0.012, 0.18], [0.05, 0.69, 0.1], [0, 0.4, 0]);
      break;
    }
    case 'piano': {
      box(g, m.black, [1.85, 1.15, 0.5], [0, 0.72, -0.05]); box(g, m.darkWood, [1.95, 0.08, 0.58], [0, 1.34, -0.05]);
      box(g, m.black, [1.85, 0.12, 0.34], [0, 0.78, 0.3]);
      for (let i = 0; i < 28; i++) box(g, m.ivory, [0.056, 0.03, 0.22], [-0.82 + i * 0.061, 0.855, 0.33]);
      for (let i = 0; i < 27; i++) if (![2, 6].includes(i % 7)) box(g, m.black, [0.032, 0.04, 0.13], [-0.79 + i * 0.061, 0.885, 0.29]);
      for (const x of [-0.84, 0.84]) turned(g, m.black, [[0.06, 0], [0.09, 0.1], [0.04, 0.35], [0.08, 0.72]], [x, 0, 0.36], 12);
      box(g, m.paper, [0.34, 0.012, 0.24], [0.3, 1.39, -0.05], [0, -0.3, 0]);
      break;
    }
    case 'musicbox': {
      pedestal(g, m, 1.05);
      lidded(g, m, open, 1.05, m.silver);
      cyl(g, m.gold, 0.014, 0.014, 0.16, [0.45, 1.2, 0], [0, 0, Math.PI / 2]); ball(g, m.gold, 0.035, [0.54, 1.2, 0]);
      turned(g, m.porcelain, [[0, 0], [0.07, 0.02], [0.012, 0.14], [0.03, 0.22], [0, 0.27]], [0, open ? 1.39 : 1.53, 0], 16);
      break;
    }
  }
  return g;
}
