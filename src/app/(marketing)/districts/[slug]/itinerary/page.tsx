import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, BusFront, CalendarDays, Info, MapPin } from "lucide-react";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";
import { readSettings } from "@/lib/settings";
import { breadcrumbLd } from "@/lib/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { buttonVariants } from "@/components/ui/button";
import { TIER_ORDER, bdt, perPersonPerDay, roundForDisplay, tierLabel, usd, withServiceFee } from "@/lib/costs";
import { DAY_LENGTHS, MAX_DAYS, buildItinerary, connectingDistricts, kmFromDhaka } from "@/lib/itinerary";
import { formatPlan } from "@/lib/trip-plan";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ days?: string }>;
};

/** Anything out of range lands on three days, which suits most districts. */
function readDays(raw: string | undefined) {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) && n >= 1 && n <= MAX_DAYS ? n : 3;
}

async function load(slug: string) {
  const district = await db.district.findUnique({
    where: { slug },
    include: { places: { where: { isPublished: true }, orderBy: [{ order: "asc" }, { name: "asc" }] } },
  });
  if (!district) return null;

  const [all, rates, settings] = await Promise.all([
    db.district.findMany({ select: { slug: true, name: true, latitude: true, longitude: true } }),
    db.costRate.findMany({ where: { isActive: true }, orderBy: [{ kind: "asc" }, { sortOrder: "asc" }] }),
    readSettings(),
  ]);
  return { district, all, rates, settings };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const d = await db.district.findUnique({ where: { slug }, select: { name: true, knownFor: true } });
  if (!d) return {};
  const days = readDays(sp.days);
  return {
    title: `${days} days in ${d.name}`,
    description: `A day-by-day plan for ${days} day${days === 1 ? "" : "s"} in ${d.name} — what to see, in what order, and roughly what it costs.`,
    alternates: { canonical: `/districts/${slug}/itinerary` },
  };
}

