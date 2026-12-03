import { DHAKA, distanceKm } from "@/lib/geo";

/**
 * Day-by-day plans for every district, worked out from its own places.
 *
 * There are 64 districts and seven useful trip lengths, so these can't be
 * written by hand — 448 itineraries would go stale the moment a place is
 * added in the admin. Instead a plan is assembled from the places already
 * on the district, in the order they're curated in.
 *
 * The honest part matters more than the clever part. Most districts hold
 * four or five places, which is two days of travelling, not seven. Rather
 * than padding a week with nothing, a plan says how far the district itself
 * goes and leaves the rest to be filled by a neighbour.
 */

export const MAX_DAYS = 7;
export const DAY_LENGTHS = [1, 2, 3, 4, 5, 6, 7] as const;

/** What one unhurried day holds. Three ordinary sights, or two and a meal. */
export const DAY_SLOTS = 3;

/**
 * How much of a day a stop really takes.
 *
 * A haor or a hill track is most of a day; a sweet shop is twenty minutes on
 * the way somewhere else. Treating them as equal is what makes a generated
 * itinerary read like it was written by someone who has never been.
 */
const WEIGHT: Record<string, number> = {
  NATURE: 1.5,
  EXPERIENCE: 1.5,
  SIGHT: 1,
  RELIGIOUS: 0.75,
  MARKET: 0.5,
  FOOD: 0.5,
};

export const weightOf = (kind: string) => WEIGHT[kind] ?? 1;

export type PlaceLike = {
  slug: string;
  name: string;
  kind: string;
  tip?: string | null;
};

/**
 * How much of a day a stop eats, as a fraction.
 *
 * This is the only honest basis we have for pricing a single place. There is
 * no entry fee anywhere in the data — `goodToKnow` is free text a human
 * wrote, and not one of the 319 places states a number we could read — so a
 * figure per place can only mean "what this much of your day costs here",
 * which is what it's labelled as on screen. A made-up ticket price would be
 * worse than none.
 */
export const dayShare = (kind: string) => weightOf(kind) / DAY_SLOTS;

/** How long a stop takes, in words. Paired with the money, never alone. */
export function shareLabel(kind: string): string {
  const share = dayShare(kind);
  if (share >= 0.45) return "half a day";
  if (share >= 0.3) return "a couple of hours";
  if (share >= 0.2) return "an hour or two";
  return "a quick stop";
}

export type PricedPlace = PlaceLike & { share: number; takes: string; amount: number };

/**
 * Each place with what that slice of the day costs, given the district's own
 * day rate at whatever level the traveller picked.
 *
 * `perDayBdt` comes from the same cost rules as everywhere else, so when the
 * rates behind it haven't been checked the caller passes null and these come
 * back without money attached rather than with a guess.
 */
export function pricePlaces(places: PlaceLike[], perDayBdt: number | null): PricedPlace[] {
  return places.map((p) => ({
    ...p,
    share: dayShare(p.kind),
    takes: shareLabel(p.kind),
    amount: perDayBdt === null ? 0 : Math.round((perDayBdt * dayShare(p.kind)) / 50) * 50,
  }));
}

/**
 * The shortest trip that isn't a lie, given how far the district is.
 *
 * Distance stands in for travel time here on purpose: `travelTime` on the
 * district is free text a human wrote ("6-7 hours by bus"), useful to read
 * and no use to compute with. Straight-line km is rough, and roads here wind,
 * so the bands are generous rather than precise.
 */
export function minimumDays(fromDhakaKm: number): number {
  if (fromDhakaKm <= 120) return 1; // out and back in a day
  if (fromDhakaKm <= 300) return 2; // one night
  return 3; // a night each way at least
}

/** Slots lost to getting there and home, by district distance. */
function travelCost(minDays: number) {
  if (minDays <= 1) return { first: 0, last: 0 };
  if (minDays === 2) return { first: 1, last: 1 };
  return { first: 1.5, last: 1.5 };
}

function capacities(days: number, minDays: number): number[] {
  const { first, last } = travelCost(minDays);
  const caps = Array.from({ length: days }, () => DAY_SLOTS);
  if (caps.length > 0) caps[0] = Math.max(0.5, DAY_SLOTS - first);
  if (caps.length > 1) caps[caps.length - 1] = Math.max(0.5, DAY_SLOTS - last);
  // A single day in a district you can't reach and leave in one is handled by
  // `shortForDistance` on the way out; don't also strip its only stop.
  if (caps.length === 1 && minDays > 1) caps[0] = DAY_SLOTS - first;
  return caps;
}

export type DayPlan = {
  day: number;
  /** "Arrive and settle in", "Boats and tea gardens", "Home" */
  label: string;
  stops: PlaceLike[];
  /** Set on a day that is mostly spent moving. */
  travelNote?: string;
};

export type Itinerary = {
  days: DayPlan[];
  /** How many days the district's own places genuinely fill. */
  fills: number;
  /** Days asked for beyond that, to be spent somewhere else. */
  extendDays: number;
  /** The shortest honest trip here. */
  minDays: number;
  /** True when the requested length can't absorb the travel. */
  shortForDistance: boolean;
};

