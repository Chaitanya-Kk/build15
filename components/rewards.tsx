"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { event } from "@/lib/event";
import { ExternalLink, SectionLabel } from "./ui";

const board = event.rewards.board;
const book = event.rewards.book;

function useShowcase<T extends HTMLElement>(threshold: number) {
  const element = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (
      !element.current ||
      !("IntersectionObserver" in window) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [threshold]);
  return { element, visible };
}

function Arduino() {
  const { element, visible } = useShowcase<HTMLDivElement>(0.27);
  const canvas = useRef<HTMLCanvasElement>(null);
  const source = useRef<HTMLImageElement>(null);
  const [phase, setPhase] = useState("idle");
  useEffect(() => {
    const surface = canvas.current;
    const image = source.current;
    if (!visible || !surface || !image) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (
      motion.matches ||
      connection?.saveData ||
      (navigator.hardwareConcurrency > 0 &&
        navigator.hardwareConcurrency <= 4 &&
        matchMedia("(pointer: coarse)").matches)
    )
      return;
    const abort = new AbortController();
    let dispose: (() => void) | undefined;
    let merge = 0;
    let reveal = 0;
    let cleanVoxels = 0;

    function end() {
      abort.abort();
      clearTimeout(merge);
      clearTimeout(reveal);
      clearTimeout(cleanVoxels);
      surface?.removeEventListener("webglcontextlost", end);
      dispose?.();
      dispose = undefined;
      setPhase("complete");
    }
    surface.addEventListener("webglcontextlost", end, { once: true });
    motion.addEventListener("change", end, { once: true });
    void import("@/lib/voxel-scene")
      .then(async ({ createVoxelScene, constructionDuration }) => {
        if (abort.signal.aborted) return;
        dispose = await createVoxelScene(surface, image, abort.signal);
        if (abort.signal.aborted) {
          dispose();
          return;
        }
        setPhase("constructing");
        merge = window.setTimeout(() => {
          setPhase("merging");
          cleanVoxels = window.setTimeout(() => {
            surface.removeEventListener("webglcontextlost", end);
            dispose?.();
            dispose = undefined;
          }, 340);
        }, constructionDuration);
        reveal = window.setTimeout(end, constructionDuration + 1880);
      })
      .catch(() => {
        if (!abort.signal.aborted) end();
      });

    return () => {
      abort.abort();
      clearTimeout(merge);
      clearTimeout(reveal);
      clearTimeout(cleanVoxels);
      surface.removeEventListener("webglcontextlost", end);
      motion.removeEventListener("change", end);
      dispose?.();
    };
  }, [visible]);

  return (
    <div
      className="reward-stage board-stage"
      ref={element}
      data-phase={phase}
      style={{ "--board-img": `url(${board.image})` } as React.CSSProperties}
    >
      <div className="reward-grid" aria-hidden="true" />
      <div className="board-object">
        <div className="board-silhouette" aria-hidden="true" />
        <Image
          ref={source}
          src={board.image}
          width={794}
          height={654}
          alt="Arduino UNO Q 4 GB board, showing its circuitry and connectors"
          className="board-image"
          unoptimized
        />
        <div className="board-beam-mask" aria-hidden="true">
          <div className="board-beam" />
        </div>
      </div>
      <canvas ref={canvas} className="voxel-canvas" aria-hidden="true" />
    </div>
  );
}

function Book() {
  const { element, visible } = useShowcase<HTMLDivElement>(0.28);
  return (
    <div
      className="reward-stage book-stage"
      ref={element}
      data-animate={visible}
    >
      <div className="reward-grid" aria-hidden="true" />
      <div className="book-assembly">
        <div className="book-page-stack" aria-hidden="true" />
        {[0, 1, 2].map((page) => (
          <div
            className="book-leaf"
            aria-hidden="true"
            key={page}
            style={{ "--leaf": page } as React.CSSProperties}
          />
        ))}
        <div className="book-front">
          <Image
            src={book.image}
            alt={`Official cover of ${book.title} by ${book.author}`}
            width={520}
            height={824}
            unoptimized
          />
          <div className="book-inside" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function Rewards() {
  return (
    <section id="rewards" tabIndex={-1} className="section wrap rewards">
      <SectionLabel>The rewards</SectionLabel>
      <div className="section-heading split-heading">
        <h2>
          One winner.
          <br />
          Two rewards.
        </h2>
        <p>The overall winner receives both rewards.</p>
      </div>
      <div className="reward-pair">
        <article className="reward">
          <Arduino />
          <div className="reward-detail">
            <h3>
              <ExternalLink href={board.source}>{board.title}</ExternalLink>
            </h3>
            <p>{board.specifications.join(" · ")}</p>
          </div>
        </article>
        <article className="reward">
          <Book />
          <div className="reward-detail">
            <h3>
              <ExternalLink href={book.source}>{book.title}</ExternalLink>
            </h3>
            <p>By {book.author}</p>
          </div>
        </article>
      </div>
    </section>
  );
}
