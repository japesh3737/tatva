export type VerticalSlug =
  | "virtual-addresses"
  | "coworking-spaces"
  | "meeting-rooms"
  | "private-offices";

export type EnquiryVertical = VerticalSlug | "interior-design";

export type CitySlug =
  | "mumbai"
  | "delhi-ncr"
  | "bengaluru"
  | "hyderabad"
  | "chennai"
  | "pune"
  | "kolkata"
  | "ahmedabad";

export interface VirtualAddressCapabilities {
  mailingAddressAvailable: boolean;
  mailingAddressConfirmedByProvider: boolean;
  mailingNotes?: string;
  registeredOfficeAvailable: boolean;
  registeredOfficeConfirmedByProvider: boolean;
  registeredOfficeNotes?: string;
  gstRegistrationAvailable: boolean;
  gstConfirmedByProvider: boolean;
  gstNotes?: string;
  mailHandlingRules?: string;
  operatingHours?: string;
  collectionHours?: string;
}

export interface SpaceListing {
  slug: string;
  name: string;
  vertical: VerticalSlug;
  city: CitySlug | string;
  cityName: string;
  microMarket: string;
  addressLine: string;
  summary: string;
  pricingNote: string;
  capacityLabel: string;
  availabilityLabel: string;
  featured: boolean;
  isPlaceholder?: boolean;
  isPricePlaceholder?: boolean;
  highlights: string[];
  amenities: string[];
  specs: Record<string, string>;
  images: string[];
  virtualAddressCapabilities?: VirtualAddressCapabilities;
}

export interface VerticalDefinition {
  slug: VerticalSlug;
  route: `/${VerticalSlug}`;
  tag: string;
  number: string;
  title: string;
  hindiTitle: string;
  shortTitle: string;
  tagline: string;
  description: string;
  idealFor: string[];
  keyFeatures: { title: string; detail: string }[];
  heroImage: string;
}

export interface CityDefinition {
  slug: CitySlug | string;
  name: string;
  state?: string;
  country?: string;
  regionLabel: string;
  tagline: string;
  description: string;
  microMarkets: string[];
  heroImage: string;
  isPlaceholder?: boolean;
  isLaunchCity?: boolean;
}

