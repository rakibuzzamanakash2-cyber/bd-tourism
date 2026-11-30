import { afterEach, describe, expect, it } from "vitest";
import { defaultAppUrl } from "@/lib/env";

const KEY = "VERCEL_PROJECT_PRODUCTION_URL";
const original = process.env[KEY];
afterEach(() => {
  if (original === undefined) delete process.env[KEY];
  else process.env[KEY] = original;
});

describe("the address the site assumes when nobody has set one", () => {
  it("uses the Vercel production domain, over https", () => {
    process.env[KEY] = "bd-tourism-two.vercel.app";
    expect(defaultAppUrl()).toBe("https://bd-tourism-two.vercel.app");
  });

  it("does not double up a protocol or leave a trailing slash", () => {
    process.env[KEY] = "https://bd-tourism-two.vercel.app/";
    expect(defaultAppUrl()).toBe("https://bd-tourism-two.vercel.app");
  });

  it("falls back to localhost off Vercel, where there is no domain to know", () => {
    delete process.env[KEY];
    expect(defaultAppUrl()).toBe("http://localhost:3000");
  });

  it("treats an empty value as absent rather than building https://", () => {
    process.env[KEY] = "   ";
    expect(defaultAppUrl()).toBe("http://localhost:3000");
  });
});
