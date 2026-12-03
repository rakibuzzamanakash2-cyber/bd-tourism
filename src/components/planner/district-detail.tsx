"use client";

import Link from "next/link";
import { ArrowRight, Clock, Plus, X } from "lucide-react";
import { type Rate, bdt, perPersonPerDay, roundForDisplay, withServiceFee } from "@/lib/costs";
import { type DayTier } from "@/lib/costs";
import { connectingDistricts, pricePlaces } from "@/lib/itinerary";
import type { PlaceLike } from "@/lib/itinerary";

export type DetailDistrict = {
  slug: string;
  name: string;
  knownFor: string;
  latitude: number;
  longitude: number;
  costMultiplier: number;
  permitRequired: boolean;
  places: PlaceLike[];
};

type Props = {
  d: DetailDistrict;
  all: DetailDistrict[];
  rates: Rate[];
  tier: DayTier;
  travellers: number;
  serviceFeePercent: number;
  nights: number;
  chosen: Set<string>;
  canAddMore: boolean;
  onAdd: (slug: string) => void;
  onClose: () => void;
};

/**
 * What is actually inside a district, shown once it's picked.
 *
 * Two questions a traveller has at that moment: what will I see, and what
 * does each of those cost me. The second is answered as a share of the day,
 * because that is the only figure the data supports — see `dayShare`. It is
 * labelled as time plus money on screen so nobody reads it as a ticket price.
 */
export function DistrictDetail({
  d,
  all,
  rates,
  tier,
  travellers,
  serviceFeePercent,
  nights,
  chosen,
  canAddMore,
  onAdd,
  onClose,
}: Props) {
  const base = perPersonPerDay(rates, tier, { groupSize: travellers, multiplier: d.costMultiplier });
  const perDay = base === null ? null : roundForDisplay(withServiceFee(base, serviceFeePercent));
  const places = pricePlaces(d.places, perDay);
  const nearby = connectingDistricts(d, all, 6).filter((c) => !chosen.has(c.slug));

  return (
    <div className="rounded-lg border border-forest-900/15 bg-paper-warm p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow text-forest-700">In your trip</p>
          <h3 className="mt-1 font-display text-2xl">
            {d.name}
            <span className="ml-2 text-base font-normal text-ink-mute">
              {nights} night{nights === 1 ? "" : "s"}
            </span>
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${d.name} details`}
          className="rounded-full p-1.5 text-ink-mute hover:text-forest-900"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{d.knownFor}</p>

      {places.length > 0 && (
        <>
          <p className="mt-6 text-xs uppercase tracking-wider text-ink-mute">
            What&rsquo;s here {perDay !== null && <>· {bdt(perDay)} a day at this level</>}
          </p>
          <ul className="mt-3 divide-y divide-forest-900/10 border-y border-forest-900/10">
            {places.map((p) => (
              <li key={p.slug} className="flex items-baseline justify-between gap-4 py-2.5">
                <span className="min-w-0">
                  <Link
                    href={`/districts/${d.slug}/${p.slug}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {p.name}
                  </Link>
                  {/* line-clamp, not truncate: truncate sets white-space:
                      nowrap, which drags the whole column's min-content out
                      to the width of the longest tip and pushes the page
                      sideways on a phone. This wraps, then clips. */}
                  {p.tip && <span className="mt-0.5 block line-clamp-2 text-xs text-ink-mute">{p.tip}</span>}
                </span>
                <span className="shrink-0 text-right text-sm">
                  <span className="inline-flex items-center gap-1 text-ink-soft">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {p.takes}
                  </span>
                  {perDay !== null && (
                    <span className="block text-xs tabular-nums text-ink-mute">about {bdt(p.amount)}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-relaxed text-ink-mute">
            {perDay !== null
              ? "Each figure is that share of a day here — beds, food and getting around included. Not an entry fee; most of these are free or a few taka at the gate."
              : "Times are a guide. We haven't confirmed prices for this district yet, so there are no figures to show."}
          </p>
          <Link
            href={`/districts/${d.slug}/itinerary?days=${Math.max(1, nights + 1)}`}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-forest-800 underline-offset-4 hover:underline"
          >
            See these laid out day by day
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </>
      )}

      {places.length === 0 && (
        <p className="mt-5 text-sm leading-relaxed text-ink-soft">
          We haven&rsquo;t written up the places in {d.name} yet. Add it anyway — a guide here will know it, and
          we&rsquo;ll fill this in.
        </p>
      )}

      {nearby.length > 0 && (
        <>
          <p className="mt-7 text-xs uppercase tracking-wider text-ink-mute">Add next, closest first</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {nearby.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => onAdd(c.slug)}
                disabled={!canAddMore}
                title={`${c.hop}, about ${c.km} km from ${d.name}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-forest-900/15 bg-paper px-3 py-1.5 text-sm transition-colors hover:border-forest-900/50 disabled:opacity-40 disabled:hover:border-forest-900/15"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                {c.name}
                <span className="text-xs text-ink-mute">{c.km} km</span>
              </button>
            ))}
          </div>
          {!canAddMore && <p className="mt-2 text-xs text-ink-mute">That&rsquo;s as many districts as one trip takes.</p>}
        </>
      )}
    </div>
  );
}
