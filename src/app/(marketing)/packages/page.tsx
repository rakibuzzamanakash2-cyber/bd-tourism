import { PackageCard } from "@/components/packages/package-card";

import Link from "next/link";
import { TourDuration } from "@prisma/client";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";
import { getSavedState } from "@/lib/saved";
import { ratingsBy } from "@/lib/reviews";


type SearchParams = Promise<{
  duration?: string;
}>;

export const metadata = {
  title: "Tour packages",
  description:
    "One-day walks, three-day cruises, and week-long expeditions across Bangladesh — all with verified guides and permits arranged.",
};

// Duration filter options — mapped to the enum in the schema
const durationOptions = [
  { value: TourDuration.ONE_DAY, label: "1 day" },
  { value: TourDuration.THREE_DAY, label: "3 days" },
  { value: TourDuration.FIVE_DAY, label: "5 days" },
  { value: TourDuration.SEVEN_DAY, label: "7 days" },
  { value: TourDuration.EXTENDED, label: "Extended" },
];

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const durationFilter = params.duration as TourDuration | undefined;
  const validDuration = durationOptions.find((d) => d.value === durationFilter)
    ? durationFilter
    : undefined;

  const [packages, savedState] = await Promise.all([
    db.tourPackage.findMany({
      where: {
        isPublished: true,
        ...(validDuration && { duration: validDuration }),
      },
      orderBy: [{ durationDays: "asc" }, { title: "asc" }],
    }),
    getSavedState(),
  ]);
  const ratings = await ratingsBy("packageId", packages.map((p) => p.id));

  // The districts with the most to see, as a way into the day-by-day plans.
  const withPlaces = await db.district.findMany({
    select: { slug: true, name: true, knownFor: true, _count: { select: { places: { where: { isPublished: true } } } } },
  });
  const dayByDay = withPlaces
    .map((d) => ({ slug: d.slug, name: d.name, knownFor: d.knownFor, places: d._count.places }))
    .sort((a, b) => b.places - a.places || a.name.localeCompare(b.name))
    .slice(0, 6);

  const currentLabel = durationOptions.find((d) => d.value === validDuration)?.label;

  return (
    <>
      {/* Header */}
      <section className="border-b border-forest-900/10 bg-paper-warm">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <p className="eyebrow mb-4 text-forest-700">
            {currentLabel ?? "All tours"}
          </p>
          <h1 className="max-w-3xl font-display text-5xl leading-[0.98] sm:text-6xl md:text-7xl">
            {validDuration
              ? `${currentLabel} in Bangladesh.`
              : "One day, three days, or a real expedition."}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">
            Every tour includes a verified local guide, transport, and — where
            required — the government permits. Pick a length that suits how
            much time you have.
          </p>
        </div>
      </section>

      {/* Filter bar */}
      <section className="sticky top-16 z-30 border-b border-forest-900/10 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 py-3">
            <span className="eyebrow shrink-0 text-ink-mute">Duration</span>
            <div className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto md:flex-wrap md:overflow-visible">
              <FilterPill href="/packages" active={!validDuration}>
                All
              </FilterPill>
              {durationOptions.map((d) => (
                <FilterPill
                  key={d.value}
                  href={`/packages?duration=${d.value}`}
                  active={validDuration === d.value}
                >
                  {d.label}
                </FilterPill>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        {packages.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {/* Names the list for screen readers, so the card headings
                follow the page heading instead of skipping a level. */}
            <h2 className="sr-only">{currentLabel ?? "All tours"}</h2>
            <div className="mb-8 flex items-baseline justify-between">
              <p className="text-sm text-ink-mute">
                {packages.length} {packages.length === 1 ? "tour" : "tours"}
              </p>
              {validDuration && (
                <Link
                  href="/packages"
                  className="text-sm text-ink-mute underline underline-offset-4 hover:text-forest-800"
                >
                  Clear filter
                </Link>
              )}
            </div>
            <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((p, i) => (
                <PackageCard
                  key={p.id}
                  package={p}
                  priority={i < 3}
                  saved={savedState.packageIds.has(p.id)}
            rating={ratings.get(p.id)}
                  signedIn={savedState.signedIn}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <DayByDayDistricts districts={dayByDay} />
    </>
  );
}

/**
 * The fixed packages above are a handful of trips we run. This is the other
 * half of the answer: every one of the 64 districts has a day-by-day plan
 * built from its own places, at any length from one day to a week.
 */
function DayByDayDistricts({
  districts,
}: {
  districts: { slug: string; name: string; knownFor: string; places: number }[];
}) {
  if (districts.length === 0) return null;

  return (
    <section className="border-t border-forest-900/10 bg-paper-warm">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <p className="eyebrow mb-4 text-forest-700">Day by day</p>
        <h2 className="font-display text-4xl">Or build your own, in any of the 64 districts.</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
          Pick a district and a length — one day to a week — and we&rsquo;ll lay out the days from the places worth your
          time there. Where a district runs out before your trip does, we say so and suggest the neighbour to add.
        </p>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {districts.map((d) => (
            <li key={d.slug}>
              <Link
                href={`/districts/${d.slug}/itinerary`}
                className="flex h-full flex-col rounded-lg border border-forest-900/10 bg-paper p-5 transition-colors hover:border-forest-900/30"
              >
                <span className="font-display text-2xl">{d.name}</span>
                <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-soft">{d.knownFor}</span>
                <span className="mt-3 text-xs uppercase tracking-wider text-ink-mute">
                  {d.places} places to work with
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/destinations?view=districts"
          className="mt-8 inline-block font-medium text-forest-800 underline underline-offset-4"
        >
          All 64 districts
        </Link>
      </div>
    </section>
  );
}

// ============================================================
// HELPERS
// ============================================================

function FilterPill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        active
          ? "border-forest-900 bg-forest-900 text-paper"
          : "border-forest-900/15 bg-paper text-ink-soft hover:border-forest-900/40 hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-forest-900/10 bg-paper-warm px-8 py-20 text-center">
      <p className="font-display text-4xl">No tours in that length yet.</p>
      <p className="mt-4 text-ink-soft">
        Try a different duration, or{" "}
        <Link
          href="/packages"
          className="underline underline-offset-4 hover:text-forest-800"
        >
          see all tours
        </Link>
        .
      </p>
    </div>
  );
}
