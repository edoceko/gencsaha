/**
 * Shared TypeScript data contracts mirroring `pipeline/scrape_tff.py`
 * and UI view/filter state matching the Genç File mobile architecture,
 * adapted for TFF youth football (Gelişim Ligleri & U19 PAF Ligi).
 */

export const DEFAULT_FALLBACK_LOGO = "/assets/app-logo.png";
export const APP_ICON_LOGO = "/assets/app-logo.png";
export const APP_HEADER_LOGO = "/assets/app-logo-header.png";
export const KASIMPASA_CREST = "/assets/clubs/kasimpasa.png";

export type CategoryCode = "U19" | "U17" | "U16" | "U15" | "U14" | "U13";

export const CATEGORY_ORDER: readonly CategoryCode[] = [
  "U19",
  "U17",
  "U16",
  "U15",
  "U14",
  "U13",
];

export const DEVELOPMENT_CATEGORY_CODES: ReadonlySet<CategoryCode> = new Set(
  CATEGORY_ORDER
);

export const CATEGORY_LABELS: Record<CategoryCode, string> = {
  U19: "U19 PAF Ligi",
  U17: "U17 Gelişim Ligi",
  U16: "U16 Gelişim Ligi",
  U15: "U15 Gelişim Ligi",
  U14: "U14 Gelişim Ligi",
  U13: "U13 Gelişim Ligi",
};

export type MatchStatus =
  | "SCHEDULED"
  | "COMPLETED"
  | "POSTPONED"
  | "WALKOVER"
  | "CANCELLED";

export type ScopeFilter = "ALL" | "FAVORITES" | "UPCOMING" | "COMPLETED";

export interface LeagueGroup {
  id: string;
  season: string;
  province: string;
  category_code: CategoryCode;
  category_name: string;
  group_name: string;
  is_development_league: boolean;
  tff_page_id?: string;
  tff_grup_id?: string | null;
  tff_url?: string;
  sort_order: number;
  total_weeks?: number;
}

export interface Venue {
  id: string;
  name: string;
  normalized_name: string;
  district?: string | null;
}

export interface Team {
  id: string;
  tff_club_id?: string | null;
  name: string;
  short_name: string;
  normalized_name?: string;
  club_name?: string;
  is_kasimpasa?: boolean;
  logo_url?: string;
}

export interface MatchPlayer {
  no: string;
  name: string;
}

export interface MatchGoalEvent {
  player: string;
  minute: string;
  goal_type: string;
}

export interface MatchCardEvent {
  player: string;
  minute: string;
  card_type: "Sarı" | "Kırmızı" | "Çift Sarı" | string;
}

export interface MatchSubstitutionEvent {
  out_player: string;
  in_player: string;
  minute: string;
}

export interface MatchSideEvents {
  coach?: string;
  lineup?: MatchPlayer[];
  subs?: MatchPlayer[];
  substitutions?: MatchSubstitutionEvent[];
  goals: MatchGoalEvent[];
  cards: MatchCardEvent[];
}

export interface MatchEvents {
  tff_match_code?: string;
  referees?: string[];
  observers?: string[];
  home: MatchSideEvents;
  away: MatchSideEvents;
}

export interface Match {
  id: string;
  tff_match_id?: string;
  tff_url?: string;
  season: string;
  province: string;
  category_code: CategoryCode;
  category_name: string;
  is_development_league: boolean;
  group_id: string;
  group_name: string;
  week?: number;
  round_label?: string | null;
  scheduled_at?: string | null;
  venue_name: string;
  home_team_id: string;
  home_team_name: string;
  away_team_id: string;
  away_team_name: string;
  home_goals: number | null;
  away_goals: number | null;
  status: MatchStatus;
  is_kasimpasa_match?: boolean;
  events?: MatchEvents | null;
}

export interface TeamFormEntry {
  match_id: string;
  result: "G" | "B" | "M";
  score_label: string;
  opponent_name: string;
  scheduled_at?: string | null;
  is_home?: boolean;
}

export interface StandingRow {
  rank: number;
  group_id: string;
  team_id: string;
  tff_club_id?: string | null;
  team_name: string;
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
  schema_version?: string;
  app?: string;
  generated_at: string;
  season: string;
  content_hash?: string;
  groups: LeagueGroup[];
  teams: Team[];
  venues?: Venue[];
  matches: Match[];
  standings_by_group: Record<string, StandingRow[]>;
  stats?: {
    total_groups: number;
    total_teams: number;
    total_matches: number;
    completed_matches?: number;
  };
}

/** UI Navigation & Cascading Filter state (matching Genç File architecture). */
export type BottomNavTab = "HOME" | "FAVORITES" | "SEARCH" | "FIXTURE";

export interface CascadeFilterState {
  scope: ScopeFilter;
  province: string;
  categoryCode: CategoryCode | "ALL";
  groupId: string | "ALL";
  query: string;
}
