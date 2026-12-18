import type { MetadataRoute } from "next";
import { PUBLIC_INDEXABLE_PATHS, SEO_PAGES, siteUrl } from "@/lib/seoPages";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    ...PUBLIC_INDEXABLE_PATHS.map((path) => ({
      url: `${base}${path === "/" ? "" : path}`,
      changeFrequency: "weekly" as const,
      priority: path === "/" ? 1 : 0.5,
    })),
    ...SEO_PAGES.map((page) => ({
      url: `${base}/for/${page.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
