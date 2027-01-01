export interface PopularRoute {
  id: string;
  fromCity: string;
  fromStation: string;
  toCity: string;
  toStation: string;
  duration: string;
  frequency: string;
  classes: string;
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
  },
];
