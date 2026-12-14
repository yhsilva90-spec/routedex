import { useEffect, useMemo, useRef, useState } from 'react';
import { decodeSaveCode, encodeSaveCode } from './domain/saveCode';
import { cloudSyncEnabled, generateSyncCode, normalizeSyncCode, pullProgress, pushProgress, syncCodeStorageKey } from './domain/cloudSync';
import {
  ArchiveRestore, Check, ChevronDown, ChevronRight, CircleHelp, Download, Filter, LayoutList, Map as MapIcon,
  Medal, Moon, PackageCheck, PanelLeftClose, PanelLeftOpen, Route, Search, Settings2, ShieldCheck, Sparkles, Sun, Sunrise, Trophy, Upload, X,
} from 'lucide-react';
import { acquisitions, eliteFour, gymLeaders, locations, pokemon, pokemonById, postgame, spriteUrl, tms } from './data';
import { createProgress, filterEncounters, getLocationProgress, toggleCaptured, toggleChecklist, toggleLeagueChecklist } from './domain/progress';
import { getEncounterChanceLabels, getEncounterLevelLabels, groupEncountersByMethod } from './domain/encounters';
import { expandedRouteLayout, getBalancedRowSizes, getLocationGridColumns } from './domain/layout';
import { getDexToggleEncounter } from './domain/dex';
import type { Encounter, EncounterTime, GameVersion, LeagueMember, Location, ProgressState } from './domain/types';
import { getAcquisitionGroupLabel } from './domain/acquisitions';
import { getCompactLocationName, getLocationVisual, type LocationVisualKind } from './domain/locationVisuals';
import { getPokemonTypeTone } from './domain/typeVisuals';
import { loadStoredProgress, requestPersistentBrowserStorage, saveStoredProgress } from './domain/storage';
import { parseProgress, serializeProgress } from './domain/progress';
import { cycleThemePreference, getLegendaryTheme, loadThemePreference, resolveTheme, saveThemePreference, type ThemeMode, type ThemePreference } from './domain/theme';
import { CaveIcon, CityIcon, ChecklistIcon, CompassIcon, DialgaCrestIcon, DungeonIcon, FishingEncounterIcon, ForestIcon, GrassEncounterIcon, IslandIcon, LeagueBadgeIcon, MapAtlasIcon, PalkiaCrestIcon, ParkIcon, PokedexIcon, RadarEncounterIcon, RoutePathIcon, SurfEncounterIcon, SwarmEncounterIcon, TmScrollIcon, WaterIcon } from './ui/icons';
import { getRegion, regions } from './data/regions';
import { SinnohMap, SinnohMapDock } from './ui/SinnohMap';
import { JohtoMap } from './ui/JohtoMap';
import { evolutionMethods } from './data/evolutionMethods';
import { buildHashRoute, parseHashRoute, type GameId, type Tab } from './domain/router';

type VersionFilter = GameVersion | 'all';
type TimeFilter = EncounterTime | 'all';

const categories = [
  { key: 'route', label: 'Rotas', icon: RoutePathIcon },
  { key: 'area', label: 'Áreas', icon: MapAtlasIcon },
  { key: 'special', label: 'Especiais', icon: CompassIcon },
] as const;

function loadProgressForGame(gameId: GameId): ProgressState {
  try {
    const raw = window.localStorage.getItem(`routedex.progress.${gameId}`);
    if (raw) return parseProgress(raw);
    if (gameId === 'bdsp') return loadStoredProgress(window.localStorage);
    return createProgress();
  } catch {
    return createProgress();
  }
}

function saveProgressForGame(gameId: GameId, progress: ProgressState) {
  try {
    window.localStorage.setItem(`routedex.progress.${gameId}`, serializeProgress(progress));
    if (gameId === 'bdsp') saveStoredProgress(window.localStorage, progress);
  } catch { /* Exportar continua disponível se o navegador bloquear storage. */ }
}

function loadInitialThemePreference(): ThemePreference {
  try {
    return loadThemePreference(window.localStorage);
  } catch {
    return 'system';
  }
}

