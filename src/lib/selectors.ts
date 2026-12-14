import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DEVELOPMENT_CATEGORY_CODES,
  type CategoryCode,
  type DatasetSnapshot,
  type LeagueGroup,
  type Match,
  type ScopeFilter,
  type StandingRow,
  type Team,
} from "../types/gencsaha";
import { getClubRootKey } from "./clubProfiles";

export interface TeamCardData {
  team: Team;
  group: LeagueGroup;
  standing: StandingRow | null;
  lastMatch: Match | null;
  awaitingResultMatch: Match | null;
  nextMatch: Match | null;
}

export interface ClubSquadDetail extends TeamCardData {
  key: string;
  tabLabel: string;
  completedMatches: Match[];
  awaitingResultMatches: Match[];
  upcomingMatches: Match[];
  allMatches: Match[];
  groupStandings: StandingRow[];
}

export interface TeamCandidateItem {
  key: string;
  teamId: string;
  teamName: string;
  groupId: string;
  categoryCode: CategoryCode;
  categoryName: string;
  groupLabel: string;
  friendlyGroupTitle: string;
  rank: number | null;
  points: number | null;
}

/**
 * Ensures snapshot groups/matches belong to valid TFF youth categories.
 */
export function sanitizeDevelopmentSnapshot(
  snapshot: DatasetSnapshot
): DatasetSnapshot {
  const validGroups = snapshot.groups.filter((g) =>
    DEVELOPMENT_CATEGORY_CODES.has(g.category_code)
  );
  const validGroupIds = new Set(validGroups.map((g) => g.id));
  const validMatches = snapshot.matches.filter((m) =>
    validGroupIds.has(m.group_id)
  );

  const validStandings: Record<string, StandingRow[]> = {};
  const usedTeamIds = new Set<string>();
  for (const m of validMatches) {
    usedTeamIds.add(m.home_team_id);
    usedTeamIds.add(m.away_team_id);
  }
  for (const [gid, rows] of Object.entries(snapshot.standings_by_group)) {
    if (!validGroupIds.has(gid)) continue;
    validStandings[gid] = rows;
    for (const r of rows) usedTeamIds.add(r.team_id);
  }

  return {
    ...snapshot,
    groups: validGroups,
    matches: validMatches,
    standings_by_group: validStandings,
    teams: snapshot.teams.filter((t) => usedTeamIds.has(t.id)),
  };
}

export function formatCategoryDisplayName(categoryName: string): string {
  const trimmed = categoryName.trim();
  const upper = trimmed.toUpperCase() as CategoryCode;
  return CATEGORY_LABELS[upper] ?? trimmed;
}

export function formatShortCategoryName(categoryName: string): string {
  return formatCategoryDisplayName(categoryName)
    .replace(/\s+Gelişim\s+Ligi$/i, "")
    .trim();
}

export function formatMatchDateTime(iso: string | null | undefined): string {
  if (!iso) return "Tarih Belirlenecek";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${day}.${month}.${year} - ${hours}:${minutes}`;
}

export function formatShortMatchDate(iso: string | null | undefined): string {
  if (!iso) return "Tarih Bekleniyor";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}.${month}`;
}

export function formatGroupLabel(groupName: string): string {
  const trimmed = groupName.trim();
  if (!trimmed || trimmed.toLowerCase() === "genel") return "Genel Grup";
  const mRev = trimmed.match(/^grup\s+(\d+)$/i);
  if (mRev) return `${mRev[1]}. Grup`;
  if (/grup$/i.test(trimmed) || /grubu$/i.test(trimmed) || /paf$/i.test(trimmed)) {
    return trimmed;
  }
  return trimmed;
}

/**
 * Formats category + group cleanly (e.g. "U17 • 1. Grup" or "U19 PAF Ligi").
 */
export function formatFriendlyGroupTitle(
  categoryName: string,
  groupName: string
): string {
  const shortCat = formatShortCategoryName(categoryName);
  const groupLabel = formatGroupLabel(groupName);
  if (
    groupLabel.toLocaleLowerCase("tr") ===
      formatCategoryDisplayName(categoryName).toLocaleLowerCase("tr") ||
    groupLabel.toLocaleLowerCase("tr") === shortCat.toLocaleLowerCase("tr") ||
    groupLabel === "Genel Grup" ||
    groupLabel === "Süper Lig PAF"
  ) {
    return formatCategoryDisplayName(categoryName);
  }
  return `${shortCat} • ${groupLabel}`;
}

export function isWithdrawnMatch(m: Match): boolean {
  const hay = `${m.home_team_name} ${m.away_team_name}`.toLocaleLowerCase("tr");
  return m.status === "CANCELLED" || hay.includes("(çekildi)");
}

