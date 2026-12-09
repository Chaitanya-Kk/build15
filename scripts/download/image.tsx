/* eslint-disable @next/next/no-img-element -- The offline download has no Next.js image server. */
import type { ComponentPropsWithRef } from "react";

// The download uses the same pre-sized WebP artwork as the website.
export default function DownloadImage({
  src,
  alt,
  width,
  height,
  className,
  ref,
}: ComponentPropsWithRef<"img">) {
  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      loading="lazy"
      decoding="async"
    />
  );
}
