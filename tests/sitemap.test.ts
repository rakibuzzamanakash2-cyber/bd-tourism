import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { STATIC } from "@/app/sitemap";

const APP = join(process.cwd(), "src", "app");

/** Every page.tsx under app/, as [routePath, fileContents]. */
function pages(dir = APP, route = ""): [string, string][] {
  const out: [string, string][] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      // (marketing) and the like group files without adding a URL segment.
      const seg = e.name.startsWith("(") && e.name.endsWith(")") ? route : `${route}/${e.name}`;
      out.push(...pages(full, seg));
    } else if (e.name === "page.tsx") {
      out.push([route, readFileSync(full, "utf8")]);
    }
  }
  return out;
}

/**
 * A page whose metadata is a plain exported object with index: false is
 * noindex no matter what. One that only sets it inside generateMetadata is
 * usually the not-found branch, so it stays indexable in the normal case.
 */
function alwaysNoindex(src: string): boolean {
  const m = /export const metadata[^=]*=\s*(\{[\s\S]*?\n\};|\{[^}]*\};)/.exec(src);
  return m ? /index:\s*false/.test(m[1]) : false;
}

describe("sitemap", () => {
  it("does not advertise pages that ask not to be indexed", () => {
    const listed = new Set(STATIC.map((s) => s.path.split("?")[0]));
    const offenders = pages()
      .filter(([route, src]) => listed.has(route) && alwaysNoindex(src))
      .map(([route]) => route);

    expect(offenders).toEqual([]);
  });

  it("lists no route twice", () => {
    const paths = STATIC.map((s) => s.path);
    expect(paths).toEqual([...new Set(paths)]);
  });

  it("still finds the pages it is checking", () => {
    // Guards the walker itself: if it ever returns nothing, the test above
    // would pass for the wrong reason.
    const all = pages();
    expect(all.length).toBeGreaterThan(20);
    expect(all.some(([r]) => r === "/planner")).toBe(true);
  });
});
