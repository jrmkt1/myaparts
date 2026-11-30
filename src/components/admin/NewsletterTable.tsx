"use client";

import { useMemo, useState, useTransition } from "react";
import * as xlsx from "xlsx";
import { Download, Trash2, Search, Copy, Check, Mail, FileSpreadsheet } from "lucide-react";
import { deleteNewsletterSubscriberAction } from "@/actions/newsletter";

export interface SerializedSubscriber {
    id: string;
    email: string;
    segment: string | null;
    createdAt: string;
}

const SEGMENT_FILTERS = ["Todos", "Revendedor", "Locador", "Oficina", "Frotista"] as const;

export default function NewsletterTable({ initialSubscribers }: { initialSubscribers: SerializedSubscriber[] }) {
    const [subscribers, setSubscribers] = useState<SerializedSubscriber[]>(initialSubscribers);
    const [segmentFilter, setSegmentFilter] = useState<string>("Todos");
    const [searchQuery, setSearchQuery] = useState("");
    const [copied, setCopied] = useState(false);
    const [isPending, startTransition] = useTransition();

    const filtered = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return subscribers.filter((sub) => {
            const matchesSegment =
                segmentFilter === "Todos" || (sub.segment || "Não informado") === segmentFilter;
            const matchesSearch = !q || sub.email.toLowerCase().includes(q);
            return matchesSegment && matchesSearch;
        });
    }, [subscribers, segmentFilter, searchQuery]);

    const formatDate = (iso: string) =>
        new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "short",
            timeStyle: "short",
        }).format(new Date(iso));

    const handleExportExcel = () => {
        const rows = filtered.map((sub) => ({
            "E-mail": sub.email,
            Perfil: sub.segment || "Não informado",
            "Data de Cadastro": formatDate(sub.createdAt),
        }));
        const ws = xlsx.utils.json_to_sheet(rows);
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, "Newsletter");
        const suffix = segmentFilter === "Todos" ? "todos" : segmentFilter.toLowerCase();
        xlsx.writeFile(wb, `newsletter-myaparts-${suffix}.xlsx`);
    };

    const handleExportCsv = () => {
        const header = "Email,Perfil,Data de Cadastro\n";
        const body = filtered
            .map((sub) => `"${sub.email}","${sub.segment || "Não informado"}","${formatDate(sub.createdAt)}"`)
            .join("\n");
        const blob = new Blob(["\uFEFF" + header + body], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const suffix = segmentFilter === "Todos" ? "todos" : segmentFilter.toLowerCase();
        link.href = url;
        link.download = `newsletter-myaparts-${suffix}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleCopyEmails = async () => {
        if (filtered.length === 0) return;
        await navigator.clipboard.writeText(filtered.map((s) => s.email).join(", "));
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    };

    const handleDelete = (id: string, email: string) => {
        if (!window.confirm(`Remover "${email}" da lista de newsletter?`)) return;
        startTransition(async () => {
            const res = await deleteNewsletterSubscriberAction(id);
            if (res.success) {
                setSubscribers((prev) => prev.filter((item) => item.id !== id));
            }
        });
    };

    return (
        <div className="space-y-5">
            {/* Toolbar */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
                <div className="flex flex-wrap items-center gap-2">
                    {SEGMENT_FILTERS.map((seg) => {
                        const active = segmentFilter === seg;
                        const count =
                            seg === "Todos"
                                ? subscribers.length
                                : subscribers.filter((s) => s.segment === seg).length;
                        return (
                            <button
                                key={seg}
                                type="button"
                                onClick={() => setSegmentFilter(seg)}
                                className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                                    active
                                        ? "bg-[#121b33] text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                            >
                                {seg} ({count})
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 sm:w-56">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar e-mail..."
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-[#121b33]"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={handleCopyEmails}
                        disabled={filtered.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 rounded-md text-xs font-bold transition-colors cursor-pointer"
                    >
                        {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                        {copied ? "Copiado!" : "Copiar E-mails"}
                    </button>

                    <button
                        type="button"
                        onClick={handleExportCsv}
                        disabled={filtered.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-md text-xs font-bold transition-colors cursor-pointer"
                    >
                        <Download size={14} />
                        CSV
                    </button>

                    <button
                        type="button"
                        onClick={handleExportExcel}
                        disabled={filtered.length === 0}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-50 text-white rounded-md text-xs font-bold transition-colors cursor-pointer"
                    >
                        <FileSpreadsheet size={14} />
                        Exportar Excel
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                {filtered.length === 0 ? (
                    <div className="p-12 text-center">
                        <Mail size={32} className="text-slate-300 mx-auto mb-3" />
                        <p className="text-sm font-bold text-slate-700">Nenhum e-mail encontrado</p>
                        <p className="text-xs text-slate-400 mt-1">
                            Os contatos cadastrados na seção de Newsletter do site aparecerão aqui automaticamente.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                    <th className="py-3.5 px-5">E-mail</th>
                                    <th className="py-3.5 px-5">Perfil</th>
                                    <th className="py-3.5 px-5">Data de Cadastro</th>
                                    <th className="py-3.5 px-5 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                                {filtered.map((sub) => (
                                    <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="py-3.5 px-5 font-bold text-slate-900">{sub.email}</td>
                                        <td className="py-3.5 px-5">
                                            <span className="inline-flex px-2.5 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wider bg-slate-100 text-[#121b33]">
                                                {sub.segment || "Não informado"}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-5 text-xs text-slate-500 font-medium">
                                            {formatDate(sub.createdAt)}
                                        </td>
                                        <td className="py-3.5 px-5 text-right">
                                            <button
                                                type="button"
                                                disabled={isPending}
                                                onClick={() => handleDelete(sub.id, sub.email)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                            >
                                                <Trash2 size={14} />
                                                Excluir
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
