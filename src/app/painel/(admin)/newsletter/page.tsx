import { db } from "@/lib/db";
import NewsletterTable from "@/components/admin/NewsletterTable";
import { Mail } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PainelNewsletterPage() {
    const subscribers = await db.newsletterSubscriber.findMany({
        orderBy: { createdAt: "desc" },
    });

    const serialized = subscribers.map((sub) => ({
        id: sub.id,
        email: sub.email,
        segment: sub.segment,
        createdAt: sub.createdAt.toISOString(),
    }));

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-[#121b33] tracking-tight flex items-center gap-2.5">
                        <Mail size={26} className="text-[#16a34a]" />
                        Newsletter &amp; Contatos B2B
                    </h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Lista de clientes cadastrados no site para envio de campanhas de lançamentos e promoções.
                    </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 shadow-xs shrink-0">
                    <span className="block text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                        Total de Inscritos
                    </span>
                    <span className="block text-2xl font-black text-[#121b33]">
                        {subscribers.length}
                    </span>
                </div>
            </div>

            <NewsletterTable initialSubscribers={serialized} />
        </div>
    );
}
