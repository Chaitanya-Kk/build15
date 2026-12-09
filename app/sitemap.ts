import type { MetadataRoute } from "next";
import { event } from "@/lib/event";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: event.site }];
}
