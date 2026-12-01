import { SITE_URL } from "@/lib/utils/cloudinary";

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || "8f3c9b2e4a714d60a5c8f1e29d4b7a3c";
const MAX_URLS_PER_BATCH = 10000;

function toAbsoluteSiteUrl(pathOrUrl: string): string {
    if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
        return pathOrUrl;
    }
    const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
    return `${SITE_URL}${normalizedPath}`;
}

/**
 * Notifies IndexNow (Bing, DuckDuckGo, Yandex, ChatGPT/Copilot search) whenever product pages
 * are created, updated, deleted, or imported in bulk.
 * Fails gracefully so it never blocks admin product operations.
 */
export async function notifyIndexNow(pathsOrUrls: string[]): Promise<{ ok: boolean; submitted: number }> {
    const uniqueUrls = Array.from(
        new Set(pathsOrUrls.filter(Boolean).map(toAbsoluteSiteUrl))
    );

    if (uniqueUrls.length === 0) {
        return { ok: true, submitted: 0 };
    }

    const host = new URL(SITE_URL).host;
    const keyLocation = `${SITE_URL}/${INDEXNOW_KEY}.txt`;
    let submitted = 0;

    try {
        for (let i = 0; i < uniqueUrls.length; i += MAX_URLS_PER_BATCH) {
            const batch = uniqueUrls.slice(i, i + MAX_URLS_PER_BATCH);
            const response = await fetch(INDEXNOW_ENDPOINT, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json; charset=utf-8",
                },
                body: JSON.stringify({
                    host,
                    key: INDEXNOW_KEY,
                    keyLocation,
                    urlList: batch,
                }),
                signal: AbortSignal.timeout(4000),
            });

            if (response.ok || response.status === 202) {
                submitted += batch.length;
            } else {
                console.warn("[INDEXNOW_WARN]", response.status, await response.text().catch(() => ""));
            }
        }

        return { ok: submitted > 0, submitted };
    } catch (error) {
        console.warn("[INDEXNOW_ERROR]", error);
        return { ok: false, submitted };
    }
}
