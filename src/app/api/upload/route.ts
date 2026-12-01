import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { v2 as cloudinary } from "cloudinary";

export async function POST(req: NextRequest) {
    try {
        const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
        const apiKey = process.env.CLOUDINARY_API_KEY;
        const apiSecret = process.env.CLOUDINARY_API_SECRET;

        if (!cloudName || !apiKey || !apiSecret) {
            console.error("[UPLOAD] Variáveis Cloudinary ausentes:", {
                cloudName: !!cloudName,
                apiKey: !!apiKey,
                apiSecret: !!apiSecret,
            });
            return NextResponse.json(
                { error: "Configuração do Cloudinary incompleta. Verifique as variáveis de ambiente." },
                { status: 500 }
            );
        }

        cloudinary.config({
            cloud_name: cloudName,
            api_key: apiKey,
            api_secret: apiSecret,
        });

        const session = await auth();
        if (!session || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
        }

        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "Nenhum arquivo recebido." }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const base64 = buffer.toString("base64");
        const mimeType = file.type || "image/png";
        const dataUri = `data:${mimeType};base64,${base64}`;

        const result = await cloudinary.uploader.upload(dataUri, {
            folder: "myaparts/produtos",
            resource_type: "image",
        });

        // Public, cacheable 1000x1000 white-padded JPEG URL with MYA watermark (no f_auto, no ?_a= signature)
        const watermarkedUrl = cloudinary.url(result.public_id, {
            secure: true,
            format: "jpg",
            analytics: false,
            transformation: [
                { crop: "pad", width: 1000, height: 1000, background: "white", quality: 85 },
                {
                    overlay: "myaparts:watermark-logo",
                    width: "0.30",
                    flags: "relative",
                    opacity: 35,
                    gravity: "center",
                },
            ],
        });

        return NextResponse.json({ success: true, url: watermarkedUrl });
    } catch (error: unknown) {
        console.error("[UPLOAD_CLOUDINARY_ERROR]", error);
        const message = error instanceof Error ? error.message : "Erro desconhecido";
        return NextResponse.json(
            { error: `Falha no upload: ${message}` },
            { status: 500 }
        );
    }
}
