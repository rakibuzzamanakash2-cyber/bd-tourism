/**
 * Promotes an existing account to a listed, active guide.
 *
 * For the founder listing himself as DeltaWay's first guide. It needs an
 * account that already exists — sign up on the site first, then run this
 * with that email.
 *
 *   npm run db:make:guide -- you@example.com
 *
 * Re-runnable: an existing profile is updated rather than duplicated, and
 * anything you have since edited in admin is left alone except the fields
 * named here.
 */
// Loaded first: tsx does not read .env on its own, unlike next and prisma.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { pinSslMode } from "../src/lib/db-url";

const email = process.argv[2]?.trim().toLowerCase();
// Optional day rate in taka: npm run db:make:guide -- you@example.com 1500
const rateArg = process.argv[3]?.replace(/[^0-9]/g, "");
const dayRate = rateArg ? Number(rateArg) : null;

if (!email) {
  console.error("Usage: npm run db:make:guide -- you@example.com [dayRateBDT]");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: pinSslMode(connectionString) }) });

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

async function main() {
  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, name: true, role: true, emailVerified: true },
  });
  if (!user) {
    console.error(`No account for ${email}. Sign up on the site first, then run this again.`);
    process.exit(1);
  }

  const displayName = user.name?.trim() || email.split("@")[0];
  let slug = slugify(displayName);
  // slug is unique across guides, so step around a clash rather than crash
  for (let n = 2; await db.guideProfile.findFirst({ where: { slug, NOT: { userId: user.id } } }); n++) {
    slug = `${slugify(displayName)}-${n}`;
  }

  const existing = await db.guideProfile.findUnique({ where: { userId: user.id } });

  const profile = await db.guideProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      slug,
      displayName,
      bio: "Founder of DeltaWay. Guiding across Bangladesh.",
      languages: ["Bengali", "English"],
      yearsExperience: 0,
      dayRateBDT: 0,
      phone: "",
      isActive: true,
      isListed: true,
    },
    // Don't overwrite a bio that has since been edited in admin; the rate is
    // only touched when one was passed on the command line.
    update: { isActive: true, isListed: true, ...(dayRate !== null && { dayRateBDT: dayRate }) },
  });

  if (dayRate !== null && profile.dayRateBDT !== dayRate) {
    await db.guideProfile.update({ where: { id: profile.id }, data: { dayRateBDT: dayRate } });
    profile.dayRateBDT = dayRate;
  }

  // A guide with no regions is matched to no trips, which makes the listing
  // useless. With none set, offer everywhere and let them narrow it in admin.
  const linked = await db.guideProfile.findUnique({
    where: { id: profile.id },
    select: { regions: { select: { id: true } } },
  });
  let regionsAdded = 0;
  if (linked && linked.regions.length === 0) {
    const all = await db.region.findMany({ select: { id: true } });
    await db.guideProfile.update({
      where: { id: profile.id },
      data: { regions: { connect: all.map((r) => ({ id: r.id })) } },
    });
    regionsAdded = all.length;
  }

  if (user.role !== "GUIDE" && user.role !== "ADMIN") {
    await db.user.update({ where: { id: user.id }, data: { role: "GUIDE" } });
  }
  if (!user.emailVerified) {
    await db.user.update({ where: { id: user.id }, data: { emailVerified: new Date() } });
  }

  console.log(`${existing ? "Updated" : "Created"} guide profile for ${displayName}`);
  console.log(`  /guides/${profile.slug}`);
  console.log(`  day rate: ${profile.dayRateBDT ? `BDT ${profile.dayRateBDT}` : "not set"}`);
  if (regionsAdded) console.log(`  regions: all ${regionsAdded} connected — narrow them in Admin > Guides`);
  console.log(`  role: ${user.role === "ADMIN" ? "ADMIN (left as is)" : "GUIDE"}`);
  if (!existing) {
    console.log("\nStill worth setting in Admin > Guides: your bio, phone, and a photo.");
  }
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
