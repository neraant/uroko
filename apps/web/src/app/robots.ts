import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/app/_server/site-url";
import { routes } from "@/shared/routes.const";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dev/", `${routes.invite}/`] },
    sitemap: new URL("/sitemap.xml", getSiteUrl()).href,
  };
}