const MATCH_DURATION_GRACE_MS = 2.5 * 60 * 60 * 1000;

/**
 * True when a SCHEDULED match's kickoff time is more than 2.5 hours in the past
 * and TFF has not published the official score yet.
 */
export function isAwaitingResultMatch(
  m: Match,
  nowMs: number = Date.now()
): boolean {
  if (m.status !== "SCHEDULED" || !m.scheduled_at || isWithdrawnMatch(m)) {
    return false;
  }
  const ts = Date.parse(m.scheduled_at);
  if (Number.isNaN(ts)) return false;
  return nowMs - ts > MATCH_DURATION_GRACE_MS;
}

export function getMatchStatusBadge(
  m: Match,
  nowMs: number = Date.now()
): {
  label: string;
  tone: "completed" | "awaiting" | "postponed" | "cancelled" | "scheduled";
} {
  if (m.status === "COMPLETED") {
    return { label: "Tamamlandı", tone: "completed" };
  }
  if (m.status === "WALKOVER") {
    return { label: "Hükmen", tone: "completed" };
  }
  if (m.status === "POSTPONED") {
    return { label: "Ertelendi", tone: "postponed" };
  }
  if (m.status === "CANCELLED") {
    return { label: "İptal", tone: "cancelled" };
  }
  if (isAwaitingResultMatch(m, nowMs)) {
    return { label: "Sonuç Bekleniyor", tone: "awaiting" };
  }
  return { label: "Planlandı", tone: "scheduled" };
}

/**
 * Explains temporary discrepancies between TFF's official standings table
 * (`table.s-table`) and TFF's published match reports (`hafta` / `macId`).
 */
export function getStandingsReconciliationNote(
  standing: StandingRow | null,
  completedCount: number,
  awaitingCount: number
): string | null {
  if (!standing) return null;
  if (standing.played > completedCount) {
    const diff = standing.played - completedCount;
    return awaitingCount > 0
      ? `TFF puan cetveli ${standing.played} maçı işledi; son ${diff} maçın resmi TFF raporu bekleniyor.`
      : `TFF puan cetveli ${standing.played} maçı işledi; ${diff} maçın skoru TFF fikstürüne henüz yansıtılmadı.`;
  }
  if (standing.played < completedCount) {
    const diff = completedCount - standing.played;
    return `Fikstürde ${completedCount} tamamlanmış maç var; TFF puan cetveli henüz ${standing.played} maçı yansıtıyor (${diff} maç TFF onayı bekliyor).`;
  }
  return null;
}

function upcomingTimestamp(m: Match): number {
  if (!m.scheduled_at) return Number.MAX_SAFE_INTEGER;
  const ts = Date.parse(m.scheduled_at);
  return Number.isNaN(ts) ? Number.MAX_SAFE_INTEGER : ts;
}

function completedTimestamp(m: Match): number {
  if (!m.scheduled_at) return 0;
  const ts = Date.parse(m.scheduled_at);
  return Number.isNaN(ts) ? 0 : ts;
}

function compareCompletedDesc(a: Match, b: Match): number {
  const diff = completedTimestamp(b) - completedTimestamp(a);
  if (diff !== 0) return diff;
  return (b.week ?? 0) - (a.week ?? 0);
}

function compareUpcomingAsc(a: Match, b: Match): number {
  const diff = upcomingTimestamp(a) - upcomingTimestamp(b);
  if (diff !== 0) return diff;
  return (a.week ?? 999) - (b.week ?? 999);
}

export function buildTeamCardData(
  snapshot: DatasetSnapshot,
  teamId: string,
  groupId: string
): TeamCardData | null {
  const team = snapshot.teams.find((t) => t.id === teamId);
  const group = snapshot.groups.find((g) => g.id === groupId);
  if (!team || !group) return null;

  const standings = snapshot.standings_by_group[groupId] ?? [];
  const standing = standings.find((r) => r.team_id === teamId) ?? null;

  const teamGroupMatches = snapshot.matches.filter(
    (m) =>
      m.group_id === groupId &&
      (m.home_team_id === teamId || m.away_team_id === teamId)
  );

  const completed = teamGroupMatches
    .filter(
      (m) =>
        (m.status === "COMPLETED" || m.status === "WALKOVER") &&
        m.home_goals !== null &&
        m.away_goals !== null
    )
    .sort(compareCompletedDesc);

  const awaitingResult = teamGroupMatches
    .filter((m) => isAwaitingResultMatch(m))
    .sort(compareCompletedDesc);

  const upcoming = teamGroupMatches
    .filter(
      (m) =>
        m.status === "SCHEDULED" &&
        !isWithdrawnMatch(m) &&
        !isAwaitingResultMatch(m)
    )
    .sort(compareUpcomingAsc);

  return {
    team,
    group,
    standing,
    lastMatch: completed[0] ?? null,
    awaitingResultMatch: awaitingResult[0] ?? null,
    nextMatch: upcoming[0] ?? null,
  };
}

