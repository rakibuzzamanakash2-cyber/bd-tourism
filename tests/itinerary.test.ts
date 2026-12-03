import { describe, expect, it } from "vitest";
import {
  DAY_SLOTS,
  MAX_DAYS,
  buildItinerary,
  connectingDistricts,
  dayShare,
  daysItFills,
  kmFromDhaka,
  minimumDays,
  pricePlaces,
  shareLabel,
  weightOf,
} from "@/lib/itinerary";

const place = (name: string, kind = "SIGHT") => ({ slug: name.toLowerCase().replace(/\W+/g, "-"), name, kind });

// Near Dhaka, so no travel days get in the way of the packing tests.
const near = { fromDhakaKm: 60 };
const far = { fromDhakaKm: 400, travelTime: "10 hours by bus" };

describe("weightOf", () => {
  it("costs a day differently depending on the kind of stop", () => {
    expect(weightOf("NATURE")).toBeGreaterThan(weightOf("SIGHT"));
    expect(weightOf("FOOD")).toBeLessThan(weightOf("SIGHT"));
  });

  it("treats an unknown kind as an ordinary sight", () => {
    expect(weightOf("SOMETHING_NEW")).toBe(1);
  });
});

describe("minimumDays", () => {
  it("lets a close district be a day trip", () => {
    expect(minimumDays(40)).toBe(1);
    expect(minimumDays(120)).toBe(1);
  });

  it("needs a night once it is a few hours out", () => {
    expect(minimumDays(121)).toBe(2);
    expect(minimumDays(300)).toBe(2);
  });

  it("needs two nights for the far corners", () => {
    expect(minimumDays(301)).toBe(3);
    expect(minimumDays(500)).toBe(3);
  });
});

describe("daysItFills", () => {
  it("fits three ordinary sights into one day", () => {
    expect(daysItFills([place("A"), place("B"), place("C")])).toBe(1);
  });

  it("rolls the fourth into a second day", () => {
    expect(daysItFills([place("A"), place("B"), place("C"), place("D")])).toBe(2);
  });

  it("counts two full-day places as most of a day each", () => {
    expect(daysItFills([place("Haor", "NATURE"), place("Trek", "NATURE")])).toBe(1);
    expect(daysItFills([place("Haor", "NATURE"), place("Trek", "NATURE"), place("Lake", "NATURE")])).toBe(2);
  });

  it("never claims more than a week", () => {
    const many = Array.from({ length: 40 }, (_, i) => place(`P${i}`, "NATURE"));
    expect(daysItFills(many)).toBe(MAX_DAYS);
  });

  it("falls back to the travel minimum when a district has no places yet", () => {
    expect(daysItFills([], 3)).toBe(3);
  });
});

