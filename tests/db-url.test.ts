import { describe, expect, it } from "vitest";
import { pinSslMode } from "@/lib/db-url";

const mode = (url: string) => new URL(url).searchParams.get("sslmode");

describe("pinning the ssl mode", () => {
  it.each(["prefer", "require", "verify-ca"])("makes %s explicit, since that is already how it behaves", (m) => {
    expect(mode(pinSslMode(`postgresql://u:p@db.neon.tech/x?sslmode=${m}`))).toBe("verify-full");
  });

  it("leaves a string with no sslmode alone, so a local database still connects", () => {
    const local = "postgresql://root@localhost:5432/bd_tourism?schema=public";
    expect(pinSslMode(local)).toBe(local);
  });

  it("does not touch modes that mean something different", () => {
    expect(mode(pinSslMode("postgresql://u:p@h/x?sslmode=disable"))).toBe("disable");
    expect(mode(pinSslMode("postgresql://u:p@h/x?sslmode=no-verify"))).toBe("no-verify");
  });

  it("leaves verify-full as it is", () => {
    expect(mode(pinSslMode("postgresql://u:p@h/x?sslmode=verify-full"))).toBe("verify-full");
  });

  it("keeps every other parameter", () => {
    const out = new URL(pinSslMode("postgresql://u:p@h/x?sslmode=require&schema=public&pgbouncer=true"));
    expect(out.searchParams.get("schema")).toBe("public");
    expect(out.searchParams.get("pgbouncer")).toBe("true");
    expect(out.username).toBe("u");
    expect(out.pathname).toBe("/x");
  });

  it("hands a string it cannot parse straight back, rather than throwing", () => {
    expect(pinSslMode("not a url")).toBe("not a url");
    expect(pinSslMode("")).toBe("");
  });
});
