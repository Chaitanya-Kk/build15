import assets from "./asset-paths.json" with { type: "json" };

const eventStart = "2026-12-13";
const eventEnd = "2026-12-28";
const defaultRegistrationUrl =
  "https://www.commudle.com/communities/aidn-pune/hackathons/build-15-agentic-ai-edition";

function officialRegistration(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const officialHost = ["commudle.com", "www.commudle.com"].includes(
      url.hostname,
    );
    const segments = url.pathname.split("/").filter(Boolean);
    const routeIndex = segments[0] === "communities" ? 2 : 0;
    const collection = segments[routeIndex];
    const eventPath =
      (collection === "events" || collection === "hackathons") &&
      Boolean(segments[routeIndex + 1]);
    return url.protocol === "https:" &&
      officialHost &&
      !url.username &&
      !url.password &&
      !url.port &&
      eventPath
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export const event = {
  name: "BUILD/15",
  edition: "Agentic AI Edition",
  editionNumber: "01",
  title: "BUILD/15 — Agentic AI Edition | AIDN",
  description:
    "BUILD/15 is a 15-day solo, virtual development challenge by AIDN. Build an original, functional Agentic AI solution from 13–28 December 2026.",
  site: "https://build15.aidn.co.in",
  domain: "build15.aidn.co.in",
  start: eventStart,
  end: eventEnd,
  dates: "13–28 December 2026",
  heroDates: "13 — 28 DECEMBER 2026",
  deadline: "28 December 2026",
  tagline: ["Fifteen days.", "One builder.", "One winner."],
  attributes: ["15 days", "Solo only", "100% virtual"],
  registration: officialRegistration(
    process.env.NEXT_PUBLIC_COMMUDLE_REGISTRATION_URL ?? defaultRegistrationUrl,
  ),
  registrationStatus: "Registration link coming soon",
  organizer: {
    name: "Artificial Intelligence Developer Network",
    acronym: "AIDN",
    logo: assets.organizerLogo,
    logoAspectRatio: 900 / 256,
    site: "https://aidn.co.in",
    instagram: "https://www.instagram.com/aidn_pune/" as string | null,
    linkedin: "https://www.linkedin.com/company/aidn-pune" as string | null,
    youtube: null as string | null,
    community: "https://linktr.ee/aidn_pune",
    contact: "mailto:hello@aidn.co.in" as string | null,
  },
  rewards: {
    board: {
      title: "Arduino UNO Q",
      specifications: ["4 GB RAM", "32 GB storage"],
      image: assets.board,
      source: "https://store.arduino.cc/products/uno-q-4gb",
    },
    book: {
      title: "Principles of Building AI Agents",
      author: "Sam Bhagwat",
      image: assets.book,
      source: "https://mastra.ai/book",
    },
  },
} as const;

export const navigation = [
  { href: "#about", label: "About" },
  { href: "#challenge", label: "Challenge" },
  { href: "#timeline", label: "Timeline" },
  { href: "#rewards", label: "Rewards" },
  { href: "#contributor-card", label: "Contributor Card" },
] as const;

export const editions = [
  {
    number: event.editionNumber,
    title: "Agentic AI",
    date: "December 2026",
    active: true,
  },
  { number: "02", title: "Undisclosed", date: null, active: false },
  { number: "03", title: "Undisclosed", date: null, active: false },
] as const;

export const milestones = [
  {
    days: "13",
    date: "13 December 2026",
    title: "The challenge begins",
    description: "Pick a problem and start building.",
    iso: event.start,
  },
  {
    days: "13–28",
    date: event.dates,
    title: "Build and document",
    description: "Develop your solution and publicly share your progress.",
    iso: event.start,
  },
  {
    days: "28",
    date: event.deadline,
    title: "Final submission",
    description:
      "Submit your repository, documentation and YouTube walkthrough.",
    iso: event.end,
  },
  {
    days: "29–30",
    date: "29–30 December 2026",
    title: "Results announcement",
    description: "Meet the overall winner and the Featured 15.",
    iso: "2026-12-29",
  },
] as const;

export type FeaturedBuilder = { name: string; project: string; url?: string };
export const featuredBuilders: ReadonlyArray<FeaturedBuilder | null> =
  Array.from({ length: 15 }, () => null);
export const winner: FeaturedBuilder | null = null;
