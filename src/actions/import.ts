"use server";

import { db } from "@/lib/db";
import * as xlsx from "xlsx";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { notifyIndexNow } from "@/lib/seo/indexnow";

export async function importProductsAction(formData: FormData) {
    try {
        const session = await auth();
        if (!session || session.user.role !== "ADMIN") {
            return { error: "Não autorizado." };
        }

        const file = formData.get("file") as File;
        if (!file) {
            return { error: "Nenhum arquivo enviado." };
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const workbook = xlsx.read(buffer, { type: "buffer" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        const data = xlsx.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

        if (data.length === 0) {
            return { error: "A planilha está vazia ou num formato inválido." };
        }

        let successCount = 0;
        let errorCount = 0;
        const importedProductPaths: string[] = [];

        for (const row of data) {
            try {
                const name = row["Nome"] || row["name"] || row["Descrição"] || row["description"];
                const pn = row["Part Number"] || row["PN"] || row["part_number"];
                const brandName = String(row["Marca"] || row["brand"] || "Genérica");
                const catName = String(row["Categoria"] || row["category"] || "Peças de Reposição");
                const desc = row["Descrição Longa"] || row["Detalhes"] || null;
                const pnSec = row["Código Secundário"] || null;

                if (!name || !pn) {
                    errorCount++;
                    continue;
                }

                const catSlug = catName.toLowerCase().replace(/[^a-z0-9]/g, "-");
                const category = await db.category.upsert({
                    where: { slug: catSlug },
                    update: {},
                    create: { name: catName, slug: catSlug },
                });

                const brandSlug = brandName.toLowerCase().replace(/[^a-z0-9]/g, "-");
                const brand = await db.brand.upsert({
                    where: { slug: brandSlug },
                    update: {},
                    create: { name: brandName, slug: brandSlug },
                });

                const cleanPn = String(pn).replace(/[-.\s+_]/g, "").toUpperCase();

                const saved = await db.product.upsert({
                    where: { part_number: String(pn) },
                    update: {
                        name: String(name),
                        categoryId: category.id,
                        brandId: brand.id,
                        description: desc ? String(desc) : undefined,
                        part_number_sec: pnSec ? String(pnSec) : undefined,
                        clean_part_number: cleanPn,
                    },
                    create: {
                        name: String(name),
                        part_number: String(pn),
                        clean_part_number: cleanPn,
                        categoryId: category.id,
                        brandId: brand.id,
                        description: desc ? String(desc) : null,
                        part_number_sec: pnSec ? String(pnSec) : null,
                    },
                });

                importedProductPaths.push(`/produto/${saved.id}`);
                successCount++;
            } catch (err) {
                console.error("Erro na linha:", row, err);
                errorCount++;
            }
        }

        revalidatePath("/");
        revalidatePath("/produtos");
        revalidatePath("/busca");
        revalidatePath("/sitemap.xml");
        revalidatePath("/painel/produtos");

        if (importedProductPaths.length > 0) {
            await notifyIndexNow([...importedProductPaths, "/produtos", "/"]);
        }

        return {
            success: true,
            message: `Importação concluída: ${successCount} salvos, ${errorCount} erros.`,
        };
    } catch (e) {
        console.error("[IMPORT_ERROR]", e);
        return { error: "Erro fatal ao ler o arquivo Excel." };
    }
}
