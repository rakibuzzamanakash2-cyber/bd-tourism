/**
 * Practical "Plan your visit" notes for the districts that have places on
 * the site. Every one of the 64 districts shipped with these four fields
 * empty, so the panel never rendered anywhere.
 *
 * Written to be durable rather than precise: journey times as ranges, no
 * fares, no hotel names. Re-runnable — it only fills these four fields and
 * leaves everything else on the district alone.
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

type Practical = {
  slug: string;
  travelTime: string;
  bestMonths: string;
  whereToStay: string;
  moneyNotes: string;
};

const DISTRICTS: Practical[] = [
  {
    slug: "sylhet",
    travelTime: "About 7 hours by train from Dhaka, similar by bus, or 45 minutes by air.",
    bestMonths:
      "October to March for the tea gardens and clear hills. Come June to September instead if you want Ratargul as a swamp forest — it is only flooded in the monsoon.",
    whereToStay: "Sylhet city. Everything in the district works as a day trip from there.",
    moneyNotes: "Cards and ATMs are easy in the city. Carry cash for the tea estates, Jaflong and anywhere beyond.",
  },
  {
    slug: "coxs-bazar",
    travelTime: "Around 8 hours by train from Dhaka, 9 to 10 by bus, or an hour by air.",
    bestMonths: "November to March. Through the monsoon the sea is rough and most of the sky is grey.",
    whereToStay: "Kolatoli and Sugandha for the newer beachfront hotels, Laboni for the older ones.",
    moneyNotes: "Larger hotels take cards; almost nothing else does. ATMs cluster around Kolatoli.",
  },
  {
    slug: "bandarban",
    travelTime: "8 to 10 hours by bus from Dhaka, or 2 to 3 hours on from Chattogram.",
    bestMonths: "October to March, while the hill roads are dry. Landslides close them in heavy rain.",
    whereToStay: "Bandarban town for the first night — most treks and jeep trips start there.",
    moneyNotes: "Take cash. ATMs stop at the town, and the hill areas are cash only.",
  },
  {
    slug: "rangamati",
    travelTime: "7 to 8 hours by direct bus from Dhaka, or 2.5 to 3 hours from Chattogram. No railway.",
    bestMonths: "October to March. The lake is at its fullest just after the monsoon.",
    whereToStay: "Rangamati town, on the lake side.",
    moneyNotes: "ATMs in town, cash beyond it. Boat hire is negotiated and paid in cash.",
  },
  {
    slug: "khulna",
    travelTime: "Under 4 hours by train and 3 to 4 by bus, since the Padma Bridge. It used to be seven.",
    bestMonths: "November to February for the Sundarbans, when it is cool and the boats run most days.",
    whereToStay: "Khulna city, or Mongla if you are boarding a boat early.",
    moneyNotes: "The last dependable ATMs before the forest are here. Take the whole trip's cash with you.",
  },
  {
    slug: "bagerhat",
    travelTime: "About four and a half hours by bus from Dhaka via the Padma Bridge.",
    bestMonths: "November to February. The mosque city is open air and unshaded.",
    whereToStay: "Bagerhat town, or Khulna an hour away if you want more choice.",
    moneyNotes: "A small town — carry cash.",
  },
  {
    slug: "patuakhali",
    travelTime: "6 to 7 hours by bus from Dhaka to Kuakata, via the Padma and Payra bridges.",
    bestMonths: "November to March.",
    whereToStay: "Kuakata itself, along the beach road.",
    moneyNotes: "A few ATMs in Kuakata and not many elsewhere. Bring cash.",
  },
  {
    slug: "moulvibazar",
    travelTime: "About 6 hours by train from Dhaka — Srimangal is a stop on the Sylhet line.",
    bestMonths: "October to March. The gardens are greenest in the weeks right after the rains.",
    whereToStay: "Srimangal town, which is where the tea country starts.",
    moneyNotes: "ATMs in Srimangal. Cash for the gardens, reserve entry and guides.",
  },
  {
    slug: "sunamganj",
    travelTime: "Roughly 7 hours by bus from Dhaka, or to Sylhet and an hour and a half on from there.",
    bestMonths:
      "June to September, which is the opposite of the usual advice for Bangladesh. Tanguar Haor is only a wetland when the water is high; by winter it is drying fields. December to February is for the migratory birds instead.",
    whereToStay: "Sunamganj or Tahirpur, or sleep on the boat, which is what most people do.",
    moneyNotes: "Cash. Boats are hired, crewed and paid for in cash, and there is nothing to draw on out on the haor.",
  },
  {
    slug: "bogura",
    travelTime: "5 to 6 hours by bus from Dhaka.",
    bestMonths: "November to February. Mahasthangarh is an open site with little shade.",
    whereToStay: "Bogura town.",
    moneyNotes: "ATMs and cards in town; cash at the sites.",
  },
  {
    slug: "dhaka",
    travelTime: "Where most people land. Shahjalal airport is about 17 km from the middle of the city.",
    bestMonths:
      "November to February is the comfortable season, though it is also when the air is at its worst. The monsoon washes the air clean and floods the streets.",
    whereToStay: "Gulshan and Banani for comfort and quiet, Old Dhaka to be in the middle of it.",
    moneyNotes: "Cards work in hotels, malls and chain restaurants. Keep small notes for rickshaws, CNGs and tea.",
  },
  {
    slug: "chattogram",
    travelTime: "Eight intercity trains a day from Dhaka; the fastest is just under 5 hours. By bus, 6 hours and up.",
    bestMonths: "November to March. It is humid and wet the rest of the year.",
    whereToStay: "Agrabad or the GEC area for hotels and food; the hill tracts start a couple of hours east.",
    moneyNotes: "A full city — cards, ATMs and money changers are all easy here. Stock up before heading into the hills.",
  },
  {
    slug: "rajshahi",
    travelTime: "About 5 hours 45 minutes on the Banalata Express, the only non-stop from Dhaka. Roughly 6 to 7 by bus.",
    bestMonths:
      "November to February for the ruins and the riverfront. Late May to July if you have come for mangoes, which is a reason people do come.",
    whereToStay: "Rajshahi city, which is unusually calm and walkable by Bangladeshi standards.",
    moneyNotes: "ATMs and cards in the city. Cash for Puthia and the sites outside it.",
  },
  {
    slug: "chapai-nawabganj",
    travelTime: "The far end of the Banalata Express line, a little beyond Rajshahi — about 6 hours from Dhaka.",
    bestMonths:
      "November to February. Mango season runs late May into July, and this is the district the mangoes come from.",
    whereToStay: "Rajshahi, an hour away, has far more choice than Chapai itself.",
    moneyNotes: "Carry cash. ATMs thin out quickly outside the town.",
  },
  {
    slug: "kishoreganj",
    travelTime: "About 4 hours by train from Dhaka — three intercity services a day, roughly 135 km.",
    bestMonths:
      "July to September, if the haor is why you are coming: Nikli is only water in the monsoon, and the Mithamoin road runs across it. Winter is for the birds instead, not the water.",
    whereToStay: "Kishoreganj town, or Nikli itself if you want to be on the water at dawn.",
    moneyNotes: "Cash once you leave the town. Boats are hired and paid for in cash.",
  },
  {
    slug: "cumilla",
    travelTime: "Two to three hours by road on the Dhaka-Chattogram highway, traffic allowing, and a stop on the Chattogram train line.",
    bestMonths: "November to February. Shalban Vihara is an open site with almost no shade.",
    whereToStay: "Cumilla town, though plenty of people come and go in a day from Dhaka.",
    moneyNotes: "ATMs and cards in town; cash at the sites and for rickshaws between them.",
  },
  {
    slug: "mymensingh",
    travelTime: "Around 3 to 4 hours from Dhaka by train or bus.",
    bestMonths: "November to February. The Brahmaputra bank is the point, and it is pleasant only when it is cool.",
    whereToStay: "Mymensingh town, on or near the river.",
    moneyNotes: "ATMs and cards in town. Cash for the Garo hills and anywhere north of the city.",
  },
  {
    slug: "narayanganj",
    travelTime: "About an hour from Dhaka, traffic permitting, which it often does not.",
    bestMonths: "November to February.",
    whereToStay: "Stay in Dhaka. Sonargaon and Panam City are a day trip.",
    moneyNotes: "Carry cash for entry fees and lunch.",
  },
];

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  let filled = 0;
  let missing = 0;

  for (const d of DISTRICTS) {
    const found = await db.district.findUnique({ where: { slug: d.slug }, select: { id: true } });
    if (!found) {
      console.warn(`  no district with slug "${d.slug}" — skipped`);
      missing += 1;
      continue;
    }
    await db.district.update({
      where: { slug: d.slug },
      data: {
        travelTime: d.travelTime,
        bestMonths: d.bestMonths,
        whereToStay: d.whereToStay,
        moneyNotes: d.moneyNotes,
      },
    });
    filled += 1;
  }

  const total = await db.district.count();
  const documented = await db.district.count({ where: { NOT: { travelTime: null } } });
  console.log(`Filled ${filled} district${filled === 1 ? "" : "s"}${missing ? `, ${missing} skipped` : ""}.`);
  console.log(`${documented} of ${total} districts now have practical notes.`);
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
