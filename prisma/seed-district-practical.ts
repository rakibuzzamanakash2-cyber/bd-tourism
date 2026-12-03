/**
 * Practical "Plan your visit" notes for the districts that have places on
 * the site. Every one of the 64 districts shipped with these four fields
 * empty, so the panel never rendered anywhere.
 *
 * Written to be durable rather than precise: journey times as ranges, no
 * fares, no hotel names. Re-runnable — it only fills these four fields and
 * leaves everything else on the district alone.
 */
// Loaded first: tsx does not read .env on its own, unlike next and prisma.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { pinSslMode } from "../src/lib/db-url";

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
  {
    slug: "barishal",
    travelTime: "About 5 hours by bus from Dhaka via the Padma Bridge. The overnight launch from Sadarghat is slower at 7 to 8 hours, and is the better journey.",
    bestMonths: "November to February. The rivers are high and brown through the monsoon and the roads flood.",
    whereToStay: "Barishal city, on the Kirtankhola.",
    moneyNotes: "ATMs and cards in the city; cash everywhere outside it.",
  },
  {
    slug: "bhola",
    travelTime: "An island district — there is no bridge. Bus to Bhola via the ferry, or the overnight launch from Dhaka.",
    bestMonths: "November to February. Avoid the monsoon: this is one of the most flood-prone districts in the country.",
    whereToStay: "Bhola town, or Charfasson for the south of the island.",
    moneyNotes: "Cash. ATMs are limited to the main towns.",
  },
  {
    slug: "pirojpur",
    travelTime: "Around 5 to 6 hours by bus from Dhaka via the Padma Bridge.",
    bestMonths: "November to February. The floating guava markets of Swarupkathi are at their best from July to September.",
    whereToStay: "Pirojpur town, or Barishal an hour and a half away.",
    moneyNotes: "Carry cash; the boat markets are cash only.",
  },
  {
    slug: "jhalokati",
    travelTime: "About 5 hours by bus from Dhaka, just short of Barishal.",
    bestMonths: "November to February, or July to September for the floating markets.",
    whereToStay: "Barishal, half an hour away, has far more rooms.",
    moneyNotes: "Cash.",
  },
  {
    slug: "barguna",
    travelTime: "Roughly 6 hours by bus from Dhaka via the Padma and Payra bridges.",
    bestMonths: "November to March.",
    whereToStay: "Barguna town, or Kuakata in Patuakhali, about an hour away.",
    moneyNotes: "Cash. ATMs are in the town only.",
  },
  {
    slug: "brahmanbaria",
    travelTime: "About 2 hours by train from Dhaka — it sits on the junction where the Sylhet and Chattogram lines part.",
    bestMonths: "November to February.",
    whereToStay: "Brahmanbaria town, though most people pass through rather than stay.",
    moneyNotes: "ATMs in town; cash elsewhere.",
  },
  {
    slug: "chandpur",
    travelTime: "Around 5 hours by launch from Dhaka, which is the way to come, or 3 to 4 hours by road.",
    bestMonths: "November to February for the weather; September and October if you are here for hilsa, which is the real reason to come.",
    whereToStay: "Chandpur town, near the river.",
    moneyNotes: "Cash for the fish market and the launch.",
  },
  {
    slug: "feni",
    travelTime: "About 4 hours by road or rail from Dhaka, on the way to Chattogram.",
    bestMonths: "November to February.",
    whereToStay: "Feni town. Most travellers stop here on the way somewhere else.",
    moneyNotes: "ATMs in town.",
  },
  {
    slug: "khagrachhari",
    travelTime: "Around 8 to 9 hours by bus from Dhaka, or 3 to 4 hours from Chattogram.",
    bestMonths: "October to March, while the hill roads are dry.",
    whereToStay: "Khagrachhari town. Sajek sits in Rangamati district but the road in comes from here — about 70 km through Dighinala, 3 to 4 hours by chander gari jeep, and no ordinary car will manage it.",
    moneyNotes: "Cash. ATMs stop at the town and the hills are cash only.",
  },
  {
    slug: "lakshmipur",
    travelTime: "About 5 to 6 hours by road from Dhaka, or by launch down the Meghna.",
    bestMonths: "November to February.",
    whereToStay: "Lakshmipur town.",
    moneyNotes: "Cash.",
  },
  {
    slug: "noakhali",
    travelTime: "Around 6 hours by train from Dhaka on the Noakhali line.",
    bestMonths: "November to February. Nijhum Dwip is reached from Hatiya and needs settled weather.",
    whereToStay: "Maijdee for the district town; Hatiya if you are going on to Nijhum Dwip.",
    moneyNotes: "Cash once you leave Maijdee. Nothing on the islands.",
  },
  {
    slug: "faridpur",
    travelTime: "About 2 to 3 hours by road from Dhaka since the Padma Bridge.",
    bestMonths: "November to February.",
    whereToStay: "Faridpur town.",
    moneyNotes: "ATMs in town.",
  },
  {
    slug: "gazipur",
    travelTime: "An hour or two from Dhaka, depending entirely on traffic.",
    bestMonths: "November to February, though the resorts and forest are a year-round weekend habit for Dhaka.",
    whereToStay: "Most people come for a day or stay at one of the resorts in the sal forest.",
    moneyNotes: "Cards at the resorts; cash elsewhere.",
  },
  {
    slug: "gopalganj",
    travelTime: "About 3 to 4 hours by road from Dhaka via the Padma Bridge.",
    bestMonths: "November to February.",
    whereToStay: "Gopalganj town, or a day trip from Dhaka to Tungipara.",
    moneyNotes: "Cash.",
  },
  {
    slug: "madaripur",
    travelTime: "Two to three hours from Dhaka, just the far side of the Padma Bridge.",
    bestMonths: "November to February.",
    whereToStay: "Usually visited from Dhaka in a day.",
    moneyNotes: "Cash.",
  },
  {
    slug: "manikganj",
    travelTime: "About 2 hours west of Dhaka, before the Paturia ferry.",
    bestMonths: "November to February.",
    whereToStay: "A day trip from Dhaka. Baliati Palace is the reason to come.",
    moneyNotes: "Cash.",
  },
  {
    slug: "munshiganj",
    travelTime: "An hour or so from Dhaka. The Padma Bridge begins here, at Mawa.",
    bestMonths: "November to February. Mawa is a standing Dhaka tradition for fried hilsa on a winter afternoon.",
    whereToStay: "A day trip from Dhaka; few people stay.",
    moneyNotes: "Cash for the ghat and the fish.",
  },
  {
    slug: "narsingdi",
    travelTime: "About an hour and a half from Dhaka by road or rail.",
    bestMonths: "November to February.",
    whereToStay: "A day trip from Dhaka. Wari-Bateshwar, a 2,500-year-old settlement, is the draw.",
    moneyNotes: "Cash.",
  },
  {
    slug: "rajbari",
    travelTime: "Around 3 hours from Dhaka by road.",
    bestMonths: "November to February.",
    whereToStay: "Rajbari town.",
    moneyNotes: "Cash.",
  },
  {
    slug: "shariatpur",
    travelTime: "Two to three hours from Dhaka, immediately south of the Padma Bridge.",
    bestMonths: "November to February.",
    whereToStay: "Usually a day trip.",
    moneyNotes: "Cash.",
  },
  {
    slug: "tangail",
    travelTime: "About 2 to 3 hours north-west of Dhaka on the Jamuna highway.",
    bestMonths: "November to February.",
    whereToStay: "Tangail town, or Madhupur for the forest.",
    moneyNotes: "ATMs in town. Cash for the saree weavers at Pathrail, who sell direct.",
  },
  {
    slug: "chuadanga",
    travelTime: "About 6 to 7 hours by road or rail from Dhaka. Regularly the hottest place in the country in summer.",
    bestMonths: "November to February. Avoid April and May here in particular.",
    whereToStay: "Chuadanga town.",
    moneyNotes: "Cash.",
  },
  {
    slug: "jashore",
    travelTime: "Around 5 hours by road from Dhaka since the Padma Bridge, or 45 minutes by air.",
    bestMonths: "December to April, which is the flower season at Gadkhali. The fields and the wholesale market are busiest in the days before 14 and 21 February.",
    whereToStay: "Jashore town, or Benapole if you are crossing to India.",
    moneyNotes: "ATMs and cards in town; money changers near the border.",
  },
  {
    slug: "jhenaidah",
    travelTime: "About 5 to 6 hours from Dhaka via the Padma Bridge.",
    bestMonths: "November to February.",
    whereToStay: "Jhenaidah town, or Jashore an hour away.",
    moneyNotes: "Cash.",
  },
  {
    slug: "magura",
    travelTime: "Around 3 hours from Dhaka via the Padma Bridge.",
    bestMonths: "November to February.",
    whereToStay: "Magura town.",
    moneyNotes: "Cash.",
  },
  {
    slug: "meherpur",
    travelTime: "About 7 hours from Dhaka, in the far west on the Indian border.",
    bestMonths: "November to February. Mujibnagar, where the 1971 government was sworn in, is the reason most people come.",
    whereToStay: "Meherpur town, or Kushtia two hours away.",
    moneyNotes: "Cash.",
  },
  {
    slug: "narail",
    travelTime: "About 4 hours from Dhaka via the Padma Bridge.",
    bestMonths: "November to February. The Chitra river and SM Sultan's gallery are the point.",
    whereToStay: "Narail town, or Jashore an hour away.",
    moneyNotes: "Cash.",
  },
  {
    slug: "satkhira",
    travelTime: "Around 7 hours from Dhaka. This is the western way into the Sundarbans.",
    bestMonths: "November to February for the forest.",
    whereToStay: "Satkhira town, or Munshiganj near the forest edge.",
    moneyNotes: "Draw cash in Satkhira town. There is nothing past it.",
  },
  {
    slug: "jamalpur",
    travelTime: "About 4 to 5 hours by train from Dhaka.",
    bestMonths: "November to February.",
    whereToStay: "Jamalpur town.",
    moneyNotes: "Cash.",
  },
  {
    slug: "netrokona",
    travelTime: "Around 4 to 5 hours from Dhaka by train or bus, then on to Birisiri.",
    bestMonths: "June to September if you want the haor as water, and the Someshwari full. October to February for the Garo hills and the china-clay pools, which are easier to reach when it is dry.",
    whereToStay: "Birisiri, rather than Netrokona town.",
    moneyNotes: "Cash. There is nothing to draw on around Birisiri.",
  },
  {
    slug: "sherpur",
    travelTime: "About 5 hours from Dhaka, at the foot of the Garo hills.",
    bestMonths: "November to February.",
    whereToStay: "Sherpur town, or Jhinaigati for the hills.",
    moneyNotes: "Cash.",
  },
  {
    slug: "joypurhat",
    travelTime: "Around 6 to 7 hours by road or rail from Dhaka.",
    bestMonths: "November to February.",
    whereToStay: "Joypurhat town, or Bogura an hour away.",
    moneyNotes: "Cash.",
  },
  {
    slug: "naogaon",
    travelTime: "About 6 to 7 hours from Dhaka by road.",
    bestMonths: "November to February. Paharpur is a vast open ruin with no shade at all, so go early.",
    whereToStay: "Naogaon town, or Bogura, which has more rooms and is about two hours from Paharpur.",
    moneyNotes: "ATMs in Naogaon town; cash at the site.",
  },
  {
    slug: "natore",
    travelTime: "Around 5 to 6 hours from Dhaka by road or rail.",
    bestMonths: "November to February.",
    whereToStay: "Natore town. Uttara Gano Bhaban and the Rajbari are both here.",
    moneyNotes: "ATMs in town.",
  },
  {
    slug: "pabna",
    travelTime: "About 5 hours from Dhaka by road.",
    bestMonths: "November to February.",
    whereToStay: "Pabna town.",
    moneyNotes: "ATMs in town; cash at Shahzadpur and the Hardinge Bridge.",
  },
  {
    slug: "sirajganj",
    travelTime: "Around 4 hours from Dhaka, at the eastern end of the Jamuna Bridge.",
    bestMonths: "November to February.",
    whereToStay: "Sirajganj town, though many people only stop on the way north.",
    moneyNotes: "Cash.",
  },
  {
    slug: "dinajpur",
    travelTime: "Roughly 8 to 10 hours by train from Dhaka.",
    bestMonths: "November to February. Kantajew Temple's terracotta is best in low winter light.",
    whereToStay: "Dinajpur town. Kantajew and Ramsagar are both short trips from it.",
    moneyNotes: "ATMs in town; cash at the temples.",
  },
  {
    slug: "gaibandha",
    travelTime: "About 7 to 8 hours from Dhaka by road or rail.",
    bestMonths: "November to February. The char islands are cut off when the river is high.",
    whereToStay: "Gaibandha town.",
    moneyNotes: "Cash.",
  },
  {
    slug: "kurigram",
    travelTime: "Around 9 to 10 hours from Dhaka. One of the remotest districts in the country.",
    bestMonths: "November to February. The chars are only reachable in the dry season.",
    whereToStay: "Kurigram town.",
    moneyNotes: "Cash. Draw it before you come.",
  },
  {
    slug: "lalmonirhat",
    travelTime: "About 9 to 10 hours from Dhaka by train.",
    bestMonths: "November to February.",
    whereToStay: "Lalmonirhat town, or Rangpur two hours away.",
    moneyNotes: "Cash.",
  },
  {
    slug: "nilphamari",
    travelTime: "Roughly 9 hours from Dhaka by train, or 50 minutes by air to Saidpur, which is the quickest way into the north.",
    bestMonths: "November to February.",
    whereToStay: "Saidpur or Nilphamari town.",
    moneyNotes: "ATMs in Saidpur; cash elsewhere.",
  },
  {
    slug: "panchagarh",
    travelTime: "About 10 to 11 hours by train from Dhaka, or 10 to 12 by overnight bus. The northernmost district in the country.",
    bestMonths: "Mid-October to November, and go for the mornings. Kanchenjunga is visible from Tetulia on clear days at dawn — hidden by cloud in the monsoon and by fog from December, so winter is the wrong answer here.",
    whereToStay: "Tetulia, right on the Mahananda, rather than Panchagarh town.",
    moneyNotes: "Cash. Tetulia is small and the tea gardens are cash only.",
  },
  {
    slug: "rangpur",
    travelTime: "About 7 to 8 hours by road from Dhaka via the Jamuna Bridge; 8 to 11 by train.",
    bestMonths: "November to February.",
    whereToStay: "Rangpur city. Tajhat Palace is here, and Dinajpur is a day trip.",
    moneyNotes: "ATMs and cards in the city.",
  },
  {
    slug: "thakurgaon",
    travelTime: "Around 9 to 10 hours from Dhaka.",
    bestMonths: "November to February.",
    whereToStay: "Thakurgaon town.",
    moneyNotes: "Cash.",
  },
  {
    slug: "habiganj",
    travelTime: "About 4 hours by train from Dhaka on the Sylhet line.",
    bestMonths: "October to March for the tea gardens. The Baniachong haor country is water from June to September.",
    whereToStay: "Srimangal in Moulvibazar is an hour away and has far more to stay in.",
    moneyNotes: "ATMs in town; cash for the gardens.",
  },
  {
    slug: "kushtia",
    travelTime: "About 6 hours from Dhaka via the Padma Bridge.",
    bestMonths: "November to February. The shrine at Cheuria is worth timing for, though: Bauls gather for Lalon's death anniversary in mid-October, and again around Dol Purnima in spring.",
    whereToStay: "Kushtia town, near the Lalon shrine.",
    moneyNotes: "ATMs in town; cash at Shilaidaha and the shrine.",
  },
];

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: pinSslMode(connectionString) }) });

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
