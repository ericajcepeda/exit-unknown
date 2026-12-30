import { useEffect, useRef } from 'react';
import type { Scenario, Thing } from '../engine/types';
import { wallName } from './Room';
import { GalleryScene } from './three/scene';

interface Props { scenario: Scenario; wall: number; opened: string[]; highlight: boolean; calm: boolean; onSelect: (t: Thing) => void; onFail: () => void }

/**
 * 3D view. The canvas is decorative to assistive technology; every object also has a real
 * button, positioned over it, that serves keyboard and screen reader users.
 */
export default function Scene3D({ scenario, wall, opened, highlight, calm, onSelect, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<GalleryScene | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const latest = useRef({ wall, opened, onSelect, onFail });
  latest.current = { wall, opened, onSelect, onFail };

  useEffect(() => {
    let s: GalleryScene;
    try { s = new GalleryScene(host.current!, scenario); }
    catch { latest.current.onFail(); return; }
    scene.current = s;
    s.setOpened(latest.current.opened);
    s.setWall(latest.current.wall, true);
    s.onAnchors = (anchors) => anchors.forEach((a) => {
      const b = buttons.current.get(a.id);
      if (!b) return;
      b.style.transform = `translate(${a.x}px, ${a.y}px) translate(-50%, -50%)`;
      b.style.visibility = a.visible ? 'visible' : 'hidden';
    });
    const canvas = host.current!.querySelector('canvas')!;
    const lost = (e: Event) => { e.preventDefault(); latest.current.onFail(); };
    const wheel = (e: WheelEvent) => { e.preventDefault(); s.zoomBy(Math.exp(-e.deltaY * 0.0015)); };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('wheel', wheel, { passive: false });
    return () => { canvas.removeEventListener('webglcontextlost', lost); s.dispose(); scene.current = null; };
  }, [scenario]);

  useEffect(() => { if (scene.current) scene.current.calm = calm; }, [calm, scenario]);
  useEffect(() => scene.current?.setWall(wall), [wall]);
  useEffect(() => scene.current?.setOpened(opened), [opened]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.scrim') || e.ctrlKey || e.metaKey) return;
      if (e.key === '+' || e.key === '=') scene.current?.zoomBy(1.25);
      if (e.key === '-') scene.current?.zoomBy(0.8);
      if (e.key === '0') scene.current?.resetView();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const release = (id: number) => pointers.current.delete(id);
  const byId = (id: string | null) => scenario.things.find((t) => t.id === id);

  return (
    <div className={`scene${highlight ? ' highlight' : ''}`} ref={host} role="group" aria-label={wallName(wall)}
      onPointerDown={(e) => {
        if (!(e.target instanceof HTMLCanvasElement)) return;
        e.target.setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        // A second finger starts a pinch, which must never count as a tap.
        drag.current = { x: e.clientX, y: e.clientY, moved: pointers.current.size > 1 ? 99 : 0 };
      }}
      onPointerCancel={(e) => { release(e.pointerId); drag.current = null; }}
      onPointerMove={(e) => {
        if (pointers.current.has(e.pointerId)) {
          const before = spread();
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size > 1) {
            if (before) scene.current?.zoomBy(spread() / before);
            return;
          }
        }
        const d = drag.current;
        if (d && e.buttons) {
          scene.current?.pan(d.x - e.clientX, d.y - e.clientY);
          drag.current = { x: e.clientX, y: e.clientY, moved: d.moved + Math.abs(d.x - e.clientX) + Math.abs(d.y - e.clientY) };
        } else if (e.target instanceof HTMLCanvasElement) {
          const id = scene.current?.pick(e.clientX, e.clientY);
          e.target.style.cursor = id ? 'pointer' : 'grab';
          buttons.current.forEach((b, key) => b.classList.toggle('hover', key === id));
        }
      }}
      onPointerUp={(e) => {
        if (!release(e.pointerId)) return;
        const d = drag.current;
        drag.current = null;
        if (!d || d.moved > 8) return;
        const thing = byId(scene.current?.pick(e.clientX, e.clientY) ?? null);
        if (thing) onSelect(thing);
      }}>
      <div className="zoom" role="group" aria-label="Zoom">
        <button aria-label="Zoom in" onClick={() => scene.current?.zoomBy(1.35)}>+</button>
        <button aria-label="Zoom out" onClick={() => scene.current?.zoomBy(1 / 1.35)}>−</button>
        <button aria-label="Reset view" onClick={() => scene.current?.resetView()}>⟲</button>
      </div>
      <p className="sr-only">On display: {Object.entries(scenario.decor[wall]!).map(([k, n]) => `${n} ${k}`).join(', ')}</p>
      {scenario.things.map((t) => (
        <button key={t.id} className="hotspot" ref={(el) => { if (el) buttons.current.set(t.id, el); else buttons.current.delete(t.id); }}
          aria-label={`${t.name}${opened.includes(t.id) ? ' (opened)' : ''}`} onClick={() => onSelect(t)}>{t.name}</button>
      ))}
    </div>
  );
}