export const VERTICALS: VerticalDefinition[] = [
  {
    slug: "virtual-addresses",
    route: "/virtual-addresses",
    tag: "VIRTUAL_ADDRESS",
    number: "01",
    title: "Virtual Addresses",
    hindiTitle: "आभासी व्यापार पता",
    shortTitle: "Virtual Addresses",
    tagline: "Commercial Mailing Address Service",
    description:
      "Establish a business presence across commercial districts without leasing physical square footage. Tatva presents a commercial mailing address service only; any registered-office or GST-related use is subject to provider acceptance, document verification, and applicable legal requirements.",
    idealFor: [
      "Teams needing a commercial Mailing Address for business mail & couriers",
      "Entities submitting a separate Registered-Office request (subject to provider acceptance, KYC & legal compliance)",
      "Businesses submitting a separate GST-related request (subject to provider acceptance, verification & legal compliance)",
    ],
    keyFeatures: [
      {
        title: "01. Mailing Address Service",
        detail:
          "Front-desk mail & courier receipt, alerts, and collection/forwarding as offered by the space provider.",
      },
      {
        title: "02. Registered-Office Request (Subject to Verification)",
        detail:
          "Registered-office use is not claimed or guaranteed; requests are evaluated separately subject to provider acceptance, KYC, and legal requirements.",
      },
      {
        title: "03. GST-Related Request (Subject to Verification)",
        detail:
          "GST-related use is not claimed or guaranteed; requests are evaluated separately subject to provider acceptance, document verification, and legal requirements.",
      },
    ],
    heroImage: "/project-photos/turnkey/WhatsApp Image 2026-09-24 at 8.26.16 PM.jpeg",
  },
  {
    slug: "coworking-spaces",
    route: "/coworking-spaces",
    tag: "COWORKING",
    number: "02",
    title: "Coworking Spaces",
    hindiTitle: "सह-कार्यस्थल",
    shortTitle: "Coworking",
    tagline: "Architectural Shared Floors Built for Deep Work",
    description:
      "Curated coworking sanctuaries combining natural light, acoustic calm, ergonomic workstations, and warm hospitality for solo founders, hybrid teams, and growing pods.",
    idealFor: [
      "Independent founders, architects, and consultants",
      "Hybrid teams of 2 to 30 seeking flexible or dedicated desks",
      "Satellite squads wanting immediate plug-and-play infrastructure",
    ],
    keyFeatures: [
      {
        title: "Flex & Dedicated Seating",
        detail:
          "Choose between open flex passes, reserved dedicated desks, or clustered team pods.",
      },
      {
        title: "Enterprise Infrastructure",
        detail:
          "Dual-ISP redundant fiber, full power backup, acoustic call booths, and printing stations.",
      },
      {
        title: "Hospitality & Community",
        detail:
          "Curated lounges, artisanal pantry service, and quiet library wings tailored for focus.",
      },
    ],
    heroImage: "/gallery/Aakaar/Screenshot_20261006_163719_Instagram.jpg",
  },
  {
    slug: "meeting-rooms",
    route: "/meeting-rooms",
    tag: "MEETING_ROOM",
    number: "03",
    title: "Meeting Rooms",
    hindiTitle: "बैठक एवं सम्मेलन कक्ष",
    shortTitle: "Meeting Rooms",
    tagline: "Executive Boardrooms & Strategy Rooms on Demand",
    description:
      "Sound-isolated boardrooms, client pitch spaces, and hybrid conference suites equipped with 4K video conferencing and concierge hospitality—available for hourly, half-day, or full-day enquiries.",
    idealFor: [
      "Board reviews, investor pitches, and legal arbitrations",
      "Hybrid workshops, leadership offsites, and training cohorts",
      "Airport-adjacent executive catch-ups and interviews",
    ],
    keyFeatures: [
      {
        title: "Broadcast-Grade AV",
        detail:
          "Dual 4K displays, beamforming microphones, wireless casting, and dedicated private Wi-Fi.",
      },
      {
        title: "Acoustic Privacy",
        detail:
          "Double-glazed partitions and sound-treated wall panels for confidential discussions.",
      },
      {
        title: "Concierge Hospitality",
        detail:
          "Guest check-in, specialty coffee service, and curated working meals arranged via enquiry.",
      },
    ],
    heroImage: "/project-photos/turnkey/WhatsApp Image 2026-09-24 at 8.27.48 PM.jpeg",
  },
  {
    slug: "private-offices",
    route: "/private-offices",
    tag: "PRIVATE_OFFICE",
    number: "04",
    title: "Private Offices",
    hindiTitle: "निजी कार्य कक्ष",
    shortTitle: "Private Offices",
    tagline: "Managed Suites & Customisable Enterprise Floors",
    description:
      "Lockable private office suites and dedicated full/half floors with executive cabins, internal meeting rooms, and turnkey operations—plus optional spatial customisation by Tatva Interior Studio.",
    idealFor: [
      "Funded startups and scale-ups (15 to 100+ seats)",
      "Global capability centres (GCCs) and regional headquarters",
      "Advisory, finance, and design firms needing acoustic confidentiality",
    ],
    keyFeatures: [
      {
        title: "Exclusive Access & Privacy",
        detail:
          "Keycard/biometric suite entry, dedicated executive cabins, and internal huddle rooms.",
      },
      {
        title: "Managed Operations",
        detail:
          "Housekeeping, security, IT connectivity, and reception concierge handled under one roof.",
      },
      {
        title: "Bespoke Tatva Fit-Out Option",
        detail:
          "Partner with Tatva Studio to tailor brand walls, acoustic cabins, and bespoke joinery.",
      },
    ],
    heroImage: "/gallery/Aakaar/Screenshot_20261006_163724_Instagram.jpg",
  },
];

