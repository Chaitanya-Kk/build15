import Image from "next/image";
import { event } from "@/lib/event";
import type { ReactNode, SVGProps } from "react";

const paths = {
  arrowUp: "M6 18 18 6M8 6h10v10",
  arrowDown: "M12 4v15m-6-6 6 6 6-6",
  arrowRight: "M4 12h16m-6-6 6 6-6 6",
  arrowLeft: "M20 12H4m6-6-6 6 6 6",
  calendar: "M7 3v4m10-4v4M3 9h18M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2Z",
  menu: "M4 8h16M4 16h16",
  close: "m6 6 12 12M18 6 6 18",
  lock: "M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3",
  target:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-5a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-5h.01",
  spark:
    "m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2Zm6 14v6m3-3h-6",
  code: "m8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16",
  snow: "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M8 4l4 4 4-4m-8 16 4-4 4 4",
  network:
    "M12 7v4m0 0-6 4m6-4 6 4M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-6 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  check: "m5 12 4 4L19 6",
  file: "M6 3h8l4 4v14H6zM14 3v5h4m-9 4h6m-6 4h6",
  play: "m9 5 12 7-12 7z",
  user: "M8 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM4 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2",
  upload: "M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 0 0-8 0Z",
  download: "M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4",
  share: "M12 15V3M8 7l4-4 4 4M7 10H4v11h16V10h-3",
  plus: "M5 12h14m-7-7v14",
  reset: "M3 11a9 9 0 1 1 2 7m-2-7V5m0 6h6",
  move: "M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3m3-9 3 3-3 3M6 9l-3 3 3 3",
} as const;

export type IconName = keyof typeof paths;

export function Icon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function Organizer({ width = 144 }: { width?: number }) {
  return (
    <Image
      src={event.organizer.logo}
      width={width}
      height={Math.round(width / event.organizer.logoAspectRatio)}
      alt={event.organizer.name}
    />
  );
}

export function Register({
  children = "Register Now",
  variant = "primary",
  showStatus = false,
}: {
  children?: ReactNode;
  variant?: "primary" | "nav";
  showStatus?: boolean;
}) {
  return (
    <span className="register-control">
      {event.registration ? (
        <a
          className={`button button-${variant}`}
          href={event.registration}
          target="_blank"
          rel="noopener noreferrer"
        >
          {children}
          <Icon name="arrowUp" />
          <span className="sr-only"> (opens Commudle in a new tab)</span>
        </a>
      ) : (
        <button
          type="button"
          className={`button button-${variant}`}
          disabled
          title={event.registrationStatus}
        >
          {children}
          <Icon name="arrowUp" />
        </button>
      )}
      {showStatus && !event.registration && (
        <span className="registration-status">{event.registrationStatus}</span>
      )}
    </span>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="section-label">
      <span aria-hidden="true" />
      {children}
    </p>
  );
}

export function ExternalLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const external = href.startsWith("https:");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {children}
      {external && (
        <>
          <Icon name="arrowUp" />
          <span className="sr-only"> (opens in a new tab)</span>
        </>
      )}
    </a>
  );
}
