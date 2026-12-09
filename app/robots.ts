import type { MetadataRoute } from "next";
import { event } from "@/lib/event";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${event.site}/sitemap.xml`,
  };
}
