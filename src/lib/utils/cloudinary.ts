const RAW_SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.myaparts.com.br").replace(/\/+$/, "");

/**
 * Canonical production URL — always enforces `www.myaparts.com.br` when pointing to myaparts.com.br
 * so canonical tags, sitemap.xml, robots.txt, and JSON-LD never hit a 307 redirect.
 */
export const SITE_URL = RAW_SITE_URL.replace(/^https?:\/\/myaparts\.com\.br$/i, "https://www.myaparts.com.br");

const CLOUDINARY_TRANSFORM_PREFIX =
    /^(f_|q_|w_|h_|c_|g_|l_|o_|e_|r_|b_|d_|fl_|t_|a_|dpr_|ar_|x_|y_|z_|vc_|br_|fps_|du_|sp_|so_)/;

/**
 * Converts any stored Cloudinary product image URL (including legacy `f_auto,q_auto` + `?_a=...` URLs
 * that return `Cache-Control: private` and `Vary: User-Agent`) into a single stable, crawlable,
 * `Cache-Control: public` 1000x1000 white-padded `.jpg` URL with the MYA watermark.
 *
 * Using the EXACT same public URL in `<img src>`, `og:image`, `twitter:image`, JSON-LD, and
 * `sitemap.xml` ensures Googlebot-Image indexes the product photo instead of falling back to the site logo.
 */
export function getPublicProductImageUrl(
    rawUrl?: string | null,
    options: { size?: number; watermark?: boolean } = {}
): string {
    const { size = 1000, watermark = true } = options;

    if (!rawUrl) {
        return `${SITE_URL}/mya-logo.png`;
    }

    const absoluteUrl = rawUrl.startsWith("http")
        ? rawUrl
        : `${SITE_URL}${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;

    if (!absoluteUrl.includes("res.cloudinary.com")) {
        return absoluteUrl;
    }

    try {
        const withoutQuery = absoluteUrl.split("?")[0];
        const marker = "/image/upload/";
        const uploadIndex = withoutQuery.indexOf(marker);
        if (uploadIndex === -1) return absoluteUrl;

        const baseCloudinary = withoutQuery.slice(0, uploadIndex + marker.length);
        const afterUpload = withoutQuery.slice(uploadIndex + marker.length);
        const segments = afterUpload.split("/");

        const publicIdSegments = segments.filter(
            (seg) => seg.length > 0 && !seg.includes(",") && !CLOUDINARY_TRANSFORM_PREFIX.test(seg)
        );

        if (publicIdSegments.length === 0) return absoluteUrl;

        const publicId = publicIdSegments.join("/").replace(/\.(jpg|jpeg|png|webp|avif|gif)$/i, "");
        const padTransform = `c_pad,w_${size},h_${size},b_white,q_85`;
        const watermarkSegment = watermark
            ? "/fl_relative,g_center,l_myaparts:watermark-logo,o_35,w_0.30"
            : "";

        return `${baseCloudinary}${padTransform}${watermarkSegment}/${publicId}.jpg`;
    } catch {
        return absoluteUrl;
    }
}