function App() {
  const [route, setRoute] = useState(() => parseHashRoute(typeof window !== 'undefined' ? window.location.hash : ''));
  const { gameId, tab } = route;
  const region = getRegion(gameId);
  const navigate = (nextGame: GameId, nextTab: Tab) => {
    const hash = buildHashRoute(nextGame, nextTab);
    if (window.location.hash !== hash) window.location.hash = hash;
    setRoute({ gameId: nextGame, tab: nextTab });
  };
  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [prefersDark, setPrefersDark] = useState<boolean>(() => Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));
  const [themePreference, setThemePreference] = useState<ThemePreference>(loadInitialThemePreference);
  const theme: ThemeMode = resolveTheme(themePreference, prefersDark);
  const legendary = getLegendaryTheme(theme);
  const [progress, setProgress] = useState<ProgressState>(() => loadProgressForGame(gameId));
  useEffect(() => {
    setProgress(loadProgressForGame(gameId));
  }, [gameId]);
  const [query, setQuery] = useState('');
  const [version, setVersion] = useState<VersionFilter>('all');
  const [time, setTime] = useState<TimeFilter>('all');
  const [status, setStatus] = useState<'all' | 'open' | 'complete'>('all');
  const [expanded, setExpanded] = useState<string | null>(locations.find((item) => item.category === 'route')?.id ?? null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

  const [syncCode, setSyncCode] = useState<string | null>(() => { try { return window.localStorage.getItem(syncCodeStorageKey); } catch { return null; } });
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const skipNextPush = useRef(true);
  const activateSync = (code: string | null) => { setSyncCode(code); try { if (code) window.localStorage.setItem(syncCodeStorageKey, code); else window.localStorage.removeItem(syncCodeStorageKey); } catch { /* sem storage */ } };

  // Ao abrir o app com um código ativo, traz a versão da nuvem (o outro dispositivo pode ter avançado).
  useEffect(() => {
    if (!cloudSyncEnabled || !syncCode) return;
    let cancelled = false;
    setSyncState('syncing');
    pullProgress(syncCode).then((remote) => {
      if (cancelled) return;
      if (remote) { skipNextPush.current = true; setProgress(remote.progress); }
      setSyncState('synced');
    }).catch(() => { if (!cancelled) setSyncState('error'); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Salva automaticamente na nuvem (com debounce) a cada alteração de progresso.
  useEffect(() => {
    if (!cloudSyncEnabled || !syncCode) return;
    if (skipNextPush.current) { skipNextPush.current = false; return; }
    setSyncState('syncing');
    const timer = window.setTimeout(() => {
      pushProgress(syncCode, progress).then(() => setSyncState('synced')).catch(() => setSyncState('error'));
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [progress, syncCode]);

  useEffect(() => {
    saveProgressForGame(gameId, progress);
  }, [gameId, progress]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.themeMode = themePreference;
    document.documentElement.dataset.legendary = legendary;
    document.documentElement.style.colorScheme = theme;

    const themeMetas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    themeMetas.forEach((meta) => {
      if (themePreference === 'system') {
        meta.content = meta.media.includes('dark') ? '#050d1a' : '#ffffff';
      } else {
        meta.content = theme === 'dark' ? '#050d1a' : '#ffffff';
      }
    });
  }, [theme, themePreference, legendary]);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersDark(event.matches);
    };
    media.addEventListener?.('change', handleChange);
    return () => media.removeEventListener?.('change', handleChange);
  }, []);
  useEffect(() => { void requestPersistentBrowserStorage(); }, []);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); }, [tab]);

  const toggleTheme = () => {
    setThemePreference((current) => {
      const next = cycleThemePreference(current, prefersDark);
      saveThemePreference(window.localStorage, next);
      return next;
    });
  };

  const selectTab = (nextTab: Tab) => {
    navigate(gameId, nextTab);
    if (window.innerWidth <= 900) {
      setSidebarCollapsed(true);
    }
  };

  const capturedCount = Object.values(progress.capturedPokemon).filter(Boolean).length;
  const sinnohCaught = region.regionalPokemon.filter((item) => progress.capturedPokemon[item.id]).length;
  const postgameDone = Object.values(progress.postgameCompleted).filter(Boolean).length;
  const tmDone = Object.values(progress.collectedTMs).filter(Boolean).length;
  const gymDone = Object.values(progress.gymLeadersCompleted).filter(Boolean).length;
  const eliteFourDone = Object.values(progress.eliteFourCompleted).filter(Boolean).length;

  const toggleEncounter = (encounter: Encounter) => setProgress((current) => toggleCaptured(current, encounter));
  const toggleTask = (key: 'postgameCompleted' | 'collectedTMs', id: number) => setProgress((current) => toggleChecklist(current, key, id));
  const toggleLeagueTask = (member: LeagueMember) => setProgress((current) => toggleLeagueChecklist(current, member.kind === 'gym' ? 'gymLeadersCompleted' : 'eliteFourCompleted', member.id));

  const showCode = async (code: string, hint: string) => {
    try { await navigator.clipboard.writeText(code); window.alert(`${hint}\n\n${code}\n\n(Código copiado.)`); }
    catch { window.prompt(hint, code); }
  };
  const copySaveCode = async () => {
    if (cloudSyncEnabled) {
      const code = syncCode ?? generateSyncCode();
      try {
        await pushProgress(code, progress);
        if (!syncCode) { skipNextPush.current = true; activateSync(code); }
        setSyncState('synced');
        await showCode(code, 'Seu código de sincronização. Use "Carregar código" nos outros dispositivos; o progresso passa a sincronizar sozinho.');
      } catch { setSyncState('error'); window.alert('Não foi possível salvar na nuvem agora. Tente novamente.'); }
      return;
    }
    await showCode(await encodeSaveCode(progress), 'Código de salvamento offline (cole em "Carregar código" no outro dispositivo):');
  };
  const loadSaveCode = async () => {
    const raw = window.prompt('Cole seu código (RDX-XXXX-XXXX-XXXX). Isso substituirá o progresso deste dispositivo:');
    if (!raw) return;
    try {
      if (/^RDX1\./.test(raw.trim())) { setProgress(await decodeSaveCode(raw)); return; }
      if (!cloudSyncEnabled) { window.alert('Sincronização na nuvem não está configurada neste site.'); return; }
      const code = normalizeSyncCode(raw);
      const remote = await pullProgress(code);
      if (!remote) { window.alert('Código não encontrado.'); return; }
      skipNextPush.current = true;
      setProgress(remote.progress);
      activateSync(code);
      setSyncState('synced');
    } catch { window.alert('Código inválido ou erro de conexão.'); }
  };

  const nextPreference = cycleThemePreference(themePreference, prefersDark);
  const currentThemeLabel = themePreference === 'system'
    ? `Tema automático do dispositivo (${theme === 'dark' ? 'Dialga · Escuro' : 'Palkia · Claro'})`
    : theme === 'dark'
      ? 'Tema Dialga (Escuro)'
      : 'Tema Palkia (Claro)';
  const nextThemeLabel = nextPreference === 'system'
    ? 'voltar ao modo automático do dispositivo'
    : nextPreference === 'dark'
      ? 'mudar para Dialga (Escuro)'
      : 'mudar para Palkia (Claro)';
  const themeActionLabel = `${currentThemeLabel}. Clique para ${nextThemeLabel}`;

  return (
    <div className={`app-shell theme-${theme} ${sidebarCollapsed ? 'sidebar-collapsed' : 'sidebar-expanded'}`} data-game={gameId}>
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">{theme === 'dark' ? <DialgaCrestIcon size={22} /> : <PalkiaCrestIcon size={22} />}</div>
          <div><div className="brand-name">RouteDex</div><div className="brand-subtitle">{region.themeSubtitle[theme]}</div></div>
        </div>
        <div className="topbar-actions">
          <select className="game-switcher" aria-label="Selecionar jogo" value={gameId} onChange={(e) => navigate(e.target.value as GameId, tab)}>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>{r.id === 'bdsp' ? 'BD / SP · Sinnoh' : 'HG / SS · Johto'}</option>
            ))}
          </select>
          <button
            type="button"
            data-testid="theme-toggle"
            className={`ghost-button theme-toggle-btn ${themePreference === 'system' ? 'is-auto' : ''}`}
            aria-label={themeActionLabel}
            title={themeActionLabel}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <DialgaCrestIcon size={16} /> : <PalkiaCrestIcon size={16} />}
            <span>{themePreference === 'system' ? `Auto · ${theme === 'dark' ? 'Dialga' : 'Palkia'}` : theme === 'dark' ? 'Dialga' : 'Palkia'}</span>
            {themePreference === 'system' && <i className="theme-auto-dot" aria-hidden="true" />}
          </button>
          <button type="button" className="ghost-button" data-testid="save-code-copy" title="Copiar código de salvamento" onClick={() => void copySaveCode()}><Download size={16} /><span>{cloudSyncEnabled && syncCode ? 'Meu código' : 'Gerar código'}</span>{cloudSyncEnabled && syncCode && <i className={`sync-dot sync-${syncState}`} aria-label={`Sincronização: ${syncState}`} />}</button>
          <button type="button" className="ghost-button" data-testid="save-code-load" title="Carregar código de salvamento" onClick={() => void loadSaveCode()}><Upload size={16} /><span>Carregar código</span></button>
        </div>
      </header>

      <div className="workspace">
        <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : 'expanded'}`}>
          <button data-testid="sidebar-toggle" className="sidebar-toggle" type="button" aria-expanded={!sidebarCollapsed} aria-controls="primary-navigation" title={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'} onClick={() => setSidebarCollapsed((value) => !value)}>
            {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            <span className="sidebar-toggle-label">{sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}</span>
            <span className="mobile-nav-current">{tabTitle(tab)} · {capturedCount}/493</span>
          </button>
          <div className="sidebar-label">Seu progresso</div>
          <div className="progress-hero"><div className="progress-hero-number">{capturedCount}<span>/493</span></div><div className="progress-bar"><span style={{ width: `${Math.round((capturedCount / 493) * 100)}%` }} /></div><div className="progress-hero-caption">Pokémon capturados</div></div>
          <nav className="nav-list" id="primary-navigation" aria-label="Navegação principal">
            <NavButton active={tab === 'locations'} onClick={() => selectTab('locations')} icon={<RoutePathIcon size={17} />} label="Localizações" badge={`${region.locations.length}`} />
            <NavButton active={tab === 'sinnoh'} onClick={() => selectTab('sinnoh')} icon={<PokedexIcon size={17} />} label={region.dexName} badge={`${sinnohCaught}/${region.dexTotal}`} />
            <NavButton active={tab === 'national'} onClick={() => selectTab('national')} icon={<PokedexIcon size={17} />} label="National Dex" badge={`${capturedCount}/493`} />
            <NavButton active={tab === 'league'} onClick={() => selectTab('league')} icon={<LeagueBadgeIcon size={17} />} label="Ginásios" badge={`${gymDone + eliteFourDone}/${region.badgeCount + region.eliteFour.length}`} />
            <NavButton active={tab === 'postgame'} onClick={() => selectTab('postgame')} icon={<ChecklistIcon size={17} />} label="Pós-jogo" badge={`${postgameDone}/${region.postgame.length}`} />
            <NavButton active={tab === 'tms'} onClick={() => selectTab('tms')} icon={<TmScrollIcon size={17} />} label="TM Locations" badge={`${tmDone}/${tms.length}`} />
          </nav>
          <div className="sidebar-note"><Settings2 size={15} /><span>Progresso salvo<br />neste navegador</span></div>
        </aside>

        <main className="main-content">
          <div className="page-intro">
            {tab === 'locations' ? (
              <div className="locations-header-meta">
                {region.mapId === 'sinnoh' && (
                  <div className="view-mode-switch" role="group" aria-label="Modo de visualização das localizações">
                    <button type="button" data-testid="view-mode-map" className={`view-mode-btn ${viewMode === 'map' ? 'active' : ''}`} aria-pressed={viewMode === 'map'} onClick={() => setViewMode('map')}><MapIcon size={14} /> Mapa</button>
                    <button type="button" data-testid="view-mode-list" className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`} aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')}><LayoutList size={14} /> Lista</button>
                  </div>
                )}
                <div className="locations-subbar-meta">
                  <div className="location-count">{region.locations.length} localidades · checks compartilhados globalmente</div>
                  <div className="time-legend"><span><Sunrise size={13} /> manhã</span><span><Sun size={13} /> dia</span><span><Moon size={13} /> noite</span><span><CircleHelp size={13} /> não confirmado</span></div>
                </div>
              </div>
            ) : (
              <div><div className="eyebrow">CADERNETA DE PROGRESSO</div><h1>{tabTitle(tab)}</h1><p>{tabDescription(tab)}</p></div>
            )}
            <div className="summary-pills">
              <SummaryPill label={region.name} value={`${sinnohCaught}/${region.dexTotal}`} percent={Math.round((sinnohCaught / region.dexTotal) * 100)} />
              <SummaryPill label="Liga" value={`${gymDone + eliteFourDone}/${region.badgeCount + region.eliteFour.length}`} percent={Math.round(((gymDone + eliteFourDone) / (region.badgeCount + region.eliteFour.length)) * 100)} />
              <SummaryPill label="Pós-jogo" value={`${postgameDone}/${region.postgame.length}`} percent={Math.round((postgameDone / region.postgame.length) * 100)} />
              <SummaryPill label="TMs" value={`${tmDone}/${tms.length}`} percent={Math.round((tmDone / tms.length) * 100)} />
            </div>
          </div>
          {tab === 'locations' && <LocationsView {...{ query, setQuery, version, setVersion, time, setTime, status, setStatus, expanded, setExpanded, progress, theme, toggleEncounter, viewMode, locationsList: region.locations, mapId: region.mapId }} />}
          {tab === 'sinnoh' && <DexView items={region.regionalPokemon} progress={progress} onToggle={toggleEncounter} title={region.name} />}
          {tab === 'national' && <DexView items={pokemon} progress={progress} onToggle={toggleEncounter} title="National" />}
          {tab === 'league' && <LeagueView progress={progress} onToggle={toggleLeagueTask} gymLeaders={region.gymLeaders} eliteFour={region.eliteFour} regionName={region.name} />}
          {tab === 'postgame' && <ChecklistView items={region.postgame} state={progress.postgameCompleted} onToggle={(id) => toggleTask('postgameCompleted', id)} />}
          {tab === 'tms' && <TMView state={progress.collectedTMs} onToggle={(id) => toggleTask('collectedTMs', id)} />}
        </main>
      </div>
    </div>
  );
}

