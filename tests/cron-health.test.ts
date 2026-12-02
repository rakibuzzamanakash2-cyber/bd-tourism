import { describe, expect, it } from "vitest";
import { STALE_AFTER_HOURS, cronHealth } from "@/lib/cron-health";

const NOW = new Date("2026-12-02T12:00:00.000Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000);

describe("whether the daily job is keeping up", () => {
  it("says never when it has not run once", () => {
    expect(cronHealth(null, NOW)).toEqual({ state: "never", lastRunAt: null, hoursSince: null });
  });

  it("is happy with a run from this morning", () => {
    const h = cronHealth(hoursAgo(6), NOW);
    expect(h.state).toBe("ok");
    expect(h.hoursSince).toBe(6);
  });

  it("is still happy a day later, since the job is daily", () => {
    expect(cronHealth(hoursAgo(25), NOW).state).toBe("ok");
  });

  it("calls it stale once the gap passes the threshold", () => {
    expect(cronHealth(hoursAgo(STALE_AFTER_HOURS - 1), NOW).state).toBe("ok");
    expect(cronHealth(hoursAgo(STALE_AFTER_HOURS), NOW).state).toBe("stale");
    expect(cronHealth(hoursAgo(72), NOW).state).toBe("stale");
  });

  it("does not treat a future timestamp as a healthy run", () => {
    // A clock skew or a bad row should not read as "ran recently".
    expect(cronHealth(new Date(NOW.getTime() + 5 * 3_600_000), NOW).state).toBe("stale");
  });
});
