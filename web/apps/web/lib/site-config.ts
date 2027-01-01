export interface NavLink {
  label: string;
  href: string;
  active?: boolean;
}

export interface HeaderAction {
  label: string;
  href: string;
  variant?: "outline" | "primary";
}

export interface SearchDefaults {
  origin: string;
  originDetail: string;
  destination: string;
  destinationDetail: string;
  date: string;
  dateDetail: string;
  passengers: number;
  passengersDetail: string;
}

export interface HeroContent {
  eyebrow: string;
  title: string;
  titleAccent: string;
  description: string;
  statusBadge: string;
  meta: string[];
}

export const SITE_CONFIG = {
  brand: { name: "RailLine", href: "/" },
  demoNotice: "DEMO DATA · Fictional simulation — not an official railway service.",
  navLinks: [
    { label: "Search Trains", href: "/trains" },
    { label: "Popular Routes", href: "/routes" },
    { label: "How it Works", href: "/how-it-works" },
    { label: "Help", href: "/help" },
  ] satisfies NavLink[],
  actions: [
    { label: "Log in", href: "/login", variant: "outline" },
    { label: "Register", href: "/register", variant: "primary" },
  ] satisfies HeaderAction[],
  hero: {
    eyebrow: "CITY-CENTER TERMINALS · DIRECT EXPRESS",
    title: "Express rail,",
    titleAccent: "precisely timed.",
    description:
      "Reserve city-center to city-center departures with live seat selection, transparent fares, and instant digital boarding passes.",
    statusBadge: "CORRIDOR 01 · ON TIME",
    meta: [
      "DHK → CGP",
      "05h 20m",
      "Free 24-hour cancellation",
      "Instant e-ticket",
    ],
  } satisfies HeroContent,
  searchDefaults: {
    origin: "Dhaka Kamalapur (DHK)",
    originDetail: "Kamalapur · Platform 1–6",
    destination: "Chattogram (CGP)",
    destinationDetail: "Chattogram · Direct",
    date: "2027-01-15",
    dateDetail: "One-way express",
    passengers: 1,
    passengersDetail: "Shovon Chair · AC Chair",
  } satisfies SearchDefaults,
} as const;
