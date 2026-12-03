import { describe, expect, it } from "vitest";
import { MAX_QUERY, MIN_QUERY, normalizeQuery, rankHits, type SearchHit } from "@/lib/search";

const hit = (kind: SearchHit["kind"], title: string): SearchHit => ({ kind, title, subtitle: "", href: "/" });

describe("tidying what someone typed", () => {
  it("keeps a normal query", () => {
    expect(normalizeQuery("sylhet")).toBe("sylhet");
  });

  it("collapses whitespace and trims", () => {
    expect(normalizeQuery("  tanguar   haor \n")).toBe("tanguar haor");
  });

  it("refuses anything too short to be worth a query", () => {
    expect(normalizeQuery("")).toBe("");
    expect(normalizeQuery("   ")).toBe("");
    expect(normalizeQuery("a")).toBe("");
    expect(normalizeQuery("ab")).toBe("ab");
    expect(MIN_QUERY).toBe(2);
  });

  it("handles a missing value rather than throwing", () => {
    expect(normalizeQuery(undefined)).toBe("");
    expect(normalizeQuery(null)).toBe("");
  });

  it("caps a very long query", () => {
    expect(normalizeQuery("x".repeat(500))).toHaveLength(MAX_QUERY);
  });

  it("keeps Bangla text, which district names are also stored in", () => {
    expect(normalizeQuery(" সিলেট ")).toBe("সিলেট");
  });
});

describe("ordering the results", () => {
  it("puts an exact title first, then a prefix, then a contains", () => {
    const ranked = rankHits(
      [hit("place", "North Sylhet"), hit("place", "Sylhet City"), hit("place", "Sylhet")],
      "sylhet",
    );
    expect(ranked.map((h) => h.title)).toEqual(["Sylhet", "Sylhet City", "North Sylhet"]);
  });

  it("breaks a tie by kind, districts first", () => {
    const ranked = rankHits([hit("article", "Sylhet"), hit("district", "Sylhet"), hit("tour", "Sylhet")], "sylhet");
    expect(ranked.map((h) => h.kind)).toEqual(["district", "tour", "article"]);
  });

  it("is case-insensitive about the match", () => {
    const ranked = rankHits([hit("place", "Later Sylhet"), hit("place", "SYLHET")], "sylhet");
    expect(ranked[0].title).toBe("SYLHET");
  });

  it("does not mutate what it was given", () => {
    const input = [hit("article", "B"), hit("district", "A")];
    const copy = [...input];
    rankHits(input, "a");
    expect(input).toEqual(copy);
  });
});
