import type { Match, StandingRow } from "../types/gencsaha";
import { formatMatchDateTime } from "./selectors";

export interface SharePayload {
  title: string;
  text: string;
  url: string;
}

export function buildMatchSharePayload(match: Match): SharePayload {
  const scorePart =
    match.status === "COMPLETED" &&
    match.home_goals !== null &&
    match.away_goals !== null
      ? `${match.home_goals} - ${match.away_goals}`
      : "vs";

  const goalsLines: string[] = [];
  if (match.detail) {
    const hGoals = match.detail.home.goals
      .map((g) => `${g.player} (${g.minute})`)
      .join(", ");
    const aGoals = match.detail.away.goals
      .map((g) => `${g.player} (${g.minute})`)
      .join(", ");
    if (hGoals) goalsLines.push(`⚽ ${match.home_team_name}: ${hGoals}`);
    if (aGoals) goalsLines.push(`⚽ ${match.away_team_name}: ${aGoals}`);
  }

  const lines = [
    `⚽ GençSaha | ${match.category_name} (${match.round_label})`,
    `${match.home_team_name} ${scorePart} ${match.away_team_name}`,
    `📅 ${formatMatchDateTime(match.scheduled_at)}`,
    match.venue_name ? `🏟️ ${match.venue_name}` : "",
    ...goalsLines,
    `🔗 TFF Maç Detayı: ${match.tff_url}`,
  ].filter(Boolean);

  return {
    title: `${match.home_team_name} ${scorePart} ${match.away_team_name}`,
    text: lines.join("\n"),
    url: match.tff_url,
  };
}

export function buildStandingsSharePayload(
  groupTitle: string,
  standings: StandingRow[],
  focusTeamId?: string
): SharePayload {
  const topLines = standings.slice(0, 8).map((r) => {
    const mark = r.team_id === focusTeamId || r.is_kasimpasa ? "🔵 " : "";
    return `${mark}${r.rank}. ${r.team_name} — ${r.points} P (${r.played}O ${r.won}G ${r.drawn}B ${r.lost}M)`;
  });

  return {
    title: `${groupTitle} Puan Durumu`,
    text: [`🏆 GençSaha | ${groupTitle} Puan Durumu`, ...topLines].join("\n"),
    url: window.location.href,
  };
}
