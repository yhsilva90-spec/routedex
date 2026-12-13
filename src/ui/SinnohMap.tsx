import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, LocateFixed, MapPin, Minus, Plus, Sparkles } from 'lucide-react';
import type { Location, ProgressState } from '../domain/types';
import type { ThemeMode } from '../domain/theme';
import { getLocationProgress } from '../domain/progress';
import { getCompactLocationName, getLocationVisual } from '../domain/locationVisuals';
import {
  getMapLocationPoint,
  pointsToSvgPath,
  SINNOH_MAP_DOCK,
  SINNOH_MAP_NODES,
  SINNOH_MAP_ROUTES,
  SINNOH_REFERENCE_CITIES,
  SINNOH_VIEWBOX,
} from '../domain/sinnohMap';

type CompletionStatus = 'unstarted' | 'partial' | 'complete';

export interface SinnohMapProps {
  allLocations: Location[];
  visibleLocationIds: ReadonlySet<string>;
  selectedId: string | null;
  progress: ProgressState;
  hasActiveFilter: boolean;
  theme: ThemeMode;
  onSelect: (locationId: string) => void;
}

export type SinnohMapDockProps = Omit<SinnohMapProps, 'theme'>;

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.2;

interface ViewportTransform {
  zoom: number;
  panX: number;
  panY: number;
}

interface RegionPreset {
  id: string;
  label: string;
  desktop: ViewportTransform;
  mobile: ViewportTransform;
}

const REGION_PRESETS: readonly RegionPreset[] = [
  { id: 'all', label: 'Sinnoh', desktop: { zoom: 1, panX: 0, panY: 0 }, mobile: { zoom: 1, panX: 0, panY: 0 } },
  { id: 'west', label: 'Oeste', desktop: { zoom: 1.85, panX: 230, panY: -120 }, mobile: { zoom: 2.35, panX: 230, panY: -135 } },
  { id: 'center', label: 'Centro', desktop: { zoom: 1.85, panX: 10, panY: -105 }, mobile: { zoom: 2.25, panX: -10, panY: -105 } },
  { id: 'east', label: 'Leste', desktop: { zoom: 1.85, panX: -235, panY: -115 }, mobile: { zoom: 2.35, panX: -275, panY: -115 } },
  { id: 'north', label: 'Norte', desktop: { zoom: 1.95, panX: 110, panY: 185 }, mobile: { zoom: 2.25, panX: 170, panY: 165 } },
  { id: 'battle', label: 'Batalha', desktop: { zoom: 2.0, panX: -245, panY: 175 }, mobile: { zoom: 2.5, panX: -260, panY: 185 } },
];

const MAP_PALETTE: Record<ThemeMode, {
  sea: [string, string, string];
  land: [string, string, string];
  snow: string;
  grid: string;
  coastHalo: string;
  landStroke: string;
}> = {
  light: {
    sea: ['#bddff3', '#9ecbe7', '#83b9dc'],
    land: ['#fcfafe', '#f4eff8', '#eae2f0'],
    snow: '#f2f9ff',
    grid: 'rgba(54, 34, 72, 0.065)',
    coastHalo: 'rgba(255, 255, 255, 0.78)',
    landStroke: '#3b294f',
  },
  dark: {
    sea: ['#030d19', '#061426', '#0a1f38'],
    land: ['#1d344e', '#172b42', '#122236'],
    snow: '#4e7ea1',
    grid: 'rgba(92, 196, 255, 0.08)',
    coastHalo: 'rgba(56, 210, 255, 0.28)',
    landStroke: '#62b6e6',
  },
};

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth <= 600;
}

function clampPan(nextX: number, nextY: number, targetZoom: number) {
  const maxOffsetX = ((targetZoom - 1) * SINNOH_VIEWBOX.width) / (2 * targetZoom);
  const maxOffsetY = ((targetZoom - 1) * SINNOH_VIEWBOX.height) / (2 * targetZoom);
  return {
    x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
    y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
  };
}

function getCompletionStatus(captured: number, total: number): CompletionStatus {
  if (total > 0 && captured >= total) return 'complete';
  if (captured > 0) return 'partial';
  return 'unstarted';
}

