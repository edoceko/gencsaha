"""Genç Saha — Kasımpaşa SK Altyapı (TFF Gelişim Ligleri & U19 PAF Ligi) veri pipeline'ı.

Kasımpaşa A.Ş.'nin mücadele ettiği U19 PAF Ligi ve U17, U16, U15, U14, U13
Gelişim Ligi gruplarını TFF resmi sayfalarından çeker, Kasımpaşa maçlarının
saha/stadyum bilgilerini `macId` detaylarından zenginleştirir ve
`public/data/snapshot.json` dosyasını üretir.
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8",
    "Cache-Control": "no-cache",
    "Pragma": "no-cache",
}

TARGET_CLUB_KEYWORD = "KASIMPA"

LEAGUE_CONFIGS: list[dict[str, Any]] = [
    {
        "category_code": "U19",
        "category_name": "U19 PAF Ligi",
        "page_id": "1750",
        "known_grup_id": None,
        "group_label": "Süper Lig PAF",
        "sort_order": 1,
    },
    {
        "category_code": "U17",
        "category_name": "U17 Gelişim Ligi",
        "page_id": "1752",
        "known_grup_id": "3853",
        "group_label": "1. Grup",
        "sort_order": 2,
    },
    {
        "category_code": "U16",
        "category_name": "U16 Gelişim Ligi",
        "page_id": "1753",
        "known_grup_id": "3870",
        "group_label": "1. Grup",
        "sort_order": 3,
    },
    {
        "category_code": "U15",
        "category_name": "U15 Gelişim Ligi",
        "page_id": "1754",
        "known_grup_id": "3920",
        "group_label": "1. Grup",
        "sort_order": 4,
    },
    {
        "category_code": "U14",
        "category_name": "U14 Gelişim Ligi",
        "page_id": "1755",
        "known_grup_id": "3902",
        "group_label": "1. Grup",
        "sort_order": 5,
    },
    {
        "category_code": "U13",
        "category_name": "U13 Gelişim Ligi",
        "page_id": "1762",
        "known_grup_id": "3492",
        "group_label": "1. Grup",
        "sort_order": 6,
    },
]

TR_LOWER_MAP = str.maketrans("IİÇĞÖŞÜ", "ıiçğöşü")
SLUG_MAP = str.maketrans("çğıöşüÇĞİÖŞÜ ", "cgiosucgiosu-")


def tr_lower(text: str) -> str:
    return text.translate(TR_LOWER_MAP).lower()


def slugify(text: str) -> str:
    s = tr_lower(text.strip()).translate(SLUG_MAP)
    s = re.sub(r"[^a-z0-9-]+", "-", s)
    s = re.sub(r"-+", "-", s).strip("-")
    return s or "team"


def clean_html_text(fragment: str) -> str:
    text = re.sub(r"<[^>]+>", " ", fragment)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def is_kasimpasa(name: str) -> bool:
    return TARGET_CLUB_KEYWORD in name.upper().replace("İ", "I")


def pretty_team_name(raw_name: str) -> str:
    name = re.sub(r"\s+", " ", raw_name).strip()
    if is_kasimpasa(name):
        return "Kasımpaşa A.Ş."
    tokens = name.split(" ")
    keep_upper = {
        "A.Ş.",
        "A.Ş",
        "FK",
        "F.K.",
        "SK",
        "S.K.",
        "İBB",
        "İFA",
        "SMS",
        "U19",
        "U17",
        "U16",
        "U15",
        "U14",
        "U13",
        "B.Ş.B.",
        "BSK",
        "PAF",
    }
    out: list[str] = []
    for tok in tokens:
        up = tok.upper()
        if up in keep_upper:
            out.append("A.Ş." if up == "A.Ş" else up)
        else:
            low = tr_lower(tok)
            if not low:
                continue
            first = "İ" if low[0] == "i" else ("I" if low[0] == "ı" else low[0].upper())
            out.append(first + low[1:])
    return " ".join(out)


def fetch_html(url: str, retries: int = 3) -> str:
    last_err: Exception | None = None
    sep = "&" if "?" in url else "?"
    bust_url = f"{url}{sep}_={int(time.time())}"
    for attempt in range(retries):
        try:
            req = urllib.request.Request(bust_url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=20) as resp:
                raw = resp.read()
            try:
                text = raw.decode("utf-8")
                if "TFF" in text and (
                    "Gelişim" in text
                    or "Maç" in text
                    or "Puan" in text
                    or "Kasımpa" in text
                    or "KASIMPA" in text
                ):
                    return html.unescape(text)
                return html.unescape(raw.decode("windows-1254", errors="replace"))
            except UnicodeDecodeError:
                return html.unescape(raw.decode("windows-1254", errors="replace"))
        except Exception as exc:
            last_err = exc
            time.sleep(0.4 * (attempt + 1))
    raise RuntimeError(f"Failed to fetch {url}: {last_err}")


def parse_tff_datetime(raw: str) -> str | None:
    s = raw.strip()
    m = re.search(
        r"(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s*[-–]?\s*(\d{1,2}):(\d{2}))?",
        s,
    )
    if not m:
        return None
    day, month, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
    hour = int(m.group(4)) if m.group(4) else 12
    minute = int(m.group(5)) if m.group(5) else 0
    return f"{year:04d}-{month:02d}-{day:02d}T{hour:02d}:{minute:02d}:00+03:00"


def discover_kasimpasa_group_id(
    page_id: str, known_grup_id: str | None
) -> tuple[str | None, str]:
    if known_grup_id:
        url = f"https://www.tff.org/Default.aspx?pageID={page_id}&grupID={known_grup_id}"
        page = fetch_html(url)
        if TARGET_CLUB_KEYWORD in page.upper():
            return known_grup_id, page

    base_url = f"https://www.tff.org/Default.aspx?pageID={page_id}"
    base_html = fetch_html(base_url)
    gids = sorted(set(re.findall(r"grupID=(\d+)", base_html)), key=int)
    if not gids:
        return None, base_html

    for gid in gids:
        ghtml = fetch_html(
            f"https://www.tff.org/Default.aspx?pageID={page_id}&grupID={gid}"
        )
        if TARGET_CLUB_KEYWORD in ghtml.upper():
            return gid, ghtml

    return known_grup_id, base_html


def parse_standings(page_html: str, group_id: str) -> list[dict[str, Any]]:
    m_tbl = re.search(
        r'<table[^>]*class="[^"]*s-table[^"]*"[^>]*>(.*?)</table>',
        page_html,
        re.I | re.S,
    )
    if not m_tbl:
        return []

    rows_html = re.findall(r"<tr[^>]*>(.*?)</tr>", m_tbl.group(1), re.I | re.S)
    standings: list[dict[str, Any]] = []
    for row_html in rows_html:
        cells = [
            clean_html_text(c)
            for c in re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", row_html, re.I | re.S)
        ]
        if len(cells) < 9:
            continue
        m_rank = re.match(r"^(\d+)\.\s*(.+)$", cells[0])
        if not m_rank:
            continue
        rank = int(m_rank.group(1))
        raw_team = m_rank.group(2).strip()
        try:
            played = int(cells[1])
            won = int(cells[2])
            drawn = int(cells[3])
            lost = int(cells[4])
            gf = int(cells[5])
            ga = int(cells[6])
            gd = int(cells[7])
            pts = int(cells[8])
        except ValueError:
            continue

        m_club = re.search(r"kulupID=(\d+)", row_html, re.I)
        tff_club_id = m_club.group(1) if m_club else None
        team_name = pretty_team_name(raw_team)
        team_id = f"club-{tff_club_id}" if tff_club_id else f"team-{slugify(raw_team)}"

        standings.append(
            {
                "rank": rank,
                "group_id": group_id,
                "team_id": team_id,
                "tff_club_id": tff_club_id,
                "team_name": team_name,
                "raw_team_name": raw_team,
                "is_kasimpasa": is_kasimpasa(raw_team),
                "played": played,
                "won": won,
                "drawn": drawn,
                "lost": lost,
                "goals_for": gf,
                "goals_against": ga,
                "goal_diff": gd,
                "points": pts,
                "recent_form": [],
            }
        )
    return standings


def parse_week_matches(
    week_html: str,
    week_num: int,
    cfg: dict[str, Any],
    group_id: str,
    group_label: str,
    season: str,
    team_lookup: dict[str, str],
) -> list[dict[str, Any]]:
    matches: list[dict[str, Any]] = []
    seen_macs: set[str] = set()

    for tr_m in re.finditer(
        r"<tr[^>]*>((?:(?!</tr>).)*?macId=(\d+)(?:(?!</tr>).)*?)</tr>",
        week_html,
        re.I | re.S,
    ):
        tr_html = tr_m.group(1)
        mac_id = tr_m.group(2)
        if mac_id in seen_macs:
            continue
        seen_macs.add(mac_id)

        cells = [
            clean_html_text(c)
            for c in re.findall(r"<td[^>]*>(.*?)</td>", tr_html, re.I | re.S)
        ]
        date_str = ""
        home_raw = ""
        score_raw = ""
        away_raw = ""

        if len(cells) >= 4 and re.search(r"\d{2}\.\d{2}\.\d{4}", cells[0]):
            date_str = cells[0]
            home_raw = cells[1]
            score_raw = cells[2]
            away_raw = cells[3]
        elif len(cells) >= 3:
            score_idx = next(
                (
                    i
                    for i, c in enumerate(cells)
                    if re.match(r"^\d*\s*-\s*\d*$", c)
                    or c in {"-", "v", "ERT", "HÜK"}
                ),
                -1,
            )
            if score_idx >= 1 and score_idx + 1 < len(cells):
                home_raw = cells[score_idx - 1]
                score_raw = cells[score_idx]
                away_raw = cells[score_idx + 1]
                if score_idx >= 2:
                    date_str = cells[0]
            else:
                continue
        else:
            continue

        if not home_raw or not away_raw:
            continue

        home_name = pretty_team_name(home_raw)
        away_name = pretty_team_name(away_raw)
        home_id = team_lookup.get(home_raw.upper()) or f"team-{slugify(home_raw)}"
        away_id = team_lookup.get(away_raw.upper()) or f"team-{slugify(away_raw)}"

        home_goals: int | None = None
        away_goals: int | None = None
        status = "SCHEDULED"
        clean_score = score_raw.strip()
        m_score = re.match(r"^(\d+)\s*-\s*(\d+)$", clean_score)
        if m_score:
            home_goals = int(m_score.group(1))
            away_goals = int(m_score.group(2))
            status = "COMPLETED"
        elif "HÜK" in clean_score.upper() or "HUK" in clean_score.upper():
            status = "WALKOVER"
        elif "ERT" in clean_score.upper():
            status = "POSTPONED"
        elif "İPT" in clean_score.upper() or "IPT" in clean_score.upper():
            status = "CANCELLED"

        scheduled_at = parse_tff_datetime(date_str)
        kasimpasa_match = is_kasimpasa(home_raw) or is_kasimpasa(away_raw)

        matches.append(
            {
                "id": f"tff-{mac_id}",
                "tff_match_id": mac_id,
                "tff_url": f"https://www.tff.org/Default.aspx?pageID=29&macId={mac_id}",
                "season": season,
                "province": "İstanbul",
                "category_code": cfg["category_code"],
                "category_name": cfg["category_name"],
                "is_development_league": True,
                "group_id": group_id,
                "group_name": group_label,
                "week": week_num,
                "round_label": f"{week_num}. Hafta",
                "scheduled_at": scheduled_at,
                "venue_name": "",
                "home_team_id": home_id,
                "home_team_name": home_name,
                "away_team_id": away_id,
                "away_team_name": away_name,
                "home_goals": home_goals,
                "away_goals": away_goals,
                "status": status,
                "is_kasimpasa_match": kasimpasa_match,
            }
        )
    return matches


def fetch_match_details(mac_id: str) -> dict[str, Any]:
    url = f"https://www.tff.org/Default.aspx?pageID=29&macId={mac_id}"
    mhtml = fetch_html(url)

    def find_by_id_suffix(suffix: str) -> str:
        m = re.search(
            rf'id="[^"]*{re.escape(suffix)}"[^>]*>(.*?)</(?:a|span|td)>',
            mhtml,
            re.I | re.S,
        )
        return clean_html_text(m.group(1)) if m else ""

    venue = find_by_id_suffix("lnkStad")
    date_label = find_by_id_suffix("lblTarih")
    match_code = find_by_id_suffix("lblKod")

    referees = [
        pretty_team_name(clean_html_text(m.group(1)))
        for m in re.finditer(r'id="[^"]*lnkHakem"[^>]*>(.*?)</a>', mhtml, re.I | re.S)
        if clean_html_text(m.group(1))
    ]
    observers = [
        pretty_team_name(clean_html_text(m.group(1)))
        for m in re.finditer(
            r'id="[^"]*lnkgoz"[^>]*>([^<]+)</(?:a|span)>', mhtml, re.I | re.S
        )
        if clean_html_text(m.group(1))
    ]

    def parse_side(side_prefix: str) -> dict[str, Any]:
        # Starting XI
        lineup: list[dict[str, str]] = []
        for m in re.finditer(
            rf'id="[^"]*{side_prefix}_rptKadrolar_ctl(\d+)_formaNo"[^>]*>(.*?)</span>',
            mhtml,
            re.I | re.S,
        ):
            idx = m.group(1)
            no = clean_html_text(m.group(2)).rstrip(".")
            nm = re.search(
                rf'id="[^"]*{side_prefix}_rptKadrolar_ctl{idx}_lnkOyuncu"[^>]*>(.*?)</a>',
                mhtml,
                re.I | re.S,
            )
            if nm:
                lineup.append(
                    {"no": no, "name": pretty_team_name(clean_html_text(nm.group(1)))}
                )

        # Substitutes
        subs: list[dict[str, str]] = []
        for m in re.finditer(
            rf'id="[^"]*{side_prefix}_rptYedekler_ctl(\d+)_formaNo"[^>]*>(.*?)</span>',
            mhtml,
            re.I | re.S,
        ):
            idx = m.group(1)
            no = clean_html_text(m.group(2)).rstrip(".")
            nm = re.search(
                rf'id="[^"]*{side_prefix}_rptYedekler_ctl{idx}_lnkOyuncu"[^>]*>(.*?)</a>',
                mhtml,
                re.I | re.S,
            )
            if nm:
                subs.append(
                    {"no": no, "name": pretty_team_name(clean_html_text(nm.group(1)))}
                )

        # Coach
        cm = re.search(
            rf'id="[^"]*{side_prefix}_rptTeknikKadro_ctl\d+_lnkTeknikSorumlu"[^>]*>(.*?)</a>',
            mhtml,
            re.I | re.S,
        )
        coach = pretty_team_name(clean_html_text(cm.group(1))) if cm else ""

        goals: list[dict[str, str]] = []
        for m in re.finditer(
            rf'id="[^"]*{side_prefix}_rptGoller_ctl\d+_g"[^>]*>(.*?)</a>',
            mhtml,
            re.I | re.S,
        ):
            raw_g = clean_html_text(m.group(1))
            mg = re.match(
                r"^([^,]+),\s*(\d+\+?\d*\.?\s*dk)(?:\s*\(([^)]+)\))?",
                raw_g,
                re.I,
            )
            if mg:
                goals.append(
                    {
                        "player": pretty_team_name(mg.group(1).strip()),
                        "minute": mg.group(2).strip().replace(".dk", "'").replace(" dk", "'"),
                        "goal_type": (mg.group(3) or "F").strip().upper(),
                    }
                )
            elif raw_g:
                goals.append(
                    {
                        "player": pretty_team_name(raw_g),
                        "minute": "",
                        "goal_type": "F",
                    }
                )

        cards: list[dict[str, str]] = []
        for m in re.finditer(
            rf'<img[^>]*id="[^"]*{side_prefix}_rptKartlar_ctl(\d+)_k"[^>]*>',
            mhtml,
            re.I | re.S,
        ):
            idx = m.group(1)
            img_tag = m.group(0).lower()
            if "cift" in img_tag or "çift" in img_tag:
                card_type = "Çift Sarı"
            elif "kirmizi" in img_tag or "kırmızı" in img_tag:
                card_type = "Kırmızı"
            else:
                card_type = "Sarı"

            pm = re.search(
                rf'id="[^"]*{side_prefix}_rptKartlar_ctl{idx}_lblKart"[^>]*>(.*?)</a>',
                mhtml,
                re.I | re.S,
            )
            if not pm:
                continue
            player = pretty_team_name(clean_html_text(pm.group(1)))

            dm = re.search(
                rf'id="[^"]*{side_prefix}_rptKartlar_ctl{idx}_d"[^>]*>(.*?)</span>',
                mhtml,
                re.I | re.S,
            )
            minute = (
                clean_html_text(dm.group(1)).replace(".dk", "'").replace(" dk", "'")
                if dm
                else ""
            )
            cards.append(
                {
                    "player": player,
                    "minute": minute,
                    "card_type": card_type,
                }
            )

        # Substitutions (Oyundan Çıkanlar + Oyuna Girenler paired by index/minute)
        outs: list[tuple[str, str]] = []
        for m in re.finditer(
            rf'id="[^"]*{side_prefix}_rptCikanlar_ctl(\d+)_lblCikan"[^>]*>(.*?)</a>',
            mhtml,
            re.I | re.S,
        ):
            idx = m.group(1)
            pname = pretty_team_name(clean_html_text(m.group(2)))
            dm = re.search(
                rf'id="[^"]*{side_prefix}_rptCikanlar_ctl{idx}_oc"[^>]*>(.*?)</span>',
                mhtml,
                re.I | re.S,
            )
            minute = (
                clean_html_text(dm.group(1)).replace(".dk", "'").replace(" dk", "'")
                if dm
                else ""
            )
            outs.append((pname, minute))

        ins: list[tuple[str, str]] = []
        for m in re.finditer(
            rf'id="[^"]*{side_prefix}_rptGirenler_ctl(\d+)_lblGiren"[^>]*>(.*?)</a>',
            mhtml,
            re.I | re.S,
        ):
            idx = m.group(1)
            pname = pretty_team_name(clean_html_text(m.group(2)))
            dm = re.search(
                rf'id="[^"]*{side_prefix}_rptGirenler_ctl{idx}_og"[^>]*>(.*?)</span>',
                mhtml,
                re.I | re.S,
            )
            minute = (
                clean_html_text(dm.group(1)).replace(".dk", "'").replace(" dk", "'")
                if dm
                else ""
            )
            ins.append((pname, minute))

        substitutions: list[dict[str, str]] = []
        for i in range(max(len(outs), len(ins))):
            out_p, out_m = outs[i] if i < len(outs) else ("", "")
            in_p, in_m = ins[i] if i < len(ins) else ("", "")
            if out_p or in_p:
                substitutions.append(
                    {
                        "out_player": out_p,
                        "in_player": in_p,
                        "minute": out_m or in_m,
                    }
                )

        return {
            "coach": coach,
            "lineup": lineup,
            "subs": subs,
            "substitutions": substitutions,
            "goals": goals,
            "cards": cards,
        }

    return {
        "venue_name": venue,
        "scheduled_at": parse_tff_datetime(date_label),
        "tff_match_code": match_code,
        "referees": referees,
        "observers": observers,
        "home": parse_side("grdTakim1"),
        "away": parse_side("grdTakim2"),
    }


def parse_multi_week_html(
    page_html: str,
    cfg: dict[str, Any],
    group_id: str,
    group_label: str,
    season: str,
    team_lookup: dict[str, str],
) -> list[dict[str, Any]]:
    """Parse pages like U19 PAF where all weeks (`1.Hafta`..`34.Hafta`) appear on one page."""
    headers = list(re.finditer(r"(\d+)\.\s*Hafta", page_html, re.I))
    sections: list[tuple[int, int, int]] = []
    for i, m in enumerate(headers):
        start = m.start()
        end = headers[i + 1].start() if i + 1 < len(headers) else len(page_html)
        chunk = page_html[start:end]
        if "macId=" in chunk:
            sections.append((int(m.group(1)), start, end))

    if len(sections) < 2:
        return []

    matches: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    for wk_num, start, end in sections:
        chunk = page_html[start:end]
        for m in parse_week_matches(
            chunk, wk_num, cfg, group_id, group_label, season, team_lookup
        ):
            if m["id"] not in seen_ids:
                seen_ids.add(m["id"])
                matches.append(m)
    return matches


def build_snapshot(season: str, max_workers: int = 10) -> dict[str, Any]:
    groups: list[dict[str, Any]] = []
    teams_by_id: dict[str, dict[str, Any]] = {}
    standings_by_group: dict[str, list[dict[str, Any]]] = {}
    all_matches: list[dict[str, Any]] = []

    for cfg in LEAGUE_CONFIGS:
        cat_code = cfg["category_code"]
        page_id = cfg["page_id"]
        print(
            f"[{cat_code}] Scanning {cfg['category_name']} (pageID={page_id})...",
            flush=True,
        )

        grup_id, first_html = discover_kasimpasa_group_id(page_id, cfg["known_grup_id"])
        group_id = f"tff-{cat_code.lower()}-{grup_id or 'main'}"
        group_label = cfg["group_label"]

        standings = parse_standings(first_html, group_id)
        team_lookup: dict[str, str] = {}
        for row in standings:
            team_lookup[row["raw_team_name"].upper()] = row["team_id"]
            if row["team_id"] not in teams_by_id:
                teams_by_id[row["team_id"]] = {
                    "id": row["team_id"],
                    "tff_club_id": row["tff_club_id"],
                    "name": row["team_name"],
                    "short_name": (
                        "Kasımpaşa"
                        if row["is_kasimpasa"]
                        else row["team_name"].split(" ")[0]
                    ),
                    "normalized_name": slugify(row["team_name"]),
                    "club_name": row["team_name"],
                    "is_kasimpasa": row["is_kasimpasa"],
                    "logo_url": "",
                }

        haftas = sorted(set(int(x) for x in re.findall(r"hafta=(\d+)", first_html)))
        if not haftas:
            haftas = [1]

        print(
            f"[{cat_code}] Found {len(standings)} teams, {len(haftas)} weeks (grupID={grup_id}).",
            flush=True,
        )

        # Some TFF pages (e.g. U19 PAF) include all weeks on a single page with `N.Hafta` headers
        multi_week_matches = parse_multi_week_html(
            first_html, cfg, group_id, group_label, season, team_lookup
        )
        group_matches: list[dict[str, Any]] = []
        if multi_week_matches:
            group_matches = multi_week_matches
            print(
                f"[{cat_code}] Parsed {len(group_matches)} matches across all weeks from single page.",
                flush=True,
            )
        else:
            def fetch_week(w: int) -> list[dict[str, Any]]:
                q = (
                    f"pageID={page_id}&grupID={grup_id}&hafta={w}"
                    if grup_id
                    else f"pageID={page_id}&hafta={w}"
                )
                whtml = fetch_html(f"https://www.tff.org/Default.aspx?{q}")
                return parse_week_matches(
                    whtml, w, cfg, group_id, group_label, season, team_lookup
                )

            seen_match_ids: set[str] = set()
            with ThreadPoolExecutor(max_workers=max_workers) as pool:
                futs = {pool.submit(fetch_week, w): w for w in haftas}
                for fut in as_completed(futs):
                    try:
                        for m in fut.result():
                            if m["id"] not in seen_match_ids:
                                seen_match_ids.add(m["id"])
                                group_matches.append(m)
                    except Exception as exc:
                        print(
                            f"[{cat_code}] Week {futs[fut]} error: {exc}",
                            file=sys.stderr,
                            flush=True,
                        )

        group_matches.sort(key=lambda m: (m["week"], m["scheduled_at"] or ""))

        for row in standings:
            row.pop("raw_team_name", None)

        standings_by_group[group_id] = standings
        all_matches.extend(group_matches)

        groups.append(
            {
                "id": group_id,
                "season": season,
                "province": "İstanbul",
                "category_code": cat_code,
                "category_name": cfg["category_name"],
                "group_name": group_label,
                "is_development_league": True,
                "tff_page_id": page_id,
                "tff_grup_id": grup_id,
                "tff_url": (
                    f"https://www.tff.org/Default.aspx?pageID={page_id}&grupID={grup_id}"
                    if grup_id
                    else f"https://www.tff.org/Default.aspx?pageID={page_id}"
                ),
                "sort_order": cfg["sort_order"],
                "total_weeks": max(haftas) if haftas else 0,
            }
        )

    # Enrich Kasımpaşa completed + next 3 upcoming matches per category with stadium/venue
    to_enrich: list[dict[str, Any]] = []
    upcoming_by_cat: dict[str, int] = {}
    for m in all_matches:
        if not m["is_kasimpasa_match"]:
            continue
        if m["status"] == "COMPLETED":
            to_enrich.append(m)
        elif m["status"] == "SCHEDULED":
            cnt = upcoming_by_cat.get(m["category_code"], 0)
            if cnt < 3:
                upcoming_by_cat[m["category_code"]] = cnt + 1
                to_enrich.append(m)

    print(
        f"[VENUE] Enriching {len(to_enrich)} Kasımpaşa matches with TFF stadium info...",
        flush=True,
    )

    def enrich(m: dict[str, Any]) -> None:
        try:
            detail = fetch_match_details(m["tff_match_id"])
            if detail["venue_name"]:
                m["venue_name"] = detail["venue_name"]
            if detail["scheduled_at"]:
                m["scheduled_at"] = detail["scheduled_at"]
            has_events = bool(
                detail["referees"]
                or detail["home"]["goals"]
                or detail["home"]["cards"]
                or detail["home"]["lineup"]
                or detail["away"]["goals"]
                or detail["away"]["cards"]
                or detail["away"]["lineup"]
            )
            if has_events:
                m["events"] = {
                    "tff_match_code": detail["tff_match_code"],
                    "referees": detail["referees"],
                    "observers": detail["observers"],
                    "home": detail["home"],
                    "away": detail["away"],
                }
        except Exception as exc:
            print(
                f"[DETAIL] macId={m['tff_match_id']} error: {exc}",
                file=sys.stderr,
                flush=True,
            )

    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        list(pool.map(enrich, to_enrich))

    # Re-sort all_matches and compute recent_form AFTER enrichment populates scheduled_at
    matches_by_group: dict[str, list[dict[str, Any]]] = {}
    for m in all_matches:
        matches_by_group.setdefault(m["group_id"], []).append(m)

    for gid, rows in standings_by_group.items():
        gmatches = matches_by_group.get(gid, [])
        for row in rows:
            tid = row["team_id"]
            completed = [
                m
                for m in gmatches
                if m["status"] in {"COMPLETED", "WALKOVER"}
                and m["home_goals"] is not None
                and m["away_goals"] is not None
                and (m["home_team_id"] == tid or m["away_team_id"] == tid)
            ]
            completed.sort(
                key=lambda m: (
                    m["scheduled_at"] or "",
                    m["week"],
                )
            )
            form_entries = []
            for m in completed[-5:]:
                is_home = m["home_team_id"] == tid
                my_g = m["home_goals"] if is_home else m["away_goals"]
                opp_g = m["away_goals"] if is_home else m["home_goals"]
                opp_name = m["away_team_name"] if is_home else m["home_team_name"]
                res = "G" if my_g > opp_g else ("B" if my_g == opp_g else "M")
                form_entries.append(
                    {
                        "match_id": m["id"],
                        "result": res,
                        "score_label": f"{m['home_goals']}-{m['away_goals']}",
                        "opponent_name": opp_name,
                        "scheduled_at": m["scheduled_at"],
                        "is_home": is_home,
                    }
                )
            row["recent_form"] = form_entries

    generated_at = datetime.now(timezone.utc).isoformat()
    kasimpasa_matches = [m for m in all_matches if m["is_kasimpasa_match"]]
    payload: dict[str, Any] = {
        "schema_version": "2.1.0",
        "app": "Genç Saha",
        "club_focus": "Kasımpaşa A.Ş.",
        "season": season,
        "generated_at": generated_at,
        "groups": groups,
        "teams": sorted(
            teams_by_id.values(),
            key=lambda t: (0 if t.get("is_kasimpasa") else 1, t["name"]),
        ),
        "venues": [],
        "matches": all_matches,
        "standings_by_group": standings_by_group,
        "stats": {
            "total_groups": len(groups),
            "total_teams": len(teams_by_id),
            "total_matches": len(all_matches),
            "kasimpasa_matches": len(kasimpasa_matches),
            "kasimpasa_completed": sum(
                1 for m in kasimpasa_matches if m["status"] in {"COMPLETED", "WALKOVER"}
            ),
        },
    }
    raw_bytes = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode(
        "utf-8"
    )
    payload["content_hash"] = hashlib.sha256(raw_bytes).hexdigest()[:16]
    return payload


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Genç Saha — Kasımpaşa SK TFF Gelişim Ligleri Scraper"
    )
    parser.add_argument("--season", default="2026-2027", help="Sezon etiketi")
    parser.add_argument(
        "--out",
        default=str(
            Path(__file__).resolve().parent.parent / "public" / "data" / "snapshot.json"
        ),
        help="Çıktı snapshot.json yolu",
    )
    parser.add_argument("--workers", type=int, default=10, help="Eşzamanlı HTTP işçi sayısı")
    args = parser.parse_args()

    t0 = time.time()
    snapshot = build_snapshot(season=args.season, max_workers=args.workers)
    stats = snapshot["stats"]

    # Guardrail: never overwrite snapshot.json with partial/empty data if TFF failed
    min_groups = len(LEAGUE_CONFIGS)
    missing_standings = [
        g["id"]
        for g in snapshot["groups"]
        if not snapshot["standings_by_group"].get(g["id"])
    ]
    if (
        stats["total_groups"] < min_groups
        or stats["kasimpasa_matches"] < 60
        or stats["total_matches"] < 500
        or missing_standings
    ):
        print(
            f"[ABORT] Snapshot sanity check failed: "
            f"groups={stats['total_groups']}/{min_groups}, "
            f"matches={stats['total_matches']}, "
            f"kasimpasa={stats['kasimpasa_matches']}, "
            f"missing_standings={missing_standings}",
            file=sys.stderr,
            flush=True,
        )
        return 1

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(
        json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    elapsed = time.time() - t0
    size_kb = out_path.stat().st_size / 1024
    print(
        f"DONE in {elapsed:.1f}s -> {out_path} ({size_kb:.0f} KB) "
        f"(groups={stats['total_groups']}, teams={stats['total_teams']}, "
        f"matches={stats['total_matches']}, kasimpasa={stats['kasimpasa_matches']}, "
        f"completed={stats['kasimpasa_completed']})",
        flush=True,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