function categorySortOrder(categoryCode: CategoryCode): number {
  const idx = CATEGORY_ORDER.indexOf(categoryCode);
  return idx === -1 ? 99 : idx;
}

/**
 * Returns all age-category squads belonging to the same club as `teamId`
 * (e.g. U19, U17, U16, U15, U14, U13), sorted by age category.
 */
export function getClubSquads(
  snapshot: DatasetSnapshot,
  teamId: string
): ClubSquadDetail[] {
  const targetTeam = snapshot.teams.find((t) => t.id === teamId);
  if (!targetTeam) return [];

  const rootKey = getClubRootKey(targetTeam.name);
  const matchingTeamIds = new Set(
    snapshot.teams
      .filter((t) => getClubRootKey(t.name) === rootKey)
      .map((t) => t.id)
  );

  const squads: ClubSquadDetail[] = [];

  for (const group of snapshot.groups) {
    const standings = snapshot.standings_by_group[group.id] ?? [];
    for (const row of standings) {
      if (!matchingTeamIds.has(row.team_id)) continue;
      const team = snapshot.teams.find((t) => t.id === row.team_id);
      if (!team) continue;

      const teamGroupMatches = snapshot.matches.filter(
        (m) =>
          m.group_id === group.id &&
          (m.home_team_id === team.id || m.away_team_id === team.id)
      );

      const completedMatches = teamGroupMatches
        .filter(
          (m) =>
            (m.status === "COMPLETED" || m.status === "WALKOVER") &&
            m.home_goals !== null &&
            m.away_goals !== null
        )
        .sort(compareCompletedDesc);

      const awaitingResultMatches = teamGroupMatches
        .filter((m) => isAwaitingResultMatch(m))
        .sort(compareCompletedDesc);

      const upcomingMatches = teamGroupMatches
        .filter(
          (m) =>
            m.status === "SCHEDULED" &&
            !isWithdrawnMatch(m) &&
            !isAwaitingResultMatch(m)
        )
        .sort(compareUpcomingAsc);

      const tabLabel = formatFriendlyGroupTitle(
        group.category_name,
        group.group_name
      );

      squads.push({
        key: `${team.id}::${group.id}`,
        team,
        group,
        standing: row,
        lastMatch: completedMatches[0] ?? null,
        awaitingResultMatch: awaitingResultMatches[0] ?? null,
        nextMatch: upcomingMatches[0] ?? null,
        completedMatches,
        awaitingResultMatches,
        upcomingMatches,
        allMatches: [
          ...awaitingResultMatches,
          ...upcomingMatches,
          ...completedMatches,
        ],
        groupStandings: standings,
        tabLabel,
      });
    }
  }

  squads.sort((a, b) => {
    const ca = categorySortOrder(a.group.category_code);
    const cb = categorySortOrder(b.group.category_code);
    if (ca !== cb) return ca - cb;
    return a.tabLabel.localeCompare(b.tabLabel, "tr");
  });

  return squads;
}

/**
 * Returns default favorite keys for all Kasımpaşa A.Ş. squads (U19 -> U13).
 */
export function getKasimpasaDefaultFavoriteKeys(
  snapshot: DatasetSnapshot
): string[] {
  const keys: string[] = [];
  const orderedGroups = [...snapshot.groups].sort(
    (a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99)
  );
  for (const group of orderedGroups) {
    const rows = snapshot.standings_by_group[group.id] ?? [];
    const ksk = rows.find((r) =>
      r.team_name.toLocaleLowerCase("tr").includes("kasımpaşa")
    );
    if (ksk) {
      keys.push(`${ksk.team_id}::${group.id}`);
    }
  }
  return keys;
}

export function getProvinceOptions(snapshot: DatasetSnapshot): string[] {
  return Array.from(
    new Set(snapshot.groups.map((g) => g.province || "Türkiye"))
  ).sort((a, b) => a.localeCompare(b, "tr"));
}

export function getCategoryOptions(
  snapshot: DatasetSnapshot,
  province: string
): Array<{ code: CategoryCode; name: string }> {
  const map = new Map<CategoryCode, string>();
  for (const g of snapshot.groups) {
    if (province !== "ALL" && (g.province || "Türkiye") !== province) continue;
    if (!map.has(g.category_code)) {
      map.set(g.category_code, formatCategoryDisplayName(g.category_name));
    }
  }
  return Array.from(map.entries())
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => categorySortOrder(a.code) - categorySortOrder(b.code));
}

