"use server";

import { db } from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const ALLOWED_SEGMENTS = ["Revendedor", "Locador", "Oficina", "Frotista"] as const;

const subscribeSchema = z.object({
    email: z.string().trim().toLowerCase().email("Informe um endereço de e-mail válido."),
    segment: z.string().trim().optional(),
});

export interface NewsletterActionState {
    success?: boolean;
    message?: string;
    error?: string;
}

export async function subscribeNewsletterAction(
    _prevState: NewsletterActionState | undefined,
    formData: FormData
): Promise<NewsletterActionState> {
    try {
        const rawEmail = String(formData.get("email") ?? "");
        const rawSegment = String(formData.get("segment") ?? "").trim();

        const parsed = subscribeSchema.safeParse({
            email: rawEmail,
            segment: rawSegment || undefined,
        });

        if (!parsed.success) {
            return {
                error: "Informe um e-mail válido no formato nome@empresa.com.br.",
            };
        }

        const { email } = parsed.data;
        const segment = ALLOWED_SEGMENTS.includes(rawSegment as (typeof ALLOWED_SEGMENTS)[number])
            ? rawSegment
            : null;

        const existing = await db.newsletterSubscriber.findUnique({
            where: { email },
        });

        if (existing) {
            if (segment && existing.segment !== segment) {
                await db.newsletterSubscriber.update({
                    where: { email },
                    data: { segment },
                });
                revalidatePath("/painel/newsletter");
            }
            return {
                success: true,
                message: "Este e-mail já está cadastrado na nossa lista de novidades e ofertas.",
            };
        }

        await db.newsletterSubscriber.create({
            data: {
                email,
                segment,
            },
        });

        revalidatePath("/painel/newsletter");

        return {
            success: true,
            message: "E-mail cadastrado com sucesso! Você receberá nossos lançamentos e condições especiais.",
        };
    } catch (error) {
        console.error("[NEWSLETTER_SUBSCRIBE_ERROR]", error);
        return {
            error: "Não foi possível concluir o cadastro agora. Tente novamente em instantes.",
        };
    }
}

export async function deleteNewsletterSubscriberAction(id: string) {
    try {
        const session = await auth();
        if (!session || session.user.role !== "ADMIN") {
            return { error: "Não autorizado." };
        }

        await db.newsletterSubscriber.delete({
            where: { id },
        });

        revalidatePath("/painel/newsletter");
        return { success: true };
    } catch (error) {
        console.error("[NEWSLETTER_DELETE_ERROR]", error);
        return { error: "Erro ao remover e-mail cadastrado." };
    }
}
