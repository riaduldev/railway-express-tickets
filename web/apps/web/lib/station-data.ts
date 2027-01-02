export type DepartureAvailability = "available" | "low" | "sold-out"

export interface DepartureEntry {
  id: string
  time: string
  trainName: string
  destination: string
  seatsLabel: string
  availability: DepartureAvailability
}

export interface BoardingTip {
  id: string
  title: string
  description: string
}

/**
 * Fictional DEMO DATA sample schedule for layout preview only.
 * Not an official Bangladesh Railway timetable or live inventory.
 */
export const SAMPLE_DEPARTURES: DepartureEntry[] = [
  {
    id: "parabat-sylhet",
    time: "06:40",
    trainName: "Parabat Express",
    destination: "Sylhet",
    seatsLabel: "86 seats",
    availability: "available",
  },
  {
    id: "sonar-bangla-cgp",
    time: "07:00",
    trainName: "Sonar Bangla Express",
    destination: "Chattogram",
    seatsLabel: "9 left",
    availability: "low",
  },
  {
    id: "silk-city-rajshahi",
    time: "14:45",
    trainName: "Silk City Express",
    destination: "Rajshahi",
    seatsLabel: "142 seats",
    availability: "available",
  },
  {
    id: "subarna-cgp",
    time: "16:30",
    trainName: "Subarna Express",
    destination: "Chattogram",
    seatsLabel: "Sold out",
    availability: "sold-out",
  },
  {
    id: "sundarban-khulna",
    time: "20:00",
    trainName: "Sundarban Express",
    destination: "Khulna",
    seatsLabel: "64 seats",
    availability: "available",
  },
  {
    id: "padma-rajshahi",
    time: "22:30",
    trainName: "Padma Night Express",
    destination: "Rajshahi",
    seatsLabel: "41 seats",
    availability: "available",
  },
]

export const BOARDING_TIPS: BoardingTip[] = [
  {
    id: "arrive-early",
    title: "Arrive 20 minutes early",
    description: "Leave time for Dhaka traffic and station entrance checks.",
  },
  {
    id: "bring-id",
    title: "Bring ID for every passenger",
    description:
      "Names on the ticket should match an NID, passport, or birth certificate.",
  },
  {
    id: "find-coach",
    title: "Find your coach",
    description:
      "Your ticket shows the coach label (KA, KHA, GA) and seat number.",
  },
  {
    id: "airport-boarding",
    title: "Boarding at the Airport?",
    description:
      "Many trains also stop at Dhaka Airport (Biman Bandar). Your ticket names your station.",
  },
]
