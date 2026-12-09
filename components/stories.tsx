"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { event, milestones } from "@/lib/event";
import { journal } from "@/lib/content";
import { Icon, type IconName } from "./ui";

const tools: { label: string; icon: IconName; description: string }[] = [
  {
    label: "AI Models",
    icon: "spark",
    description: "Choose the models that fit your solution.",
  },
  {
    label: "AI Agents",
    icon: "network",
    description: "Build with agents that can plan, act and adapt.",
  },
  {
    label: "Frameworks",
    icon: "code",
    description: "Use the framework that works for your approach.",
  },
  {
    label: "APIs",
    icon: "target",
    description: "Connect the services and data your project needs.",
  },
  {
    label: "Development Tools",
    icon: "file",
    description: "Use the development tools you know or try something new.",
  },
];

export function Ecosystem() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="ecosystem">
      <svg
        className="ecosystem-orbits"
        viewBox="0 0 520 345"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <ellipse cx="260" cy="172" rx="210" ry="115" strokeDasharray="3 7" />
        <ellipse
          cx="260"
          cy="172"
          rx="145"
          ry="116"
          transform="rotate(-25 260 172)"
        />
        <ellipse
          cx="260"
          cy="172"
          rx="145"
          ry="116"
          transform="rotate(25 260 172)"
        />
        {[
          [260, 35],
          [445, 105],
          [416, 255],
          [130, 260],
          [81, 108],
        ].map(([x, y], index) => (
          <path
            key={index}
            d={`M260 172 L${x} ${y}`}
            className={active === index ? "orbit-active" : ""}
          />
        ))}
      </svg>
      <div className="ecosystem-core">
        <Icon name="network" />
        <strong>Your build</strong>
      </div>
      {tools.map(({ label, icon }, index) => (
        <button
          className={`ecosystem-node ecosystem-node-${index + 1}`}
          key={label}
          type="button"
          aria-pressed={active === index}
          onClick={() => setActive(active === index ? null : index)}
        >
          <Icon name={icon} />
          {label}
        </button>
      ))}
      <p className="ecosystem-description" aria-live="polite">
        {active !== null && tools[active].description}
      </p>
    </div>
  );
}

function journalTrackPosition(
  region: HTMLDivElement | null,
  sticky: HTMLDivElement | null,
) {
  if (!region || !sticky) return null;
  const pin = Number.parseFloat(getComputedStyle(sticky).top);
  const start = window.scrollY + region.getBoundingClientRect().top - pin;
  const step =
    (region.clientHeight - sticky.offsetHeight) / (journal.length - 0.55);
  return step > 0 && Number.isFinite(start) ? { start, step } : null;
}

