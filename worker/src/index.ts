/**
 * Genç Saha — Live TFF Score & Standings Proxy (Cloudflare Worker, Free Tier $0)
 *
 * Fetches only the requested/active weeks across Kasımpaşa SK's 6 TFF leagues
 * in parallel with MerlinCDN cache-busting, parses match scores + standings,
 * and caches the JSON response at the Cloudflare edge for 45 seconds so
 * concurrent users never hammer tff.org.
 */

interface LeagueConfig {
  category_code: "U19" | "U17" | "U16" | "U15" | "U14" | "U13";
  group_id: string;
  page_id: string;
  grup_id: string | null;
  single_page_all_weeks?: boolean;
}

const LEAGUES: readonly LeagueConfig[] = [
  {
    category_code: "U19",
    group_id: "tff-u19-main",
    page_id: "1750",
    grup_id: null,
    single_page_all_weeks: true,
  },
  {
    category_code: "U17",
    group_id: "tff-u17-3853",
    page_id: "1752",
    grup_id: "3853",
  },
  {
    category_code: "U16",
    group_id: "tff-u16-3870",
    page_id: "1753",
    grup_id: "3870",
  },
  {
    category_code: "U15",
    group_id: "tff-u15-3920",
    page_id: "1754",
    grup_id: "3920",
  },
  {
    category_code: "U14",
    group_id: "tff-u14-3902",
    page_id: "1755",
    grup_id: "3902",
  },
  {
    category_code: "U13",
    group_id: "tff-u13-3492",
    page_id: "1762",
    grup_id: "3492",
  },
];

const LEAGUE_BY_CODE = new Map<string, LeagueConfig>(
  LEAGUES.map((l) => [l.category_code, l])
);

const TFF_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8",
  "Cache-Control": "no-cache",
  Pragma: "no-cache",
};

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Cache-Control",
};

export interface LiveMatchPatch {
  tff_match_id: string;
  home_goals: number | null;
  away_goals: number | null;
  status: "SCHEDULED" | "COMPLETED" | "POSTPONED" | "WALKOVER" | "CANCELLED";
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
  errors: string[];
}

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    "&nbsp;": " ",
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&rsquo;": "'",
    "&lsquo;": "'",
    "&ndash;": "-",
    "&mdash;": "-",
  };
  let out = input.replace(
    /&(?:nbsp|amp|lt|gt|quot|#39|apos|rsquo|lsquo|ndash|mdash);/gi,
    (m) => named[m.toLowerCase()] ?? m
  );
  out = out.replace(/&#(\d+);/g, (_, num) => {
    const code = Number.parseInt(num, 10);
    return Number.isFinite(code) ? String.fromCharCode(code) : "";
  });
  out = out.replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
    const code = Number.parseInt(hex, 16);
    return Number.isFinite(code) ? String.fromCharCode(code) : "";
  });
  return out;
}

function cleanHtmlText(fragment: string): string {
  const noTags = fragment.replace(/<[^>]+>/g, " ");
  return decodeHtmlEntities(noTags).replace(/\s+/g, " ").trim();
}

function slugify(text: string): string {
  const map: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    i: "i",
    ö: "o",
    ş: "s",
    ü: "u",
    Ç: "c",
    Ğ: "g",
    İ: "i",
    I: "i",
    Ö: "o",
    Ş: "s",
    Ü: "u",
  };
  const replaced = text
    .trim()
    .replace(/[çğıiöşüÇĞİIÖŞÜ]/g, (ch) => map[ch] ?? ch)
    .toLowerCase();
  return (
    replaced
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "team"
  );
}

