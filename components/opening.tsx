"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { event, navigation } from "@/lib/event";
import { markArtwork, markBox } from "@/lib/brand";
import { introDuration, introTrace } from "@/lib/intro";
import { Icon, Organizer, Register } from "./ui";

const artwork = { __html: markArtwork(true) };
const markAspect = { aspectRatio: markBox.width / markBox.height };
const timing = (x: number) => x * x * (3 - 2 * x);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const mix = (from: number, to: number, x: number) => from + (to - from) * x;
const phase = (time: number, start: number, end: number) =>
  timing(clamp((time - start) / (end - start)));

export function Opening({ children }: { children: ReactNode }) {
  const header = useRef<HTMLElement>(null);
  const navSlot = useRef<HTMLSpanElement>(null);
  const heroSlot = useRef<HTMLDivElement>(null);
  const wordmark = useRef<HTMLDivElement>(null);
  const mobileNav = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const introClock = useRef({ elapsed: 0, lastFrame: null as number | null });
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    if (
      !heroSlot.current ||
      !navSlot.current ||
      !wordmark.current ||
      !header.current
    )
      return;
    const root = document.documentElement;
    const mark = wordmark.current;
    const nav = header.current;
    const hero = heroSlot.current;
    const target = navSlot.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const path = mark.querySelector<SVGPathElement>("#ignition-path");
    const point = mark.querySelector<SVGGElement>("#ignition-point");
    const length = path?.getTotalLength() ?? 0;
    const clock = introClock.current;
    const style = root.style;
    const introProperties = [
      "--intro-slash",
      "--intro-silver",
      "--intro-blue",
      "--intro-sweep",
      "--intro-sweep-opacity",
      "--intro-invitation",
      "--intro-veil",
      "--intro-art",
      "--intro-copy",
      "--intro-nav",
    ];
    let frame = 0;
    let intro = Boolean(root.dataset.intro) && length > 0 && !motion.matches;
    let heroTop = 0;
    let heroLeft = 0;
    let width = 0;
    let dest: DOMRect;
    let startY = 0;
    let transitionDistance = 0;

    function finishIntro() {
      intro = false;
      clock.lastFrame = null;
      delete root.dataset.intro;
      introProperties.forEach((property) => style.removeProperty(property));
      path?.setAttribute("opacity", "0");
      point?.setAttribute("opacity", "0");
    }

    function setIntroStyle(property: string, value: number) {
      const next = value.toFixed(4);
      if (style.getPropertyValue(property) !== next)
        style.setProperty(property, next);
    }

    function paintIntro(elapsed: number) {
      if (path && point && elapsed < 1470) {
        const distance =
          clamp(
            (elapsed - introTrace.start) / (introTrace.end - introTrace.start),
          ) * length;
        const position = path.getPointAtLength(distance);
        const trail = Math.min(distance, 28);
        const light =
          phase(elapsed, 70, 210) * (1 - phase(elapsed, 1380, 1470));
        path.setAttribute("stroke-dasharray", `${trail} ${length}`);
        path.setAttribute("stroke-dashoffset", String(trail - distance));
        path.setAttribute("opacity", String(light * 0.78));
        point.setAttribute(
          "transform",
          `translate(${position.x} ${position.y})`,
        );
        point.setAttribute("opacity", String(light));
      } else {
        path?.setAttribute("opacity", "0");
        point?.setAttribute("opacity", "0");
      }

      const sweep = phase(elapsed, 2480, 2980);
      setIntroStyle("--intro-slash", phase(elapsed, 1460, 1770));
      setIntroStyle("--intro-silver", phase(elapsed, 1780, 2130));
      setIntroStyle("--intro-blue", phase(elapsed, 2140, 2470));
      setIntroStyle("--intro-sweep", sweep);
      setIntroStyle("--intro-sweep-opacity", Math.sin(sweep * Math.PI) * 0.6);
      setIntroStyle(
        "--intro-invitation",
        phase(elapsed, 2530, 2790) * (1 - phase(elapsed, 3110, 3460)),
      );
      setIntroStyle("--intro-veil", 1 - phase(elapsed, 2990, 3900));
      setIntroStyle("--intro-art", phase(elapsed, 3020, 3870));
      setIntroStyle("--intro-copy", phase(elapsed, 3500, 3910));
      setIntroStyle("--intro-nav", phase(elapsed, 3350, 3910));
    }

    function render(now: number) {
      frame = 0;
      const scroll = window.scrollY;
      const scrollProgress = clamp((scroll - startY) / transitionDistance);
      const progress = timing(scrollProgress);
      let left = mix(heroLeft, dest.left, progress);
      let top = mix(
        heroTop - Math.min(scroll, transitionDistance * 0.3),
        dest.top,
        progress,
      );
      let renderedWidth = mix(width, dest.width, progress);
      if (motion.matches) {
        const inNavigation = scrollProgress >= 0.78;
        left = inNavigation ? dest.left : heroLeft;
        top = inNavigation ? dest.top : heroTop - scroll;
        renderedWidth = inNavigation ? dest.width : width;
      }

      nav.style.setProperty("--scrolled", String(progress));
      if (intro) {
        if (motion.matches || !root.dataset.intro) {
          finishIntro();
        } else if (!document.hidden) {
          root.dataset.intro = "running";
          if (clock.lastFrame !== null)
            clock.elapsed += Math.min(now - clock.lastFrame, 85);
          clock.lastFrame = now;

          if (clock.elapsed >= introDuration) {
            finishIntro();
          } else {
            paintIntro(clock.elapsed);
            const entryWidth = Math.min(width * 0.78, 530);
            const entryHeight = entryWidth * (markBox.height / markBox.width);
            const movement = phase(clock.elapsed, 3030, 3900);
            left = mix((root.clientWidth - entryWidth) / 2, left, movement);
            top = mix(
              (window.innerHeight - entryHeight) / 2 - 16,
              top,
              movement,
            );
            renderedWidth = mix(entryWidth, renderedWidth, movement);
            schedule();
          }
        }
      }
      // Resize the vector itself. Scaling a composited hero layer made the
      // narrow highlights and bevels fragment at navigation sizes.
      mark.classList.toggle("mark-docked", renderedWidth <= dest.width + 0.5);
      mark.style.width = `${renderedWidth}px`;
      mark.style.transform = `translate(${left}px,${top}px)`;
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(render);
    }

    function measure() {
      const rect = hero.getBoundingClientRect();
      heroLeft = rect.left;
      heroTop = rect.top + window.scrollY;
      width = rect.width || 1;
      dest = target.getBoundingClientRect();
      startY = Math.min(36, heroTop * 0.1);
      transitionDistance = Math.max(
        270,
        (hero.closest("section")?.clientHeight ?? 0) * 0.54,
      );
      root.style.setProperty("--header-measured", `${nav.offsetHeight}px`);
      schedule();
    }

    function replayCachedVisit(event: PageTransitionEvent) {
      if (!event.persisted || motion.matches || !length) return;
      finishIntro();
      clock.elapsed = 0;
      intro = true;
      root.dataset.intro = "pending";
      schedule();
    }

    function visibility() {
      clock.lastFrame = null;
      if (!document.hidden) schedule();
    }

    mark.classList.add("mark-fixed");
    if (!intro) finishIntro();

    // Strict Mode can remount this effect between frames. Preserve elapsed time
    // and establish the next frame from the new mount.
    clock.lastFrame = null;
    measure();
    window.cancelAnimationFrame(frame);
    render(performance.now());

    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    if (hero.parentElement) observer.observe(hero.parentElement);
    observer.observe(target);
    observer.observe(nav);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pageshow", replayCachedVisit);
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pageshow", replayCachedVisit);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", schedule);
      mark.classList.remove("mark-fixed", "mark-docked");
      mark.style.removeProperty("width");
      mark.style.removeProperty("transform");
      root.style.removeProperty("--header-measured");
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    mobileNav.current?.querySelector("a")?.focus();
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    }
    function outside(e: PointerEvent) {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    }
    const desktop = window.matchMedia("(min-width: 861px)");
    const closeAtDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    desktop.addEventListener("change", closeAtDesktop);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      desktop.removeEventListener("change", closeAtDesktop);
    };
  }, [open]);

  function selectSection(href: string) {
    setOpen(false);
    document.querySelector<HTMLElement>(href)?.focus({ preventScroll: true });
  }

  return (
    <>
      <header className="site-header intro-content" ref={header}>
        <div className="nav-shell wrap">
          <div className="nav-brand">
            <a
              href="#top"
              className="nav-home"
              aria-label="BUILD/15 home"
              onClick={() => setOpen(false)}
            >
              <span className="nav-organizer">
                <Organizer width={120} />
              </span>
              <span
                className="nav-mark-slot"
                style={markAspect}
                ref={navSlot}
                aria-hidden="true"
              />
            </a>
          </div>
          <nav className="nav-desktop" aria-label="Main navigation">
            {navigation.map(({ href, label }) => (
              <a href={href} key={href}>
                {label}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <Register variant="nav" />
            <button
              type="button"
              className="icon-button menu-button"
              ref={menuButton}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen(!open)}
            >
              <Icon name={open ? "close" : "menu"} />
            </button>
          </div>
        </div>
        <nav
          id="mobile-navigation"
          ref={mobileNav}
          className="nav-mobile"
          aria-label="Mobile navigation"
          hidden={!open}
        >
          {navigation.map(({ href, label }) => (
            <a href={href} key={href} onClick={() => selectSection(href)}>
              {label}
              <Icon name="arrowRight" />
            </a>
          ))}
          <Register showStatus />
        </nav>
        <noscript>
          <details className="nav-no-script">
            <summary>Menu</summary>
            <nav aria-label="Mobile navigation">
              {navigation.map(({ href, label }) => (
                <a href={href} key={href}>
                  {label}
                </a>
              ))}
              <Register showStatus />
            </nav>
          </details>
        </noscript>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="hero" id="top" aria-labelledby="hero-title">
          <div className="hero-art intro-content" aria-hidden="true" />
          <div className="hero-content wrap">
            <div className="mark-slot" style={markAspect} ref={heroSlot}>
              <div className="shared-mark" ref={wordmark} aria-hidden="true">
                <svg
                  viewBox={`0 0 ${markBox.width} ${markBox.height}`}
                  xmlns="http://www.w3.org/2000/svg"
                  dangerouslySetInnerHTML={artwork}
                />
              </div>
            </div>
            <div className="hero-overline intro-content">
              <span />
              THE INAUGURAL EDITION
              <span />
            </div>
            <div className="hero-details intro-content">
              <h1 id="hero-title">
                <span className="sr-only">BUILD/15 — </span>Agentic AI Edition
              </h1>
              <p className="hero-tagline">{event.tagline.join(" ")}</p>
              <p className="hero-date">
                <Icon name="calendar" />
                {event.heroDates}
              </p>
              <div className="hero-actions">
                <Register />
                <a className="button button-secondary" href="#challenge">
                  Explore Challenge
                  <Icon name="arrowDown" />
                </a>
              </div>
              {!event.registration && (
                <p className="registration-status">
                  {event.registrationStatus}
                </p>
              )}
            </div>
          </div>
          <a
            href="#about"
            aria-label="Scroll to About BUILD/15"
            className="hero-scroll intro-content"
          >
            <Icon name="arrowDown" />
          </a>
        </section>
        {children}
      </main>
      <div className="intro-veil" aria-hidden="true">
        <p>Let’s get started.</p>
      </div>
    </>
  );
}
