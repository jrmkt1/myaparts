"use client";

import { useActionState, useId, useRef, useState } from "react";
import { Mail, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { subscribeNewsletterAction, type NewsletterActionState } from "@/actions/newsletter";

const SEGMENTS = [
    { value: "Revendedor", label: "Revendedor" },
    { value: "Locador", label: "Locador" },
    { value: "Oficina", label: "Oficina / Manutenção" },
    { value: "Frotista", label: "Frotista / Empresa" },
] as const;

export default function NewsletterSection() {
    const [state, formAction, isPending] = useActionState<NewsletterActionState | undefined, FormData>(
        subscribeNewsletterAction,
        undefined
    );
    const [selectedSegment, setSelectedSegment] = useState<string>("Revendedor");
    const [emailInvalid, setEmailInvalid] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);

    const emailId = useId();
    const hintId = useId();
    const errorId = useId();
    const emailInputRef = useRef<HTMLInputElement>(null);

    const syncEmailValidity = (el: HTMLInputElement, forceCheck = false) => {
        if (!forceCheck && !hasInteracted) return;
        const invalid = el.matches(":user-invalid") || !el.validity.valid;
        setEmailInvalid(invalid);
    };

    const showInlineError = emailInvalid || Boolean(state?.error);

    return (
        <section
            aria-labelledby="newsletter-heading"
            className="bg-[#121b33] border-t border-[#1e2f56] text-white"
        >
            <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Left copy */}
                    <div className="lg:col-span-6 space-y-2.5">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-white/10 border border-white/15 rounded-[2px] text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
                            <Mail size={12} />
                            Lista VIP de Importação &amp; Ofertas
                        </div>
                        <h2
                            id="newsletter-heading"
                            className="text-xl md:text-2xl font-extrabold tracking-tight text-white uppercase"
                        >
                            Receba Lançamentos e Tabelas Promocionais
                        </h2>
                        <p className="text-slate-300 text-xs md:text-sm leading-relaxed max-w-xl">
                            Cadastre seu e-mail para receber em primeira mão novas chegadas de importação, lotes promocionais e condições exclusivas para revendedores e locadores.
                        </p>
                    </div>

                    {/* Right form */}
                    <div className="lg:col-span-6">
                        {state?.success ? (
                            <div
                                role="status"
                                aria-live="polite"
                                className="bg-emerald-950/60 border border-emerald-500/40 rounded-[2px] p-5 flex items-start gap-3"
                            >
                                <CheckCircle2 size={20} className="text-emerald-400 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <p className="text-sm font-extrabold text-white">Cadastro confirmado!</p>
                                    <p className="text-xs text-emerald-200 leading-relaxed">{state.message}</p>
                                </div>
                            </div>
                        ) : (
                            <form
                                action={formAction}
                                noValidate
                                onSubmit={(e) => {
                                    const input = emailInputRef.current;
                                    if (input && !input.validity.valid) {
                                        e.preventDefault();
                                        setHasInteracted(true);
                                        setEmailInvalid(true);
                                        input.focus();
                                    }
                                }}
                                className="space-y-3.5"
                            >
                                {/* Segment selector */}
                                <fieldset className="space-y-1.5">
                                    <legend className="text-[10px] font-extrabold uppercase tracking-widest text-slate-300">
                                        Seu perfil de compra:
                                    </legend>
                                    <div className="flex flex-wrap gap-2">
                                        {SEGMENTS.map((seg) => {
                                            const active = selectedSegment === seg.value;
                                            return (
                                                <label
                                                    key={seg.value}
                                                    className={`cursor-pointer px-3 py-1.5 rounded-[2px] text-[11px] font-extrabold uppercase tracking-wider border transition-colors ${
                                                        active
                                                            ? "bg-white text-[#121b33] border-white"
                                                            : "bg-white/5 text-slate-200 border-white/20 hover:bg-white/15"
                                                    }`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="segment"
                                                        value={seg.value}
                                                        checked={active}
                                                        onChange={() => setSelectedSegment(seg.value)}
                                                        className="sr-only"
                                                    />
                                                    {seg.label}
                                                </label>
                                            );
                                        })}
                                    </div>
                                </fieldset>

                                {/* Email field + submit */}
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between">
                                        <label
                                            htmlFor={emailId}
                                            className="text-[10px] font-extrabold uppercase tracking-widest text-slate-300"
                                        >
                                            E-mail comercial
                                        </label>
                                        <span id={hintId} className="text-[10px] text-slate-400">
                                            Ex: compras@empresa.com.br
                                        </span>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-2.5">
                                        <input
                                            ref={emailInputRef}
                                            id={emailId}
                                            name="email"
                                            type="email"
                                            required
                                            autoComplete="email"
                                            placeholder="Digite seu melhor e-mail..."
                                            aria-invalid={showInlineError ? "true" : "false"}
                                            aria-describedby={showInlineError ? `${hintId} ${errorId}` : hintId}
                                            onBlur={(e) => {
                                                if (e.currentTarget.value.trim().length > 0) {
                                                    setHasInteracted(true);
                                                    syncEmailValidity(e.currentTarget, true);
                                                }
                                            }}
                                            onChange={(e) => {
                                                if (hasInteracted) {
                                                    syncEmailValidity(e.currentTarget, true);
                                                }
                                            }}
                                            className="newsletter-email-input flex-1 px-4 py-3 bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium rounded-[2px] border-2 border-transparent focus:outline-none focus:border-emerald-400 transition-colors"
                                        />
                                        <button
                                            type="submit"
                                            disabled={isPending}
                                            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 text-white rounded-[2px] font-extrabold text-xs md:text-sm uppercase tracking-wider transition-colors shrink-0 shadow-md cursor-pointer"
                                        >
                                            {isPending ? "Salvando..." : "Cadastrar"}
                                            {!isPending && <ArrowRight size={15} />}
                                        </button>
                                    </div>

                                    {showInlineError && (
                                        <p
                                            id={errorId}
                                            role="alert"
                                            className="flex items-center gap-1.5 text-xs font-semibold text-red-300 pt-1"
                                        >
                                            <AlertCircle size={13} aria-hidden="true" />
                                            <span>
                                                Erro: {state?.error || "Informe um e-mail válido no formato compras@empresa.com.br."}
                                            </span>
                                        </p>
                                    )}
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