// Default city list metadata used when rendering city directory navigation before DB connection
export const CITIES: CityDefinition[] = [
  {
    slug: "mumbai",
    name: "Mumbai",
    state: "Maharashtra",
    country: "India",
    regionLabel: "Maharashtra • Financial Capital",
    tagline: "BKC, Nariman Point, Lower Parel & Worli",
    description:
      "Commercial addresses, coworking floors, executive boardrooms, and private suites across Mumbai.",
    microMarkets: ["Bandra Kurla Complex (BKC)", "Lower Parel", "Worli", "Nariman Point"],
    heroImage: "/project-photos/turnkey/WhatsApp Image 2026-09-24 at 8.26.16 PM.jpeg",
  },
  {
    slug: "delhi-ncr",
    name: "Delhi NCR",
    state: "Delhi / Haryana / Uttar Pradesh",
    country: "India",
    regionLabel: "Delhi, Gurugram & Noida",
    tagline: "Delhi, Gurugram & Noida Commercial Corridors",
    description:
      "Business addresses, meeting rooms, and enterprise wings spanning New Delhi, Gurugram, and Noida.",
    microMarkets: ["Delhi", "Gurugram", "Noida"],
    heroImage: "/gallery/Vastu/Screenshot_20261006_163650_Instagram.jpg",
  },
  {
    slug: "bengaluru",
    name: "Bengaluru",
    state: "Karnataka",
    country: "India",
    regionLabel: "Karnataka • Tech & Design Hub",
    tagline: "Indiranagar, Koramangala & CBD",
    description:
      "Workspace addresses, coworking floors, boardrooms, and private offices across Bengaluru.",
    microMarkets: ["Indiranagar", "Koramangala", "Lavelle Road / CBD"],
    heroImage: "/gallery/lumen%20project/Screenshot_20261006_163539_Instagram.jpg",
  },
  {
    slug: "hyderabad",
    name: "Hyderabad",
    state: "Telangana",
    country: "India",
    regionLabel: "Telangana • Enterprise Corridor",
    tagline: "HITEC City & Banjara Hills",
    description: "Commercial corridors in HITEC City and Banjara Hills.",
    microMarkets: ["HITEC City", "Banjara Hills"],
    heroImage: "/gallery/CYAN/Screenshot_20261006_163552_Instagram.jpg",
  },
  {
    slug: "chennai",
    name: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    regionLabel: "Tamil Nadu • Southern Commercial Hub",
    tagline: "Guindy, OMR & CBD",
    description: "Executive workspaces and business addresses across Chennai.",
    microMarkets: ["Guindy", "OMR", "Nungambakkam"],
    heroImage: "/gallery/Chaitya%20777/Screenshot_20261006_163750_Instagram.jpg",
  },
  {
    slug: "pune",
    name: "Pune",
    state: "Maharashtra",
    country: "India",
    regionLabel: "Maharashtra • Engineering & Boutique Hub",
    tagline: "Koregaon Park & Baner",
    description: "Quiet coworking spaces, meeting rooms, and managed suites across Pune.",
    microMarkets: ["Koregaon Park", "Baner"],
    heroImage: "/gallery/Vistaar/Screenshot_20261006_163728_Instagram.jpg",
  },
  {
    slug: "kolkata",
    name: "Kolkata",
    state: "West Bengal",
    country: "India",
    regionLabel: "West Bengal • Eastern Commercial Hub",
    tagline: "Park Street & Salt Lake Sector V",
    description: "Business addresses and commercial workspaces in Kolkata.",
    microMarkets: ["Park Street", "Salt Lake Sector V"],
    heroImage: "/gallery/BCR/Screenshot_20261006_163811_Instagram.jpg",
  },
  {
    slug: "ahmedabad",
    name: "Ahmedabad",
    state: "Gujarat",
    country: "India",
    regionLabel: "Gujarat • Western Enterprise Hub",
    tagline: "SG Highway & Prahlad Nagar",
    description: "Commercial addresses and managed offices in Ahmedabad.",
    microMarkets: ["SG Highway", "Prahlad Nagar"],
    heroImage: "/gallery/Aakaar/Screenshot_20261006_163719_Instagram.jpg",
  },
];

// No static sample listings — live listings come strictly from PostgreSQL via lib/marketplace-queries.ts
export const ALL_SPACES: SpaceListing[] = [];

export function getVerticalBySlug(slug: string): VerticalDefinition | undefined {
  return VERTICALS.find((v) => v.slug === slug);
}

export function getCityBySlug(slug: string): CityDefinition | undefined {
  return CITIES.find((c) => c.slug === slug);
}

export function getVerticalTag(vertical: EnquiryVertical): string {
  if (vertical === "interior-design") return "INTERIOR_DESIGN";
  return getVerticalBySlug(vertical)?.tag ?? "GENERAL_ENQUIRY";
}

export function getVerticalLabel(vertical: EnquiryVertical): string {
  if (vertical === "interior-design") return "Interior Design";
  return getVerticalBySlug(vertical)?.title ?? "Workspace Enquiry";
}