/**
 * Greedy, in curated order: fill a day to its capacity, start the next.
 *
 * Order comes from the admin (`order`, then name), so whoever knows the
 * district decides what a visitor sees first. The algorithm doesn't try to
 * be smarter than that.
 */
function pack(places: PlaceLike[], caps: number[]): PlaceLike[][] {
  const out: PlaceLike[][] = caps.map(() => []);
  let day = 0;
  let used = 0;

  for (const place of places) {
    const w = weightOf(place.kind);
    while (day < caps.length && used + w > caps[day] && out[day].length > 0) {
      day += 1;
      used = 0;
    }
    if (day >= caps.length) break; // out of days; the rest needs a longer trip
    out[day].push(place);
    used += w;
  }
  return out;
}

/** How many days these places need at this pace. Used for `fills`. */
export function daysItFills(places: PlaceLike[], minDays = 1): number {
  if (places.length === 0) return minDays;
  for (let d = 1; d <= MAX_DAYS; d += 1) {
    const packed = pack(places, capacities(d, minDays));
    const placed = packed.reduce((n, day) => n + day.length, 0);
    if (placed === places.length) return d;
  }
  return MAX_DAYS;
}

/** One trailing full stop, whether or not the source text had one. */
const sentence = (text: string) => `${text.trim().replace(/[.\s]+$/, "")}.`;

const listNames = (stops: PlaceLike[]) => {
  const names = stops.map((s) => s.name);
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

function labelFor(stops: PlaceLike[], index: number, total: number, minDays: number): string {
  const arriving = index === 0 && minDays > 1;
  const leaving = index === total - 1 && total > 1 && minDays > 1;

  if (stops.length === 0) {
    if (arriving) return "Getting there";
    if (leaving) return "Heading home";
    return "A free day";
  }
  if (arriving) return `Arrive, then ${listNames(stops)}`;
  if (leaving) return `${listNames(stops)}, then home`;
  if (stops.length === 1) return `A full day at ${stops[0].name}`;
  return listNames(stops);
}

/**
 * Build the plan for one district at one length.
 *
 * Returns something usable for every combination, including the awkward ones:
 * a one-day trip to a district three hundred km away comes back flagged
 * rather than invented, and a seven-day trip to a district with two places
 * comes back two days long with five to spend next door.
 */
export function buildItinerary(
  places: PlaceLike[],
  days: number,
  opts: { fromDhakaKm: number; travelTime?: string | null },
): Itinerary {
  const length = Math.max(1, Math.min(MAX_DAYS, Math.floor(days) || 1));
  const minDays = minimumDays(opts.fromDhakaKm);
  const fills = Math.min(daysItFills(places, minDays), MAX_DAYS);
  const shown = Math.min(length, fills);

  const caps = capacities(shown, minDays);
  const packed = pack(places, caps);

  const plan: DayPlan[] = packed.map((stops, i) => {
    const day: DayPlan = {
      day: i + 1,
      label: labelFor(stops, i, packed.length, minDays),
      stops,
    };
    if (minDays > 1 && opts.travelTime) {
      // The district's own travel line is a sentence someone wrote, and it
      // usually mentions Dhaka already. Use it as it is rather than wrapping
      // it in a prefix that repeats half of it.
      if (i === 0) day.travelNote = sentence(opts.travelTime);
      else if (i === packed.length - 1 && packed.length > 1) day.travelNote = "The journey back takes most of the day.";
    }
    return day;
  });

  return {
    days: plan,
    fills,
    extendDays: Math.max(0, length - fills),
    minDays,
    shortForDistance: length < minDays,
  };
}

export type NearbyLike = { slug: string; name: string; latitude: number; longitude: number };

export type Connection = {
  slug: string;
  name: string;
  km: number;
  /** "about two hours on" — deliberately vague; roads vary. */
  hop: string;
};

const hopLabel = (km: number) => {
  if (km <= 40) return "an hour or so on";
  if (km <= 90) return "a couple of hours on";
  if (km <= 160) return "half a day on";
  return "a long leg on";
};

/**
 * Districts worth adding when a trip has days the first one can't fill.
 *
 * Nearest first, measured between district centres. It's a suggestion to a
 * human planning a route, not a routing engine — anything that claims to know
 * the road from Bandarban to Rangamati in hours would be making it up.
 */
export function connectingDistricts(
  origin: { slug: string; latitude: number; longitude: number },
  all: NearbyLike[],
  limit = 4,
): Connection[] {
  return all
    .filter((d) => d.slug !== origin.slug)
    .map((d) => {
      const km = Math.round(distanceKm(origin, d));
      return { slug: d.slug, name: d.name, km, hop: hopLabel(km) };
    })
    .sort((a, b) => a.km - b.km || a.name.localeCompare(b.name))
    .slice(0, Math.max(0, limit));
}

/** Straight-line km from Dhaka — what `minimumDays` reads. */
export const kmFromDhaka = (d: { latitude: number; longitude: number }) => Math.round(distanceKm(DHAKA, d));