function parseTffDatetime(raw: string): string | null {
  const m = raw
    .trim()
    .match(/(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s*[-–]?\s*(\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const day = m[1].padStart(2, "0");
  const month = m[2].padStart(2, "0");
  const year = m[3];
  const hour = (m[4] ?? "12").padStart(2, "0");
  const minute = (m[5] ?? "00").padStart(2, "0");
  return `${year}-${month}-${day}T${hour}:${minute}:00+03:00`;
}

async function fetchTffHtml(url: string): Promise<string> {
  const sep = url.includes("?") ? "&" : "?";
  const bustUrl = `${url}${sep}_=${Math.floor(Date.now() / 1000)}`;
  const resp = await fetch(bustUrl, {
    headers: TFF_HEADERS,
    cf: { cacheTtl: 0, cacheEverything: false },
  });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} for ${url}`);
  }
  const buf = await resp.arrayBuffer();
  try {
    const utf8 = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: false,
    }).decode(buf);
    if (
      utf8.includes("TFF") &&
      (utf8.includes("Gelişim") ||
        utf8.includes("Maç") ||
        utf8.includes("Puan") ||
        utf8.includes("Kasımpa") ||
        utf8.includes("KASIMPA"))
    ) {
      return utf8;
    }
  } catch {
    // Fall through to windows-1254
  }
  return new TextDecoder("windows-1254").decode(buf);
}

function parseMatchesFromHtml(pageHtml: string): LiveMatchPatch[] {
  const results: LiveMatchPatch[] = [];
  const seen = new Set<string>();
  const trRegex = /<tr[^>]*>((?:(?!<\/tr>).)*?macId=(\d+)(?:(?!<\/tr>).)*?)<\/tr>/gis;

  let trMatch: RegExpExecArray | null;
  while ((trMatch = trRegex.exec(pageHtml)) !== null) {
    const trHtml = trMatch[1];
    const macId = trMatch[2];
    if (seen.has(macId)) continue;
    seen.add(macId);

    const cells: string[] = [];
    const tdRegex = /<td[^>]*>(.*?)<\/td>/gis;
    let tdMatch: RegExpExecArray | null;
    while ((tdMatch = tdRegex.exec(trHtml)) !== null) {
      cells.push(cleanHtmlText(tdMatch[1]));
    }

    let dateStr = "";
    let scoreRaw = "";

    if (cells.length >= 4 && /\d{2}\.\d{2}\.\d{4}/.test(cells[0])) {
      dateStr = cells[0];
      scoreRaw = cells[2];
    } else if (cells.length >= 3) {
      const scoreIdx = cells.findIndex(
        (c) =>
          /^\d*\s*-\s*\d*$/.test(c) ||
          c === "-" ||
          c === "v" ||
          c === "ERT" ||
          c === "HÜK"
      );
      if (scoreIdx >= 1 && scoreIdx + 1 < cells.length) {
        scoreRaw = cells[scoreIdx];
        if (scoreIdx >= 2) {
          dateStr = cells[0];
        }
      } else {
        continue;
      }
    } else {
      continue;
    }

    let homeGoals: number | null = null;
    let awayGoals: number | null = null;
    let status: LiveMatchPatch["status"] = "SCHEDULED";
    const cleanScore = scoreRaw.trim();
    const scoreM = cleanScore.match(/^(\d+)\s*-\s*(\d+)$/);
    if (scoreM) {
      homeGoals = Number.parseInt(scoreM[1], 10);
      awayGoals = Number.parseInt(scoreM[2], 10);
      status = "COMPLETED";
    } else {
      const upper = cleanScore.toUpperCase();
      if (upper.includes("HÜK") || upper.includes("HUK")) {
        status = "WALKOVER";
      } else if (upper.includes("ERT")) {
        status = "POSTPONED";
      } else if (upper.includes("İPT") || upper.includes("IPT")) {
        status = "CANCELLED";
      }
    }

    results.push({
      tff_match_id: macId,
      home_goals: homeGoals,
      away_goals: awayGoals,
      status,
      scheduled_at: dateStr ? parseTffDatetime(dateStr) : null,
    });
  }

  return results;
}

function parseStandingsFromHtml(pageHtml: string): LiveStandingPatch[] {
  const tblM = pageHtml.match(
    /<table[^>]*class="[^"]*s-table[^"]*"[^>]*>(.*?)<\/table>/is
  );
  if (!tblM) return [];

  const rows: LiveStandingPatch[] = [];
  const trRegex = /<tr[^>]*>(.*?)<\/tr>/gis;
  let trM: RegExpExecArray | null;
  while ((trM = trRegex.exec(tblM[1])) !== null) {
    const rowHtml = trM[1];
    const cells: string[] = [];
    const cellRegex = /<t[hd][^>]*>(.*?)<\/t[hd]>/gis;
    let cM: RegExpExecArray | null;
    while ((cM = cellRegex.exec(rowHtml)) !== null) {
      cells.push(cleanHtmlText(cM[1]));
    }
    if (cells.length < 9) continue;

    const rankM = cells[0].match(/^(\d+)\.\s*(.+)$/);
    if (!rankM) continue;

    const rank = Number.parseInt(rankM[1], 10);
    const rawTeam = rankM[2].trim();
    const nums = cells.slice(1, 9).map((c) => Number.parseInt(c, 10));
    if (nums.some((n) => Number.isNaN(n))) continue;

    const clubM = rowHtml.match(/kulupID=(\d+)/i);
    const tffClubId = clubM ? clubM[1] : null;
    const teamId = tffClubId ? `club-${tffClubId}` : `team-${slugify(rawTeam)}`;

    rows.push({
      rank,
      team_id: teamId,
      tff_club_id: tffClubId,
      played: nums[0],
      won: nums[1],
      drawn: nums[2],
      lost: nums[3],
      goals_for: nums[4],
      goals_against: nums[5],
      goal_diff: nums[6],
      points: nums[7],
    });
  }

  return rows;
}

interface FetchTarget {
  league: LeagueConfig;
  week: number | null;
}

function buildFetchTargets(weeksParam: string | null): FetchTarget[] {
  const perCategory = new Map<string, number[]>();

  if (weeksParam) {
    for (const part of weeksParam.split(",")) {
      const [rawCode, rawWk] = part.trim().split(":");
      if (!rawCode) continue;
      const code = rawCode.trim().toUpperCase();
      const league = LEAGUE_BY_CODE.get(code);
      if (!league) continue;
      if (league.single_page_all_weeks) continue;
      const wk = Number.parseInt(rawWk ?? "", 10);
      if (!Number.isFinite(wk) || wk < 1 || wk > 40) continue;
      const list = perCategory.get(code) ?? [];
      if (!list.includes(wk) && list.length < 2) {
        list.push(wk);
        perCategory.set(code, list);
      }
    }
  }

  const targets: FetchTarget[] = [];
  for (const league of LEAGUES) {
    if (league.single_page_all_weeks) {
      targets.push({ league, week: null });
      continue;
    }
    const requestedWeeks = perCategory.get(league.category_code);
    if (requestedWeeks && requestedWeeks.length > 0) {
      for (const wk of requestedWeeks) {
        targets.push({ league, week: wk });
      }
    } else {
      targets.push({ league, week: null });
    }
  }
  return targets;
}

export default {
  async fetch(
    request: Request,
    _env: unknown,
    ctx: ExecutionContext
  ): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/health") {
      return new Response(
        JSON.stringify({ ok: true, service: "gencsaha-live-api" }),
        {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            ...CORS_HEADERS,
          },
        }
      );
    }

    if (url.pathname !== "/api/live") {
      return new Response(JSON.stringify({ error: "Not Found" }), {
        status: 404,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          ...CORS_HEADERS,
        },
      });
    }

    const weeksParam = url.searchParams.get("weeks");
    // Normalize cache key (strip client-side cache-buster params like ?t=...)
    const cacheUrl = new URL(url.origin + "/api/live");
    if (weeksParam) {
      const normalizedWeeks = weeksParam
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
        .sort()
        .join(",");
      if (normalizedWeeks) {
        cacheUrl.searchParams.set("weeks", normalizedWeeks);
      }
    }

    const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });
    const edgeCache = caches.default;
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      return cached;
    }

    const targets = buildFetchTargets(weeksParam);
    const matches: Record<string, LiveMatchPatch> = {};
    const standings_by_group: Record<string, LiveStandingPatch[]> = {};
    const errors: string[] = [];

    await Promise.all(
      targets.map(async ({ league, week }) => {
        const q = new URLSearchParams({ pageID: league.page_id });
        if (league.grup_id) q.set("grupID", league.grup_id);
        if (week !== null) q.set("hafta", String(week));
        const tffUrl = `https://www.tff.org/Default.aspx?${q.toString()}`;

        try {
          const pageHtml = await fetchTffHtml(tffUrl);
          for (const m of parseMatchesFromHtml(pageHtml)) {
            const existing = matches[m.tff_match_id];
            // Prefer COMPLETED over SCHEDULED if duplicate
            if (
              !existing ||
              (existing.status === "SCHEDULED" && m.status !== "SCHEDULED")
            ) {
              matches[m.tff_match_id] = m;
            }
          }
          if (!standings_by_group[league.group_id]) {
            const st = parseStandingsFromHtml(pageHtml);
            if (st.length > 0) {
              standings_by_group[league.group_id] = st;
            }
          }
        } catch (err) {
          errors.push(
            `${league.category_code}${week ? `:w${week}` : ""}: ${
              err instanceof Error ? err.message : String(err)
            }`
          );
        }
      })
    );

    const EDGE_CACHE_SECONDS = 45;
    const payload: LiveResponsePayload = {
      fetched_at: new Date().toISOString(),
      edge_cache_seconds: EDGE_CACHE_SECONDS,
      matches,
      standings_by_group,
      errors,
    };

    const response = new Response(JSON.stringify(payload), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${EDGE_CACHE_SECONDS}, s-maxage=${EDGE_CACHE_SECONDS}`,
        ...CORS_HEADERS,
      },
    });

    if (Object.keys(matches).length > 0) {
      ctx.waitUntil(edgeCache.put(cacheKey, response.clone()));
    }

    return response;
  },
};
