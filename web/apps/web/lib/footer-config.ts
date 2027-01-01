import type { LucideIcon } from "lucide-react";
import { Clock, Mail, Phone } from "lucide-react";
import type { SocialIconName } from "@/components/social-icons";

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterLinkColumn {
  id: string;
  heading: string;
  links: FooterLink[];
}

export interface FooterContact {
  id: string;
  icon: LucideIcon;
  value: string;
  href?: string;
  detail: string;
}

export interface FooterSocialLink {
  label: string;
  href: string;
  icon: SocialIconName;
}

export interface FooterConfig {
  brand: { name: string; tagline: string };
  description: string;
  socials: FooterSocialLink[];
  columns: FooterLinkColumn[];
  contacts: FooterContact[];
  legal: FooterLink[];
  copyright: string;
}

export const FOOTER_CONFIG: FooterConfig = {
  brand: {
    name: "RailLine",
    tagline: "Express rail, precisely timed.",
  },
  description:
    "Fast, reliable intercity and regional railway ticket booking with live schedule updates, interactive seat selection, and instant digital boarding passes.",
  socials: [
    { label: "RailLine on X", href: "https://x.com", icon: "x" },
    { label: "RailLine on Instagram", href: "https://www.instagram.com", icon: "instagram" },
    { label: "RailLine on LinkedIn", href: "https://www.linkedin.com", icon: "linkedin" },
    { label: "RailLine on YouTube", href: "https://www.youtube.com", icon: "youtube" },
  ],
  columns: [
    {
      id: "book-travel",
      heading: "Book & Travel",
      links: [
        { label: "Search Trains", href: "/trains" },
        { label: "Live Train Status", href: "/trains/status" },
        { label: "Popular Routes", href: "/routes" },
        { label: "Seat Classes & Fares", href: "/fares" },
      ],
    },
    {
      id: "passenger-services",
      heading: "Passenger Services",
      links: [
        { label: "Manage Booking", href: "/bookings" },
        { label: "Cancellations & Refunds", href: "/cancellations" },
        { label: "Service Alerts", href: "/alerts" },
        { label: "Accessibility Assistance", href: "/accessibility" },
      ],
    },
  ],
  contacts: [
    {
      id: "helpline",
      icon: Phone,
      value: "+880 9612-345678",
      href: "tel:+8809612345678",
      detail: "24/7 Passenger Helpline",
    },
    {
      id: "email",
      icon: Mail,
      value: "support@railline.example",
      href: "mailto:support@railline.example",
      detail: "Ticket & Refund Inquiries",
    },
    {
      id: "desk-hours",
      icon: Clock,
      value: "Station Desk Hours",
      detail: "Daily, 05:00 – 23:30 BST",
    },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms & Conditions", href: "/terms" },
  ],
  copyright: "© 2027 RailLine Technologies. All rights reserved.",
};
