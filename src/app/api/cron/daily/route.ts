import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { reportError } from "@/lib/report-error";
import { expireUnpaidBookings } from "@/lib/booking-expiry";
import { remindStaleDrafts } from "@/lib/application-reminders";
import { remindUnansweredTrips } from "@/lib/guide-reminders";
import { remindHostsOfArrivals } from "@/lib/homestays";
import { requestReviews } from "@/lib/reviews";
import { migrateLegacyTravelerData, purgeOldPassports } from "@/lib/travelers";
import { recordDailyRun } from "@/lib/cron-health";

// Daily housekeeping, called by Vercel Cron (see vercel.json). Vercel sends
// "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set in the project.
// Each job runs on its own so one failing doesn't stop the others.
export async function GET(req: NextRequest) {
  if (!env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  }
  if (req.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const jobs = { expiredBookings: expireUnpaidBookings, draftReminders: () => remindStaleDrafts(), guideReminders: () => remindUnansweredTrips(), hostReminders: () => remindHostsOfArrivals(), reviewRequests: () => requestReviews(),
    // Privacy: move any old plain-text passports into encrypted storage, and
    // delete passport numbers 90 days after the trip
    passportsEncrypted: async () => {
      const r = await migrateLegacyTravelerData();
      return r.bookings + r.profiles;
    },
    passportsDeleted: () => purgeOldPassports(),
  };
  const results: Record<string, number | string> = {};
  for (const [name, job] of Object.entries(jobs)) {
    try {
      results[name] = await job();
    } catch (e) {
      await reportError(e, { where: "cron", path: `/api/cron/daily#${name}` });
      results[name] = "failed";
    }
  }
  const failed = Object.values(results).includes("failed");
  // Leave a mark either way, so the admin dashboard can tell "ran, something
  // broke" (the breakage is in Admin > Errors) from "never ran at all".
  await recordDailyRun();
  return NextResponse.json({ ok: !failed, ...results }, { status: failed ? 500 : 200 });
}
