import { event, editions, featuredBuilders, winner } from "@/lib/event";
import { faq } from "@/lib/content";
import {
  ExternalLink,
  Icon,
  Organizer,
  Register,
  SectionLabel,
  type IconName,
} from "./ui";
import { Ecosystem, Journal, Timeline } from "./stories";

export function About() {
  return (
    <section id="about" tabIndex={-1} className="section wrap">
      <SectionLabel>The initiative</SectionLabel>
      <div className="initiative-grid">
        <div className="days-lockup">
          <span className="sr-only">15 days</span>
          <span className="days-number chrome" aria-hidden="true">
            15
          </span>
          <span className="days-unit" aria-hidden="true">
            DAYS
          </span>
        </div>
        <div className="initiative-copy" data-reveal="phrases">
          <h2 className="rhythm">
            <span>To ideate.</span>
            <span>To develop.</span>
            <span>To build.</span>
          </h2>
          <p>
            BUILD/15 is a recurring initiative by AIDN. In each edition, you
            have fifteen days to independently build an original, functional
            solution around a designated theme.
          </p>
          <p>
            Take an idea you care about and turn it into something that works.
          </p>
        </div>
      </div>
      <div className="editions">
        <h3>
          Every edition. <span>A new theme.</span>
        </h3>
        <div className="edition-grid">
          {editions.map(({ number, title, date, active }) => (
            <article
              key={number}
              className={`edition ${active ? "edition-active" : ""}`}
            >
              <header>
                <span>Edition {number}</span>
                {active ? (
                  <span className="edition-status">
                    <i />
                    Active
                  </span>
                ) : (
                  <Icon name="lock" />
                )}
              </header>
              <h4>{title}</h4>
              <p>{date ?? "Locked"}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const requirements: {
  title: string;
  content: string;
  icon: IconName;
  label?: string;
}[] = [
  {
    title: "Meaningful problem",
    content: "Choose a relevant problem and make it clear why it matters.",
    icon: "target",
  },
  {
    title: "Originality",
    content: "Build an original solution and show how you approached it.",
    icon: "spark",
  },
  {
    title: "Functional solution",
    content:
      "Demonstrate a working project that does what you set out to build.",
    icon: "code",
  },
  {
    title: "A touch of December",
    content: "Christmas and New Year details are welcome in your UI or UX.",
    icon: "snow",
    label: "Optional",
  },
];

function AgentDiagram() {
  return (
    <svg
      className="agent-diagram"
      viewBox="0 0 440 320"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="agent-grid"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path d="M24 0H0V24" stroke="#36639f" strokeOpacity=".18" />
        </pattern>
        <radialGradient id="agent-halo">
          <stop stopColor="#1b5ec4" stopOpacity=".63" />
          <stop offset="1" stopColor="#122342" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill="url(#agent-grid)" d="M0 0h440v320H0z" />
      <ellipse cx="220" cy="160" rx="185" ry="145" fill="url(#agent-halo)" />
      <g stroke="#5388df" strokeOpacity=".43">
        <circle cx="220" cy="160" r="99" strokeDasharray="3 7" />
        <circle cx="220" cy="160" r="130" strokeDasharray="2 8" />
        <path d="M220 160 93 169 56 109M220 160l85 84 70-1m-155-83 95-91 61 25m-156 66-36-95 8-37m28 132-70 91-53 20m123-111 121-25 60 28" />
      </g>
      <g
        className="signal-lines"
        fill="none"
        stroke="#80b7ff"
        strokeWidth="2"
        strokeDasharray="12 170"
      >
        <path d="M220 160 93 169 56 109" />
        <path d="M220 160l85 84 70-1" />
        <path d="M220 160l95-91 61 25" />
        <path d="M220 160l-36-95 8-37" />
        <path d="M220 160l-70 91-53 20" />
        <path d="M220 160l121-25 60 28" />
      </g>
      <g fill="#0b182c" stroke="#79aaec">
        {[
          [93, 169],
          [305, 244],
          [315, 69],
          [184, 65],
          [150, 251],
          [341, 135],
          [56, 109],
          [375, 243],
          [376, 94],
          [192, 28],
          [97, 271],
          [401, 163],
        ].map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i < 6 ? 6 : 3} />
        ))}
      </g>
      <path
        d="m220 116 38 22v44l-38 22-38-22v-44z"
        fill="#173366"
        stroke="#a3c9ff"
      />
      <path
        d="m220 133 23 14v26l-23 14-23-14v-26zm0 0v27m23 13-23-13-23 13m0-26 23 13 23-13m-23 40v-27"
        stroke="#bcd9ff"
        strokeWidth="1.35"
      />
    </svg>
  );
}

export function Challenge() {
  return (
    <section id="challenge" tabIndex={-1} className="section wrap">
      <SectionLabel>The challenge</SectionLabel>
      <div className="section-heading split-heading">
        <h2>
          No predefined
          <br className="desktop-break" /> problem statements.
        </h2>
        <p>
          Choose your own domain, problem and approach. Bring an idea worth
          building.
        </p>
      </div>
      <div className="challenge-grid" data-reveal="network">
        <article className="agent-tile">
          <AgentDiagram />
          <div className="agent-tile-copy">
            <Icon name="network" />
            <h3>Agentic AI</h3>
            <p>Put Agentic AI at the core of your solution.</p>
          </div>
        </article>
        {requirements.map(({ title, content, icon, label }) => (
          <article className="requirement" key={title}>
            <div className="requirement-top">
              <Icon name={icon} />
              {label && <span>{label}</span>}
            </div>
            <h3>{title}</h3>
            <p>{content}</p>
          </article>
        ))}
      </div>
      <div className="attribute-band">
        {event.attributes.map((attribute, i) => (
          <span key={attribute}>
            <Icon name={i === 0 ? "calendar" : i === 1 ? "user" : "network"} />
            {attribute}
          </span>
        ))}
      </div>
    </section>
  );
}

export function ToolsAndScope() {
  return (
    <section className="section wrap" aria-labelledby="tools-heading">
      <div className="tools-grid">
        <div className="tools-copy">
          <SectionLabel>The developer ecosystem</SectionLabel>
          <h2 id="tools-heading">
            Your tools.
            <br />
            Your rules.
          </h2>
          <p>
            AI usage is unrestricted. Use any model, agent, framework, API or
            development tool to bring your build to life.
          </p>
        </div>
        <Ecosystem />
      </div>
      <div className="scope">
        <div>
          <SectionLabel>Development scope benchmark</SectionLabel>
          <h3>
            Greater capabilities.
            <br />
            Greater expectations.
          </h3>
          <p>
            Aim for the depth and ambition of approximately ten days of
            substantial AI-assisted development. Choose a scope that takes real
            development effort.
          </p>
          <p>You do not need to log working hours.</p>
        </div>
        <div className="scope-number">
          <span className="chrome">10</span>
          <span>DAYS</span>
        </div>
      </div>
    </section>
  );
}

const submission = [
  {
    title: "Project repository",
    copy: "Complete project source code in an accessible repository.",
    icon: "code",
  },
  {
    title: "Documentation",
    copy: "Explain your project, its purpose, architecture and setup instructions.",
    icon: "file",
  },
  {
    title: "Video walkthrough",
    copy: "Publish a mandatory explanatory walkthrough on YouTube that demonstrates how your solution works.",
    icon: "play",
  },
] as const;

export function BuilderJourney() {
  return (
    <>
      <section
        className="section wrap"
        id="checkpoints"
        aria-labelledby="journal-heading"
      >
        <div className="journal-layout">
          <div className="journal-copy">
            <SectionLabel>The builder’s journal</SectionLabel>
            <h2 id="journal-heading">Build in public.</h2>
            <h3>Four checkpoints. Two every week.</h3>
            <p>
              Share your progress publicly for all four checkpoints and tag AIDN
              in the relevant posts and reels.
            </p>
            <p>
              Your final checkpoint is a project showcase video. You’ll also
              submit a separate explanatory walkthrough on YouTube.
            </p>
          </div>
          <Journal />
        </div>
      </section>
      <section
        className="section wrap"
        id="submission"
        aria-labelledby="submission-heading"
      >
        <div className="submission-layout">
          <div>
            <SectionLabel>Final submission</SectionLabel>
            <h2 id="submission-heading">Ready to ship?</h2>
            <p>
              Have all three deliverables ready by{" "}
              <strong>{event.deadline}</strong>.
            </p>
          </div>
          <div className="manifest" data-reveal="manifest">
            <header>
              <Icon name="file" />
              <span>submission.manifest</span>
              <span className="manifest-count">3 required</span>
            </header>
            <ol>
              {submission.map(({ title, copy, icon }, index) => (
                <li
                  key={title}
                  style={{ "--row": index } as React.CSSProperties}
                >
                  <span className="manifest-icon">
                    <Icon name={icon} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{copy}</p>
                  </div>
                  <span className="manifest-check">
                    <Icon name="check" />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
      <section
        className="section wrap"
        id="timeline"
        tabIndex={-1}
        aria-labelledby="timeline-heading"
      >
        <SectionLabel>Timeline</SectionLabel>
        <div className="section-heading split-heading">
          <h2 id="timeline-heading">The roadmap.</h2>
          <p>From the first line of code to the results.</p>
        </div>
        <Timeline />
      </section>
    </>
  );
}

export function Featured() {
  return (
    <section
      className="section wrap featured"
      aria-labelledby="featured-heading"
    >
      <div className="featured-heading">
        <SectionLabel>Recognition</SectionLabel>
        <h2 id="featured-heading">
          FEATURED <span className="chrome">15</span>
        </h2>
        <h3>Recognition goes beyond first place.</h3>
        <p>
          The next 15 outstanding builders will be showcased on the BUILD/15
          website, on AIDN’s social channels and across partner and sponsor
          networks.
        </p>
        {winner && (
          <p className="winner">
            Overall winner <strong>{winner.name}</strong> · {winner.project}
          </p>
        )}
      </div>
      <ol
        className="featured-wall"
        data-reveal="wall"
        aria-label="Featured builder spaces"
      >
        {featuredBuilders.map((builder, index) => (
          <li
            className="featured-slot"
            key={index}
            style={{ "--slot": index } as React.CSSProperties}
          >
            <span className="featured-location" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            {builder ? (
              <>
                {builder.url ? (
                  <ExternalLink href={builder.url}>{builder.name}</ExternalLink>
                ) : (
                  <strong>{builder.name}</strong>
                )}
                <span>{builder.project}</span>
              </>
            ) : (
              <>
                <Icon name="user" />
                <span className="sr-only">
                  Builder space {index + 1} is reserved
                </span>
              </>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Faq() {
  return (
    <section
      className="section wrap faq-layout"
      id="faq"
      aria-labelledby="faq-heading"
    >
      <div>
        <SectionLabel>FAQ</SectionLabel>
        <h2 id="faq-heading">A few answers.</h2>
      </div>
      <div className="faq-list">
        {faq.map(([question, answer]) => (
          <details key={question} name="build15-questions">
            <summary>
              {question}
              <Icon name="plus" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section className="closing" aria-labelledby="closing-heading">
      <div className="wrap closing-inner">
        <Organizer />
        <h2 id="closing-heading" data-reveal="phrases">
          {event.tagline.map((phrase) => (
            <span key={phrase}>{phrase}</span>
          ))}
        </h2>
        <p className="closing-info">
          {event.dates}
          <span aria-hidden="true"> / </span>Solo · Virtual
        </p>
        <Register showStatus>Begin your build</Register>
      </div>
    </section>
  );
}

export function Footer() {
  const links = [
    ["AIDN website", event.organizer.site],
    ["Instagram", event.organizer.instagram],
    ["LinkedIn", event.organizer.linkedin],
    ["YouTube", event.organizer.youtube],
    ["Community", event.organizer.community],
    ["Contact", event.organizer.contact],
  ] as const;

  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Organizer />
          <p>{event.organizer.name}</p>
          <small>An initiative by AIDN.</small>
        </div>
        <nav aria-label="AIDN links">
          {links.map(
            ([label, href]) =>
              href && (
                <ExternalLink href={href} key={label}>
                  {label}
                </ExternalLink>
              ),
          )}
        </nav>
        <a href="#top" className="back-top" aria-label="Back to top">
          <Icon name="arrowUp" />
        </a>
      </div>
    </footer>
  );
}
