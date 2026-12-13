// Kept one place per line on purpose (listed in .prettierignore).
// The single source of truth for Saarthi. Every place, price, opening time and transport
// option the app shows comes from this file and nowhere else.

export const REGION_IDS = [
  "coorg",
  "chikmagalur",
  "goa",
  "udaipur",
  "pondicherry",
  "alleppey",
  "gokarna",
] as const;

export type RegionId = (typeof REGION_IDS)[number];

export type TransportRow = {
  /** Airport or station you arrive at. */
  hub: string;
  /** How to get into town from there. */
  transfer: string;
  recommendation: string;
};

export type Region = {
  name: string;
  state: string;
  transportIntro: string;
  transport: TransportRow[];
};

export type Place = {
  id: string;
  name: string;
  town: string;
  region: RegionId;
  category: string;
  /** Entry price per adult in rupees; 0 means free. */
  entryPrice: number;
  /** 24-hour opening and closing times; null means open all day. */
  opens: string | null;
  closes: string | null;
  /** Weekday names on which the place is closed. */
  closedDays: string[];
  rating: number;
  image: string;
};

export const REGIONS: Record<RegionId, Region> = {
  coorg: {
    name: "Coorg",
    state: "Karnataka",
    transportIntro: "Coorg has no airport or station of its own, so the last stretch is always by road.",
    transport: [
      { hub: "Mysuru Junction railway station", transfer: "KSRTC bus or cab to Madikeri", recommendation: "The closest railhead and the easiest arrival with an early train" },
      { hub: "Kannur International Airport", transfer: "Cab over the ghat road", recommendation: "The nearest airport, best if you are staying in south Coorg" },
      { hub: "Mangaluru International Airport", transfer: "Cab or KSRTC bus to Madikeri", recommendation: "More flights to choose from, with a longer drive" },
    ],
  },
  chikmagalur: {
    name: "Chikmagalur",
    state: "Karnataka",
    transportIntro: "Chikmagalur sits in the hills, so most people arrive by road from a nearby railhead or airport.",
    transport: [
      { hub: "Kadur Junction railway station", transfer: "Local bus or cab", recommendation: "The closest railhead and the simplest way in" },
      { hub: "Mangaluru International Airport", transfer: "Cab or KSRTC bus", recommendation: "The nearest airport if you would rather fly" },
      { hub: "Bengaluru (KSR station or airport)", transfer: "Overnight KSRTC bus or a drive", recommendation: "The most connections from the rest of India" },
    ],
  },
  goa: {
    name: "Goa",
    state: "Goa",
    transportIntro: "Goa has two airports and two main railway stations, so it is easy to reach from across India.",
    transport: [
      { hub: "Dabolim Airport", transfer: "Prepaid taxi or Kadamba bus", recommendation: "Best overall for Panaji and South Goa" },
      { hub: "Manohar International Airport, Mopa", transfer: "Prepaid taxi or shuttle bus", recommendation: "Convenient if you are staying in North Goa" },
      { hub: "Thivim or Madgaon railway station", transfer: "Local bus, auto-rickshaw or a rented scooter", recommendation: "The most budget-friendly way to arrive" },
    ],
  },
  udaipur: {
    name: "Udaipur",
    state: "Rajasthan",
    transportIntro: "Udaipur has its own airport and a station close to the old city.",
    transport: [
      { hub: "Maharana Pratap Airport, Dabok", transfer: "Prepaid taxi or app cab", recommendation: "The quickest way in if you are short on time" },
      { hub: "Udaipur City railway station", transfer: "Auto-rickshaw", recommendation: "Close to the old city and the best value" },
    ],
  },
  pondicherry: {
    name: "Pondicherry",
    state: "Puducherry",
    transportIntro: "Most travellers come to Pondicherry through Chennai, then follow the coast south.",
    transport: [
      { hub: "Chennai International Airport", transfer: "Bus or cab down the East Coast Road", recommendation: "The most flights and a scenic drive" },
      { hub: "Puducherry railway station", transfer: "Auto-rickshaw or a short walk into White Town", recommendation: "Puts you right in town" },
      { hub: "Villupuram Junction railway station", transfer: "Local bus or cab", recommendation: "Better train connections from the south and west" },
    ],
  },
  alleppey: {
    name: "Alleppey",
    state: "Kerala",
    transportIntro: "Alleppey is on the coastal railway line and a drive south of Kochi's airport.",
    transport: [
      { hub: "Cochin International Airport", transfer: "Cab or KSRTC bus", recommendation: "The nearest airport and the usual way in" },
      { hub: "Alappuzha railway station", transfer: "Auto-rickshaw", recommendation: "In town, close to the beach and the boat jetty" },
    ],
  },
  gokarna: {
    name: "Gokarna",
    state: "Karnataka",
    transportIntro: "Gokarna is a small town on the Konkan railway, with the nearest big airport in Goa.",
    transport: [
      { hub: "Gokarna Road railway station", transfer: "Auto-rickshaw or local bus", recommendation: "The closest station, though fewer trains stop here" },
      { hub: "Kumta railway station", transfer: "Local bus or cab", recommendation: "More trains stop here, a short ride away" },
      { hub: "Dabolim Airport, Goa", transfer: "Cab, or a train from Madgaon", recommendation: "The nearest major airport" },
    ],
  },
};

