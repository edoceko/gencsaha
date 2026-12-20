import type {
  DatasetSnapshot,
  Match,
  MatchStatus,
  StandingRow,
  TeamFormEntry,
} from "../types/gencsaha";

export interface LiveMatchPatch {
  tff_match_id: string;
  home_goals: number | null;
  away_goals: number | null;
  status: MatchStatus;
  scheduled_at: string | null;
}

export interface LiveStandingPatch {
  rank: number;
  team_id: string;
  tff_club_id: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_diff: number;
  points: number;
}

export interface LiveResponsePayload {
  fetched_at: string;
  edge_cache_seconds: number;
  matches: Record<string, LiveMatchPatch>;
  standings_by_group: Record<string, LiveStandingPatch[]>;
  errors?: string[];
}

const DEFAULT_LIVE_API_URL =
  "https://gencsaha-live-api.gencsaha-live-api.workers.dev/api/live";

export function getLiveApiUrl(): string {
  const envUrl = import.meta.env.VITE_LIVE_API_URL as string | undefined;
  return (envUrl && envUrl.trim()) || DEFAULT_LIVE_API_URL;
}

export function getFeedbackApiUrl(): string {
  const liveUrl = getLiveApiUrl();
  try {
    const parsed = new URL(liveUrl);
    parsed.pathname = "/api/feedback";
    parsed.search = "";
    return parsed.toString();
  } catch {
    return "https://gencsaha-live-api.gencsaha-live-api.workers.dev/api/feedback";
  }
}

/**
 * Picks up to 2 active weeks per category that have recently played
 * ("Sonuç Bekleniyor") or imminent matches, so the Worker only fetches
 * relevant weeks and completes in ~1 second.
 */
export function buildActiveWeeksQuery(snapshot: DatasetSnapshot): string {
  const now = Date.now();
  const pastWindowMs = 90 * 24 * 60 * 60 * 1000;
  const futureWindowMs = 48 * 60 * 60 * 1000;
  const pairs: string[] = [];

  for (const group of snapshot.groups) {
    // U19 PAF page already contains all weeks on a single page
    if (group.category_code === "U19") continue;

    const groupMatches = snapshot.matches.filter(
      (m) => m.group_id === group.id && typeof m.week === "number"
    );
    if (groupMatches.length === 0) continue;

    const maxCompletedWeek = groupMatches.reduce(
      (max, m) =>
        m.status === "COMPLETED" || m.status === "WALKOVER"
          ? Math.max(max, m.week as number)
          : max,
      0
    );

    const kskPriorityWeeks = new Set<number>();
    const otherPriorityWeeks = new Set<number>();

    for (const m of groupMatches) {
      if (
        (m.status !== "SCHEDULED" && m.status !== "POSTPONED") ||
        !m.week
      ) {
        continue;
      }

      let isRelevant = m.status === "POSTPONED";
      if (!isRelevant && m.scheduled_at) {
        const ts = Date.parse(m.scheduled_at);
        if (
          !Number.isNaN(ts) &&
          ts >= now - pastWindowMs &&
          ts <= now + futureWindowMs
        ) {
          isRelevant = true;
        }
      } else if (
        !isRelevant &&
        !m.scheduled_at &&
        maxCompletedWeek > 0 &&
        m.week <= maxCompletedWeek + 1
      ) {
        isRelevant = true;
      }

      if (isRelevant) {
        if (m.is_kasimpasa_match) {
          kskPriorityWeeks.add(m.week);
        } else {
          otherPriorityWeeks.add(m.week);
        }
      }
    }

    const ordered = [
      ...Array.from(kskPriorityWeeks).sort((a, b) => a - b),
      ...Array.from(otherPriorityWeeks)
        .filter((w) => !kskPriorityWeeks.has(w))
        .sort((a, b) => a - b),
    ];
    let selected = ordered.slice(0, 2);

    if (selected.length === 0) {
      // Fallback: earliest upcoming scheduled/postponed week or latest week
      const openWeeks = groupMatches
        .filter(
          (m) =>
            (m.status === "SCHEDULED" || m.status === "POSTPONED") &&
            typeof m.week === "number"
        )
        .map((m) => m.week as number)
        .sort((a, b) => a - b);
      if (openWeeks.length > 0) {
        selected = [openWeeks[0]];
      } else {
        const maxWeek = Math.max(
          ...groupMatches.map((m) => (m.week as number) || 1)
        );
        selected = [maxWeek];
      }
    }

    for (const wk of selected) {
      pairs.push(`${group.category_code}:${wk}`);
    }
  }

  return pairs.join(",");
}

