/** Surface textures painted at runtime, so the game ships no third-party images. */
import * as THREE from 'three';
import { createRng, type Rng } from '../../engine/rng';

const SIZE = 512;
type Paint = (c: CanvasRenderingContext2D, rng: Rng) => void;

function canvas(seed: string, paint: Paint) {
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  paint(el.getContext('2d')!, createRng(seed));
  return el;
}

function speckle(c: CanvasRenderingContext2D, rng: Rng, n: number, radius: number, alpha: number) {
  for (let i = 0; i < n; i++) {
    const x = rng.next() * SIZE, y = rng.next() * SIZE, r = 1 + rng.next() * radius;
    c.fillStyle = rng.next() > 0.5 ? `rgba(255,240,215,${alpha})` : `rgba(20,10,5,${alpha})`;
    for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
      c.beginPath(); c.arc(x + dx, y + dy, r, 0, Math.PI * 2); c.fill();
    }
  }
}

function texture(el: HTMLCanvasElement, repeatX: number, repeatY: number, color = true) {
  const t = new THREE.CanvasTexture(el);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const plaster: Paint = (c, rng) => {
  c.fillStyle = '#6e5c4a'; c.fillRect(0, 0, SIZE, SIZE);
  speckle(c, rng, 90, 60, 0.035); speckle(c, rng, 700, 10, 0.05); speckle(c, rng, 4000, 2, 0.08);
};
const stone: Paint = (c, rng) => {
  c.fillStyle = '#3a322b'; c.fillRect(0, 0, SIZE, SIZE);
  for (let row = 0; row < 4; row++) for (let col = -1; col < 3; col++) {
    const x = col * 256 + (row % 2) * 128, y = row * 128, l = 34 + rng.next() * 10;
    for (const off of [0, SIZE]) { c.fillStyle = `hsl(30 14% ${l}%)`; c.fillRect(x + off + 3, y + 3, 250, 122); }
  }
  speckle(c, rng, 900, 8, 0.07); speckle(c, rng, 3000, 2, 0.1);
};
const planks: Paint = (c, rng) => {
  for (let i = 0; i < 8; i++) {
    c.fillStyle = `hsl(22 ${38 + rng.next() * 10}% ${18 + rng.next() * 9}%)`; c.fillRect(i * 64, 0, 64, SIZE);
    for (let g = 0; g < 26; g++) {
      c.strokeStyle = `rgba(10,4,0,${0.08 + rng.next() * 0.18})`; c.lineWidth = 0.5 + rng.next() * 1.5;
      const x = i * 64 + rng.next() * 64;
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + rng.next() * 12 - 6, 170, x + rng.next() * 12 - 6, 340, x, SIZE); c.stroke();
    }
    c.fillStyle = '#100804'; c.fillRect(i * 64, 0, 2, SIZE); c.fillRect(i * 64, rng.int(0, SIZE), 64, 2);
  }
};
const wood: Paint = (c, rng) => {
  c.fillStyle = '#6a3f29'; c.fillRect(0, 0, SIZE, SIZE);
  for (let g = 0; g < 260; g++) {
    c.strokeStyle = `rgba(${rng.next() > 0.3 ? '25,10,4' : '190,130,80'},${0.05 + rng.next() * 0.2})`; c.lineWidth = 0.5 + rng.next() * 3;
    const x = rng.next() * SIZE;
    c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + rng.next() * 30 - 15, 170, x + rng.next() * 30 - 15, 340, x, SIZE); c.stroke();
  }
};
const damask: Paint = (c, rng) => {
  c.fillStyle = '#7c1f26'; c.fillRect(0, 0, SIZE, SIZE);
  c.fillStyle = 'rgba(220,120,110,.22)';
  for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
    const x = col * 128 + (row % 2) * 64, y = row * 128;
    for (let p = 0; p < 8; p++) {
      c.save(); c.translate(x, y); c.rotate((p / 8) * Math.PI * 2);
      c.beginPath(); c.ellipse(0, 24, 8, p % 2 ? 16 : 24, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
  }
  speckle(c, rng, 3000, 2, 0.08);
};
const rug: Paint = (c, rng) => {
  c.fillStyle = '#4c1418'; c.fillRect(0, 0, SIZE, SIZE);
  const ring = (r: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(256, 256, r, 0, Math.PI * 2); c.stroke(); };
  ring(244, 16, '#a3854f'); ring(222, 6, '#1d2338'); ring(175, 30, '#6e2a24'); ring(120, 4, '#a3854f'); ring(60, 20, '#1d2338');
  c.fillStyle = '#a3854f';
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; c.beginPath(); c.arc(256 + Math.cos(a) * 196, 256 + Math.sin(a) * 196, 7, 0, 7); c.fill(); }
  speckle(c, rng, 6000, 2, 0.13);
};