describe("buildItinerary", () => {
  it("puts every place somewhere when the trip is long enough", () => {
    const places = [place("A"), place("B"), place("C"), place("D"), place("E")];
    const plan = buildItinerary(places, 3, near);
    const placed = plan.days.flatMap((d) => d.stops.map((s) => s.name));
    expect(placed.sort()).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("keeps the curated order", () => {
    const places = [place("First"), place("Second"), place("Third"), place("Fourth")];
    const plan = buildItinerary(places, 2, near);
    expect(plan.days.flatMap((d) => d.stops.map((s) => s.name))).toEqual(["First", "Second", "Third", "Fourth"]);
  });

  it("stops at what the district holds and reports the rest as days to spend elsewhere", () => {
    const plan = buildItinerary([place("Only thing")], 5, near);
    expect(plan.days).toHaveLength(1);
    expect(plan.fills).toBe(1);
    expect(plan.extendDays).toBe(4);
  });

  it("asks for nothing extra when the trip matches the district", () => {
    const plan = buildItinerary([place("A"), place("B"), place("C")], 1, near);
    expect(plan.extendDays).toBe(0);
  });

  it("flags a trip too short for the distance instead of inventing one", () => {
    expect(buildItinerary([place("A")], 1, far).shortForDistance).toBe(true);
    expect(buildItinerary([place("A")], 3, far).shortForDistance).toBe(false);
  });

  it("leaves room on the first and last day of a far trip", () => {
    const places = Array.from({ length: 9 }, (_, i) => place(`P${i}`));
    const plan = buildItinerary(places, 4, far);
    expect(plan.days[0].stops.length).toBeLessThan(DAY_SLOTS);
    expect(plan.days[0].travelNote).toBe("10 hours by bus.");
    expect(plan.days[plan.days.length - 1].travelNote).toBeTruthy();
  });

  it("does not double the full stop when the district's travel line has one", () => {
    const plan = buildItinerary([place("A")], 3, { fromDhakaKm: 400, travelTime: "Around 7 hours by road." });
    expect(plan.days[0].travelNote).toBe("Around 7 hours by road.");
  });

  it("says nothing about travel for a district next door", () => {
    const plan = buildItinerary([place("A"), place("B")], 1, near);
    expect(plan.days[0].travelNote).toBeUndefined();
  });

  it("names a one-stop day after the place and a busy day after its stops", () => {
    expect(buildItinerary([place("Haor", "NATURE")], 1, near).days[0].label).toBe("A full day at Haor");
    const busy = buildItinerary([place("A"), place("B"), place("C")], 1, near).days[0].label;
    expect(busy).toBe("A, B and C");
  });

  it("marks arrival and the way home on a longer trip", () => {
    const places = Array.from({ length: 8 }, (_, i) => place(`P${i}`));
    const plan = buildItinerary(places, 3, far);
    expect(plan.days[0].label.startsWith("Arrive")).toBe(true);
    expect(plan.days[plan.days.length - 1].label.endsWith("then home")).toBe(true);
  });

  it("holds together for every length, even a district with one place", () => {
    for (let days = 1; days <= MAX_DAYS; days += 1) {
      const plan = buildItinerary([place("Lonely")], days, far);
      expect(plan.days.length).toBeGreaterThan(0);
      expect(plan.days.length).toBeLessThanOrEqual(days);
      expect(plan.days.every((d) => d.label.length > 0)).toBe(true);
      expect(plan.extendDays + plan.days.length).toBe(Math.max(days, plan.days.length));
    }
  });

  it("never loses or duplicates a place", () => {
    const places = Array.from({ length: 13 }, (_, i) => place(`P${i}`, i % 3 === 0 ? "NATURE" : "SIGHT"));
    const plan = buildItinerary(places, MAX_DAYS, near);
    const placed = plan.days.flatMap((d) => d.stops.map((s) => s.slug));
    expect(new Set(placed).size).toBe(placed.length);
  });

  it("clamps a silly length rather than throwing", () => {
    expect(buildItinerary([place("A")], 0, near).days).toHaveLength(1);
    expect(buildItinerary([place("A")], 99, near).extendDays).toBe(MAX_DAYS - 1);
  });
});

describe("dayShare and shareLabel", () => {
  it("prices a stop by how much of the day it takes", () => {
    expect(dayShare("NATURE")).toBeCloseTo(0.5);
    expect(dayShare("SIGHT")).toBeCloseTo(1 / 3);
    expect(dayShare("FOOD")).toBeLessThan(dayShare("SIGHT"));
  });

  it("describes the time in words rather than a false precision", () => {
    expect(shareLabel("NATURE")).toBe("half a day");
    expect(shareLabel("SIGHT")).toBe("a couple of hours");
    expect(shareLabel("RELIGIOUS")).toBe("an hour or two");
    expect(shareLabel("FOOD")).toBe("a quick stop");
  });
});

describe("pricePlaces", () => {
  const places = [place("Swamp", "NATURE"), place("Fort", "SIGHT"), place("Sweet shop", "FOOD")];

  it("splits a day rate across stops by what each one takes", () => {
    const priced = pricePlaces(places, 12000);
    expect(priced.map((p) => p.amount)).toEqual([6000, 4000, 2000]);
    expect(priced[0].takes).toBe("half a day");
  });

  it("says nothing about money when the day rate is unknown", () => {
    const priced = pricePlaces(places, null);
    expect(priced.every((p) => p.amount === 0)).toBe(true);
    // The time estimate does not depend on rates, so it survives.
    expect(priced[0].takes).toBe("half a day");
  });

  it("keeps every place, in order", () => {
    expect(pricePlaces(places, 9000).map((p) => p.name)).toEqual(["Swamp", "Fort", "Sweet shop"]);
    expect(pricePlaces([], 9000)).toEqual([]);
  });

  it("rounds to something a person would say", () => {
    for (const p of pricePlaces(places, 7777)) expect(p.amount % 50).toBe(0);
  });
});

describe("connectingDistricts", () => {
  const all = [
    { slug: "here", name: "Here", latitude: 24.0, longitude: 91.0 },
    { slug: "close", name: "Close", latitude: 24.1, longitude: 91.0 },
    { slug: "mid", name: "Mid", latitude: 24.8, longitude: 91.0 },
    { slug: "far", name: "Far", latitude: 26.0, longitude: 91.0 },
  ];

  it("suggests the nearest districts and never the one you are in", () => {
    const out = connectingDistricts({ slug: "here", latitude: 24, longitude: 91 }, all, 2);
    expect(out.map((c) => c.slug)).toEqual(["close", "mid"]);
  });

  it("describes the hop in words rather than a false travel time", () => {
    const out = connectingDistricts({ slug: "here", latitude: 24, longitude: 91 }, all, 3);
    expect(out[0].hop).toBe("an hour or so on");
    expect(out[out.length - 1].hop).toBe("a long leg on");
  });

  it("copes with an empty list", () => {
    expect(connectingDistricts({ slug: "here", latitude: 24, longitude: 91 }, [], 4)).toEqual([]);
  });
});

describe("kmFromDhaka", () => {
  it("is about zero in Dhaka and a few hundred km at the far corners", () => {
    expect(kmFromDhaka({ latitude: 23.8103, longitude: 90.4125 })).toBe(0);
    // Teknaf, the southern tip
    expect(kmFromDhaka({ latitude: 20.86, longitude: 92.3 })).toBeGreaterThan(300);
  });
});
