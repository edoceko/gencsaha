import type {
  DatasetSnapshot,
  LeagueGroup,
  Match,
  StandingRow,
  Team,
} from "../types/gencsaha";

export interface TeamCardData {
  team: Team;
  group: LeagueGroup;
  standing: StandingRow | null;
  lastMatch: Match | null;
  nextMatch: Match | null;
}

export interface ClubSquadEntry {
  key: string;
  team: Team;
  group: LeagueGroup;
  standing: StandingRow | null;
  groupStandings: StandingRow[];
  completedMatches: Match[];
  upcomingMatches: Match[];
}

export function formatFriendlyGroupTitle(
  categoryName: string,
  groupName: string
): string {
  if (!groupName || categoryName.includes(groupName)) return categoryName;
  return `${categoryName} • ${groupName}`;
}

export function formatMatchDateTime(iso: string | null | undefined): string {
  if (!iso) return "Tarih açıklanmadı";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Tarih açıklanmadı";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "short",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "short",
  });
}

export function getTeamInitials(name: string): string {
  const cleaned = name
    .replace(/\b(A\.Ş\.|FK|F\.K\.|SK|S\.K\.|FUTBOL|SPOR|KULÜBÜ)\b/gi, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function buildVenueMapsUrl(venueName: string): string {
  const query = venueName.toLowerCase().includes("istanbul")
    ? venueName
    : `${venueName}, İstanbul`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function getKasimpasaDefaultFavoriteKeys(
  snapshot: DatasetSnapshot
): string[] {
  const keys: string[] = [];
  for (const group of snapshot.groups) {
    const rows = snapshot.standings_by_group[group.id] ?? [];
    const kp = rows.find((r) => r.is_kasimpasa);
    if (kp) {
      keys.push(`${kp.team_id}::${group.id}`);
    }
  }
  return keys;
}

export function buildTeamCardData(
  snapshot: DatasetSnapshot,
  teamId: string,
  groupId: string
): TeamCardData | null {
  const group = snapshot.groups.find((g) => g.id === groupId);
  const team = snapshot.teams.find((t) => t.id === teamId);
  if (!group || !team) return null;

  const standings = snapshot.standings_by_group[group.id] ?? [];
  const standing = standings.find((r) => r.team_id === teamId) ?? null;

  const teamMatches = snapshot.matches.filter(
    (m) =>
      m.group_id === groupId &&
      (m.home_team_id === teamId || m.away_team_id === teamId)
  );

  const completed = teamMatches
    .filter((m) => m.status === "COMPLETED" && m.home_goals !== null)
    .sort((a, b) => {
      const ta = a.scheduled_at ? Date.parse(a.scheduled_at) : a.week;
      const tb = b.scheduled_at ? Date.parse(b.scheduled_at) : b.week;
      return tb - ta;
    });

  const nowTs = Date.now() - 3 * 60 * 60 * 1000;
  const upcoming = teamMatches
    .filter((m) => m.status === "SCHEDULED")
    .sort((a, b) => {
      const ta = a.scheduled_at ? Date.parse(a.scheduled_at) : Number.MAX_SAFE_INTEGER;
      const tb = b.scheduled_at ? Date.parse(b.scheduled_at) : Number.MAX_SAFE_INTEGER;
      return ta - tb;
    });

  const nextMatch =
    upcoming.find((m) => !m.scheduled_at || Date.parse(m.scheduled_at) >= nowTs) ??
    upcoming[0] ??
    null;

  return {
    team,
    group,
    standing,
    lastMatch: completed[0] ?? null,
    nextMatch,
  };
}

export function getClubSquads(
  snapshot: DatasetSnapshot,
  teamId: string
): ClubSquadEntry[] {
  const clickedTeam = snapshot.teams.find((t) => t.id === teamId);
  const isKp = clickedTeam?.is_kasimpasa ?? false;

  const entries: ClubSquadEntry[] = [];
  for (const group of snapshot.groups) {
    const groupStandings = snapshot.standings_by_group[group.id] ?? [];
    const row = isKp
      ? groupStandings.find((r) => r.is_kasimpasa)
      : groupStandings.find((r) => r.team_id === teamId);
    if (!row) continue;

    const team =
      snapshot.teams.find((t) => t.id === row.team_id) ??
      clickedTeam ?? {
        id: row.team_id,
        tff_club_id: row.tff_club_id,
        name: row.team_name,
        short_name: row.team_name.split(" ")[0],
        is_kasimpasa: row.is_kasimpasa,
      };

    const teamMatches = snapshot.matches.filter(
      (m) =>
        m.group_id === group.id &&
        (m.home_team_id === team.id || m.away_team_id === team.id)
    );

    const completedMatches = teamMatches
      .filter((m) => m.status === "COMPLETED")
      .sort((a, b) => b.week - a.week);

    const upcomingMatches = teamMatches
      .filter((m) => m.status === "SCHEDULED")
      .sort((a, b) => a.week - b.week);

    entries.push({
      key: `${team.id}::${group.id}`,
      team,
      group,
      standing: row,
      groupStandings,
      completedMatches,
      upcomingMatches,
    });
  }

  return entries.sort((a, b) => a.group.sort_order - b.group.sort_order);
}