/** Imagem externa com placeholder (letra) sempre visível; a imagem só aparece depois de carregar com sucesso. */
function SafeImage({ src, alt, fallback, className }: { src?: string; alt: string; fallback: string; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setLoaded(false); setFailed(false); }, [src]);
  return (
    <span className={`safe-image ${className ?? ''}`}>
      {!loaded && <span className="safe-image-fallback" aria-hidden="true">{fallback}</span>}
      {src && !failed && <img src={src} alt={loaded ? alt : ''} referrerPolicy="no-referrer" style={{ opacity: loaded ? 1 : 0 }} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />}
    </span>
  );
}

function NavButton({ active, onClick, icon, label, badge }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; badge: string }) {
  return <button data-testid={`nav-${label.toLowerCase().replace(/ /g, '-')}`} className={`nav-item ${active ? 'active' : ''}`} title={label} aria-label={label} onClick={onClick}>{icon}<span>{label}</span><small>{badge}</small></button>;
}

function SummaryPill({ label, value, percent = 0 }: { label: string; value: string; percent?: number }) {
  return <div className="summary-pill"><span>{label}</span><strong>{value}</strong><div className="summary-pill-bar"><i style={{ width: `${percent}%` }} /></div></div>;
}

function LocationsView(props: { query: string; setQuery: (value: string) => void; version: VersionFilter; setVersion: (value: VersionFilter) => void; time: TimeFilter; setTime: (value: TimeFilter) => void; status: 'all' | 'open' | 'complete'; setStatus: (value: 'all' | 'open' | 'complete') => void; expanded: string | null; setExpanded: (value: string | null) => void; progress: ProgressState; theme: ThemeMode; toggleEncounter: (encounter: Encounter) => void; viewMode: 'map' | 'list'; locationsList: Location[]; mapId: 'sinnoh' | 'johto' }) {
  const { query, setQuery, version, setVersion, time, setTime, status, setStatus, expanded, setExpanded, progress, theme, toggleEncounter, viewMode, locationsList, mapId } = props;
  const [closing, setClosing] = useState<string | null>(null);
  const [locationColumns, setLocationColumns] = useState(() => getLocationGridColumns(window.innerWidth));
  useEffect(() => {
    const handleResize = () => setLocationColumns(getLocationGridColumns(window.innerWidth));
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  useEffect(() => {
    if (viewMode !== 'list' || !expanded || window.innerWidth > 600) return;
    const frame = window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-testid="location-card-${expanded}-expanded"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [expanded, viewMode]);
  const toggleLocation = (locationId: string) => {
    if (expanded === locationId) {
      setClosing(locationId);
      setExpanded(null);
      window.setTimeout(() => setClosing((current) => current === locationId ? null : current), 280);
      return;
    }
    setClosing(null);
    setExpanded(locationId);
  };
  const normalizedQuery = query.trim().toLowerCase();
  const visibleLocations = locations.filter((location) => {
    const progressInfo = getLocationProgress(location, progress);
    const locationMatches = !normalizedQuery || location.name.toLowerCase().includes(normalizedQuery) || location.encounters.some((item) => pokemonById.get(item.pokemonId)?.name.toLowerCase().includes(normalizedQuery));
    const statusMatches = status === 'all' || (status === 'complete' ? progressInfo.percent === 100 : progressInfo.percent < 100);
    return locationMatches && statusMatches;
  });
  const visibleLocationIds = useMemo(() => new Set(visibleLocations.map((item) => item.id)), [visibleLocations]);
  const hasActiveFilter = Boolean(normalizedQuery) || status !== 'all';
  const activeMapLocation = useMemo(() => {
    const selected = expanded ? locations.find((item) => item.id === expanded) : null;
    if (selected && (!hasActiveFilter || visibleLocationIds.has(selected.id))) return selected;
    return visibleLocations[0] ?? locations[0] ?? null;
  }, [expanded, hasActiveFilter, visibleLocationIds, visibleLocations]);

  const handleMapSelect = (locationId: string) => {
    setClosing(null);
    setExpanded(locationId);
    if (window.innerWidth <= 1120) {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('[data-testid="map-detail-panel"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const versionOptions: [string, string][] = mapId === 'johto'
    ? [['all', 'HG + SS'], ['BD', 'HeartGold'], ['SP', 'SoulSilver']]
    : [['all', 'BD + SP'], ['BD', 'Brilliant Diamond'], ['SP', 'Shining Pearl']];
  const toolbarEl = (
    <div className="toolbar"><label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar Pokémon ou localização..." />{query && <button type="button" className="search-clear" aria-label="Limpar busca" onClick={() => setQuery('')}><X size={14} /></button>}</label><div className="toolbar-label"><Filter size={15} /> Filtros</div><FilterSelect label="Versão" value={version} onChange={(value) => setVersion(value as VersionFilter)} options={versionOptions} /><FilterSelect label="Horário" value={time} onChange={(value) => setTime(value as TimeFilter)} options={[['all', 'Qualquer horário'], ['morning', 'Manhã'], ['day', 'Dia'], ['night', 'Noite'], ['unknown', 'Não confirmado']]} /><FilterSelect label="Status" value={status} onChange={(value) => setStatus(value as typeof status)} options={[['all', 'Todos'], ['open', 'Em aberto'], ['complete', 'Completos']]} /></div>
  );

  return <>
    {viewMode === 'list' && toolbarEl}
    {viewMode === 'map' ? (
      <div className="map-workspace">
        {mapId === 'johto' ? (
          <JohtoMap
            allLocations={locationsList}
            visibleLocationIds={visibleLocationIds}
            selectedId={activeMapLocation?.id ?? null}
            progress={progress}
            hasActiveFilter={hasActiveFilter}
            theme={theme}
            onSelect={handleMapSelect}
          />
        ) : (
          <SinnohMap
            allLocations={locationsList}
            visibleLocationIds={visibleLocationIds}
            selectedId={activeMapLocation?.id ?? null}
            progress={progress}
            hasActiveFilter={hasActiveFilter}
            theme={theme}
            onSelect={handleMapSelect}
          />
        )}
        <div className="map-side">
          {toolbarEl}
          {activeMapLocation && (
          <MapLocationDetail
            location={activeMapLocation}
            progress={progress}
            version={version}
            time={time}
            query={normalizedQuery}
            onToggle={toggleEncounter}
          />
          )}
        </div>
        <SinnohMapDock
          allLocations={locations}
          visibleLocationIds={visibleLocationIds}
          selectedId={activeMapLocation?.id ?? null}
          progress={progress}
          hasActiveFilter={hasActiveFilter}
          onSelect={handleMapSelect}
        />
      </div>
    ) : (
      categories.map(({ key, label, icon: Icon }) => {
        const group = visibleLocations.filter((location) => location.category === key);
        if (!group.length) return null;
        const rows = Array.from({ length: Math.ceil(group.length / locationColumns) }, (_, index) => group.slice(index * locationColumns, index * locationColumns + locationColumns));
        return <section className="location-section" key={key}><div className="section-heading"><div><Icon size={17} /><h2>{label}</h2></div><span>{group.length}</span></div><div className="location-grid">{rows.map((row, rowIndex) => { const expandedLocation = row.find((location) => location.id === expanded) ?? (closing ? row.find((location) => location.id === closing) : undefined); return <div className={`location-row-group ${expandedLocation ? 'has-expanded-panel' : ''}`} style={{ gap: `${expandedRouteLayout.panelGapPx}px` }} key={`${key}-${rowIndex}`}><div className={`location-row ${row.length === 1 ? 'single-location-row' : ''}`}>{row.map((location) => <LocationCard key={location.id} location={location} progress={progress} version={version} time={time} query={normalizedQuery} selected={expanded === location.id || closing === location.id} onToggleOpen={() => toggleLocation(location.id)} onToggle={toggleEncounter} />)}</div>{expandedLocation && <LocationCard key={`${expandedLocation.id}-expanded`} location={expandedLocation} progress={progress} version={version} time={time} query={normalizedQuery} selected expandedPanel closing={closing === expandedLocation.id} onToggleOpen={() => toggleLocation(expandedLocation.id)} onToggle={toggleEncounter} />}</div>; })}</div></section>;
      })
    )}
  </>;
}

function MapLocationDetail({ location, progress, version, time, query, onToggle }: { location: Location; progress: ProgressState; version: VersionFilter; time: TimeFilter; query: string; onToggle: (encounter: Encounter) => void }) {
  const locationProgress = getLocationProgress(location, progress);
  const locationVisual = getLocationVisual(location);
  const merged = mergeEncounters(location.encounters);
  const filtered = filterEncounters(merged, { version, time }).filter((item) => !query || pokemonById.get(item.pokemonId)?.name.toLowerCase().includes(query) || location.name.toLowerCase().includes(query));
  const methodGroups = groupEncountersByMethod(filtered);
  const displayName = getCompactLocationName(location.name);

  return (
    <aside className="map-detail-panel" data-testid="map-detail-panel" aria-label={`Encontros em ${displayName}`}>
      <div className="map-detail-header">
        <div className={`location-icon location-icon-${locationVisual.kind}`}>{locationIconForKind(locationVisual.kind)}</div>
        <div className="map-detail-title">
          <div className="map-detail-eyebrow">{locationVisual.label}</div>
          <h2 title={location.name}>{displayName}</h2>
          <div className="map-detail-progress-row">
            <span>{locationProgress.captured}/{locationProgress.total} capturados</span>
            <strong>{locationProgress.percent}%</strong>
          </div>
          <div className="map-detail-progress-bar"><span style={{ width: `${locationProgress.percent}%` }} /></div>
        </div>
      </div>
      <div className="map-detail-body">
        {methodGroups.length ? methodGroups.map((group) => {
          const groupCaptured = group.encounters.filter((encounter) => progress.capturedPokemon[encounter.pokemonId]).length;
          return (
            <section className="method-group map-detail-method" key={group.key}>
              <h3>
                <span className="method-heading-label">{methodIconForLabel(group.label)}{group.label}</span>
                <span className="method-group-progress">{groupCaptured}/{group.encounters.length}</span>
              </h3>
              <div className="map-detail-encounters">
                {group.encounters.map((encounter) => (
                  <EncounterRow key={encounter.id} encounter={encounter} progress={progress} time={time} onToggle={onToggle} />
                ))}
              </div>
            </section>
          );
        }) : <div className="empty-state">Nenhum encontro corresponde aos filtros nesta localização.</div>}
      </div>
    </aside>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) { return <label data-testid={`filter-${label.toLowerCase()}`} className="filter-select"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([option, text]) => <option value={option} key={option}>{text}</option>)}</select></label>; }

function LocationCard({ location, progress, version, time, query, selected = false, expandedPanel = false, closing = false, onToggleOpen, onToggle }: { location: Location; progress: ProgressState; version: VersionFilter; time: TimeFilter; query: string; selected?: boolean; expandedPanel?: boolean; closing?: boolean; onToggleOpen: () => void; onToggle: (encounter: Encounter) => void }) {
  const locationProgress = getLocationProgress(location, progress);
  const locationVisual = getLocationVisual(location);
  const merged = mergeEncounters(location.encounters);
  const filtered = filterEncounters(merged, { version, time }).filter((item) => !query || pokemonById.get(item.pokemonId)?.name.toLowerCase().includes(query) || location.name.toLowerCase().includes(query));
  const methodGroups = groupEncountersByMethod(filtered);
  const locationNumber = location.name.match(/\d+/)?.[0] ?? locationVisual.label.toUpperCase();
  const displayName = getCompactLocationName(location.name);
  return <article data-testid={`location-card-${location.id}${expandedPanel ? '-expanded' : ''}`} className={`location-card ${selected ? 'selected' : ''} ${expandedPanel ? 'expanded-panel' : ''} ${closing ? 'closing' : ''}`}>{!expandedPanel && <button data-testid={`location-header-${location.id}`} className="location-header" onClick={onToggleOpen}><span className="location-watermark" aria-hidden="true">{locationNumber}</span><div className={`location-icon location-icon-${locationVisual.kind}`}>{locationIconForKind(locationVisual.kind)}</div><div className="location-title"><strong title={location.name}>{displayName}</strong><span className="location-context"><span>{locationVisual.label}</span> · {locationProgress.captured}/{locationProgress.total} capturados</span></div><div className="location-progress"><span style={{ width: `${locationProgress.percent}%` }} /></div>{selected && <span className="location-open-label">Aberta</span>}{selected ? <ChevronDown size={18} /> : <ChevronRight size={18} />}</button>}{expandedPanel && <div className="encounter-list" style={{ paddingTop: `${expandedRouteLayout.panelTopPaddingPx}px` }}><div className="method-group-grid" style={{ alignItems: expandedRouteLayout.methodGroupAlign, gridAutoRows: `minmax(${expandedRouteLayout.methodGroupMinHeightPx}px, auto)` }}>{methodGroups.length ? methodGroups.map((group) => { const rowSizes = getBalancedRowSizes(group.encounters.length); let cursor = 0; const rows = rowSizes.map((size) => { const row = group.encounters.slice(cursor, cursor + size); cursor += size; return row; }); const groupCaptured = group.encounters.filter((encounter) => progress.capturedPokemon[encounter.pokemonId]).length; return <section className={`method-group method-group-${Math.min(3, group.encounters.length)} ${group.encounters.length >= 3 ? 'method-group-wide' : 'method-group-compact'}`} key={group.key}><h3><span className="method-heading-label">{methodIconForLabel(group.label)}{group.label}</span><span className="method-group-progress">{groupCaptured}/{group.encounters.length}</span></h3>{rows.map((row, rowIndex) => <div className={`encounter-packed-row row-${row.length}`} key={`${group.key}-row-${rowIndex}`}>{row.map((encounter) => <EncounterRow key={encounter.id} encounter={encounter} progress={progress} time={time} onToggle={onToggle} />)}</div>)}</section>; }) : <div className="empty-state">Nenhum encontro corresponde aos filtros.</div>}</div></div>}</article>;
}

function mergeEncounters(items: Encounter[]): Encounter[] {
  const byPokemon = new Map<number, Encounter>();
  items.forEach((item) => {
    const existing = byPokemon.get(item.pokemonId);
    if (!existing) { byPokemon.set(item.pokemonId, { ...item, times: [...item.times], versions: [...item.versions] }); return; }
    byPokemon.set(item.pokemonId, { ...existing, id: `${existing.locationId}-${existing.pokemonId}`, method: [existing.method, item.method].filter(Boolean).filter((value, index, array) => array.indexOf(value) === index).join(' · ') || undefined, condition: [existing.condition, item.condition].filter(Boolean).filter((value, index, array) => array.indexOf(value) === index).join(' · ') || undefined, times: [...new Set([...existing.times, ...item.times])], versions: [...new Set([...existing.versions, ...item.versions])], details: [...(existing.details ?? []), ...(item.details ?? [])] });
  });
  return [...byPokemon.values()];
}

function EncounterRow({ encounter, progress, time, onToggle, groupLabel }: { encounter: Encounter; progress: ProgressState; time: TimeFilter; onToggle: (encounter: Encounter) => void; groupLabel?: string }) {
  const item = pokemonById.get(encounter.pokemonId);
  if (!item) return null;
  const captured = Boolean(progress.capturedPokemon[item.id]);
  const chanceLabels = time !== 'all' ? getEncounterChanceLabels(encounter, time) : [];
  const levelLabels = getEncounterLevelLabels(encounter);
  return <div className={`encounter-row ${captured ? 'captured' : ''} ${groupLabel ? 'group-start' : ''}`} role="button" tabIndex={0} aria-pressed={captured} aria-label={`${captured ? 'Desmarcar' : 'Marcar'} ${item.name} como capturado`} onClick={() => onToggle(encounter)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onToggle(encounter); } }}><div className="encounter-group-marker">{groupLabel}</div><SafeImage className="sprite-safe" src={spriteUrl(item.id)} alt="" fallback={item.name.charAt(0)} /><div className="encounter-main"><div className="encounter-name"><span className="dex-number">#{String(item.id).padStart(3, '0')}</span><strong>{item.name}</strong>{item.types.map((type) => <span className={`type-chip type-${getPokemonTypeTone(type)}`} key={type}>{type}</span>)}</div><div className="encounter-meta"><div className="meta-primary">{encounter.versions.map((value) => <span className="version-chip" key={value}>{value}</span>)}<TimeIcons times={encounter.times} selected={time} />{chanceLabels.map((label) => <span className="chance-chip" key={label}>{label}</span>)}{levelLabels.map((label) => <span key={label}>{label}</span>)}</div></div></div><label className="capture-check" onClick={(event) => event.stopPropagation()}><input type="checkbox" checked={captured} onChange={() => onToggle(encounter)} /><span>{captured ? <PokeballIcon /> : <Check size={15} />}</span><em>{captured ? 'Capturado' : 'Capturar'}</em></label></div>;
}

function PokeballIcon() { return <svg className="pokeball-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3.5 12h6M14.5 12h6" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>; }

function TimeIcons({ times, selected }: { times: EncounterTime[]; selected: TimeFilter }) { return <span className="time-icons" title={times.includes('unknown') ? 'Horário não confirmado' : undefined}>{times.map((time) => <span className={selected !== 'all' && selected !== time ? 'time-muted' : ''} key={time}>{time === 'morning' ? <Sunrise size={15} aria-label="Manhã" /> : time === 'day' ? <Sun size={15} aria-label="Dia" /> : time === 'night' ? <Moon size={15} aria-label="Noite" /> : <CircleHelp size={15} aria-label="Horário não confirmado" />}</span>)}</span>; }

function DexView({ items, progress, onToggle, title }: { items: typeof pokemon; progress: ProgressState; onToggle: (encounter: Encounter) => void; title: string }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'missing' | 'captured'>('all');
  const normalized = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const matchesQuery = !normalized || item.name.toLowerCase().includes(normalized) || String(item.id) === normalized || String(item.sinnohNumber ?? '') === normalized;
    if (!matchesQuery) return false;
    const captured = Boolean(progress.capturedPokemon[item.id]);
    if (statusFilter === 'missing') return !captured;
    if (statusFilter === 'captured') return captured;
    return true;
  });
  return (
    <div className="dex-view">
      <div className="list-filter-bar">
        <label className="search-box">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Buscar na ${title}...`} />
          {query && <button type="button" className="search-clear" aria-label="Limpar busca" onClick={() => setQuery('')}><X size={14} /></button>}
        </label>
        <div className="filter-pill-group" role="group" aria-label="Filtrar status da Pokédex">
          {([['all', 'Todos'], ['missing', 'Faltando'], ['captured', 'Capturados']] as const).map(([key, label]) => (
            <button key={key} type="button" className={`filter-pill-btn ${statusFilter === key ? 'active' : ''}`} aria-pressed={statusFilter === key} onClick={() => setStatusFilter(key)}>{label}</button>
          ))}
        </div>
        <span className="list-filter-count">{filtered.length} Pokémon</span>
      </div>
      {filtered.length ? (
        <div className="dex-grid">
          {filtered.map((item) => {
            const encounter = getDexToggleEncounter(item.id, title, firstEncounter(item.id));
            const captured = Boolean(progress.capturedPokemon[item.id]);
            const itemAcquisitions = acquisitions.filter((acquisition) => acquisition.pokemonId === item.id);
            const toggle = () => onToggle(encounter);
            return <div className={`dex-card ${captured ? 'captured' : ''}`} key={item.id} role="button" tabIndex={0} aria-pressed={captured} aria-label={`${captured ? 'Desmarcar' : 'Marcar'} ${item.name} como capturado`} onClick={toggle} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } }}><SafeImage className="sprite-safe" src={spriteUrl(item.id)} alt="" fallback={item.name.charAt(0)} /><div className="dex-main"><div className="dex-name"><span className="dex-number">#{String(item.sinnohNumber ?? item.id).padStart(3, '0')}</span><strong>{item.name}</strong></div><div className="dex-types">{item.types.map((type) => <span className={`type-chip type-${getPokemonTypeTone(type)}`} key={type}>{type}</span>)}</div>{itemAcquisitions.length > 0 && <div className="dex-acquisitions">{itemAcquisitions.map((acquisition) => { const evoDetail = acquisition.group === 'evolution' ? evolutionMethods[item.id] : undefined; return <span key={acquisition.id}>{getAcquisitionGroupLabel(acquisition.group)}: {acquisition.label}{evoDetail ? ` (${evoDetail})` : ''}</span>; })}</div>}</div><label className="dex-capture-check" onClick={(event) => event.stopPropagation()}><input aria-label={`Marcar ${item.name} como capturado`} type="checkbox" checked={captured} onChange={toggle} /><span>{captured ? <PokeballIcon /> : <Check size={15} />}</span><em>{captured ? 'Capturado' : 'Capturar'}</em></label></div>;
          })}
        </div>
      ) : (
        <div className="empty-state">Nenhum Pokémon corresponde aos filtros atuais.</div>
      )}
    </div>
  );
}

function firstEncounter(pokemonId: number) { return locations.flatMap((location) => location.encounters).find((encounter) => encounter.pokemonId === pokemonId); }

function ChecklistView({ items, state, onToggle }: { items: { id: number; title: string }[]; state: Record<number, boolean>; onToggle: (id: number) => void }) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'done'>('all');
  const filtered = items.filter((item) => {
    const done = Boolean(state[item.id]);
    if (statusFilter === 'open') return !done;
    if (statusFilter === 'done') return done;
    return true;
  });
  return (
    <div className="checklist-view">
      <div className="list-filter-bar">
        <div className="filter-pill-group" role="group" aria-label="Filtrar tarefas">
          {([['all', 'Todos'], ['open', 'Pendentes'], ['done', 'Concluídos']] as const).map(([key, label]) => (
            <button key={key} type="button" className={`filter-pill-btn ${statusFilter === key ? 'active' : ''}`} aria-pressed={statusFilter === key} onClick={() => setStatusFilter(key)}>{label}</button>
          ))}
        </div>
        <span className="list-filter-count">{filtered.length}/{items.length} tarefas</span>
      </div>
      {filtered.length ? (
        <div className="task-list">{filtered.map((item) => <label className={`task-row ${state[item.id] ? 'done' : ''}`} key={item.id}><input type="checkbox" checked={Boolean(state[item.id])} onChange={() => onToggle(item.id)} /><span className="task-check"><Check size={15} /></span><span className="task-index">{String(item.id).padStart(2, '0')}</span><span>{item.title}</span></label>)}</div>
      ) : (
        <div className="empty-state">Nenhuma tarefa corresponde ao filtro selecionado.</div>
      )}
    </div>
  );
}

function TMView({ state, onToggle }: { state: Record<number, boolean>; onToggle: (id: number) => void }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'missing' | 'done'>('all');
  const normalized = query.trim().toLowerCase();
  const filtered = tms.filter((item) => {
    const tmCode = `tm${String(item.id).padStart(2, '0')}`;
    const matchesQuery = !normalized || tmCode.includes(normalized) || String(item.id) === normalized || item.name.toLowerCase().includes(normalized) || item.location.toLowerCase().includes(normalized);
    if (!matchesQuery) return false;
    const done = Boolean(state[item.id]);
    if (statusFilter === 'missing') return !done;
    if (statusFilter === 'done') return done;
    return true;
  });
  return (
    <div className="tm-view">
      <div className="list-filter-bar">
        <label className="search-box">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar TM por número, golpe ou local..." />
          {query && <button type="button" className="search-clear" aria-label="Limpar busca" onClick={() => setQuery('')}><X size={14} /></button>}
        </label>
        <div className="filter-pill-group" role="group" aria-label="Filtrar TMs">
          {([['all', 'Todas'], ['missing', 'Faltando'], ['done', 'Coletadas']] as const).map(([key, label]) => (
            <button key={key} type="button" className={`filter-pill-btn ${statusFilter === key ? 'active' : ''}`} aria-pressed={statusFilter === key} onClick={() => setStatusFilter(key)}>{label}</button>
          ))}
        </div>
        <span className="list-filter-count">{filtered.length}/{tms.length} TMs</span>
      </div>
      {filtered.length ? (
        <div className="tm-list">
          {filtered.map((item) => (
            <label className={`tm-row ${state[item.id] ? 'done' : ''}`} key={item.id}>
              <input type="checkbox" checked={Boolean(state[item.id])} onChange={() => onToggle(item.id)} />
              <span className="task-check"><Check size={15} /></span>
              <div className="tm-content">
                <div className="tm-head">
                  <span className="tm-number">TM{String(item.id).padStart(2, '0')}</span>
                  <strong>{item.name}</strong>
                </div>
                <span className="tm-location">{item.location}</span>
              </div>
            </label>
          ))}
        </div>
      ) : (
        <div className="empty-state">Nenhuma TM corresponde aos filtros atuais.</div>
      )}
    </div>
  );
}

function LeagueView({ progress, onToggle, gymLeaders, eliteFour, regionName }: { progress: ProgressState; onToggle: (member: LeagueMember) => void; gymLeaders: LeagueMember[]; eliteFour: LeagueMember[]; regionName: string }) {
  const gymDone = gymLeaders.filter((member) => progress.gymLeadersCompleted[member.id]).length;
  const eliteDone = eliteFour.filter((member) => progress.eliteFourCompleted[member.id]).length;
  const totalLeague = gymLeaders.length + eliteFour.length;
  const isDualRegion = gymLeaders.length === 16;
  const johtoGyms = isDualRegion ? gymLeaders.slice(0, 8) : gymLeaders;
  const kantoGyms = isDualRegion ? gymLeaders.slice(8) : [];
  const johtoDone = johtoGyms.filter((m) => progress.gymLeadersCompleted[m.id]).length;
  const kantoDone = kantoGyms.filter((m) => progress.gymLeadersCompleted[m.id]).length;
  return (
    <div className="league-view">
      <div className="league-overview">
        <div className="league-overview-copy">
          <span className="league-overview-label">PROGRESSO DA LIGA</span>
          <strong>{gymDone + eliteDone}/{totalLeague} batalhas registradas</strong>
          <div className="league-overview-bar"><span style={{ width: `${Math.round(((gymDone + eliteDone) / totalLeague) * 100)}%` }} /></div>
        </div>
        <BadgeShelf state={progress.gymLeadersCompleted} gymLeaders={gymLeaders} regionName={regionName} />
      </div>
      <LeagueSection title={isDualRegion ? 'Ginásios de Johto' : 'Líderes de Ginásio'} icon={<LeagueBadgeIcon size={17} />} count={`${johtoDone}/${johtoGyms.length}`} items={johtoGyms} state={progress.gymLeadersCompleted} onToggle={onToggle} />
      {isDualRegion && <LeagueSection title="Ginásios de Kanto" icon={<LeagueBadgeIcon size={17} />} count={`${kantoDone}/${kantoGyms.length}`} items={kantoGyms} state={progress.gymLeadersCompleted} onToggle={onToggle} />}
      <LeagueSection title="Elite Four" icon={<Trophy size={17} />} count={`${eliteDone}/${eliteFour.length}`} items={eliteFour} state={progress.eliteFourCompleted} onToggle={onToggle} />
    </div>
  );
}

function BadgeShelf({ state, gymLeaders, regionName }: { state: Record<string, boolean>; gymLeaders: LeagueMember[]; regionName: string }) {
  return <div className="badge-shelf" aria-label={`Coleção de insígnias de ${regionName}`}>{gymLeaders.map((member) => <div className={`badge-slot ${state[member.id] ? 'earned' : ''}`} key={member.id} title={`${member.badgeName}${state[member.id] ? ' · conquistada' : ''}`}><div className="badge-slot-art"><SafeImage src={member.badgeImage} alt="" fallback={String(member.order)} /></div><span>{member.order}</span></div>)}</div>;
}

function methodIconForLabel(label: string) {
  const normalized = label.toLowerCase();
  if (normalized.includes('radar')) return <RadarEncounterIcon size={15} />;
  if (normalized.includes('swarm')) return <SwarmEncounterIcon size={15} />;
  if (normalized.includes('surf')) return <SurfEncounterIcon size={15} />;
  if (normalized.includes('pesca') || normalized.includes('rod')) return <FishingEncounterIcon size={15} />;
  return <GrassEncounterIcon size={15} />;
}

function locationIconForKind(kind: LocationVisualKind) {
  if (kind === 'route') return <RoutePathIcon size={18} />;
  if (kind === 'cave') return <CaveIcon size={18} />;
  if (kind === 'dungeon') return <DungeonIcon size={18} />;
  if (kind === 'city') return <CityIcon size={18} />;
  if (kind === 'forest') return <ForestIcon size={18} />;
  if (kind === 'water') return <WaterIcon size={18} />;
  if (kind === 'island') return <IslandIcon size={18} />;
  if (kind === 'park') return <ParkIcon size={18} />;
  return <CompassIcon size={18} />;
}

function LeagueSection({ title, icon, count, items, state, onToggle }: { title: string; icon: React.ReactNode; count: string; items: LeagueMember[]; state: Record<string, boolean>; onToggle: (member: LeagueMember) => void }) {
  return <section className="league-section"><div className="section-heading"><div>{icon}<h2>{title}</h2></div><span>{count}</span></div><div className="league-grid">{items.map((member) => <LeagueCard key={member.id} member={member} checked={Boolean(state[member.id])} onToggle={() => onToggle(member)} />)}</div></section>;
}

function LeagueCard({ member, checked, onToggle }: { member: LeagueMember; checked: boolean; onToggle: () => void }) {
  const initials = member.name.split(' ').map((part) => part[0]).join('').slice(0, 2);
  const toggle = () => onToggle();
  return <article className={`league-card ${checked ? 'done' : ''}`} role="button" tabIndex={0} aria-pressed={checked} aria-label={`${checked ? 'Desmarcar' : 'Marcar'} batalha contra ${member.name}`} onClick={toggle} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } }}><div className="league-card-heading"><span>{member.kind === 'gym' ? `Ginásio ${member.order}` : `Elite ${member.order}`}</span><span className={`league-specialty type-chip type-${getPokemonTypeTone(member.specialty)}`}>{member.specialty}</span></div><div className="league-card-body"><div className="league-portrait"><SafeImage src={member.leaderImage} alt={`Arte de ${member.name}`} fallback={initials} /></div><div className="league-copy"><strong>{member.name}</strong>{member.city && <span>{member.city}</span>}{member.badgeName && <small>{member.badgeName}</small>}</div>{member.badgeImage && <div className="league-badge"><SafeImage src={member.badgeImage} alt={member.badgeName ?? 'Insígnia'} fallback={(member.badgeName ?? 'I').charAt(0)} /></div>}<label className="league-check" onClick={(event) => event.stopPropagation()}><input type="checkbox" checked={checked} onChange={toggle} /><span>{checked ? <PokeballIcon /> : <Check size={15} />}</span><em>{checked ? 'Batalhado' : 'Marcar'}</em></label></div></article>;
}

function tabTitle(tab: Tab) { return ({ locations: 'Localizações', sinnoh: 'Sinnoh Dex', national: 'National Dex', league: 'Ginásios e Elite Four', postgame: 'Checklist pós-jogo', tms: 'Localizações de TMs' })[tab]; }
function tabDescription(tab: Tab) { return ({ locations: 'Capture por rota, área e método. O check de cada Pokémon é compartilhado em todo o mapa.', sinnoh: 'Acompanhe os 151 Pokémon necessários para completar a Pokédex de Sinnoh.', national: 'Sua coleção completa, com sprites e estado global de captura.', league: 'Registre cada batalha contra os líderes de ginásio e a Elite Four de Sinnoh.', postgame: 'Tarefas importantes para continuar depois da Liga Pokémon.', tms: 'Registre as Technical Machines coletadas e onde encontrá-las.' })[tab]; }

export default App;