export function getGroupOptions(
  snapshot: DatasetSnapshot,
  province: string,
  categoryCode: CategoryCode | "ALL"
): LeagueGroup[] {
  return snapshot.groups
    .filter(
      (g) =>
        (province === "ALL" || (g.province || "Türkiye") === province) &&
        (categoryCode === "ALL" || g.category_code === categoryCode)
    )
    .sort((a, b) => {
      const ca = categorySortOrder(a.category_code);
      const cb = categorySortOrder(b.category_code);
      if (ca !== cb) return ca - cb;
      const na = parseInt(a.group_name, 10);
      const nb = parseInt(b.group_name, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
      return a.group_name.localeCompare(b.group_name, "tr");
    });
}

export function getMatchingTeamCandidates(
  snapshot: DatasetSnapshot,
  params: {
    province: string;
    categoryCode: CategoryCode | "ALL";
    groupId: string | "ALL";
    query: string;
  },
  limit = 60
): TeamCandidateItem[] {
  const q = params.query.trim().toLocaleLowerCase("tr");
  const results: TeamCandidateItem[] = [];
  const seen = new Set<string>();

  for (const group of snapshot.groups) {
    if (
      params.province !== "ALL" &&
      (group.province || "Türkiye") !== params.province
    ) {
      continue;
    }
    if (
      params.categoryCode !== "ALL" &&
      group.category_code !== params.categoryCode
    ) {
      continue;
    }
    if (params.groupId !== "ALL" && group.id !== params.groupId) continue;

    const standings = snapshot.standings_by_group[group.id] ?? [];
    for (const row of standings) {
      const key = `${row.team_id}::${group.id}`;
      if (seen.has(key)) continue;
      if (q) {
        const hay =
          `${row.team_name} ${group.category_code} ${group.category_name} ${group.group_name}`.toLocaleLowerCase(
            "tr"
          );
        if (!hay.includes(q)) continue;
      }
      seen.add(key);
      results.push({
        key,
        teamId: row.team_id,
        teamName: row.team_name,
        groupId: group.id,
        categoryCode: group.category_code,
        categoryName: formatCategoryDisplayName(group.category_name),
        groupLabel: formatGroupLabel(group.group_name),
        friendlyGroupTitle: formatFriendlyGroupTitle(
          group.category_name,
          group.group_name
        ),
        rank: row.rank,
        points: row.points,
      });
      if (results.length >= limit) return results;
    }
  }

  return results;
}

export interface SplitPerformanceSummary {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface PlayerGoalStat {
  player: string;
  goals: number;
  penalties: number;
}

export interface PlayerCardStat {
  player: string;
  yellow: number;
  red: number;
  secondYellow: number;
  total: number;
}

export interface TeamAnalyticsSummary {
  home: SplitPerformanceSummary;
  away: SplitPerformanceSummary;
  topScorers: PlayerGoalStat[];
  cardLeaders: PlayerCardStat[];
}

/**
 * Computes Home-only or Away-only standings table for a group directly from matches.
 */
export function computeSplitStandings(
  snapshot: DatasetSnapshot,
  groupId: string,
  baseStandings: StandingRow[],
  split: "HOME" | "AWAY"
): StandingRow[] {
  const byTeam = new Map<string, StandingRow>();
  for (const r of baseStandings) {
    byTeam.set(r.team_id, {
      ...r,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goals_for: 0,
      goals_against: 0,
      goal_diff: 0,
      points: 0,
      recent_form: [],
    });
  }

  for (const m of snapshot.matches) {
    if (m.group_id !== groupId) continue;
    if (
      (m.status !== "COMPLETED" && m.status !== "WALKOVER") ||
      m.home_goals === null ||
      m.away_goals === null
    ) {
      continue;
    }

    const targetId = split === "HOME" ? m.home_team_id : m.away_team_id;
    const row = byTeam.get(targetId);
    if (!row) continue;

    const myG = split === "HOME" ? m.home_goals : m.away_goals;
    const oppG = split === "HOME" ? m.away_goals : m.home_goals;

    row.played += 1;
    row.goals_for += myG;
    row.goals_against += oppG;
    row.goal_diff = row.goals_for - row.goals_against;
    if (myG > oppG) {
      row.won += 1;
      row.points += 3;
    } else if (myG === oppG) {
      row.drawn += 1;
      row.points += 1;
    } else {
      row.lost += 1;
    }
  }

  const rows = Array.from(byTeam.values()).sort(
    (a, b) =>
      b.points - a.points ||
      b.goal_diff - a.goal_diff ||
      b.goals_for - a.goals_for ||
      a.team_name.localeCompare(b.team_name, "tr")
  );

  return rows.map((r, idx) => ({ ...r, rank: idx + 1 }));
}

/**
 * Aggregates Home/Away performance, Top Scorers, and Card Leaders for a team in a group.
 */
export function computeTeamAnalytics(
  completedMatches: Match[],
  teamId: string
): TeamAnalyticsSummary {
  const emptySplit = (): SplitPerformanceSummary => ({
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
  });

  const home = emptySplit();
  const away = emptySplit();
  const scorerMap = new Map<string, PlayerGoalStat>();
  const cardMap = new Map<string, PlayerCardStat>();

  for (const m of completedMatches) {
    if (m.home_goals === null || m.away_goals === null) continue;
    const isHome = m.home_team_id === teamId;
    const bucket = isHome ? home : away;
    const myG = isHome ? m.home_goals : m.away_goals;
    const oppG = isHome ? m.away_goals : m.home_goals;

    bucket.played += 1;
    bucket.goalsFor += myG;
    bucket.goalsAgainst += oppG;
    if (myG > oppG) {
      bucket.won += 1;
      bucket.points += 3;
    } else if (myG === oppG) {
      bucket.drawn += 1;
      bucket.points += 1;
    } else {
      bucket.lost += 1;
    }

    const side = isHome ? m.events?.home : m.events?.away;
    if (!side) continue;

    for (const g of side.goals ?? []) {
      if (!g.player || g.goal_type === "K") continue;
      const cur = scorerMap.get(g.player) ?? {
        player: g.player,
        goals: 0,
        penalties: 0,
      };
      cur.goals += 1;
      if (g.goal_type === "P") cur.penalties += 1;
      scorerMap.set(g.player, cur);
    }

    for (const c of side.cards ?? []) {
      if (!c.player) continue;
      const cur = cardMap.get(c.player) ?? {
        player: c.player,
        yellow: 0,
        red: 0,
        secondYellow: 0,
        total: 0,
      };
      const lower = c.card_type.toLocaleLowerCase("tr");
      if (lower.includes("çift") || lower.includes("cift")) {
        cur.secondYellow += 1;
      } else if (lower.includes("kırmızı") || lower.includes("kirmizi")) {
        cur.red += 1;
      } else {
        cur.yellow += 1;
      }
      cur.total += 1;
      cardMap.set(c.player, cur);
    }
  }

  const topScorers = Array.from(scorerMap.values())
    .sort((a, b) => b.goals - a.goals || a.player.localeCompare(b.player, "tr"))
    .slice(0, 6);

  const cardLeaders = Array.from(cardMap.values())
    .sort(
      (a, b) =>
        b.red + b.secondYellow - (a.red + a.secondYellow) ||
        b.total - a.total ||
        a.player.localeCompare(b.player, "tr")
    )
    .slice(0, 6);

  return { home, away, topScorers, cardLeaders };
}

export function filterSnapshotMatches(
  snapshot: DatasetSnapshot,
  params: {
    scope: ScopeFilter;
    province: string;
    categoryCode: CategoryCode | "ALL";
    groupId: string | "ALL";
    query: string;
  },
  favoriteKeys: string[] = []
): Match[] {
  const q = params.query.trim().toLocaleLowerCase("tr");
  const favSet = new Set(favoriteKeys);

  return snapshot.matches.filter((m) => {
    if (params.scope === "FAVORITES") {
      const homeKey = `${m.home_team_id}::${m.group_id}`;
      const awayKey = `${m.away_team_id}::${m.group_id}`;
      if (!favSet.has(homeKey) && !favSet.has(awayKey)) return false;
    } else if (params.scope === "UPCOMING") {
      if (m.status !== "SCHEDULED" || isWithdrawnMatch(m)) return false;
    } else if (params.scope === "COMPLETED") {
      if (m.status !== "COMPLETED" && m.status !== "WALKOVER") return false;
    }

    if (
      params.province !== "ALL" &&
      (m.province || "Türkiye") !== params.province
    ) {
      return false;
    }
    if (
      params.categoryCode !== "ALL" &&
      m.category_code !== params.categoryCode
    ) {
      return false;
    }
    if (params.groupId !== "ALL" && m.group_id !== params.groupId) return false;
    if (q) {
      const hay =
        `${m.home_team_name} ${m.away_team_name} ${m.venue_name} ${m.category_name} ${m.group_name}`.toLocaleLowerCase(
          "tr"
        );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
