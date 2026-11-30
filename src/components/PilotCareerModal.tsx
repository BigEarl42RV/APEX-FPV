/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Flame,
  Gauge,
  Hammer,
  LayoutDashboard,
  Lock,
  Palette,
  Search,
  Shield,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  CANOPY_SKINS,
  CAREER_BADGES,
  CAREER_CATEGORY_LABELS,
  CAREER_MILESTONES,
  DRONE_LED_ACCENTS,
  RANK_LADDER,
  computeCareerMetrics,
  formatFlightDuration,
  formatMilestoneProgress,
  getBadgeById,
  getCanopySkinById,
  getMilestoneMetricValue,
  getPilotRankInfo,
  getPrototypePartsCatalog,
} from '../data/career';
import { PilotBadgeEmblem } from './PilotBadgeEmblem';
import type {
  CanopySkinDef,
  CanopySkinId,
  CareerBadgeId,
  CareerMedalTier,
  CareerMilestoneCategory,
  DroneCustomization,
  DroneLedAccentId,
  LeagueSeasonState,
  PilotProfile,
} from '../types/game';

interface PilotCareerModalProps {
  pilot: PilotProfile;
  medalsByTrack: Record<string, CareerMedalTier>;
  leagueSeason: LeagueSeasonState;
  unlockedPartIds: string[];
  activeRigName: string;
  activeCustom: DroneCustomization;
  credits: number;
  onEquipBadge: (badgeId: CareerBadgeId) => void;
  onEquipCanopySkin: (skinId: CanopySkinId) => void;
  onEquipLedAccent: (hex: string) => void;
  onOpenBuildBench: () => void;
  onOpenHangarLivery: () => void;
  onClose: () => void;
}

type CareerSection = 'overview' | 'milestones' | 'badges' | 'cosmetics' | 'prototypes';
type MilestoneStatusFilter = 'all' | 'active' | 'completed';
type CategoryFilter = CareerMilestoneCategory | 'all';

const SECTION_META: Array<{ id: CareerSection; label: string; breadcrumb: string }> = [
  { id: 'overview', label: 'Overview', breadcrumb: 'Overview' },
  { id: 'milestones', label: 'Milestones', breadcrumb: 'Lifetime Milestones' },
  { id: 'badges', label: 'Badge Vault', breadcrumb: 'Badge Vault' },
  { id: 'cosmetics', label: 'Skins & Accents', breadcrumb: 'Canopy Skins & Drone Accents' },
  { id: 'prototypes', label: 'Prototype R&D', breadcrumb: 'Prototype Hardware R&D' },
];

function renderSkinSwatch(skin: CanopySkinDef, tintHex: string) {
  if (skin.id === 'millennium-carbon') {
    return (
      <div
        className="w-14 h-10 rounded border border-zinc-700 shrink-0 relative overflow-hidden"
        style={{
          backgroundColor: tintHex,
          backgroundImage:
            'repeating-linear-gradient(45deg, rgba(24,24,27,0.55) 0 4px, rgba(63,63,70,0.35) 4px 8px)',
        }}
      >
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 border-x border-amber-300/90" />
      </div>
    );
  }
  if (skin.id === 'apex-stripe') {
    return (
      <div
        className="w-14 h-10 rounded border border-zinc-700 shrink-0 relative overflow-hidden"
        style={{ backgroundColor: tintHex }}
      >
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-5 bg-zinc-950/75 flex justify-center">
          <div className="w-2.5 h-full bg-white/95" />
        </div>
      </div>
    );
  }
  if (skin.id === 'telemetry-vector') {
    return (
      <div
        className="w-14 h-10 rounded border border-zinc-700 shrink-0 relative overflow-hidden"
        style={{
          backgroundColor: tintHex,
          backgroundImage:
            'linear-gradient(125deg, rgba(15,23,42,0.72) 28%, transparent 28%), linear-gradient(315deg, rgba(255,255,255,0.28) 32%, transparent 32%)',
        }}
      />
    );
  }
  if (skin.id === 'champion-chrome') {
    return (
      <div
        className="w-14 h-10 rounded border border-zinc-600 shrink-0 relative overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(90deg, #71717a 0%, #f4f4f5 38%, ${tintHex} 50%, #f4f4f5 62%, #71717a 100%)`,
        }}
      >
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 bg-zinc-900" />
      </div>
    );
  }
  return (
    <div
      className="w-14 h-10 rounded border border-zinc-700 shrink-0"
      style={{ backgroundColor: tintHex }}
    />
  );
}

