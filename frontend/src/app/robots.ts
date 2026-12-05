import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/dashboard", "/owner", "/supervisor", "/account", "/manage-users", "/joining", "/complaint", "/my-complaints"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