/** A painted portrait, different for every seed and frame. */
export function portraitTexture(seed: string) {
  return texture(canvas(seed, (c, rng) => {
    const hue = rng.int(15, 45);
    const shade = (x: number, y: number, r: number, inner: string, outer: string) => {
      const g = c.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, inner); g.addColorStop(1, outer); return g;
    };
    c.fillStyle = shade(200, 150, 420, `hsl(${hue} 32% 27%)`, '#080504'); c.fillRect(0, 0, SIZE, SIZE);
    c.filter = 'blur(3px)';
    const coat = rng.pick([350, 220, 150, 275]);
    c.fillStyle = shade(200, 330, 260, `hsl(${coat} 40% 24%)`, `hsl(${coat} 45% 6%)`);
    c.beginPath(); c.moveTo(80, 520); c.bezierCurveTo(110, 320, 190, 300, 256, 296); c.bezierCurveTo(330, 300, 410, 320, 436, 520); c.fill();
    c.fillStyle = '#8a7a66'; c.beginPath(); c.moveTo(232, 296); c.quadraticCurveTo(256, 400, 282, 296); c.fill();
    c.fillStyle = `hsl(${rng.int(10, 35)} 40% 12%)`; c.beginPath(); c.ellipse(256, 192, 82, 104, 0, 0, 7); c.fill();
    c.fillStyle = shade(236, 190, 100, '#c59b7c', '#52321f');
    c.beginPath(); c.moveTo(232, 270); c.lineTo(234, 308); c.lineTo(280, 308); c.lineTo(282, 270); c.fill();
    c.beginPath(); c.ellipse(258, 210, 56, 76, 0, 0, 7); c.fill();
    c.fillStyle = `hsl(${coat} 30% 9%)`;
    c.beginPath(); c.moveTo(200, 188); c.quadraticCurveTo(230, 170, 258, 190); c.quadraticCurveTo(288, 170, 318, 188); c.quadraticCurveTo(306, 224, 278, 214); c.quadraticCurveTo(258, 198, 240, 214); c.quadraticCurveTo(212, 224, 200, 188); c.fill();
    c.strokeStyle = 'rgba(70,25,20,.8)'; c.lineWidth = 5; c.beginPath(); c.moveTo(240, 254); c.quadraticCurveTo(258, 261, 276, 253); c.stroke();
    c.filter = 'none';
    speckle(c, rng, 2500, 3, 0.09);
  }), 1, 1);
}

export function createMaterials() {
  const textures: THREE.Texture[] = [];
  const surface = (seed: string, paint: Paint, rx: number, ry: number, bump: number, props: THREE.MeshStandardMaterialParameters) => {
    const el = canvas(seed, paint);
    const map = texture(el, rx, ry), bumpMap = texture(el, rx, ry, false);
    textures.push(map, bumpMap);
    return new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: bump, ...props });
  };
  const flat = (color: number, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  return {
    textures,
    plaster: surface('plaster', plaster, 3, 1.5, 1.5, { roughness: 0.95 }),
    stone: surface('stone', stone, 5, 1, 4, { roughness: 0.9 }),
    floor: surface('floor', planks, 3, 3, 2, { roughness: 0.55 }),
    wood: surface('wood', wood, 1, 1, 1, { roughness: 0.48 }),
    darkWood: surface('wood2', wood, 1, 1, 1, { roughness: 0.55, color: 0x8a6a5c }),
    cloth: surface('damask', damask, 3, 1, 0.6, { roughness: 0.85 }),
    velvet: new THREE.MeshPhysicalMaterial({ color: 0x4d0a12, roughness: 0.85, sheen: 0.55, sheenColor: new THREE.Color(0xc8423c), sheenRoughness: 0.5 }),
    rug: surface('rug', rug, 1, 1, 1, { roughness: 1 }),
    gold: flat(0xb8904a, 0.34, 0.9),
    silver: flat(0xc9ccd0, 0.25, 0.95),
    iron: flat(0x3b3a3d, 0.5, 0.8),
    black: flat(0x0b0809, 0.7),
    paper: flat(0xd8c9a4, 0.9),
    ivory: flat(0xece2c8, 0.5),
    porcelain: flat(0xd9d2e6, 0.25, 0.1),
    red: flat(0x8f101f, 0.55),
    leaf: flat(0x2d4a2a, 0.8),
    bread: flat(0xa5622c, 0.75),
    cocoa: flat(0x32190f, 0.4),
    apple: flat(0xa8421f, 0.4),
    grape: flat(0x2a1230, 0.35),
    flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 0.8), toneMapped: false }),
    fire: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.75, 0.12), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.25, 0.5), toneMapped: false }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x5a7088, roughness: 0.06, metalness: 0.85 }),
    violet: new THREE.MeshPhysicalMaterial({ color: 0x7a35d0, roughness: 0.1, metalness: 0.2, emissive: 0x2a0a55 }),
  };
}
export type Materials = ReturnType<typeof createMaterials>;