export function Journal() {
  const [active, setActive] = useState(0);
  const count = journal.length;
  const touch = useRef<{ x: number; y: number } | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const track = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const region = track.current;
    const sticky = panel.current;
    if (!region || !sticky) return;
    region.dataset.scrollLinked = "";
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    function update() {
      frame = 0;
      const position = journalTrackPosition(region, sticky);
      if (!position) return;
      const progress = Math.min(
        count - 1,
        Math.max(0, (window.scrollY - position.start) / position.step),
      );
      const index = Math.round(progress);
      sticky!.style.setProperty(
        "--journal-progress",
        String(motion.matches ? index : progress),
      );
      setActive(index);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(region);
    observer.observe(sticky);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
      delete region.dataset.scrollLinked;
    };
  }, [count]);

  function select(index: number) {
    const next = Math.min(count - 1, Math.max(0, index));
    const position = journalTrackPosition(track.current, panel.current);
    if (position) {
      window.scrollTo({
        top: position.start + next * position.step,
        behavior: "instant",
      });
    }
    setActive(next);
  }

  const advance = (step: number) => select(active + step);

  function handleKeys(e: KeyboardEvent<HTMLDivElement>) {
    let target: number;
    switch (e.key) {
      case "ArrowLeft":
        target = (active - 1 + count) % count;
        break;
      case "ArrowRight":
        target = (active + 1) % count;
        break;
      case "Home":
        target = 0;
        break;
      case "End":
        target = count - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    select(target);
    tabs.current[target]?.focus({ preventScroll: true });
  }

  function pointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!touch.current) return;
    const dx = e.clientX - touch.current.x;
    const dy = e.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3)
      advance(dx < 0 ? 1 : -1);
  }

  return (
    <div className="journal-track" ref={track}>
      <div className="journal" ref={panel}>
        <div
          className="journal-deck"
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") {
              touch.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          }}
          onPointerUp={pointerUp}
          onPointerCancel={() => {
            touch.current = null;
          }}
        >
          {journal.map(({ title, week, prompt, description }, index) => (
            <article
              key={title}
              id={`journal-entry-${index}`}
              aria-labelledby={`journal-tab-${index}`}
              role="tabpanel"
              tabIndex={index === active ? 0 : -1}
              inert={index !== active}
              aria-hidden={index !== active}
              data-current={index === active}
              className="journal-entry"
              style={
                {
                  "--entry": index,
                } as React.CSSProperties
              }
            >
              <div className="journal-meta">
                <span>Entry 0{index + 1}</span>
                <span>Week {week}</span>
              </div>
              <h4>{title}</h4>
              <p className="journal-prompt">{prompt}</p>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <div className="journal-controls">
          <div
            role="tablist"
            aria-label="Journal checkpoints"
            className="journal-tabs"
            onKeyDown={handleKeys}
          >
            {journal.map(({ title }, index) => (
              <button
                type="button"
                ref={(element) => {
                  tabs.current[index] = element;
                }}
                key={title}
                role="tab"
                aria-selected={index === active}
                aria-controls={`journal-entry-${index}`}
                aria-label={`0${index + 1} ${title}`}
                id={`journal-tab-${index}`}
                tabIndex={index === active ? 0 : -1}
                onClick={() => select(index)}
              >
                0{index + 1}
              </button>
            ))}
          </div>
          <div className="journal-arrows">
            <button
              type="button"
              className="icon-button"
              disabled={active === 0}
              onClick={() => advance(-1)}
              aria-label="Previous checkpoint"
            >
              <Icon name="arrowLeft" />
            </button>
            <button
              type="button"
              className="icon-button"
              disabled={active === count - 1}
              onClick={() => advance(1)}
              aria-label="Next checkpoint"
            >
              <Icon name="arrowRight" />
            </button>
          </div>
        </div>
        <noscript>
          <ol className="journal-no-script">
            {journal.map(({ title, prompt, description }) => (
              <li key={title}>
                <strong>{title}</strong>
                <p>
                  {prompt} {description}
                </p>
              </li>
            ))}
          </ol>
        </noscript>
      </div>
    </div>
  );
}

export function Timeline() {
  const list = useRef<HTMLOListElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!list.current) return;
    const rows = Array.from(list.current.children);
    let frame = 0;
    const update = () => {
      frame = 0;
      const pin = counter.current
        ? Number.parseFloat(getComputedStyle(counter.current).top)
        : 0;
      const line = Math.min(window.innerHeight * 0.44, (pin || 108) + 70);
      const index = rows.findLastIndex(
        (row) => row.getBoundingClientRect().top <= line,
      );
      setActive(Math.max(0, index));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="timeline">
      <div className="timeline-display" aria-hidden="true">
        <div className="timeline-stick" ref={counter}>
          <div className="timeline-counter">
            {milestones.map(({ days }, index) => (
              <span
                key={days}
                className="timeline-digits"
                data-position={
                  index === active
                    ? "current"
                    : index < active
                      ? "before"
                      : "after"
                }
              >
                {days.split("–").map((part, segment) => (
                  <span className="timeline-segment" key={segment}>
                    {segment > 0 && (
                      <span className="timeline-separator chrome">–</span>
                    )}
                    <span className="chrome">{part}</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
          <span className="timeline-month">
            {event.dates.split(" ").slice(1).join(" ")}
          </span>
        </div>
      </div>
      <ol ref={list} className="timeline-list">
        {milestones.map(({ date, iso, title, description }, index) => (
          <li key={title} data-active={active === index}>
            <time dateTime={iso}>{date}</time>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function SectionMotion() {
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.setAttribute("data-visible", "");
          observer.unobserve(entry.target);
        }),
      { threshold: 0.17 },
    );
    document
      .querySelectorAll("[data-reveal]")
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  return null;
}
