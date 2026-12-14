import React, { useMemo, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { getLocationProgress } from '../domain/progress';
import type { ThemeMode } from '../domain/theme';
import type { Location, ProgressState } from '../domain/types';

interface JohtoMapProps {
  allLocations: Location[];
  visibleLocationIds: Set<string>;
  selectedId: string | null;
  progress: ProgressState;
  hasActiveFilter: boolean;
  theme: ThemeMode;
  onSelect: (locationId: string) => void;
}

const JOHTO_NODES: Array<{ id: string; label: string; x: number; y: number; kind: 'city' | 'route' | 'dungeon' }> = [
  { id: 'johto-new-bark-town', label: 'New Bark', x: 760, y: 420, kind: 'city' },
  { id: 'johto-route-29', label: 'Rt. 29', x: 670, y: 420, kind: 'route' },
  { id: 'johto-route-30', label: 'Rt. 30', x: 590, y: 360, kind: 'route' },
  { id: 'johto-sprout-tower', label: 'Sprout Tower', x: 540, y: 290, kind: 'dungeon' },
  { id: 'johto-ruins-of-alph', label: 'Ruins of Alph', x: 500, y: 350, kind: 'dungeon' },
  { id: 'johto-route-32', label: 'Rt. 32', x: 540, y: 420, kind: 'route' },
  { id: 'johto-union-cave', label: 'Union Cave', x: 540, y: 480, kind: 'dungeon' },
  { id: 'johto-ilex-forest', label: 'Ilex Forest', x: 430, y: 500, kind: 'dungeon' },
  { id: 'johto-national-park', label: 'National Park', x: 390, y: 310, kind: 'dungeon' },
  { id: 'johto-burned-tower', label: 'Burned Tower', x: 440, y: 210, kind: 'dungeon' },
  { id: 'johto-bell-tower', label: 'Bell Tower', x: 485, y: 190, kind: 'dungeon' },
  { id: 'johto-whirl-islands', label: 'Whirl Islands', x: 220, y: 440, kind: 'dungeon' },
  { id: 'johto-lake-of-rage', label: 'Lake of Rage', x: 610, y: 130, kind: 'dungeon' },
  { id: 'johto-ice-path', label: 'Ice Path', x: 700, y: 180, kind: 'dungeon' },
  { id: 'johto-mt-silver', label: 'Mt. Silver', x: 850, y: 330, kind: 'dungeon' },
];

const JOHTO_PATHS = [
  'M 760 420 L 670 420 L 590 360 L 540 290',
  'M 540 290 L 540 420 L 540 480 L 430 500 L 390 310 L 440 210 L 485 190',
  'M 485 190 L 610 130 L 700 180 L 760 420 L 850 330',
  'M 390 310 L 220 440',
];

export function JohtoMap({ allLocations, visibleLocationIds, selectedId, progress, hasActiveFilter, theme, onSelect }: JohtoMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const didDragRef = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const locationById = useMemo(() => new Map(allLocations.map((loc) => [loc.id, loc])), [allLocations]);

  const applyZoom = (next: number) => {
    const clamped = Math.max(1, Math.min(2.8, Number(next.toFixed(2))));
    setZoom(clamped);
    if (clamped === 1) setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    didDragRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStartRef.current || !svgRef.current) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - dragStartRef.current.x, e.clientY - dragStartRef.current.y) <= 6) return;
      didDragRef.current = true;
      setDragging(true);
    }
    const rect = svgRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragStartRef.current.x) * (1000 / rect.width)) / zoom;
    const dy = ((e.clientY - dragStartRef.current.y) * (620 / rect.height)) / zoom;
    setPan({
      x: Math.max(-350, Math.min(350, dragStartRef.current.panX + dx)),
      y: Math.max(-220, Math.min(220, dragStartRef.current.panY + dy)),
    });
  };

  const handlePointerEnd = () => {
    setDragging(false);
    dragStartRef.current = null;
    if (didDragRef.current) setTimeout(() => { didDragRef.current = false; }, 0);
  };

  const vw = 1000 / zoom;
  const vh = 620 / zoom;
  const vx = (1000 - vw) / 2 - pan.x;
  const vy = (620 - vh) / 2 - pan.y;
  const isDark = theme === 'dark';

  return (
    <div className={`sinnoh-map-frame ${isDark ? 'theme-dark' : 'theme-light'}`}>
      <div className="sinnoh-map-toolbar">
        <div className="sinnoh-map-title">
          <strong>Atlas de Johto &amp; Kanto</strong>
          <span>{allLocations.length} áreas mapeadas</span>
        </div>
        <div className="sinnoh-map-zoom">
          <button type="button" onClick={() => applyZoom(zoom - 0.35)} disabled={zoom <= 1} aria-label="Diminuir zoom"><Minus size={14} /></button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => applyZoom(zoom + 0.35)} disabled={zoom >= 2.8} aria-label="Aumentar zoom"><Plus size={14} /></button>
          <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} disabled={zoom === 1} aria-label="Resetar zoom"><RotateCcw size={13} /></button>
        </div>
      </div>

      <svg
        ref={svgRef}
        className={`sinnoh-map-svg ${dragging ? 'is-dragging' : ''}`}
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <rect x="0" y="0" width="1000" height="620" fill={isDark ? '#0e1b2d' : '#a8d5f2'} />
        {/* Johto + Kanto landmass silhouette */}
        <path
          d="M 140 460 Q 170 280 280 200 Q 420 100 640 100 Q 820 120 910 260 Q 940 390 860 480 Q 680 530 480 530 Q 280 540 140 460 Z"
          fill={isDark ? '#1a2c42' : '#efe3c6'}
          stroke={isDark ? '#3a5a7c' : '#8b7355'}
          strokeWidth="3"
        />
        {JOHTO_PATHS.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={isDark ? '#4a7099' : '#c9933b'} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
        ))}
        {JOHTO_NODES.map((node) => {
          const loc = locationById.get(node.id);
          if (!loc) return null;
          const info = getLocationProgress(loc, progress);
          const isSelected = selectedId === node.id;
          const dimmed = hasActiveFilter && !visibleLocationIds.has(node.id);
          const isComplete = info.total > 0 && info.captured === info.total;
          const fill = isComplete ? '#1fb866' : node.kind === 'city' ? '#e5534b' : node.kind === 'dungeon' ? '#8b5cf6' : '#f5b74d';
          return (
            <g
              key={node.id}
              data-map-interactive="true"
              style={{ cursor: 'pointer', opacity: dimmed ? 0.3 : 1 }}
              onClick={() => { if (didDragRef.current) return; onSelect(node.id); }}
            >
              {isSelected && <circle cx={node.x} cy={node.y} r="17" fill="none" stroke="#fff" strokeWidth="2.5" />}
              <circle cx={node.x} cy={node.y} r={node.kind === 'city' ? 10 : 8} fill={fill} stroke="#111827" strokeWidth="2" />
              <text
                x={node.x}
                y={node.y + 22}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={isDark ? '#e2e8f0' : '#1e293b'}
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