export default async function ItineraryPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const page = await load(slug);
  if (!page) notFound();

  const { district: d, all, rates, settings } = page;
  const days = readDays(sp.days);
  const km = kmFromDhaka(d);
  const plan = buildItinerary(d.places, days, { fromDhakaKm: km, travelTime: d.travelTime });
  const connections = plan.extendDays > 0 ? connectingDistricts(d, all, 4) : [];

  // Priced per day at each level, same rules as the district page: nothing is
  // shown until the rates behind it have been checked.
  const prices = TIER_ORDER.map((tier) => {
    const base = perPersonPerDay(rates, tier, {
      groupSize: settings.estimateGroupSize,
      multiplier: d.costMultiplier,
    });
    if (base === null) return null;
    // Round the daily figure first, then multiply. Rounding the total
    // separately leaves the two numbers on screen disagreeing — "৳10,700"
    // beside "৳3,600 a day" — and a reader checking the arithmetic is right
    // to distrust it.
    const perDay = roundForDisplay(withServiceFee(base, settings.serviceFeePercent));
    return { tier, perDay, total: perDay * plan.days.length };
  }).filter((p): p is { tier: (typeof TIER_ORDER)[number]; perDay: number; total: number } => p !== null);

  const nights = Math.max(0, plan.days.length - 1);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Destinations", path: "/destinations" },
            { name: `${d.name} district`, path: `/districts/${d.slug}` },
            { name: "Day by day", path: `/districts/${d.slug}/itinerary` },
          ]),
        ]}
      />

      {/* Header */}
      <section className="border-b border-forest-900/10 bg-paper-warm">
        <div className="mx-auto max-w-5xl px-6 py-14 sm:py-20">
          <Link
            href={`/districts/${d.slug}`}
            className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-forest-800"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {d.name} district
          </Link>
          <p className="eyebrow mt-8 text-forest-700">Day by day</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.02] sm:text-5xl md:text-6xl">
            {plan.days.length} day{plan.days.length === 1 ? "" : "s"} in {d.name}.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            {d.knownFor} Pick a length below — the plan is built from the places worth your time here, in the order a
            local would take them.
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-mute">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden="true" />
              about {km} km from Dhaka
            </span>
            {d.travelTime && (
              <span className="inline-flex items-center gap-1.5">
                <BusFront className="size-4" aria-hidden="true" />
                {d.travelTime}
              </span>
            )}
          </p>
        </div>
      </section>

      {/* Length picker */}
      <section className="sticky top-16 z-30 border-b border-forest-900/10 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center gap-3 overflow-x-auto px-6 py-3">
          <span className="eyebrow shrink-0 text-ink-mute">How long</span>
          <div className="flex gap-2">
            {DAY_LENGTHS.map((n) => (
              <Link
                key={n}
                href={`/districts/${d.slug}/itinerary?days=${n}`}
                aria-current={n === days ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                  n === days
                    ? "border-forest-900 bg-forest-900 text-paper"
                    : "border-forest-900/15 text-ink-soft hover:border-forest-900/40 hover:text-forest-900",
                )}
              >
                {n} day{n === 1 ? "" : "s"}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Honest caveats, before the plan rather than after it */}
      {(plan.shortForDistance || plan.extendDays > 0) && (
        <section className="mx-auto max-w-5xl px-6 pt-10">
          <div className="flex gap-3 rounded-lg border border-clay-700/25 bg-clay-700/5 p-5">
            <Info className="mt-0.5 size-5 shrink-0 text-clay-700" aria-hidden="true" />
            <div className="text-sm leading-relaxed">
              {plan.shortForDistance && (
                <p>
                  {d.name} is {km} km out, so {days} day{days === 1 ? "" : "s"} is mostly road. Give it{" "}
                  {plan.minDays} day{plan.minDays === 1 ? "" : "s"} or more and the trip starts to make sense.
                </p>
              )}
              {plan.extendDays > 0 && (
                <p className={plan.shortForDistance ? "mt-2" : undefined}>
                  What&rsquo;s here fills {plan.fills} good day{plan.fills === 1 ? "" : "s"}. We&rsquo;d rather say that
                  than stretch it over {days} — so the plan below is {plan.days.length} day
                  {plan.days.length === 1 ? "" : "s"}, and there are {plan.extendDays} to spend next door.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* The plan */}
      <section className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
        <ol className="space-y-8">
          {plan.days.map((day) => (
            <li key={day.day} className="grid gap-4 sm:grid-cols-[6rem_1fr]">
              <p className="eyebrow pt-1 text-forest-700" aria-hidden="true">
                Day {day.day}
              </p>
              <div className="border-l border-forest-900/10 pl-5">
                {/* The day number sits in the left column visually. Repeat it
                    inside the heading for anyone navigating by heading, who
                    would otherwise hear the label with nothing to anchor it. */}
                <h2 className="font-display text-2xl">
                  <span className="sr-only">Day {day.day}: </span>
                  {day.label}
                </h2>
                {day.travelNote && (
                  <p className="mt-2 flex items-start gap-2 text-sm text-ink-mute">
                    <BusFront className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {day.travelNote}
                  </p>
                )}
                {day.stops.length > 0 && (
                  <ul className="mt-4 space-y-4">
                    {day.stops.map((stop) => (
                      <li key={stop.slug}>
                        <Link
                          href={`/districts/${d.slug}/${stop.slug}`}
                          className="font-medium underline-offset-4 hover:underline"
                        >
                          {stop.name}
                        </Link>
                        {stop.tip && <p className="mt-1 text-sm leading-relaxed text-ink-soft">{stop.tip}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* What it costs */}
      {prices.length > 0 && (
        <section className="border-t border-forest-900/10 bg-paper-warm">
          <div className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
            <h2 className="font-display text-3xl">
              Roughly what {plan.days.length} day{plan.days.length === 1 ? "" : "s"} comes to
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-mute">
              Per person, travelling as a group of {settings.estimateGroupSize}. Beds, food, getting around, and a guide
              at the higher levels. Travelling alone costs more, since a guide and a car are shared.
            </p>
            <dl className="mt-6 max-w-2xl divide-y divide-forest-900/10 border-y border-forest-900/10">
              {prices.map((p) => (
                <div key={p.tier} className="flex items-baseline justify-between gap-4 py-3">
                  <dt>{tierLabel(p.tier)}</dt>
                  <dd className="text-right tabular-nums">
                    around {bdt(p.total)} <span className="text-ink-mute">({usd(p.total)})</span>
                    <span className="block text-xs text-ink-mute">{bdt(p.perDay)} a day</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-ink-mute">
              An estimate, not a quote. Tell us your dates and we&rsquo;ll price the actual trip.
            </p>
          </div>
        </section>
      )}

      {/* Where to go next */}
      {connections.length > 0 && (
        <section className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
          <p className="eyebrow text-forest-700">Carry on</p>
          <h2 className="mt-2 font-display text-3xl">
            {plan.extendDays} more day{plan.extendDays === 1 ? "" : "s"} to fill
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink-mute">
            The nearest districts, closest first. Add one and the planner will work out the whole route and the cost.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {connections.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/planner?plan=${formatPlan([
                    { slug: d.slug, nights: Math.max(1, plan.days.length - 1) },
                    { slug: c.slug, nights: plan.extendDays },
                  ])}`}
                  className="flex items-center justify-between gap-4 rounded-lg border border-forest-900/10 bg-paper p-4 transition-colors hover:border-forest-900/30"
                >
                  <span>
                    <span className="font-medium">{c.name}</span>
                    <span className="block text-sm text-ink-mute">
                      {c.hop}, about {c.km} km
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-forest-700" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Take it further */}
      <section className="border-t border-forest-900/10 bg-forest-900 text-paper">
        <div className="mx-auto max-w-5xl px-6 py-14 sm:py-16">
          <h2 className="font-display text-3xl sm:text-4xl">Make it a real trip.</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-forest-100">
            This is a sketch, not a package. Tell us your dates and we&rsquo;ll put a guide who knows {d.name} on it,
            sort any permits, and price it properly.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={`/planner?plan=${formatPlan([{ slug: d.slug, nights: Math.max(1, nights) }])}`}
              className={cn(buttonVariants({ size: "lg" }), "rounded-full bg-paper text-forest-900 hover:bg-forest-100")}
            >
              <CalendarDays className="size-4" aria-hidden="true" />
              Open this in the planner
            </Link>
            <Link
              href={`/districts/${d.slug}`}
              className={cn(
                buttonVariants({ size: "lg" }),
                "rounded-full border border-paper/30 bg-transparent text-paper hover:bg-paper/10",
              )}
            >
              Everything in {d.name}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
