export interface PopularRoute {
  id: string;
  fromCity: string;
  fromStation: string;
  toCity: string;
  toStation: string;
  duration: string;
  frequency: string;
  classes: string;
  image?: string;
  imageAlt?: string;
  bengaliPair?: string;
  tagline?: string;
}

/** Fictional DEMO DATA route catalogue (N5/K4) — not an official Bangladesh Railway schedule. */
export const POPULAR_ROUTES: PopularRoute[] = [
  {
    id: "dhaka-chattogram",
    fromCity: "Dhaka",
    fromStation: "Kamalapur",
    toCity: "Chattogram",
    toStation: "Chattogram",
    duration: "05h 20m",
    frequency: "Multiple daily",
    classes: "Shovon Chair · AC Chair · First Class",
    image: "/images/route-chattogram.jpg",
    imageAlt: "Intercity diesel locomotive approaching along double railway tracks at morning mist",
    bengaliPair: "ঢাকা → চট্টগ্রাম",
    tagline: "Subarna · Sonar Bangla",
  },
  {
    id: "dhaka-rajshahi",
    fromCity: "Dhaka",
    fromStation: "Kamalapur",
    toCity: "Rajshahi",
    toStation: "Rajshahi",
    duration: "04h 45m",
    frequency: "Daily express",
    classes: "Shovon Chair · AC Chair",
    image: "/images/route-rajshahi.jpg",
    imageAlt: "Modern glass-and-steel intercity railway terminal exterior in late afternoon daylight",
    bengaliPair: "ঢাকা → রাজশাহী",
    tagline: "Silk City Express",
  },
  {
    id: "dhaka-sylhet",
    fromCity: "Dhaka",
    fromStation: "Kamalapur",
    toCity: "Sylhet",
    toStation: "Sylhet",
    duration: "06h 15m",
    frequency: "Multiple daily",
    classes: "Shovon Chair · AC Chair · AC Berth",
    image: "/images/route-sylhet.jpg",
    imageAlt: "View from an intercity train window across lush terraced tea gardens and misty hills",
    bengaliPair: "ঢাকা → সিলেট",
    tagline: "Through tea country",
  },
  {
    id: "dhaka-khulna",
    fromCity: "Dhaka",
    fromStation: "Kamalapur",
    toCity: "Khulna",
    toStation: "Khulna",
    duration: "08h 30m",
    frequency: "Overnight service",
    classes: "Shovon · AC Berth · First Class",
    image: "/images/route-khulna.jpg",
    imageAlt: "Intercity passenger train resting beside a quiet station platform at twilight",
    bengaliPair: "ঢাকা → খুলনা",
    tagline: "Overnight express",
  },
];
