// Loaded first: tsx does not read .env on its own, unlike next and prisma.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { pinSslMode } from "../src/lib/db-url";

/**
 * Market rates for the cost lines, researched rather than invented.
 *
 * These are still written as UNVERIFIED on purpose. Nothing appears on the
 * site until someone ticks "Real price" in Admin > Costs, which is the whole
 * point of that flag — these are a sane starting point for a human to
 * correct, not supplier quotes.
 *
 * Figures are 2026 market research at roughly 124 BDT to the dollar, rounded
 * to something a person would actually say out loud.
 */
const RATES: { kind: string; key: string; amountBdt: number; why: string }[] = [
  // Lodging, per person per night, assuming two sharing
  { kind: "LODGING", key: "budget", amountBdt: 1500, why: "guesthouse / simple hotel, $10-25 a night" },
  { kind: "LODGING", key: "comfortable", amountBdt: 4500, why: "3-star, $35-80 a night; the old 3000 was below market" },
  { kind: "LODGING", key: "fine", amountBdt: 12000, why: "best in town / international standard in Dhaka, $80-150+" },

  // Meals, per person per day
  { kind: "MEALS", key: "simple", amountBdt: 800, why: "local restaurants and street food, three meals" },
  { kind: "MEALS", key: "mixed", amountBdt: 2000, why: "sit-down restaurants at $3-6 a meal; the old 1200 was low" },

  // A guide, per group per day
  { kind: "GUIDE", key: "standard", amountBdt: 1500, why: "matches the founder's own listed day rate" },

  // Getting around
  { kind: "TRANSPORT", key: "public", amountBdt: 800, why: "buses, trains and rickshaws; unchanged, it was about right" },
  { kind: "TRANSPORT", key: "car", amountBdt: 5000, why: "car and driver for a day at $30-50; unchanged" },
  { kind: "TRANSPORT", key: "boat", amountBdt: 6000, why: "a haor or river boat for a day; Sundarbans costs far more" },

  // Paperwork
  { kind: "PERMIT", key: "standard", amountBdt: 1000, why: "handling a restricted-area permit; unchanged" },
];

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: pinSslMode(connectionString) }) });

async function main() {
  let changed = 0;
  let verifiedSkipped = 0;

  for (const r of RATES) {
    const row = await db.costRate.findUnique({
      where: { kind_key: { kind: r.kind as never, key: r.key } },
      select: { id: true, amountBdt: true, verifiedAt: true, label: true },
    });
    if (!row) {
      console.warn(`  no cost line ${r.kind}/${r.key} — skipped`);
      continue;
    }
    // Never touch a price a human has already confirmed.
    if (row.verifiedAt) {
      verifiedSkipped += 1;
      continue;
    }
    if (row.amountBdt === r.amountBdt) continue;
    await db.costRate.update({ where: { id: row.id }, data: { amountBdt: r.amountBdt } });
    console.log(`  ${row.label.padEnd(20)} ${String(row.amountBdt).padStart(6)} -> ${String(r.amountBdt).padStart(6)}   ${r.why}`);
    changed += 1;
  }

  const total = await db.costRate.count({ where: { isActive: true } });
  const verified = await db.costRate.count({ where: { isActive: true, NOT: { verifiedAt: null } } });
  console.log(`\n${changed} rate${changed === 1 ? "" : "s"} updated${verifiedSkipped ? `, ${verifiedSkipped} left alone (already confirmed)` : ""}.`);
  console.log(`${verified} of ${total} confirmed. Travellers see no prices until all of them are.`);
  if (verified < total) console.log(`Tick "Real price" on each line in Admin > Costs once you have checked it.`);
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
