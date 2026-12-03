import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DAY_LENGTHS, buildItinerary, kmFromDhaka } from "@/lib/itinerary";
import type { PlaceLike } from "@/lib/itinerary";

type District = {
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
  travelTime: string | null;
};

/**
 * The way into the day-by-day plans from a district page.
 *
 * It leads with how long the district actually holds up for, because that is
 * the thing a visitor wants to know and the thing most tourism sites won't
 * say. Every length is still offered — a plan that runs out early says so
 * and suggests where to carry on.
 */
export function DayByDay({ d, places }: { d: District; places: PlaceLike[] }) {
  if (places.length === 0) return null;

  const km = kmFromDhaka(d);
  const plan = buildItinerary(places, 7, { fromDhakaKm: km, travelTime: d.travelTime });
  const suggested = Math.min(plan.fills, 7);

  return (
    <section className="border-t border-forest-900/10 bg-paper-warm">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <p className="eyebrow mb-4 text-forest-700">Day by day</p>
        <h2 className="font-display text-4xl">How long is {d.name} worth?</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
          What&rsquo;s here fills about {plan.fills} day{plan.fills === 1 ? "" : "s"} at an unhurried pace
          {plan.minDays > 1 ? `, plus the road each way` : ""}. Pick a length and we&rsquo;ll lay out the days — and if
          your trip is longer than the district, we&rsquo;ll say which neighbour to add.
        </p>

        <div className="mt-8 flex flex-wrap gap-2">
          {DAY_LENGTHS.map((n) => (
            <Link
              key={n}
              href={`/districts/${d.slug}/itinerary?days=${n}`}
              className={
                n === suggested
                  ? "rounded-full border border-forest-900 bg-forest-900 px-4 py-2 text-sm text-paper"
                  : "rounded-full border border-forest-900/15 px-4 py-2 text-sm text-ink-soft transition-colors hover:border-forest-900/40 hover:text-forest-900"
              }
            >
              {n} day{n === 1 ? "" : "s"}
              {n === suggested ? " · our pick" : ""}
            </Link>
          ))}
        </div>

        <Link
          href={`/districts/${d.slug}/itinerary?days=${suggested}`}
          className="mt-6 inline-flex items-center gap-1.5 font-medium text-forest-800 underline-offset-4 hover:underline"
        >
          See the {suggested}-day plan
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
