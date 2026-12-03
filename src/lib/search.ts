import "server-only";
import { db } from "@/lib/db";
import { listOr } from "@/lib/safe-list";

export const MIN_QUERY = 2;
export const MAX_QUERY = 80;
const PER_KIND = 6;

export type HitKind = "district" | "place" | "tour" | "article";

export type SearchHit = {
  kind: HitKind;
  title: string;
  subtitle: string;
  href: string;
};

export const KIND_LABEL: Record<HitKind, string> = {
  district: "Districts",
  place: "Places",
  tour: "Tours",
  article: "Journal",
};

/**
 * Tidies what someone typed into something worth querying.
 *
 * Returns "" when there is nothing useful to search for, so callers can show
 * the empty state instead of asking the database for every row that contains
 * the letter "a".
 */
export function normalizeQuery(raw: string | undefined | null): string {
  const q = (raw ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY);
  return q.length >= MIN_QUERY ? q : "";
}

/**
 * Puts the likeliest match first: a title that starts with what was typed
 * beats one that merely contains it, and districts beat everything else
 * because they are what people search this site for.
 */
const KIND_ORDER: HitKind[] = ["district", "place", "tour", "article"];

export function rankHits(hits: SearchHit[], q: string): SearchHit[] {
  const needle = q.toLowerCase();
  const score = (h: SearchHit) => {
    const t = h.title.toLowerCase();
    if (t === needle) return 0;
    if (t.startsWith(needle)) return 1;
    if (t.includes(needle)) return 2;
    return 3; // matched on the description rather than the name
  };
  return [...hits].sort(
    (a, b) => score(a) - score(b) || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.title.localeCompare(b.title),
  );
}

/** Division names are stored as lowercase slugs; they are shown to people. */
const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export async function searchAll(raw: string | undefined | null): Promise<SearchHit[]> {
  const q = normalizeQuery(raw);
  if (!q) return [];
  const like = { contains: q, mode: "insensitive" as const };

  const [districts, places, tours, articles] = await Promise.all([
    listOr("search districts", () =>
      db.district.findMany({
        // nameBn is in here on purpose: plenty of people know these places by
        // their Bangla name and type that instead.
        where: { OR: [{ name: like }, { nameBn: { contains: q } }] },
        select: { slug: true, name: true, nameBn: true, division: true },
        take: PER_KIND,
      }),
    ),
    listOr("search places", () =>
      db.destination.findMany({
        where: { isPublished: true, OR: [{ name: like }, { shortDesc: like }] },
        select: { slug: true, name: true, shortDesc: true },
        take: PER_KIND,
      }),
    ),
    listOr("search tours", () =>
      db.tourPackage.findMany({
        where: { isPublished: true, OR: [{ title: like }, { summary: like }] },
        select: { slug: true, title: true, summary: true },
        take: PER_KIND,
      }),
    ),
    listOr("search articles", () =>
      db.article.findMany({
        where: { isPublished: true, OR: [{ title: like }, { excerpt: like }] },
        select: { slug: true, title: true, excerpt: true },
        take: PER_KIND,
      }),
    ),
  ]);

  const hits: SearchHit[] = [
    ...districts.map((d) => ({
      kind: "district" as const,
      title: d.name,
      subtitle: `${d.nameBn} · ${titleCase(d.division)} division`,
      href: `/districts/${d.slug}`,
    })),
    ...places.map((p) => ({
      kind: "place" as const,
      title: p.name,
      subtitle: p.shortDesc,
      href: `/destinations/${p.slug}`,
    })),
    ...tours.map((t) => ({
      kind: "tour" as const,
      title: t.title,
      subtitle: t.summary,
      href: `/packages/${t.slug}`,
    })),
    ...articles.map((a) => ({
      kind: "article" as const,
      title: a.title,
      subtitle: a.excerpt,
      href: `/journal/${a.slug}`,
    })),
  ];

  return rankHits(hits, q);
}
