import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { SITE_URL, getPublicProductImageUrl } from "@/lib/utils/cloudinary";

export const dynamic = "force-dynamic";

function escapeXmlUrl(url: string): string {
    return url
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const staticRoutes: MetadataRoute.Sitemap = [
        "",
        "/produtos",
        "/sobre",
        "/contato",
        "/como-orcamento",
        "/politica-de-privacidade",
        "/politica-de-cookies",
        "/termos-de-uso",
    ].map((route) => ({
        url: `${SITE_URL}${route}`,
        lastModified: new Date(),
        changeFrequency: "daily" as const,
        priority: route === "" ? 1.0 : 0.8,
    }));

    let productRoutes: MetadataRoute.Sitemap = [];
    try {
        const products = await db.product.findMany({
            select: {
                id: true,
                updatedAt: true,
                media: {
                    orderBy: { isMain: "desc" },
                    take: 1,
                    select: { url: true },
                },
            },
            orderBy: {
                updatedAt: "desc",
            },
        });

        productRoutes = products.map((product) => {
            const rawImage = product.media[0]?.url;
            return {
                url: `${SITE_URL}/produto/${product.id}`,
                lastModified: new Date(product.updatedAt),
                changeFrequency: "weekly" as const,
                priority: 0.8,
                images: rawImage ? [escapeXmlUrl(getPublicProductImageUrl(rawImage))] : undefined,
            };
        });
    } catch (error) {
        console.error("Erro ao carregar produtos para o sitemap:", error);
    }

    return [...staticRoutes, ...productRoutes];
}