export const PLACES: Place[] = [
  {"id": "fort-aguada", "name": "Fort Aguada", "town": "Candolim", "region": "goa", "category": "Fort", "entryPrice": 0, "opens": "09:30", "closes": "18:00", "closedDays": [], "rating": 4.4, "image": "https://upload.wikimedia.org/wikipedia/commons/a/ad/Fort_aguada.jpg"},
  {"id": "candolim-beach", "name": "Candolim Beach", "town": "Candolim", "region": "goa", "category": "Beach", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.3, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Sinquerim_Beach_from_the_fort_during_Sunset.jpg/1280px-Sinquerim_Beach_from_the_fort_during_Sunset.jpg"},
  {"id": "chapora-fort", "name": "Chapora Fort", "town": "Vagator", "region": "goa", "category": "Fort", "entryPrice": 0, "opens": "09:30", "closes": "17:30", "closedDays": [], "rating": 4.1, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/Fort_Chapora_26012016.jpg/1280px-Fort_Chapora_26012016.jpg"},
  {"id": "basilica-of-bom-jesus", "name": "Basilica of Bom Jesus", "town": "Old Goa", "region": "goa", "category": "Church", "entryPrice": 0, "opens": "09:00", "closes": "18:30", "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Front_Elevation_of_Basilica_of_Bom_Jesus.jpg/1280px-Front_Elevation_of_Basilica_of_Bom_Jesus.jpg"},
  {"id": "fontainhas", "name": "Fontainhas", "town": "Panaji", "region": "goa", "category": "Heritage quarter", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.5, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Road_along_Vasco-da-gama_residence_in_Fontainhas%2C_Panaji.jpg/1280px-Road_along_Vasco-da-gama_residence_in_Fontainhas%2C_Panaji.jpg"},
  {"id": "palolem-beach", "name": "Palolem Beach", "town": "Canacona", "region": "goa", "category": "Beach", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Palolem_Beach%2C_South_Goa.jpg/1280px-Palolem_Beach%2C_South_Goa.jpg"},
  {"id": "dudhsagar-falls", "name": "Dudhsagar Falls", "town": "Mollem", "region": "goa", "category": "Waterfall", "entryPrice": 100, "opens": "08:00", "closes": "17:00", "closedDays": [], "rating": 4.2, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Doodhsagar_Fall.jpg/1280px-Doodhsagar_Fall.jpg"},
  {"id": "abbey-falls", "name": "Abbey Falls", "town": "Madikeri", "region": "coorg", "category": "Waterfall", "entryPrice": 15, "opens": "09:00", "closes": "17:00", "closedDays": [], "rating": 4.2, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Abbey_Falls_New.jpg/1280px-Abbey_Falls_New.jpg"},
  {"id": "rajas-seat", "name": "Raja's Seat", "town": "Madikeri", "region": "coorg", "category": "Viewpoint", "entryPrice": 20, "opens": "05:30", "closes": "20:00", "closedDays": [], "rating": 4.3, "image": "https://upload.wikimedia.org/wikipedia/commons/c/c6/Raja_seat_madikeri.JPG"},
  {"id": "madikeri-fort", "name": "Madikeri Fort", "town": "Madikeri", "region": "coorg", "category": "Fort", "entryPrice": 0, "opens": "10:00", "closes": "17:30", "closedDays": ["Monday"], "rating": 4.0, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Madikeri_Palace_now_used_as_district_administration_seat.jpg/1280px-Madikeri_Palace_now_used_as_district_administration_seat.jpg"},
  {"id": "namdroling-monastery", "name": "Namdroling Monastery", "town": "Bylakuppe", "region": "coorg", "category": "Monastery", "entryPrice": 0, "opens": "09:00", "closes": "18:00", "closedDays": [], "rating": 4.7, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/72/Namrodoling_Monastery_Bylakuppe2.jpg/1280px-Namrodoling_Monastery_Bylakuppe2.jpg"},
  {"id": "dubare-elephant-camp", "name": "Dubare Elephant Camp", "town": "Kushalnagar", "region": "coorg", "category": "Wildlife", "entryPrice": 100, "opens": "09:00", "closes": "17:30", "closedDays": [], "rating": 4.1, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/97/Kaveri_by_Dubare_Forest.jpg/1280px-Kaveri_by_Dubare_Forest.jpg"},
  {"id": "talakaveri", "name": "Talakaveri", "town": "Bhagamandala", "region": "coorg", "category": "Temple", "entryPrice": 0, "opens": "06:00", "closes": "20:30", "closedDays": [], "rating": 4.5, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Thalakkaveri_Temple%2C_Karnataka.jpg/1280px-Thalakkaveri_Temple%2C_Karnataka.jpg"},
  {"id": "nisargadhama", "name": "Kaveri Nisargadhama", "town": "Kushalnagar", "region": "coorg", "category": "Nature park", "entryPrice": 30, "opens": "09:00", "closes": "17:30", "closedDays": [], "rating": 4.0, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Nisargadhama_Hanging_Bridge.jpg/1280px-Nisargadhama_Hanging_Bridge.jpg"},
  {"id": "mullayanagiri", "name": "Mullayanagiri Peak", "town": "Chikmagalur", "region": "chikmagalur", "category": "Peak", "entryPrice": 0, "opens": "06:00", "closes": "18:00", "closedDays": [], "rating": 4.7, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Mullayanagiri_peak.jpg/1280px-Mullayanagiri_peak.jpg"},
  {"id": "baba-budangiri", "name": "Baba Budangiri", "town": "Chikmagalur", "region": "chikmagalur", "category": "Hill range", "entryPrice": 0, "opens": "06:00", "closes": "18:00", "closedDays": [], "rating": 4.4, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/A_scenery_from_bababudan_hill.jpg/1280px-A_scenery_from_bababudan_hill.jpg"},
  {"id": "hebbe-falls", "name": "Hebbe Falls", "town": "Kemmangundi", "region": "chikmagalur", "category": "Waterfall", "entryPrice": 0, "opens": "09:00", "closes": "17:00", "closedDays": [], "rating": 4.5, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Hebbe_Falls.JPG/1280px-Hebbe_Falls.JPG"},
  {"id": "kemmangundi", "name": "Kemmangundi", "town": "Tarikere", "region": "chikmagalur", "category": "Hill station", "entryPrice": 0, "opens": "06:00", "closes": "18:00", "closedDays": [], "rating": 4.3, "image": "https://upload.wikimedia.org/wikipedia/commons/6/64/Kemmangundi_fog.JPG"},
  {"id": "bhadra-wildlife-sanctuary", "name": "Bhadra Wildlife Sanctuary", "town": "Muthodi", "region": "chikmagalur", "category": "Wildlife", "entryPrice": 400, "opens": "06:30", "closes": "18:00", "closedDays": [], "rating": 4.4, "image": "https://upload.wikimedia.org/wikipedia/commons/c/cd/2006-Tigers-and-Gaurs.jpg"},
  {"id": "sringeri-sharada-temple", "name": "Sringeri Sharadamba Temple", "town": "Sringeri", "region": "chikmagalur", "category": "Temple", "entryPrice": 0, "opens": "06:00", "closes": "21:00", "closedDays": [], "rating": 4.8, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Sharadamba_Temple.jpg/1280px-Sharadamba_Temple.jpg"},
  {"id": "city-palace-udaipur", "name": "City Palace", "town": "Udaipur", "region": "udaipur", "category": "Palace", "entryPrice": 300, "opens": "09:30", "closes": "17:30", "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/Udaipur_City_Palace.jpg/1280px-Udaipur_City_Palace.jpg"},
  {"id": "lake-pichola", "name": "Lake Pichola", "town": "Udaipur", "region": "udaipur", "category": "Lake", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.7, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Udaipur_Lake_India.JPG/1280px-Udaipur_Lake_India.JPG"},
  {"id": "jagdish-temple", "name": "Jagdish Temple", "town": "Udaipur", "region": "udaipur", "category": "Temple", "entryPrice": 0, "opens": "05:00", "closes": "22:00", "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Jagdish_Temple_Udaipur.jpg/1280px-Jagdish_Temple_Udaipur.jpg"},
  {"id": "saheliyon-ki-bari", "name": "Saheliyon-ki-Bari", "town": "Udaipur", "region": "udaipur", "category": "Garden", "entryPrice": 30, "opens": "09:00", "closes": "19:00", "closedDays": [], "rating": 4.3, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Saheliyon-ki-Bari_Fountain.JPG/1280px-Saheliyon-ki-Bari_Fountain.JPG"},
  {"id": "monsoon-palace", "name": "Sajjangarh Monsoon Palace", "town": "Udaipur", "region": "udaipur", "category": "Palace", "entryPrice": 110, "opens": "09:00", "closes": "18:00", "closedDays": [], "rating": 4.4, "image": "https://upload.wikimedia.org/wikipedia/commons/2/20/Monsoon_Palace.jpg"},
  {"id": "bagore-ki-haveli", "name": "Bagore-ki-Haveli", "town": "Udaipur", "region": "udaipur", "category": "Museum", "entryPrice": 100, "opens": "09:30", "closes": "17:30", "closedDays": [], "rating": 4.4, "image": "https://upload.wikimedia.org/wikipedia/commons/9/96/Bagore_ki_Haveli%2C_Rajasthan.jpg"},
  {"id": "fateh-sagar-lake", "name": "Fateh Sagar Lake", "town": "Udaipur", "region": "udaipur", "category": "Lake", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.6, "image": "https://upload.wikimedia.org/wikipedia/commons/5/50/Fatehsagar_nehrugarden.jpg"},
  {"id": "promenade-beach", "name": "Promenade Beach", "town": "White Town", "region": "pondicherry", "category": "Beach", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.5, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Pondicherry-Rock_beach_aerial_view.jpg/1280px-Pondicherry-Rock_beach_aerial_view.jpg"},
  {"id": "matrimandir", "name": "Matrimandir Viewing Point", "town": "Auroville", "region": "pondicherry", "category": "Spiritual centre", "entryPrice": 0, "opens": "09:00", "closes": "16:00", "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/The_Matrimandir_in_Auroville%2C_Tamil_Nadu%2C_India.jpg/1280px-The_Matrimandir_in_Auroville%2C_Tamil_Nadu%2C_India.jpg"},
  {"id": "sri-aurobindo-ashram", "name": "Sri Aurobindo Ashram", "town": "White Town", "region": "pondicherry", "category": "Ashram", "entryPrice": 0, "opens": "08:00", "closes": "18:00", "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Aurobindo_Ashram_Press_at_Goubert_Ave%2C_White_Town%2C_Puducherry_02.jpg/1280px-Aurobindo_Ashram_Press_at_Goubert_Ave%2C_White_Town%2C_Puducherry_02.jpg"},
  {"id": "paradise-beach-pondy", "name": "Paradise Beach", "town": "Chunnambar", "region": "pondicherry", "category": "Beach", "entryPrice": 0, "opens": "09:00", "closes": "17:00", "closedDays": [], "rating": 4.3, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Beaches_of_Puducherry_Paradise_Beach_IMG_20180609_174733720.jpg/1280px-Beaches_of_Puducherry_Paradise_Beach_IMG_20180609_174733720.jpg"},
  {"id": "sacred-heart-basilica", "name": "Basilica of the Sacred Heart of Jesus", "town": "Pondicherry", "region": "pondicherry", "category": "Church", "entryPrice": 0, "opens": "05:30", "closes": "20:00", "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/Puducherry_Sacred_Heart_Cathedral_2.JPG/1280px-Puducherry_Sacred_Heart_Cathedral_2.JPG"},
  {"id": "alappuzha-beach", "name": "Alappuzha Beach", "town": "Alappuzha", "region": "alleppey", "category": "Beach", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.3, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Alleppey_beach.jpg/1280px-Alleppey_beach.jpg"},
  {"id": "vembanad-lake", "name": "Vembanad Lake", "town": "Alappuzha", "region": "alleppey", "category": "Backwaters", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Kumarkom.jpg/1280px-Kumarkom.jpg"},
  {"id": "marari-beach", "name": "Marari Beach", "town": "Mararikulam", "region": "alleppey", "category": "Beach", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.5, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/Marari_Beach_Sunset_01.JPG/1280px-Marari_Beach_Sunset_01.JPG"},
  {"id": "kuttanad", "name": "Kuttanad Backwaters", "town": "Kuttanad", "region": "alleppey", "category": "Backwaters", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Kerala_Kuttanad1.jpg/1280px-Kerala_Kuttanad1.jpg"},
  {"id": "krishnapuram-palace", "name": "Krishnapuram Palace", "town": "Kayamkulam", "region": "alleppey", "category": "Palace", "entryPrice": 20, "opens": "09:30", "closes": "16:30", "closedDays": ["Monday"], "rating": 4.2, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Krishnapuram_Palace_in_2021.jpeg/1280px-Krishnapuram_Palace_in_2021.jpeg"},
  {"id": "ambalappuzha-temple", "name": "Ambalappuzha Sri Krishna Temple", "town": "Ambalappuzha", "region": "alleppey", "category": "Temple", "entryPrice": 0, "opens": "03:00", "closes": "20:00", "closedDays": [], "rating": 4.7, "image": "https://upload.wikimedia.org/wikipedia/commons/f/fa/Ambalappuzha_Temple.JPG"},
  {"id": "om-beach", "name": "Om Beach", "town": "Gokarna", "region": "gokarna", "category": "Beach", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.5, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/PXL_20260103_101009613_People_and_Beach_Om_Beach_Gokarna%2C_Karnataka_27.jpg/1280px-PXL_20260103_101009613_People_and_Beach_Om_Beach_Gokarna%2C_Karnataka_27.jpg"},
  {"id": "kudle-beach", "name": "Kudle Beach", "town": "Gokarna", "region": "gokarna", "category": "Beach", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.5, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Strawberry_Farms%2C_Kudle_Beach%2C_Gokarna_03.jpg/1280px-Strawberry_Farms%2C_Kudle_Beach%2C_Gokarna_03.jpg"},
  {"id": "mahabaleshwar-temple", "name": "Mahabaleshwar Temple", "town": "Gokarna", "region": "gokarna", "category": "Temple", "entryPrice": 0, "opens": "06:00", "closes": "20:30", "closedDays": [], "rating": 4.7, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Main_entry_to_the_Mahabaleshwar_Temple_at_Gokaran.jpg/1280px-Main_entry_to_the_Mahabaleshwar_Temple_at_Gokaran.jpg"},
  {"id": "yana-rocks", "name": "Yana Rocks", "town": "Yana", "region": "gokarna", "category": "Rock formation", "entryPrice": 0, "opens": "06:00", "closes": "18:00", "closedDays": [], "rating": 4.6, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Yana_Rocks_Karnataka_India.jpg/1280px-Yana_Rocks_Karnataka_India.jpg"},
  {"id": "mirjan-fort", "name": "Mirjan Fort", "town": "Mirjan", "region": "gokarna", "category": "Fort", "entryPrice": 0, "opens": "08:00", "closes": "18:00", "closedDays": [], "rating": 4.5, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/Mirjan_Fort_02.JPG/1280px-Mirjan_Fort_02.JPG"},
  {"id": "paradise-beach-gokarna", "name": "Paradise Beach", "town": "Gokarna", "region": "gokarna", "category": "Beach", "entryPrice": 0, "opens": null, "closes": null, "closedDays": [], "rating": 4.4, "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/PXL_20260103_054657562.MP_Paradise_beach_gokarna_Paradise_Beach_Trail%2C_Gokarna%2C_Karnataka_581326_05.jpg/1280px-PXL_20260103_054657562.MP_Paradise_beach_gokarna_Paradise_Beach_Trail%2C_Gokarna%2C_Karnataka_581326_05.jpg"},
];

const PLACES_BY_ID = new Map(PLACES.map((place) => [place.id, place]));

export function getPlace(id: string): Place | undefined {
  return PLACES_BY_ID.get(id);
}

export function placesIn(region: RegionId): Place[] {
  return PLACES.filter((place) => place.region === region);
}

export function isRegionId(value: string): value is RegionId {
  return REGION_IDS.some((id) => id === value);
}

export function hoursLabel(place: Place): string {
  return place.opens && place.closes ? `${place.opens}–${place.closes}` : "Open all day";
}

export function priceLabel(place: Place): string {
  return place.entryPrice === 0 ? "Free entry" : `₹${place.entryPrice} entry`;
}

export function closedLabel(place: Place): string | null {
  return place.closedDays.length > 0 ? `Closed on ${place.closedDays.join(", ")}` : null;
}
