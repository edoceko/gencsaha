export const APP_LOGO_PATH = "/assets/app-logo.png";
export const APP_HEADER_LOGO_PATH = "/assets/app-logo-header.png";

export type CategoryCode = "U19" | "U17" | "U16" | "U15" | "U14" | "U13";

export const CATEGORY_ORDER: readonly CategoryCode[] = [
  "U19",
  "U17",
  "U16",
  "U15",
  "U14",
  "U13",
];

export type MatchStatus = "SCHEDULED" | "COMPLETED" | "POSTPONED" | "CANCELLED";

export type BottomNavTab = "HOME" | "FAVORITES" | "SEARCH" | "FIXTURE";

export type DetailSubTab = "OVERVIEW" | "MATCHES" | "STANDINGS";

export interface MatchPlayer {
  no: string;
  name: string;
}

export interface MatchGoal {
  player: string;
  minute: string;
  goal_type: string;
}

export interface MatchCard {
  player: string;
  minute: string;
  card_type: "Sarı" | "Kırmızı" | string;
}

export interface MatchSideDetail {
  coach: string;
  lineup: MatchPlayer[];
  subs: MatchPlayer[];
  goals: MatchGoal[];
  cards: MatchCard[];
}

export interface MatchDetail {
  referees: string[];
  home: MatchSideDetail;
  away: MatchSideDetail;
}

export interface LeagueGroup {
  id: string;
  season: string;
  category_code: CategoryCode;
  category_name: string;
  group_name: string;
  tff_page_id: string;
  tff_grup_id: string | null;
  tff_url: string;
  sort_order: number;
  total_weeks: number;
}

export interface Team {
  id: string;
  tff_club_id: string | null;
  name: string;
  short_name: string;
  is_kasimpasa: boolean;
}

export interface Match {
  id: string;
  tff_match_id: string;
  tff_url: string;
  season: string;
  category_code: CategoryCode;
  category_name: string;
  group_id: string;
  group_name: string;
  week: number;
  round_label: string;
  scheduled_at: string | null;
  venue_name: string;
  home_team_id: string;
  home_team_name: string;
  away_team_id: string;
  away_team_name: string;
  home_goals: number | null;
  away_goals: number | null;
  status: MatchStatus;
  is_kasimpasa_match: boolean;
  detail: MatchDetail | null;
}

export interface TeamFormEntry {
  match_id: string;
  result: "G" | "B" | "M";
  score_label: string;
  opponent_name: string;
  scheduled_at: string | null;
}

export interface StandingRow {
  rank: number;
  group_id: string;
  team_id: string;
  tff_club_id: string | null;
  team_name: string;
  is_kasimpasa: boolean;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_diff: number;
  points: number;
  recent_form: TeamFormEntry[];
}

export interface DatasetSnapshot {
  schema_version: string;
  app: string;
  club_focus: string;
  season: string;
  generated_at: string;
  content_hash: string;
  groups: LeagueGroup[];
  teams: Team[];
  matches: Match[];
  standings_by_group: Record<string, StandingRow[]>;
  stats: {
    total_groups: number;
    total_teams: number;
    total_matches: number;
    kasimpasa_matches: number;
    kasimpasa_completed: number;
  };
}
