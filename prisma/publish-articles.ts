/**
 * Publishes the seeded journal articles.
 *
 * Separate from the seed on purpose: seeding writes drafts, and going live
 * should be a deliberate act rather than a side effect of re-running a seed.
 * Re-runnable, and it will not move publishedAt on something already live.
 */
// Loaded first: tsx does not read .env on its own, unlike next and prisma.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { pinSslMode } from "../src/lib/db-url";

const SLUGS = [
  "chittagong-hill-tracts-permit",
  "when-to-visit-bangladesh",
  "dhaka-airport-to-the-city",
  "bangladesh-solo-women-travellers",
];

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: pinSslMode(connectionString) }) });

async function main() {
  let published = 0;
  let already = 0;
  let missing = 0;

  for (const slug of SLUGS) {
    const a = await db.article.findUnique({
      where: { slug },
      select: { isPublished: true, publishedAt: true, title: true },
    });
    if (!a) {
      console.warn(`  no article "${slug}" — run db:seed:articles first`);
      missing += 1;
      continue;
    }
    if (a.isPublished) {
      already += 1;
      continue;
    }
    await db.article.update({
      where: { slug },
      // Keep an existing date if one is already set, so re-running cannot
      // make an old piece look newly published.
      data: { isPublished: true, publishedAt: a.publishedAt ?? new Date() },
    });
    console.log(`  published: ${a.title}`);
    published += 1;
  }

  const live = await db.article.count({ where: { isPublished: true } });
  console.log(
    `\n${published} published${already ? `, ${already} already live` : ""}${missing ? `, ${missing} missing` : ""}.`,
  );
  console.log(`${live} article${live === 1 ? "" : "s"} live on /journal.`);
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