export const PilotCareerModal: React.FC<PilotCareerModalProps> = ({
  pilot,
  medalsByTrack,
  leagueSeason,
  unlockedPartIds,
  activeRigName,
  activeCustom,
  credits,
  onEquipBadge,
  onEquipCanopySkin,
  onEquipLedAccent,
  onOpenBuildBench,
  onOpenHangarLivery,
  onClose,
}) => {
  const [section, setSection] = useState<CareerSection>('overview');
  const [statusFilter, setStatusFilter] = useState<MilestoneStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const metrics = useMemo(
    () => computeCareerMetrics(pilot, medalsByTrack, leagueSeason),
    [pilot, medalsByTrack, leagueSeason]
  );
  const rank = useMemo(() => getPilotRankInfo(pilot), [pilot]);
  const equippedBadge = getBadgeById(pilot.equippedBadgeId);
  const activeCanopySkin = getCanopySkinById(activeCustom.canopySkinId);

  const unlockedMilestoneSet = useMemo(
    () => new Set(pilot.unlockedMilestoneIds ?? []),
    [pilot.unlockedMilestoneIds]
  );
  const unlockedBadgeSet = useMemo(
    () => new Set<CareerBadgeId>(pilot.unlockedBadgeIds ?? []),
    [pilot.unlockedBadgeIds]
  );
  const unlockedSkinSet = useMemo(
    () =>
      new Set<CanopySkinId>([
        'factory-satin',
        ...(pilot.unlockedCanopySkinIds ?? []),
      ]),
    [pilot.unlockedCanopySkinIds]
  );
  const unlockedLedSet = useMemo(
    () =>
      new Set<DroneLedAccentId>([
        'solar-amber',
        'cyan-vector',
        ...(pilot.unlockedLedAccentIds ?? []),
      ]),
    [pilot.unlockedLedAccentIds]
  );
  const unlockedPartSet = useMemo(
    () => new Set(unlockedPartIds),
    [unlockedPartIds]
  );

  const prototypeCatalog = useMemo(() => getPrototypePartsCatalog(), []);
  const unlockedProtoCount = prototypeCatalog.filter((p) =>
    unlockedPartSet.has(p.id)
  ).length;

  // Closest incomplete milestone spotlight for Overview
  const nextMilestone = useMemo(() => {
    const candidates = CAREER_MILESTONES.filter(
      (m) => !unlockedMilestoneSet.has(m.id)
    ).map((m) => {
      const val = getMilestoneMetricValue(m.metric, metrics);
      const prog = formatMilestoneProgress(m, val);
      return { def: m, prog };
    });
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.prog.pct - a.prog.pct);
    return candidates[0];
  }, [metrics, unlockedMilestoneSet]);

  const categoryBreakdown = useMemo(() => {
    const cats: CareerMilestoneCategory[] = [
      'gates',
      'streaks',
      'multiplayer',
      'flight_time',
      'speed',
      'mastery',
      'league',
    ];
    return cats.map((cat) => {
      const items = CAREER_MILESTONES.filter((m) => m.category === cat);
      const done = items.filter((m) => unlockedMilestoneSet.has(m.id)).length;
      const pct = Math.round((done / Math.max(1, items.length)) * 100);
      return {
        category: cat,
        label: CAREER_CATEGORY_LABELS[cat],
        done,
        total: items.length,
        pct,
      };
    });
  }, [unlockedMilestoneSet]);

  const filteredMilestones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAREER_MILESTONES.filter((m) => {
      const done = unlockedMilestoneSet.has(m.id);
      if (statusFilter === 'active' && done) return false;
      if (statusFilter === 'completed' && !done) return false;
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      if (
        q &&
        !m.title.toLowerCase().includes(q) &&
        !m.description.toLowerCase().includes(q) &&
        !(m.canopySkinName ?? '').toLowerCase().includes(q) &&
        !(m.prototypePartName ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, searchQuery, statusFilter, unlockedMilestoneSet]);

  const activeBreadcrumb =
    SECTION_META.find((s) => s.id === section)?.breadcrumb ?? 'Overview';

  const getSectionBadgeCount = (id: CareerSection): string => {
    switch (id) {
      case 'overview':
        return `${rank.progressPct}%`;
      case 'milestones':
        return `${rank.completedCount}/${rank.totalCount}`;
      case 'badges':
        return `${unlockedBadgeSet.size}/${CAREER_BADGES.length}`;
      case 'cosmetics':
        return `${unlockedSkinSet.size}/${CANOPY_SKINS.length}`;
      case 'prototypes':
        return `${unlockedProtoCount}/${prototypeCatalog.length}`;
    }
  };

  return (
    <div
      data-gp-scope="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-2 sm:p-5 overflow-hidden safe-inset-container"
    >
      <div className="w-full max-w-6xl h-[92dvh] bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden flex flex-col lg:flex-row">
        {/* Persistent Left Navigation Sidebar (Desktop) */}
        <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col justify-between border-r border-zinc-800 bg-zinc-900/45">
          <div className="p-4 space-y-5">
            {/* Pilot Rank Card */}
            <div className="pb-4 border-b border-zinc-800 space-y-3">
              <div className="flex items-center gap-3">
                <PilotBadgeEmblem
                  badgeId={pilot.equippedBadgeId}
                  size="md"
                  locked={!pilot.equippedBadgeId}
                />
                <div className="min-w-0">
                  <div className="text-sm font-display font-bold text-white truncate">
                    {pilot.callsign}
                  </div>
                  <div className="text-xs font-semibold text-cyan-400 truncate">
                    {rank.rankTitle}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">
                    {rank.nextRankTitle ? `Next: ${rank.nextRankTitle}` : 'Max Rank'}
                  </span>
                  <span className="font-mono-tabular text-amber-400 font-semibold">
                    {rank.completedCount}/{rank.totalCount}
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${rank.progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Sidebar Nav Links */}
            <nav className="space-y-1" aria-label="Pilot Career sections">
              {SECTION_META.map((item) => {
                const active = section === item.id;
                const Icon =
                  item.id === 'overview'
                    ? LayoutDashboard
                    : item.id === 'milestones'
                      ? Award
                      : item.id === 'badges'
                        ? Shield
                        : item.id === 'cosmetics'
                          ? Palette
                          : Cpu;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-gp-tab="true"
                    data-gp-tab-active={String(active)}
                    onClick={() => setSection(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-zinc-800 text-white border border-zinc-700'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-amber-400' : 'text-zinc-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span
                      className={`font-mono-tabular text-[11px] shrink-0 ${
                        active ? 'text-amber-400' : 'text-zinc-500'
                      }`}
                    >
                      {getSectionBadgeCount(item.id)}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Rank Ladder Summary */}
          <div className="p-4 border-t border-zinc-800 space-y-2">
            <div className="text-[11px] font-semibold text-zinc-400">
              Rank Ladder
            </div>
            <div className="space-y-1">
              {RANK_LADDER.map((tier) => {
                const reached = rank.completedCount >= tier.minMilestones;
                const isCurrent = rank.rankTitle === tier.title;
                return (
                  <div
                    key={tier.title}
                    className="flex items-center justify-between text-[11px] font-mono-tabular"
                  >
                    <span
                      className={`truncate font-sans ${
                        isCurrent
                          ? 'text-amber-400 font-semibold'
                          : reached
                            ? 'text-zinc-300'
                            : 'text-zinc-600'
                      }`}
                    >
                      {tier.title}
                    </span>
                    <span className={reached ? 'text-emerald-400' : 'text-zinc-600'}>
                      {tier.minMilestones}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Workspace Column */}
        <div className="flex-1 min-w-0 flex flex-col min-h-0">
          {/* Top Contextual Breadcrumb Header */}
          <header className="px-4 sm:px-6 py-3.5 border-b border-zinc-800 bg-zinc-900/60 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-zinc-400 truncate">
                <span className="font-semibold text-zinc-200">Pilot Career</span>
                <span aria-hidden="true">/</span>
                <span className="text-cyan-400 font-medium truncate">
                  {activeBreadcrumb}
                </span>
              </div>
              <div className="lg:hidden flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5 font-mono-tabular">
                <span className="font-sans font-semibold text-white">
                  {pilot.callsign}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-cyan-400">{rank.rankTitle}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {rank.completedCount}/{rank.totalCount} Milestones
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden sm:flex items-center gap-2.5 text-xs font-mono-tabular text-zinc-300 whitespace-nowrap">
                <span className="text-amber-400 font-semibold">
                  {credits.toLocaleString()} CR
                </span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="text-zinc-400">
                  {equippedBadge ? equippedBadge.name : 'No Crest'}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
                aria-label="Close Pilot Career"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Mobile / Tablet Compact Navigation Strip */}
          <div className="lg:hidden px-3 py-2 border-b border-zinc-800 bg-zinc-950 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {SECTION_META.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-gp-tab="true"
                  data-gp-tab-active={String(active)}
                  onClick={() => setSection(item.id)}
                  className={`px-3 py-2 min-h-[44px] rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-zinc-800 text-amber-400 border-zinc-700'
                      : 'bg-zinc-900/60 text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  {item.label}{' '}
                  <span className="font-mono-tabular text-[10px] opacity-80 ml-1">
                    {getSectionBadgeCount(item.id)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Main Scrollable Content Viewport */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
            {section === 'overview' && (
              <>
                {/* 5-Metric Lifetime Telemetry KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                  <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/45">
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <Target className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Gates Passed</span>
                    </div>
                    <div className="text-lg sm:text-xl font-display font-bold font-mono-tabular text-amber-400 mt-1">
                      {metrics.totalCleanGates.toLocaleString()}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-zinc-500 mt-0.5">
                      {metrics.racesCompleted} races logged
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/45">
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <Flame className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Clean Lap Streak</span>
                    </div>
                    <div className="text-lg sm:text-xl font-display font-bold font-mono-tabular text-emerald-400 mt-1">
                      {metrics.bestCleanLapStreak} Laps
                    </div>
                    <div className="text-[11px] font-mono-tabular text-zinc-500 mt-0.5">
                      Active streak: {pilot.currentCleanLapStreak ?? 0}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/45">
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <Trophy className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>Multiplayer Wins</span>
                    </div>
                    <div className="text-lg sm:text-xl font-display font-bold font-mono-tabular text-white mt-1">
                      {metrics.multiplayerWins}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-zinc-500 mt-0.5">
                      {leagueSeason.championshipsWon} league titles
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/45">
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>Flight Time</span>
                    </div>
                    <div className="text-lg sm:text-xl font-display font-bold font-mono-tabular text-white mt-1">
                      {formatFlightDuration(metrics.totalFlightSeconds)}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-zinc-500 mt-0.5">
                      {metrics.totalDistanceKm.toFixed(1)} km flown
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/45 col-span-2 sm:col-span-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <Gauge className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>Peak Airspeed</span>
                    </div>
                    <div className="text-lg sm:text-xl font-display font-bold font-mono-tabular text-cyan-400 mt-1">
                      {metrics.peakSpeedKmh} km/h
                    </div>
                    <div className="text-[11px] font-mono-tabular text-zinc-500 mt-0.5">
                      {metrics.goldOrAceMedals} Gold/Ace medals
                    </div>
                  </div>
                </div>

                {/* Next Milestone Spotlight + Active Career Cosmetics */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 p-4 rounded-lg border border-zinc-800 bg-zinc-900/45 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-semibold text-amber-400">
                          NEXT MILESTONE TARGET
                        </div>
                        <h3 className="text-base sm:text-lg font-display font-bold text-white mt-0.5">
                          {nextMilestone
                            ? nextMilestone.def.title
                            : 'All Career Milestones Complete'}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-1">
                          {nextMilestone
                            ? nextMilestone.def.description
                            : 'Every Stratum FPV lifetime challenge, badge, skin, and prototype part has been unlocked.'}
                        </p>
                      </div>
                      {nextMilestone && (
                        <span className="font-mono-tabular text-xs font-bold text-amber-400 shrink-0">
                          +{nextMilestone.def.rewardCredits} CR
                        </span>
                      )}
                    </div>

                    {nextMilestone ? (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-mono-tabular">
                            <span className="text-zinc-300">
                              {nextMilestone.prog.currentText} /{' '}
                              {nextMilestone.prog.targetText}
                            </span>
                            <span className="text-cyan-400 font-semibold">
                              {nextMilestone.prog.pct}%
                            </span>
                          </div>
                          <div className="h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                            <div
                              className="h-full bg-cyan-400 transition-all"
                              style={{ width: `${nextMilestone.prog.pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-3 text-zinc-300">
                            {nextMilestone.def.badgeId && (
                              <span>
                                Crest:{' '}
                                <strong className="text-white">
                                  {getBadgeById(nextMilestone.def.badgeId)?.name}
                                </strong>
                              </span>
                            )}
                            {nextMilestone.def.canopySkinName && (
                              <span className="text-emerald-400">
                                Skin: {nextMilestone.def.canopySkinName}
                              </span>
                            )}
                            {nextMilestone.def.ledAccentName && (
                              <span className="text-amber-300">
                                LED: {nextMilestone.def.ledAccentName}
                              </span>
                            )}
                            {nextMilestone.def.prototypePartName && (
                              <span className="text-cyan-400">
                                Part: {nextMilestone.def.prototypePartName}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setCategoryFilter(nextMilestone.def.category);
                              setStatusFilter('active');
                              setSection('milestones');
                            }}
                            className="text-amber-400 hover:text-amber-300 font-semibold cursor-pointer whitespace-nowrap"
                          >
                            View Discipline →
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs font-semibold text-emerald-400">
                        Status: Stratum Legend Verified
                      </div>
                    )}
                  </div>

                  {/* Equipped Cosmetics & Rig Profile */}
                  <div className="lg:col-span-5 p-4 rounded-lg border border-zinc-800 bg-zinc-900/45 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-cyan-400">
                          ACTIVE PILOT LOADOUT
                        </span>
                        <span className="text-xs text-zinc-400 truncate">
                          {activeRigName}
                        </span>
                      </div>

                      <div className="divide-y divide-zinc-800/80 border-t border-zinc-800/80 text-xs">
                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PilotBadgeEmblem
                              badgeId={pilot.equippedBadgeId}
                              size="sm"
                              locked={!pilot.equippedBadgeId}
                            />
                            <div className="min-w-0">
                              <div className="text-[11px] text-zinc-400">
                                Profile Crest
                              </div>
                              <div className="font-semibold text-white truncate">
                                {equippedBadge ? equippedBadge.name : 'None Equipped'}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSection('badges')}
                            className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer shrink-0"
                          >
                            Change
                          </button>
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {renderSkinSwatch(
                              activeCanopySkin,
                              activeCustom.canopyColor
                            )}
                            <div className="min-w-0">
                              <div className="text-[11px] text-zinc-400">
                                Drone Canopy Skin
                              </div>
                              <div className="font-semibold text-white truncate">
                                {activeCanopySkin.name}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSection('cosmetics')}
                            className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer shrink-0"
                          >
                            Change
                          </button>
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-7 h-5 rounded border border-zinc-700 shrink-0"
                              style={{ backgroundColor: activeCustom.ledColor }}
                            />
                            <div className="min-w-0">
                              <div className="text-[11px] text-zinc-400">
                                Arm LED Accent
                              </div>
                              <div className="font-mono-tabular font-semibold text-white">
                                {activeCustom.ledColor.toUpperCase()}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={onOpenHangarLivery}
                            className="text-amber-400 hover:text-amber-300 font-semibold cursor-pointer shrink-0"
                          >
                            Hangar Livery
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Career Discipline Matrix */}
                <div className="rounded-lg border border-zinc-800 bg-zinc-900/35 overflow-hidden">
                  <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                    <h3 className="text-xs font-display font-bold text-white">
                      Discipline Progress Matrix
                    </h3>
                    <span className="text-[11px] text-zinc-400 font-mono-tabular">
                      {rank.completedCount} of {rank.totalCount} Completed
                    </span>
                  </div>
                  <div className="divide-y divide-zinc-800/80">
                    {categoryBreakdown.map((row) => (
                      <button
                        key={row.category}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(row.category);
                          setStatusFilter('all');
                          setSection('milestones');
                        }}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-4 hover:bg-zinc-900/70 transition-colors text-left cursor-pointer"
                      >
                        <span className="text-xs font-medium text-zinc-200 w-32 shrink-0">
                          {row.label}
                        </span>
                        <div className="flex-1 h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                          <div
                            className={`h-full transition-all ${
                              row.pct === 100 ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono-tabular text-zinc-300 w-24 text-right shrink-0">
                          {row.done}/{row.total} ({row.pct}%)
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {section === 'milestones' && (
              <div className="space-y-4">
                {/* Filter & Search Bar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                    {(Object.keys(CAREER_CATEGORY_LABELS) as CategoryFilter[]).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`px-3 py-1.5 min-h-[38px] sm:min-h-0 rounded text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                            categoryFilter === cat
                              ? 'bg-cyan-500 text-zinc-950 border-cyan-400'
                              : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:text-white'
                          }`}
                        >
                          {CAREER_CATEGORY_LABELS[cat]}
                        </button>
                      )
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search milestones..."
                        className="pl-8 pr-3 py-1.5 w-44 sm:w-48 rounded bg-zinc-900 border border-zinc-800 focus:border-cyan-500 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded border border-zinc-800">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'active', label: 'Active' },
                          { id: 'completed', label: 'Done' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStatusFilter(opt.id)}
                          className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                            statusFilter === opt.id
                              ? 'bg-zinc-800 text-white'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Milestones Grid */}
                {filteredMilestones.length === 0 ? (
                  <div className="p-8 text-center rounded-lg border border-zinc-800 bg-zinc-900/40 space-y-3">
                    <div className="text-sm text-zinc-300">
                      No milestones match your current filter selection.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('all');
                        setStatusFilter('all');
                        setSearchQuery('');
                      }}
                      className="px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredMilestones.map((ms) => {
                      const unlocked = unlockedMilestoneSet.has(ms.id);
                      const currentVal = getMilestoneMetricValue(
                        ms.metric,
                        metrics
                      );
                      const prog = formatMilestoneProgress(ms, currentVal);
                      const badge = getBadgeById(ms.badgeId);

                      return (
                        <div
                          key={ms.id}
                          className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                            unlocked
                              ? 'bg-zinc-900/75 border-emerald-500/45'
                              : 'bg-zinc-900/40 border-zinc-800'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  {unlocked ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                  ) : (
                                    <Target className="w-4 h-4 text-zinc-500 shrink-0" />
                                  )}
                                  <h3 className="text-sm font-display font-bold text-white truncate">
                                    {ms.title}
                                  </h3>
                                </div>
                                <p className="text-xs text-zinc-400 mt-1 leading-snug">
                                  {ms.description}
                                </p>
                              </div>
                              <div className="text-right shrink-0 font-mono-tabular">
                                <div
                                  className={`text-xs font-bold ${
                                    unlocked ? 'text-emerald-400' : 'text-amber-400'
                                  }`}
                                >
                                  +{ms.rewardCredits} CR
                                </div>
                                <div className="text-[10px] text-zinc-500 uppercase">
                                  {CAREER_CATEGORY_LABELS[ms.category]}
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                                <span className="text-zinc-300">
                                  {prog.currentText} / {prog.targetText}
                                </span>
                                <span
                                  className={
                                    unlocked
                                      ? 'text-emerald-400 font-semibold'
                                      : 'text-zinc-400'
                                  }
                                >
                                  {unlocked ? 'COMPLETED' : `${prog.pct}%`}
                                </span>
                              </div>
                              <div className="h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                                <div
                                  className={`h-full transition-all ${
                                    unlocked ? 'bg-emerald-400' : 'bg-amber-400'
                                  }`}
                                  style={{ width: `${unlocked ? 100 : prog.pct}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {(badge ||
                            ms.canopySkinName ||
                            ms.ledAccentName ||
                            ms.prototypePartName) && (
                            <div className="pt-2.5 border-t border-zinc-800/80 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
                              {badge && (
                                <span className="inline-flex items-center gap-1.5 text-zinc-200">
                                  <PilotBadgeEmblem
                                    badgeId={badge.id}
                                    size="xs"
                                    locked={!unlocked}
                                  />
                                  <span>
                                    Crest: <strong>{badge.name}</strong>
                                  </span>
                                </span>
                              )}
                              {ms.canopySkinName && (
                                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                                  <Palette className="w-3 h-3 shrink-0" />
                                  <span>Skin: {ms.canopySkinName}</span>
                                </span>
                              )}
                              {ms.ledAccentName && (
                                <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                                  <Zap className="w-3 h-3 shrink-0" />
                                  <span>LED: {ms.ledAccentName}</span>
                                </span>
                              )}
                              {ms.prototypePartName && (
                                <span className="inline-flex items-center gap-1 text-cyan-400 font-medium">
                                  <Cpu className="w-3 h-3 shrink-0" />
                                  <span>Part: {ms.prototypePartName}</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {section === 'badges' && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400">
                  Equipped crests display on the Title Screen, Squad Parties, Multiplayer Rooms, and Match Leaderboards.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {CAREER_BADGES.map((badge) => {
                    const unlocked = unlockedBadgeSet.has(badge.id);
                    const equipped = pilot.equippedBadgeId === badge.id;

                    return (
                      <div
                        key={badge.id}
                        className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                          equipped
                            ? 'bg-zinc-900 border-amber-500'
                            : unlocked
                              ? 'bg-zinc-900/65 border-zinc-700'
                              : 'bg-zinc-900/35 border-zinc-800/80'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <PilotBadgeEmblem
                              badgeId={badge.id}
                              size="lg"
                              locked={!unlocked}
                            />
                            <span
                              className={`text-[11px] font-mono-tabular font-semibold ${
                                equipped
                                  ? 'text-amber-400'
                                  : unlocked
                                    ? 'text-emerald-400'
                                    : 'text-zinc-500'
                              }`}
                            >
                              {equipped
                                ? 'EQUIPPED'
                                : unlocked
                                  ? 'UNLOCKED'
                                  : 'LOCKED'}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-sm font-display font-bold text-white">
                              {badge.name}
                            </h3>
                            <div className="text-[11px] text-cyan-400 font-medium">
                              {badge.titleTag}
                            </div>
                            <p className="text-xs text-zinc-400 mt-1.5 leading-snug">
                              {badge.description}
                            </p>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-zinc-800">
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => onEquipBadge(badge.id)}
                              disabled={equipped}
                              className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 min-h-[44px] sm:min-h-[36px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                                equipped
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 cursor-default'
                                  : 'bg-zinc-100 hover:bg-white text-zinc-950 cursor-pointer'
                              }`}
                            >
                              {equipped && <Check className="w-3.5 h-3.5" />}
                              <span>
                                {equipped ? 'Equipped on Profile' : 'Equip Crest'}
                              </span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 py-1">
                              <Lock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                              <span>{badge.unlockHint}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {section === 'cosmetics' && (
              <div className="space-y-6">
                {/* Canopy Skins Section */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <span>3D Canopy Skins</span>
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Applied live to your active quadcopter canopy and synced across multiplayer matches.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenHangarLivery}
                      className="px-3 py-1.5 min-h-[40px] sm:min-h-0 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer whitespace-nowrap"
                    >
                      Customize Paint Tint in Hangar →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {CANOPY_SKINS.map((skin) => {
                      const unlocked = unlockedSkinSet.has(skin.id);
                      const equipped =
                        (activeCustom.canopySkinId ?? 'factory-satin') === skin.id;

                      return (
                        <div
                          key={skin.id}
                          className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                            equipped
                              ? 'bg-zinc-900 border-amber-500'
                              : unlocked
                                ? 'bg-zinc-900/65 border-zinc-700'
                                : 'bg-zinc-900/35 border-zinc-800/80'
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-3">
                              {renderSkinSwatch(
                                skin,
                                unlocked
                                  ? activeCustom.canopyColor
                                  : skin.previewPrimaryHex
                              )}
                              <div className="text-right">
                                <span
                                  className={`text-[11px] font-mono-tabular font-semibold ${
                                    equipped
                                      ? 'text-amber-400'
                                      : unlocked
                                        ? 'text-emerald-400'
                                        : 'text-zinc-500'
                                  }`}
                                >
                                  {equipped
                                    ? 'ACTIVE'
                                    : unlocked
                                      ? 'UNLOCKED'
                                      : 'LOCKED'}
                                </span>
                                <div className="text-[10px] text-zinc-400">
                                  {skin.finishLabel}
                                </div>
                              </div>
                            </div>

                            <div>
                              <h4 className="text-sm font-display font-bold text-white">
                                {skin.name}
                              </h4>
                              <div className="text-[11px] text-cyan-400 font-medium">
                                {skin.tagline}
                              </div>
                              <p className="text-xs text-zinc-400 mt-1 leading-snug">
                                {skin.description}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-zinc-800">
                            {unlocked ? (
                              <button
                                type="button"
                                onClick={() => onEquipCanopySkin(skin.id)}
                                disabled={equipped}
                                className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 min-h-[44px] sm:min-h-[36px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                                  equipped
                                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 cursor-default'
                                    : 'bg-zinc-100 hover:bg-white text-zinc-950 cursor-pointer'
                                }`}
                              >
                                {equipped && <Check className="w-3.5 h-3.5" />}
                                <span>
                                  {equipped ? 'Equipped on Rig' : 'Apply Canopy Skin'}
                                </span>
                              </button>
                            ) : (
                              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 py-1">
                                <Lock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                <span>{skin.unlockHint}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Drone Arm LED Accents Section */}
                <div className="space-y-3 pt-4 border-t border-zinc-800">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <Zap className="w-4 h-4 text-cyan-400" />
                      <span>Drone Arm LED Accents</span>
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      High-output arm light-bar emitter presets that tint your quadcopter arms and flight aero trails.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {DRONE_LED_ACCENTS.map((accent) => {
                      const unlocked = unlockedLedSet.has(accent.id);
                      const active =
                        activeCustom.ledColor.toLowerCase() ===
                        accent.hex.toLowerCase();

                      return (
                        <div
                          key={accent.id}
                          className={`p-3.5 rounded-lg border flex flex-col justify-between gap-3 ${
                            active
                              ? 'bg-zinc-900 border-cyan-500'
                              : unlocked
                                ? 'bg-zinc-900/65 border-zinc-700'
                                : 'bg-zinc-900/35 border-zinc-800/80'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="w-8 h-3 rounded-sm border border-zinc-700"
                                  style={{
                                    backgroundColor: accent.hex,
                                    boxShadow: unlocked
                                      ? `0 0 12px ${accent.hex}80`
                                      : undefined,
                                  }}
                                />
                                <span className="font-mono-tabular text-[11px] text-zinc-400">
                                  {accent.hex.toUpperCase()}
                                </span>
                              </div>
                              <span
                                className={`text-[11px] font-mono-tabular font-semibold ${
                                  active
                                    ? 'text-cyan-400'
                                    : unlocked
                                      ? 'text-emerald-400'
                                      : 'text-zinc-500'
                                }`}
                              >
                                {active
                                  ? 'ACTIVE'
                                  : unlocked
                                    ? 'UNLOCKED'
                                    : 'LOCKED'}
                              </span>
                            </div>

                            <div>
                              <h4 className="text-sm font-display font-bold text-white">
                                {accent.name}
                              </h4>
                              <p className="text-xs text-zinc-400 mt-1 leading-snug">
                                {accent.description}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-zinc-800">
                            {unlocked ? (
                              <button
                                type="button"
                                onClick={() => onEquipLedAccent(accent.hex)}
                                disabled={active}
                                className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 min-h-[40px] sm:min-h-[34px] rounded-md text-xs font-semibold transition-colors ${
                                  active
                                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 cursor-default'
                                    : 'bg-zinc-100 hover:bg-white text-zinc-950 cursor-pointer'
                                }`}
                              >
                                {active && <Check className="w-3.5 h-3.5" />}
                                <span>
                                  {active ? 'Active on Rig' : 'Apply LED Accent'}
                                </span>
                              </button>
                            ) : (
                              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 py-1">
                                <Lock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                <span>{accent.unlockHint}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {section === 'prototypes' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                  <span>
                    Milestone-exclusive R&amp;D parts cannot be bought with credits — earn them via lifetime milestones and install them on the Build Bench.
                  </span>
                  <button
                    type="button"
                    onClick={onOpenBuildBench}
                    className="flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-0 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 font-display font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>Open Build Bench</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {prototypeCatalog.map((part) => {
                    const unlocked = unlockedPartSet.has(part.id);
                    return (
                      <div
                        key={part.id}
                        className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                          unlocked
                            ? 'bg-zinc-900/75 border-cyan-500/50'
                            : 'bg-zinc-900/40 border-zinc-800'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-zinc-400">
                              {part.categoryLabel}
                            </span>
                            {unlocked ? (
                              <span className="flex items-center gap-1 font-mono-tabular font-semibold text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>UNLOCKED</span>
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 font-mono-tabular font-semibold text-zinc-500">
                                <Lock className="w-3 h-3" />
                                <span>LOCKED</span>
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-display font-bold text-white">
                            {part.name}
                          </h3>
                          <div className="text-[11px] font-mono-tabular text-cyan-400">
                            {part.specLine}
                          </div>
                          <p className="text-xs text-zinc-400 leading-snug pt-0.5">
                            {part.detail}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-zinc-800 flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-zinc-400 truncate">
                            Milestone:{' '}
                            <strong className="text-zinc-200">
                              {part.milestoneTitle}
                            </strong>
                          </span>
                          {unlocked && (
                            <button
                              type="button"
                              onClick={onOpenBuildBench}
                              className="text-amber-400 hover:text-amber-300 font-semibold cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Fit Part →
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