function getPointerDistance(points: Map<number, { x: number; y: number }>): number {
  const values = [...points.values()];
  if (values.length < 2) return 0;
  const dx = values[1].x - values[0].x;
  const dy = values[1].y - values[0].y;
  return Math.hypot(dx, dy);
}

export function SinnohMap({
  allLocations,
  visibleLocationIds,
  selectedId,
  progress,
  hasActiveFilter,
  theme,
  onSelect,
}: SinnohMapProps) {
  const [zoom, setZoom] = useState<number>(() => (isMobileViewport() ? 2.35 : 1));
  const [pan, setPan] = useState<{ x: number; y: number }>(() => (
    isMobileViewport() ? clampPan(230, -135, 2.35) : { x: 0, y: 0 }
  ));
  const [activeRegion, setActiveRegion] = useState<string>(() => (isMobileViewport() ? 'west' : 'all'));
  const [dragging, setDragging] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const didDragRef = useRef(false);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  // Zoom pela roda do mouse / gesto de scroll, centralizado no cursor.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const oldZoom = zoomRef.current;
      const factor = Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.05 : 0.0018));
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((oldZoom * factor).toFixed(3))));
      if (nextZoom === oldZoom) return;
      const fx = (event.clientX - rect.left) / rect.width;
      const fy = (event.clientY - rect.top) / rect.height;
      const oldW = SINNOH_VIEWBOX.width / oldZoom;
      const oldH = SINNOH_VIEWBOX.height / oldZoom;
      const cx = (SINNOH_VIEWBOX.width - oldW) / 2 - panRef.current.x + fx * oldW;
      const cy = (SINNOH_VIEWBOX.height - oldH) / 2 - panRef.current.y + fy * oldH;
      const newW = SINNOH_VIEWBOX.width / nextZoom;
      const newH = SINNOH_VIEWBOX.height / nextZoom;
      const nextPan = nextZoom === 1
        ? { x: 0, y: 0 }
        : clampPan((SINNOH_VIEWBOX.width - newW) / 2 - (cx - fx * newW), (SINNOH_VIEWBOX.height - newH) / 2 - (cy - fy * newH), nextZoom);
      zoomRef.current = nextZoom;
      setZoom(nextZoom);
      setActiveRegion(nextZoom === 1 ? 'all' : 'custom');
      setPan(nextPan);
    };
    svg.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg.removeEventListener('wheel', handleWheel);
  }, []);
  const prevSelectedRef = useRef(selectedId);

  const palette = MAP_PALETTE[theme];

  const locationById = useMemo(
    () => new Map(allLocations.map((item) => [item.id, item])),
    [allLocations],
  );

  const groupedLocations = useMemo(() => ([
    { label: 'Rotas', items: allLocations.filter((loc) => loc.category === 'route') },
    { label: 'Áreas', items: allLocations.filter((loc) => loc.category === 'area') },
    { label: 'Especiais', items: allLocations.filter((loc) => loc.category === 'special') },
  ]), [allLocations]);

  const progressById = useMemo(() => {
    const map = new Map<string, { captured: number; total: number; percent: number; status: CompletionStatus }>();
    for (const loc of allLocations) {
      const info = getLocationProgress(loc, progress);
      map.set(loc.id, { ...info, status: getCompletionStatus(info.captured, info.total) });
    }
    return map;
  }, [allLocations, progress]);

  useEffect(() => {
    if (prevSelectedRef.current === selectedId) return;
    prevSelectedRef.current = selectedId;
    if (!selectedId) return;
    const point = getMapLocationPoint(selectedId);
    const currentZoom = zoomRef.current;
    if (point && currentZoom > 1) {
      setPan(clampPan(SINNOH_VIEWBOX.width / 2 - point[0], SINNOH_VIEWBOX.height / 2 - point[1], currentZoom));
    }
  }, [selectedId]);

  const applyZoom = (nextZoom: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    setActiveRegion(clamped === 1 ? 'all' : 'custom');
    setPan((current) => (clamped === 1 ? { x: 0, y: 0 } : clampPan(current.x, current.y, clamped)));
  };

  const focusRegion = (preset: RegionPreset) => {
    const target = isMobileViewport() ? preset.mobile : preset.desktop;
    setZoom(target.zoom);
    setActiveRegion(preset.id);
    setPan(target.zoom === 1 ? { x: 0, y: 0 } : clampPan(target.panX, target.panY, target.zoom));
  };

  const resetView = () => {
    setZoom(1);
    setActiveRegion('all');
    setPan({ x: 0, y: 0 });
  };

  const handleQuickSelect = (locationId: string) => {
    if (!locationId) return;
    const point = getMapLocationPoint(locationId);
    if (point && isMobileViewport() && zoomRef.current === 1) {
      const targetZoom = 2.35;
      zoomRef.current = targetZoom;
      setZoom(targetZoom);
      setActiveRegion('custom');
      setPan(clampPan(SINNOH_VIEWBOX.width / 2 - point[0], SINNOH_VIEWBOX.height / 2 - point[1], targetZoom));
    }
    onSelect(locationId);
  };

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 2) {
      const dist = getPointerDistance(pointersRef.current);
      if (dist > 0) {
        pinchStartRef.current = { dist, zoom };
        setDragging(false);
        dragStartRef.current = null;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events
        }
      }
      return;
    }

    if (zoom <= 1) return;
    didDragRef.current = false;
    dragStartRef.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const newDist = getPointerDistance(pointersRef.current);
      if (newDist > 0 && pinchStartRef.current.dist > 0) {
        applyZoom(pinchStartRef.current.zoom * (newDist / pinchStartRef.current.dist));
      }
      return;
    }

    if (!dragStartRef.current || !svgRef.current) return;
    if (!dragging) {
      const dist = Math.hypot(event.clientX - dragStartRef.current.x, event.clientY - dragStartRef.current.y);
      if (dist <= 6) return;
      didDragRef.current = true;
      setDragging(true);
      setActiveRegion('custom');
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore pointer capture errors on synthetic events
      }
    }

    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = SINNOH_VIEWBOX.width / rect.width;
    const scaleY = SINNOH_VIEWBOX.height / rect.height;
    const dx = ((event.clientX - dragStartRef.current.x) * scaleX) / zoom;
    const dy = ((event.clientY - dragStartRef.current.y) * scaleY) / zoom;
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerEnd = (event: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      setDragging(false);
      dragStartRef.current = null;
      if (didDragRef.current) {
        setTimeout(() => { didDragRef.current = false; }, 0);
      }
    }
  };

  const hoveredLocation = hoveredId ? locationById.get(hoveredId) : null;
  const hoveredProgress = hoveredId ? progressById.get(hoveredId) : null;

  const viewWidth = SINNOH_VIEWBOX.width / zoom;
  const viewHeight = SINNOH_VIEWBOX.height / zoom;
  const viewX = (SINNOH_VIEWBOX.width - viewWidth) / 2 - pan.x;
  const viewY = (SINNOH_VIEWBOX.height - viewHeight) / 2 - pan.y;

  const completedRegions = useMemo(
    () => allLocations.filter((loc) => progressById.get(loc.id)?.status === 'complete').length,
    [allLocations, progressById],
  );

  return (
    <div className="sinnoh-map-frame" data-testid="sinnoh-map">
      <div className="sinnoh-map-hud-top">
        <div className="sinnoh-map-cartouche">
          <Compass size={15} />
          <div>
            <strong>Atlas de Sinnoh</strong>
            <span>{completedRegions}/{allLocations.length} áreas completas</span>
          </div>
        </div>

        <div className="sinnoh-map-controls" role="group" aria-label="Controles de zoom do mapa">
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={() => applyZoom(zoom - 0.35)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Reduzir zoom"
            title="Reduzir zoom"
          >
            <Minus size={14} />
          </button>
          <span className="map-zoom-readout">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={() => applyZoom(zoom + 0.35)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Aumentar zoom"
            title="Aumentar zoom"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={resetView}
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
            aria-label="Centralizar mapa"
            title="Centralizar mapa"
          >
            <LocateFixed size={14} />
          </button>
        </div>
      </div>

      <div className="sinnoh-map-regions" role="group" aria-label="Focar região no mapa">
        {REGION_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            data-testid={`map-region-${preset.id}`}
            className={`map-region-btn ${activeRegion === preset.id ? 'active' : ''}`}
            aria-pressed={activeRegion === preset.id}
            onClick={() => focusRegion(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="sinnoh-map-jump">
        <label htmlFor="sinnoh-map-quick-select">
          <MapPin size={14} />
          <span>Ir para local</span>
        </label>
        <select
          id="sinnoh-map-quick-select"
          data-testid="map-quick-select"
          aria-label="Ir direto para uma localização"
          value={selectedId ?? ''}
          onChange={(event) => handleQuickSelect(event.target.value)}
        >
          {groupedLocations.map((group) => (
            <optgroup label={group.label} key={group.label}>
              {group.items.map((loc) => {
                const info = progressById.get(loc.id);
                return (
                  <option value={loc.id} key={loc.id}>
                    {getCompactLocationName(loc.name)} ({info?.captured ?? 0}/{info?.total ?? 0})
                  </option>
                );
              })}
            </optgroup>
          ))}
        </select>
      </div>

      <svg
        ref={svgRef}
        className={`sinnoh-map-svg ${zoom > 1 ? 'pannable' : ''} ${dragging ? 'dragging' : ''} ${zoom < 1.45 ? 'is-overview' : ''}`}
        viewBox={`${viewX} ${viewY} ${viewWidth} ${viewHeight}`}
        role="img"
        aria-label="Mapa interativo da região de Sinnoh"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={(event) => {
          handlePointerEnd(event);
          setHoveredId(null);
        }}
      >
        <defs>
          <pattern id="sinnoh-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke={palette.grid} strokeWidth="1" />
          </pattern>
          <linearGradient id="sinnoh-sea" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.sea[0]} />
            <stop offset="55%" stopColor={palette.sea[1]} />
            <stop offset="100%" stopColor={palette.sea[2]} />
          </linearGradient>
          <linearGradient id="sinnoh-land" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor={palette.land[0]} />
            <stop offset="65%" stopColor={palette.land[1]} />
            <stop offset="100%" stopColor={palette.land[2]} />
          </linearGradient>
          <linearGradient id="sinnoh-snow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.snow} stopOpacity={0.9} />
            <stop offset="100%" stopColor={palette.snow} stopOpacity={0} />
          </linearGradient>
          <filter id="land-shadow" x="-5%" y="-5%" width="110%" height="110%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#07111c" floodOpacity="0.26" />
          </filter>
        </defs>

        {/* Sea & Cartographic Graticule */}
        <g pointerEvents="none">
          <rect x="-200" y="-200" width="1400" height="1120" fill="url(#sinnoh-sea)" />
          <rect x="0" y="0" width={SINNOH_VIEWBOX.width} height={SINNOH_VIEWBOX.height} fill="url(#sinnoh-grid)" />
        </g>

        {/* Subtle coastal bathymetry halos */}
        <g className="sinnoh-coast-halo" pointerEvents="none" fill="none" stroke={palette.coastHalo} strokeWidth="14" strokeLinejoin="round">
          <path d="M 118 592 C 118 548, 128 505, 134 472 C 142 440, 178 446, 206 432 C 216 392, 212 344, 240 310 C 264 282, 294 268, 316 246 C 322 192, 320 132, 344 82 C 378 52, 444 54, 474 88 C 488 128, 474 198, 492 252 C 520 278, 578 286, 634 294 C 674 300, 728 320, 782 356 C 810 388, 816 440, 826 490 C 846 510, 886 520, 892 556 C 894 590, 846 594, 796 588 C 752 606, 686 632, 608 632 C 556 632, 514 622, 480 622 C 452 634, 444 674, 398 676 C 350 676, 336 646, 314 624 C 282 612, 252 622, 218 624 C 172 626, 126 620, 118 592 Z" />
          <path d="M 636 258 C 632 196, 646 130, 684 90 C 734 52, 818 54, 858 98 C 884 146, 878 218, 852 268 C 814 296, 738 292, 672 282 C 648 278, 638 270, 636 258 Z" />
          <path d="M 836 452 C 836 408, 848 364, 882 344 C 920 330, 954 352, 952 392 C 946 428, 916 462, 878 470 C 852 474, 838 466, 836 452 Z" />
        </g>

        {/* Sinnoh Landmasses */}
        <g filter="url(#land-shadow)" pointerEvents="none">
          {/* Mainland Sinnoh */}
          <path
            className="sinnoh-landmass"
            d="M 118 592 C 118 548, 128 505, 134 472 C 142 440, 178 446, 206 432 C 216 392, 212 344, 240 310 C 264 282, 294 268, 316 246 C 322 192, 320 132, 344 82 C 378 52, 444 54, 474 88 C 488 128, 474 198, 492 252 C 520 278, 578 286, 634 294 C 674 300, 728 320, 782 356 C 810 388, 816 440, 826 490 C 846 510, 886 520, 892 556 C 894 590, 846 594, 796 588 C 752 606, 686 632, 608 632 C 556 632, 514 622, 480 622 C 452 634, 444 674, 398 676 C 350 676, 336 646, 314 624 C 282 612, 252 622, 218 624 C 172 626, 126 620, 118 592 Z"
            fill="url(#sinnoh-land)"
            stroke={palette.landStroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Northern Snowpoint frost cap */}
          <path
            d="M 322 220 C 322 172, 322 126, 344 82 C 378 52, 444 54, 474 88 C 486 122, 476 174, 484 220 Z"
            fill="url(#sinnoh-snow)"
          />
          {/* Battle Zone Northeast Island */}
          <path
            className="sinnoh-landmass"
            d="M 636 258 C 632 196, 646 130, 684 90 C 734 52, 818 54, 858 98 C 884 146, 878 218, 852 268 C 814 296, 738 292, 672 282 C 648 278, 638 270, 636 258 Z"
            fill="url(#sinnoh-land)"
            stroke={palette.landStroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Pokémon League Eastern Island */}
          <path
            className="sinnoh-landmass"
            d="M 836 452 C 836 408, 848 364, 882 344 C 920 330, 954 352, 952 392 C 946 428, 916 462, 878 470 C 852 474, 838 466, 836 452 Z"
            fill="url(#sinnoh-land)"
            stroke={palette.landStroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Iron Island */}
          <path
            className="sinnoh-landmass"
            d="M 142 392 C 142 368, 162 356, 182 364 C 202 374, 200 408, 180 420 C 158 428, 142 414, 142 392 Z"
            fill="url(#sinnoh-land)"
            stroke={palette.landStroke}
            strokeWidth="2"
          />
          {/* Fullmoon Island */}
          <path
            className="sinnoh-landmass"
            d="M 88 266 C 88 248, 102 238, 118 244 C 132 252, 130 278, 114 286 C 98 292, 88 282, 88 266 Z"
            fill="url(#sinnoh-land)"
            stroke={palette.landStroke}
            strokeWidth="2"
          />
        </g>

        {/* Mt. Coronet central spine & Stark Mountain cartographic relief */}
        <g className="sinnoh-relief" pointerEvents="none" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Mt. Coronet ridge */}
          <path d="M 420 490 L 434 468 L 448 490" />
          <path d="M 426 446 L 444 416 L 462 446" />
          <path d="M 418 398 L 442 360 L 466 398" />
          <path d="M 424 342 L 444 308 L 464 342" />
          <path d="M 422 288 L 442 256 L 462 288" />
          <path d="M 426 232 L 442 204 L 458 232" />
          <path d="M 428 182 L 442 158 L 456 182" />
          {/* Stark Mountain ridge */}
          <path d="M 776 108 L 798 76 L 820 108" />
          <path d="M 762 114 L 778 92 L 792 114" />
        </g>

        {/* The Three Lakes */}
        <g className="sinnoh-lakes" pointerEvents="none" strokeWidth="1.5">
          <ellipse cx="146" cy="556" rx="18" ry="13" />
          <ellipse cx="366" cy="92" rx="19" ry="13" />
          <ellipse cx="738" cy="516" rx="20" ry="14" />
        </g>

        {/* Subtle engraved region watermark labels */}
        <g className="sinnoh-region-labels" pointerEvents="none">
          <text x="444" y="298" textAnchor="middle">CORDILHEIRA CORONET</text>
          <text x="752" y="218" textAnchor="middle">ZONA DE BATALHA</text>
          <text x="90" y="458" textAnchor="middle">MAR DE SINNOH</text>
        </g>

        {/* Compass Rose in bottom-left sea */}
        <g className="sinnoh-compass" transform="translate(68, 652)" pointerEvents="none">
          <circle cx="0" cy="0" r="24" className="compass-ring" strokeWidth="1.1" />
          <circle cx="0" cy="0" r="19" fill="none" className="compass-inner" strokeWidth="0.8" strokeDasharray="2 2" />
          <polygon points="0,-21 4,-4 0,-7 -4,-4" className="compass-north" />
          <polygon points="0,21 4,4 0,7 -4,4" className="compass-south" />
          <polygon points="21,0 4,4 7,0 4,-4" className="compass-wing" opacity="0.65" />
          <polygon points="-21,0 -4,4 -7,0 -4,-4" className="compass-wing" opacity="0.65" />
          <text x="0" y="-27" textAnchor="middle" fontSize="9" fontWeight="700" className="compass-label">N</text>
        </g>

        {/* Non-encounter Reference Cities */}
        <g className="sinnoh-ref-cities" pointerEvents="none">
          {SINNOH_REFERENCE_CITIES.map((city) => {
            const offset = labelOffset(city.labelPos ?? 'bottom', 10);
            return (
              <g key={city.name} transform={`translate(${city.x}, ${city.y})`}>
                <rect x="-3.5" y="-3.5" width="7" height="7" rx="1" className="ref-city-dot" strokeWidth="1.4" />
                <text x={offset.dx} y={offset.dy} textAnchor={offset.anchor} className="ref-city-label">
                  {city.name}
                </text>
              </g>
            );
          })}
        </g>

        {/* Interactive Routes (201–230) */}
        <g className="sinnoh-routes-layer">
          {SINNOH_MAP_ROUTES.map((route) => {
            const loc = locationById.get(route.id);
            const info = progressById.get(route.id);
            if (!loc || !info) return null;
            const isSelected = selectedId === route.id;
            const isHovered = hoveredId === route.id;
            const isVisible = visibleLocationIds.has(route.id);
            const isDimmed = hasActiveFilter && !isVisible;
            const pathD = pointsToSvgPath(route.path);

            return (
              <g
                key={route.id}
                data-map-interactive="true"
                className={`map-route status-${info.status} ${route.water ? 'is-water' : ''} ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={`${loc.name} · ${info.captured} de ${info.total} capturados`}
                aria-pressed={isSelected}
                onClick={() => { if (didDragRef.current) return; onSelect(route.id); }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect(route.id);
                  }
                }}
                onMouseEnter={() => setHoveredId(route.id)}
                onMouseLeave={() => setHoveredId((current) => (current === route.id ? null : current))}
              >
                {/* Generous invisible hit area */}
                <path d={pathD} fill="none" stroke="transparent" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
                {/* Route casing & inked stroke */}
                <path d={pathD} className="map-route-casing" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d={pathD} className="map-route-line" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                {/* Route number badge */}
                <g data-testid={`map-route-${route.id}`} transform={`translate(${route.labelAt[0]}, ${route.labelAt[1]})`} className="map-route-pill">
                  <rect x="-15.5" y="-9.5" width="31" height="19" rx="4.5" />
                  <text x="0" y="3.8" textAnchor="middle">{route.shortLabel}</text>
                </g>
              </g>
            );
          })}
        </g>

        {/* Interactive Area & Landmark Nodes */}
        <g className="sinnoh-nodes-layer">
          {SINNOH_MAP_NODES.map((node) => {
            const loc = locationById.get(node.id);
            const info = progressById.get(node.id);
            if (!loc || !info) return null;
            const visual = getLocationVisual(loc);
            const isSelected = selectedId === node.id;
            const isHovered = hoveredId === node.id;
            const isVisible = visibleLocationIds.has(node.id);
            const isDimmed = hasActiveFilter && !isVisible;
            const offset = labelOffset(node.labelPos ?? 'bottom', 13);

            return (
              <g
                key={node.id}
                data-testid={`map-node-${node.id}`}
                data-map-interactive="true"
                transform={`translate(${node.x}, ${node.y})`}
                className={`map-node kind-${visual.kind} status-${info.status} ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={`${getCompactLocationName(loc.name)} · ${info.captured} de ${info.total} capturados`}
                aria-pressed={isSelected}
                onClick={() => { if (didDragRef.current) return; onSelect(node.id); }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect(node.id);
                  }
                }}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId((current) => (current === node.id ? null : current))}
              >
                {/* Generous hit target */}
                <circle cx="0" cy="0" r="14" fill="transparent" />
                {/* Selection pulse halo */}
                {isSelected && <circle cx="0" cy="0" r="11.5" className="map-node-ring" />}
                {/* Marker shape by location kind */}
                {visual.kind === 'city' ? (
                  <circle cx="0" cy="0" r="6.5" className="map-node-marker" />
                ) : visual.kind === 'dungeon' || visual.kind === 'cave' ? (
                  <polygon points="0,-7.5 7.5,0 0,7.5 -7.5,0" className="map-node-marker" />
                ) : (
                  <rect x="-6" y="-6" width="12" height="12" rx="3" className="map-node-marker" />
                )}
                <text x={offset.dx} y={offset.dy} textAnchor={offset.anchor} className="map-node-label">
                  {node.shortLabel}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Hover Tooltip */}
      {hoveredLocation && hoveredProgress && (
        <div className="sinnoh-map-tooltip" role="status" aria-live="polite">
          <div className="sinnoh-map-tooltip-head">
            <strong>{getCompactLocationName(hoveredLocation.name)}</strong>
            <span>{getLocationVisual(hoveredLocation).label}</span>
          </div>
          <div className="sinnoh-map-tooltip-meta">
            <span>{hoveredProgress.captured}/{hoveredProgress.total} capturados</span>
            <span>{hoveredProgress.percent}%</span>
          </div>
          <div className="sinnoh-map-tooltip-bar">
            <span style={{ width: `${hoveredProgress.percent}%` }} />
          </div>
        </div>
      )}

      {/* Mobile Overview Helper Hint */}
      {zoom < 1.45 && (
        <div className="sinnoh-map-overview-hint">
          Toque em Oeste, Centro, Leste, Norte ou Batalha para ampliar e ler todas as rotas
        </div>
      )}

      {/* Map Legend */}
      <div className="sinnoh-map-legend">
        <span><i className="legend-dot unstarted" /> Não iniciado</span>
        <span><i className="legend-dot partial" /> Em progresso</span>
        <span><i className="legend-dot complete" /> 100% Completo</span>
        <span><i className="legend-dot selected" /> Selecionado</span>
      </div>
    </div>
  );
}

export function SinnohMapDock({
  allLocations,
  visibleLocationIds,
  selectedId,
  progress,
  hasActiveFilter,
  onSelect,
}: SinnohMapDockProps) {
  const locationById = useMemo(
    () => new Map(allLocations.map((item) => [item.id, item])),
    [allLocations],
  );

  const progressById = useMemo(() => {
    const map = new Map<string, { captured: number; total: number; percent: number; status: CompletionStatus }>();
    for (const loc of allLocations) {
      const info = getLocationProgress(loc, progress);
      map.set(loc.id, { ...info, status: getCompletionStatus(info.captured, info.total) });
    }
    return map;
  }, [allLocations, progress]);

  return (
    <div className="sinnoh-map-dock" aria-label="Zonas especiais e eventos de Sinnoh">
      <div className="sinnoh-map-dock-header">
        <Sparkles size={14} />
        <span>Zonas Especiais e Eventos</span>
      </div>
      <div className="sinnoh-map-dock-grid">
        {SINNOH_MAP_DOCK.map((item) => {
          const loc = locationById.get(item.id);
          const info = progressById.get(item.id);
          if (!loc || !info) return null;
          const isSelected = selectedId === item.id;
          const isDimmed = hasActiveFilter && !visibleLocationIds.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`map-dock-${item.id}`}
              className={`map-dock-chip status-${info.status} ${isSelected ? 'is-selected' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
              aria-pressed={isSelected}
              onClick={() => onSelect(item.id)}
            >
              <div className="map-dock-chip-top">
                <strong>{item.shortLabel}</strong>
                <span>{info.captured}/{info.total}</span>
              </div>
              <small>{item.subtitle}</small>
              <div className="map-dock-chip-bar">
                <span style={{ width: `${info.percent}%` }} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function labelOffset(pos: 'top' | 'bottom' | 'left' | 'right', dist: number) {
  switch (pos) {
    case 'top':
      return { dx: 0, dy: -dist, anchor: 'middle' as const };
    case 'left':
      return { dx: -dist, dy: 3, anchor: 'end' as const };
    case 'right':
      return { dx: dist, dy: 3, anchor: 'start' as const };
    default:
      return { dx: 0, dy: dist + 4, anchor: 'middle' as const };
  }
}
