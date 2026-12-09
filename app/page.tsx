import { Opening } from "@/components/opening";
import {
  About,
  BuilderJourney,
  Challenge,
  Closing,
  Faq,
  Featured,
  Footer,
  ToolsAndScope,
} from "@/components/sections";
import { ContributorStudio } from "@/components/contributor-studio";
import { Rewards } from "@/components/rewards";
import { SectionMotion } from "@/components/stories";
import { event } from "@/lib/event";

const schema = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: `${event.name} — ${event.edition}`,
  description: event.description,
  url: event.site,
  startDate: event.start,
  endDate: event.end,
  image: `${event.site}/assets/social-preview.jpg`,
  eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
  organizer: {
    "@type": "Organization",
    name: event.organizer.name,
    url: event.organizer.site,
  },
  ...(event.registration && {
    potentialAction: { "@type": "RegisterAction", target: event.registration },
  }),
};

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Opening>
        <About />
        <Challenge />
        <ToolsAndScope />
        <BuilderJourney />
        <Rewards />
        <Featured />
        <ContributorStudio />
        <Faq />
        <Closing />
      </Opening>
      <Footer />
      <SectionMotion />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
