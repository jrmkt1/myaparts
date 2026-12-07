const RAW_SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.myaparts.com.br").replace(/\/+$/, "");

/**
 * Canonical production URL — always enforces `www.myaparts.com.br` when pointing to myaparts.com.br
 * so canonical tags, sitemap.xml, robots.txt, and JSON-LD never hit a 307 redirect.
 */
export const SITE_URL = RAW_SITE_URL.replace(/^https?:\/\/myaparts\.com\.br$/i, "https://www.myaparts.com.br");

const CLOUDINARY_TRANSFORM_PREFIX =
    /^(f_|q_|w_|h_|c_|g_|l_|o_|e_|r_|b_|d_|fl_|t_|a_|dpr_|ar_|x_|y_|z_|vc_|br_|fps_|du_|sp_|so_)/;

/**
 * Converts any stored Cloudinary product image URL into a first-party, stable, crawlable,
 * `Cache-Control: public` 1000x1000 white-padded `.jpg` URL served directly under
 * `https://www.myaparts.com.br/fotos-produtos/...` (proxied via Next.js rewrites to Cloudinary).
 *
 * Hosting product images under the verified Search Console domain (`www.myaparts.com.br`) and
 * using the EXACT same URL in `<img src>`, `<meta name="thumbnail">`, `og:image`, `twitter:image`,
 * Microdata `itemProp="image"`, JSON-LD, and `sitemap.xml` maximizes Googlebot-Image SERP thumbnail indexing.
 */
export function getPublicProductImageUrl(rawUrl?: string | null): string {
    if (!rawUrl) {
        return `${SITE_URL}/mya-logo.png`;
    }

    const absoluteUrl = rawUrl.startsWith("http")
        ? rawUrl
        : `${SITE_URL}${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;

    if (absoluteUrl.startsWith(`${SITE_URL}/fotos-produtos/`)) {
        return absoluteUrl;
    }

    if (!absoluteUrl.includes("res.cloudinary.com")) {
        return absoluteUrl;
    }

    try {
        const withoutQuery = absoluteUrl.split("?")[0];
        const marker = "/image/upload/";
        const uploadIndex = withoutQuery.indexOf(marker);
        if (uploadIndex === -1) return absoluteUrl;

        const afterUpload = withoutQuery.slice(uploadIndex + marker.length);
        const segments = afterUpload.split("/");

        const publicIdSegments = segments.filter(
            (seg) => seg.length > 0 && !seg.includes(",") && !CLOUDINARY_TRANSFORM_PREFIX.test(seg)
        );

        if (publicIdSegments.length === 0) return absoluteUrl;

        const publicId = publicIdSegments.join("/").replace(/\.(jpg|jpeg|png|webp|avif|gif)$/i, "");
        const standardPrefix = "v1/myaparts/produtos/";

        if (publicId.startsWith(standardPrefix)) {
            const fileSlug = publicId.slice(standardPrefix.length);
            return `${SITE_URL}/fotos-produtos/peca/${fileSlug}.jpg`;
        }

        return `${SITE_URL}/fotos-produtos/${publicId}.jpg`;
    } catch {
        return absoluteUrl;
    }
}
