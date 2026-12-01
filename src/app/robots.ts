import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/utils/cloudinary";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: "*",
                allow: "/",
                disallow: ["/painel/", "/api/"],
            },
            {
                userAgent: ["GPTBot", "ChatGPT-User", "Claude-Web", "PerplexityBot"],
                allow: "/",
            },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
