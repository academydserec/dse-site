import type { MetadataRoute } from "next";
import { URL_DO_SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/conta", "/api/", "/resumo"] },
    sitemap: `${URL_DO_SITE}/sitemap.xml`,
  };
}