export async function fetchLiveTffPatch(
  snapshot: DatasetSnapshot,
  timeoutMs = 7000
): Promise<LiveResponsePayload | null> {
  const baseUrl = getLiveApiUrl();
  if (!baseUrl) return null;

  const weeksQuery = buildActiveWeeksQuery(snapshot);
  const url = weeksQuery
    ? `${baseUrl}?weeks=${encodeURIComponent(weeksQuery)}`
    : baseUrl;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as LiveResponsePayload;
    if (!data || typeof data.matches !== "object") return null;
    return data;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function recomputeRecentForm(
  teamId: string,
  groupMatches: Match[]
): TeamFormEntry[] {
  const completed = groupMatches
    .filter(
      (m) =>
        (m.status === "COMPLETED" || m.status === "WALKOVER") &&
        m.home_goals !== null &&
        m.away_goals !== null &&
        (m.home_team_id === teamId || m.away_team_id === teamId)
    )
    .sort((a, b) => {
      const sa = a.scheduled_at ?? "";
      const sb = b.scheduled_at ?? "";
      if (sa !== sb) return sa.localeCompare(sb);
      return (a.week ?? 0) - (b.week ?? 0);
    });

  return completed.slice(-5).map((m) => {
    const isHome = m.home_team_id === teamId;
    const myG = (isHome ? m.home_goals : m.away_goals) as number;
    const oppG = (isHome ? m.away_goals : m.home_goals) as number;
    const oppName = isHome ? m.away_team_name : m.home_team_name;
    const result: "G" | "B" | "M" =
      myG > oppG ? "G" : myG === oppG ? "B" : "M";
    return {
      match_id: m.id,
      result,
      score_label: `${m.home_goals}-${m.away_goals}`,
      opponent_name: oppName,
      scheduled_at: m.scheduled_at,
      is_home: isHome,
    };
  });
}

export function mergeLivePatchIntoSnapshot(
  snapshot: DatasetSnapshot,
  patch: LiveResponsePayload
): DatasetSnapshot {
  const matchPatches = patch.matches ?? {};
  const hasMatchPatches = Object.keys(matchPatches).length > 0;
  const standingPatches = patch.standings_by_group ?? {};
  const hasStandingPatches = Object.keys(standingPatches).length > 0;

  if (!hasMatchPatches && !hasStandingPatches) {
    return {
      ...snapshot,
      generated_at: patch.fetched_at || snapshot.generated_at,
    };
  }

  let matchesChanged = false;
  const updatedMatches: Match[] = snapshot.matches.map((m) => {
    const tffId =
      m.tff_match_id || (m.id.startsWith("tff-") ? m.id.slice(4) : "");
    if (!tffId) return m;
    const p = matchPatches[tffId];
    if (!p) return m;

    // Never downgrade a COMPLETED/WALKOVER match back to SCHEDULED
    const isAlreadyFinal =
      m.status === "COMPLETED" || m.status === "WALKOVER";
    const nextStatus =
      isAlreadyFinal && p.status === "SCHEDULED" ? m.status : p.status;
    const hasLiveScore =
      (nextStatus === "COMPLETED" || nextStatus === "WALKOVER") &&
      p.home_goals !== null &&
      p.away_goals !== null;
    const nextHome = hasLiveScore ? p.home_goals : m.home_goals;
    const nextAway = hasLiveScore ? p.away_goals : m.away_goals;
    const nextScheduledAt = p.scheduled_at || m.scheduled_at;

    if (
      nextStatus === m.status &&
      nextHome === m.home_goals &&
      nextAway === m.away_goals &&
      nextScheduledAt === m.scheduled_at
    ) {
      return m;
    }

    matchesChanged = true;
    return {
      ...m,
      status: nextStatus,
      home_goals: nextHome,
      away_goals: nextAway,
      scheduled_at: nextScheduledAt,
    };
  });

  const matchesByGroup = new Map<string, Match[]>();
  for (const m of updatedMatches) {
    const arr = matchesByGroup.get(m.group_id);
    if (arr) arr.push(m);
    else matchesByGroup.set(m.group_id, [m]);
  }

  const updatedStandings: Record<string, StandingRow[]> = {
    ...snapshot.standings_by_group,
  };

  for (const [groupId, currentRows] of Object.entries(
    snapshot.standings_by_group
  )) {
    const liveRows = standingPatches[groupId];
    if (!liveRows && !matchesChanged) continue;

    const liveByTeamId = new Map<string, LiveStandingPatch>(
      (liveRows ?? []).map((r) => [r.team_id, r])
    );
    const groupMatches = matchesByGroup.get(groupId) ?? [];

    const mergedRows = currentRows.map((row) => {
      const live = liveByTeamId.get(row.team_id);
      return {
        ...row,
        rank: live ? live.rank : row.rank,
        played: live ? live.played : row.played,
        won: live ? live.won : row.won,
        drawn: live ? live.drawn : row.drawn,
        lost: live ? live.lost : row.lost,
        goals_for: live ? live.goals_for : row.goals_for,
        goals_against: live ? live.goals_against : row.goals_against,
        goal_diff: live ? live.goal_diff : row.goal_diff,
        points: live ? live.points : row.points,
        recent_form: matchesChanged
          ? recomputeRecentForm(row.team_id, groupMatches)
          : row.recent_form,
      };
    });

    mergedRows.sort((a, b) => a.rank - b.rank);
    updatedStandings[groupId] = mergedRows;
  }

  return {
    ...snapshot,
    generated_at: patch.fetched_at || snapshot.generated_at,
    matches: updatedMatches,
    standings_by_group: updatedStandings,
  };
}
