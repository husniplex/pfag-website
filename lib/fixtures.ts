import "server-only";
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId, sanityConfigured } from "@/sanity/env";

export type Fixture = {
  id: string;
  kickoff: string;
  home: string;
  away: string;
  homeLogo?: string;
  awayLogo?: string;
  venue?: string;
  round?: string;
  homeScore?: number | null;
  awayScore?: number | null;
};

export type GplFixtures = { upcoming: Fixture[]; results: Fixture[]; source: "live" | "manual" | "none" };

const API_BASE = process.env.FOOTBALL_API_BASE || "https://v3.football.api-sports.io";
/** API-Football's id for the Ghana Premier League. Check it in the API-Football dashboard. */
const LEAGUE = process.env.GPL_LEAGUE_ID || "570";

/** GPL seasons start around August, and API-Football names a season by its starting year. */
function season() {
  if (process.env.GPL_SEASON) return process.env.GPL_SEASON;
  const now = new Date();
  return String(now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1);
}

type ApiRow = {
  fixture: { id: number; date: string; venue?: { name?: string | null } };
  league: { round?: string };
  teams: { home: { name: string; logo?: string }; away: { name: string; logo?: string } };
  goals: { home: number | null; away: number | null };
};

function fromApi(r: ApiRow): Fixture {
  return {
    id: String(r.fixture.id),
    kickoff: r.fixture.date,
    home: r.teams.home.name,
    away: r.teams.away.name,
    homeLogo: r.teams.home.logo,
    awayLogo: r.teams.away.logo,
    venue: r.fixture.venue?.name ?? undefined,
    round: r.league.round?.replace("Regular Season - ", "Matchday "),
    homeScore: r.goals.home,
    awayScore: r.goals.away,
  };
}

async function api(params: string): Promise<Fixture[] | null> {
  const key = process.env.FOOTBALL_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`${API_BASE}/fixtures?league=${LEAGUE}&season=${season()}&${params}&timezone=Africa/Accra`, {
      headers: { "x-apisports-key": key },
      // The free plan allows 100 calls a day; refreshing every 30 minutes uses about 96.
      next: { revalidate: 1800 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as { response?: ApiRow[]; errors?: unknown };
    if (!Array.isArray(body.response)) throw new Error(JSON.stringify(body.errors));
    return body.response.map(fromApi);
  } catch (err) {
    console.error("GPL fixtures feed failed", err);
    return null;
  }
}

async function manual(): Promise<GplFixtures | null> {
  if (!sanityConfigured) return null;
  const client = createClient({ projectId, dataset, apiVersion, useCdn: true });
  try {
    const rows = await client.fetch<Fixture[]>(
      `*[_type == "fixture"] | order(kickoff asc){"id": _id, kickoff, home, away, venue, round, homeScore, awayScore}`,
      {},
      { next: { revalidate: 60 } },
    );
    if (!rows.length) return null;
    const now = Date.now();
    return {
      upcoming: rows.filter((f) => new Date(f.kickoff).getTime() >= now).slice(0, 5),
      results: rows.filter((f) => new Date(f.kickoff).getTime() < now && f.homeScore != null).reverse().slice(0, 3),
      source: "manual",
    };
  } catch (err) {
    console.error("Manual fixtures query failed", err);
    return null;
  }
}

/** Live GPL fixtures from API-Football when a key is set, otherwise fixtures typed into the Studio. */
export async function getGplFixtures(): Promise<GplFixtures> {
  const [upcoming, results] = await Promise.all([api("next=5"), api("last=3")]);
  if (upcoming || results) return { upcoming: upcoming ?? [], results: results ?? [], source: "live" };
  return (await manual()) ?? { upcoming: [], results: [], source: "none" };
}
