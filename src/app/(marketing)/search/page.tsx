import type { Metadata } from "next";
import Link from "next/link";
import { KIND_LABEL, MIN_QUERY, normalizeQuery, searchAll, type HitKind, type SearchHit } from "@/lib/search";
import { SearchField } from "@/components/search/search-field";

export const metadata: Metadata = {
  title: "Search",
  description: "Find a district, a place, a tour or a piece of writing.",
  // Results pages are not worth indexing, and they change with the query.
  robots: { index: false },
};

const ORDER: HitKind[] = ["district", "place", "tour", "article"];

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: raw } = await searchParams;
  const q = normalizeQuery(raw);
  const hits = await searchAll(raw);

  const groups = ORDER.map((kind) => [kind, hits.filter((h) => h.kind === kind)] as const).filter(
    ([, list]) => list.length > 0,
  );

  return (
    <section className="mx-auto max-w-3xl px-5 py-16 sm:py-20">
      <h1 className="font-display text-4xl text-forest-900">Search</h1>
      <p className="mt-2 text-ink-soft">Districts, places, tours and the journal.</p>

      <div className="mt-8">
        <SearchField defaultValue={raw ?? ""} autoFocus />
      </div>

      {!q && (raw ?? "").trim().length > 0 && (
        <p className="mt-8 text-sm text-ink-mute">
          A little more to go on — {MIN_QUERY} letters at least.
        </p>
      )}

      {q && hits.length === 0 && (
        <div className="mt-10">
          <p className="text-ink-soft">
            Nothing matched <strong className="text-forest-900">{q}</strong>.
          </p>
          <p className="mt-3 text-sm text-ink-mute">
            Try a district name, or browse <Link href="/destinations" className="underline">all destinations</Link> and{" "}
            <Link href="/packages" className="underline">the tours</Link>.
          </p>
        </div>
      )}

      {groups.map(([kind, list]) => (
        <div key={kind} className="mt-10">
          <h2 className="mb-3 font-sans text-xs uppercase tracking-wider text-ink-mute">{KIND_LABEL[kind]}</h2>
          <ul className="divide-y divide-forest-900/10 border-y border-forest-900/10">
            {list.map((h: SearchHit) => (
              <li key={`${h.kind}-${h.href}`}>
                <Link href={h.href} className="block py-4 transition-colors hover:bg-forest-900/[0.03]">
                  <span className="font-display text-lg text-forest-900">{h.title}</span>
                  {h.subtitle && <span className="mt-1 block text-sm text-ink-soft">{h.subtitle}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
