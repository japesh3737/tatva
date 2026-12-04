import spacesData from "./spaces-data.json";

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
  | "pune"
  | "chennai";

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
  mailForwardingIncluded?: boolean;
  scanAlertsIncluded?: boolean;
  nocRentAgreementIncluded?: boolean;
  utilityBillIncluded?: boolean;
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
    tagline: "Separate Provider-Confirmed Commercial Address Options",
    description:
      "Establish a business presence across commercial districts without leasing physical square footage. Mailing address, MCA/ROC registered-office use, and GST registration use are offered as separate, provider-confirmed items subject to KYC and property verification.",
    idealFor: [
      "Teams needing a commercial Mailing Address for business correspondence & couriers",
      "Entities seeking provider-confirmed Registered-Office use (MCA / ROC)",
      "Businesses requiring separate provider-confirmed GST / APOB documentation",
    ],
    keyFeatures: [
      {
        title: "01. Mailing Address (Separate Item)",
        detail:
          "Front-desk mail & courier receipt, digital alerts, and forwarding—available independently where confirmed by the space provider.",
      },
      {
        title: "02. Registered-Office Use (Provider-Confirmed)",
        detail:
          "MCA / ROC registered-office eligibility is separately verified and confirmed per property before onboarding.",
      },
      {
        title: "03. GST Registration Use (Provider-Confirmed)",
        detail:
          "GST / APOB compliance documentation (NOC, rent agreement, utility bill) is issued only for provider-confirmed addresses following KYC.",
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

export const CITIES: CityDefinition[] = [
  {
    slug: "mumbai",
    name: "Mumbai",
    regionLabel: "Maharashtra • Financial Capital",
    tagline: "BKC, Nariman Point, Lower Parel & Worli",
    description:
      "Curated business addresses, mill-compound coworking lofts, executive boardrooms, and private suites across South and Central Mumbai.",
    microMarkets: ["Bandra Kurla Complex (BKC)", "Lower Parel", "Worli", "Nariman Point"],
    heroImage: "/project-photos/turnkey/WhatsApp Image 2026-09-24 at 8.26.16 PM.jpeg",
  },
  {
    slug: "delhi-ncr",
    name: "Delhi NCR",
    regionLabel: "New Delhi & Gurugram",
    tagline: "Connaught Place, Aerocity, Cyber City & Golf Course Road",
    description:
      "Heritage New Delhi business addresses, IGI airport-adjacent summit rooms, and Grade-A Gurugram managed corporate wings.",
    microMarkets: ["Connaught Place", "Aerocity", "DLF Cyber City", "Golf Course Road"],
    heroImage: "/gallery/Vastu/Screenshot_20261006_163650_Instagram.jpg",
  },
  {
    slug: "bengaluru",
    name: "Bengaluru",
    regionLabel: "Karnataka • Tech & Design Hub",
    tagline: "Indiranagar, Koramangala & Lavelle Road / CBD",
    description:
      "Biophilic courtyard coworking spaces, founder-friendly virtual HQs, CBD glass boardrooms, and private studio floors.",
    microMarkets: ["Indiranagar", "Koramangala", "Lavelle Road / CBD"],
    heroImage: "/gallery/lumen%20project/Screenshot_20261006_163539_Instagram.jpg",
  },
  {
    slug: "hyderabad",
    name: "Hyderabad",
    regionLabel: "Telangana • Enterprise Corridor",
    tagline: "HITEC City & Banjara Hills",
    description:
      "IT-corridor virtual registration desks and tranquil Banjara Hills terrace suites built for high-growth teams.",
    microMarkets: ["HITEC City", "Banjara Hills"],
    heroImage: "/gallery/CYAN/Screenshot_20261006_163552_Instagram.jpg",
  },
  {
    slug: "pune",
    name: "Pune",
    regionLabel: "Maharashtra • Engineering & Boutique Hub",
    tagline: "Koregaon Park & Baner",
    description:
      "Quiet tree-lined coworking villas in Koregaon Park and plug-and-play managed team floors in Baner.",
    microMarkets: ["Koregaon Park", "Baner"],
    heroImage: "/gallery/Vistaar/Screenshot_20261006_163728_Instagram.jpg",
  },
  {
    slug: "chennai",
    name: "Chennai",
    regionLabel: "Tamil Nadu • Southern Commercial Hub",
    tagline: "Guindy & Arterial CBD",
    description:
      "Executive meeting suites and client review rooms in Guindy with seamless airport and OMR access.",
    microMarkets: ["Guindy"],
    heroImage: "/gallery/Chaitya%20777/Screenshot_20261006_163750_Instagram.jpg",
  },
];

export const ALL_SPACES: SpaceListing[] = spacesData as unknown as SpaceListing[];

export function getVerticalBySlug(slug: string): VerticalDefinition | undefined {
  return VERTICALS.find((v) => v.slug === slug);
}

export function getCityBySlug(slug: string): CityDefinition | undefined {
  return CITIES.find((c) => c.slug === slug);
}

export function getSpaceBySlug(slug: string): SpaceListing | undefined {
  return ALL_SPACES.find((s) => s.slug === slug);
}

export function getSpacesByVertical(vertical: VerticalSlug): SpaceListing[] {
  return ALL_SPACES.filter((s) => s.vertical === vertical);
}

export function getSpacesByCity(city: CitySlug): SpaceListing[] {
  return ALL_SPACES.filter((s) => s.city === city);
}

export function getFeaturedSpaces(): SpaceListing[] {
  return ALL_SPACES.filter((s) => s.featured);
}

export function getVerticalTag(vertical: EnquiryVertical): string {
  if (vertical === "interior-design") return "INTERIOR_DESIGN";
  return getVerticalBySlug(vertical)?.tag ?? "GENERAL_ENQUIRY";
}

export function getVerticalLabel(vertical: EnquiryVertical): string {
  if (vertical === "interior-design") return "Interior Design";
  return getVerticalBySlug(vertical)?.title ?? "Workspace Enquiry";
}
