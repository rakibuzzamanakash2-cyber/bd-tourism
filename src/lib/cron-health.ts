import "server-only";
import { db } from "@/lib/db";

/** Where the last completed run of the daily job is recorded. */
export const DAILY_RUN_KEY = "cron.daily.lastRunAt";

/**
 * Vercel runs the daily job once a day, so a gap of more than this means
 * something is wrong rather than merely late. Generous enough to survive a
 * delayed run or a slow deploy.
 */
export const STALE_AFTER_HOURS = 36;

export type CronState = "never" | "stale" | "ok";

export type CronHealth = {
  state: CronState;
  lastRunAt: Date | null;
  /** Whole hours since the last run, for a human-readable message. */
  hoursSince: number | null;
};

/**
 * Whether the daily job is keeping up.
 *
 * "never" is the case worth catching: the route refuses to run at all when
 * CRON_SECRET is missing, and before this nothing anywhere said so. Unpaid
 * bookings stop expiring, reminders stop going out, and passport numbers
 * stop being purged at 90 days — all silently.
 */
export function cronHealth(lastRunAt: Date | null, now: Date = new Date()): CronHealth {
  if (!lastRunAt) return { state: "never", lastRunAt: null, hoursSince: null };
  const ms = now.getTime() - lastRunAt.getTime();
  const hoursSince = Math.floor(ms / 3_600_000);
  // A timestamp in the future is a clock problem, not a healthy run.
  if (ms < 0) return { state: "stale", lastRunAt, hoursSince: 0 };
  return { state: hoursSince >= STALE_AFTER_HOURS ? "stale" : "ok", lastRunAt, hoursSince };
}

/** Records that the daily job finished. Never throws: housekeeping already ran. */
export async function recordDailyRun(at: Date = new Date()): Promise<void> {
  try {
    const value = at.toISOString();
    await db.setting.upsert({
      where: { key: DAILY_RUN_KEY },
      create: { key: DAILY_RUN_KEY, value },
      update: { value },
    });
  } catch {
    // Losing the bookkeeping is not a reason to fail the run.
  }
}

export async function readCronHealth(now: Date = new Date()): Promise<CronHealth> {
  try {
    const row = await db.setting.findUnique({ where: { key: DAILY_RUN_KEY } });
    const at = row ? new Date(row.value) : null;
    return cronHealth(at && !Number.isNaN(at.getTime()) ? at : null, now);
  } catch {
    // A database that cannot be read is its own alarm elsewhere.
    return { state: "never", lastRunAt: null, hoursSince: null };
  }
}
