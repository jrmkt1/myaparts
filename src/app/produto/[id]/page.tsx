import { Metadata } from "next";
import { db } from "@/lib/db";
import { ArrowLeft, CheckCircle2, Package, Tag, Hash, ClipboardList, ArrowRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCartButton from "@/components/cart/AddToCartButton";
import ProductCard from "@/components/catalog/ProductCard";
import { SITE_URL, getPublicProductImageUrl } from "@/lib/utils/cloudinary";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;
    const decodedId = decodeURIComponent(id).trim();

    const product = await db.product.findFirst({
        where: {
            OR: [{ id: decodedId }, { part_number: decodedId }],
        },
        include: {
            brand: true,
            category: true,
            media: { orderBy: { isMain: "desc" }, take: 1 },
        },
    });

    if (!product) {
        return {
            title: "Peça Não Encontrada | MYA Parts",
            robots: { index: false, follow: false },
        };
    }

    const cleanName = product.name.trim();
    const cleanPn = product.part_number.trim();
    const secPn = product.part_number_sec?.trim();
    const cleanBrand = product.brand.name.trim();
    const cleanCategory = product.category.name.trim();

    const title = `${cleanName} - PN: ${cleanPn}${secPn ? ` / ${secPn}` : ""} | MYA Parts`;
    const description = `Peça para empilhadeira ${cleanName} (Part Number OEM: ${cleanPn}${secPn ? `, Cód. Secundário: ${secPn}` : ""}) - Marca ${cleanBrand}, ${cleanCategory}. Importação e distribuição direta MYA Parts com condições para revendedores e locadores.`;

    const mainMedia = product.media[0];
    const hasPhoto = Boolean(mainMedia?.url);
    const imageUrl = getPublicProductImageUrl(mainMedia?.url);

    const images = [
        {
            url: imageUrl,
            width: 1000,
            height: 1000,
            type: "image/jpeg",
            alt: `${cleanName} - Part Number ${cleanPn}`,
        },
    ];

    const keywords = [
        cleanName,
        cleanPn,
        cleanBrand,
        cleanCategory,
        "peças para empilhadeiras",
        "importadora de peças para empilhadeiras",
        "mya parts",
    ];
    if (secPn) {
        keywords.push(secPn);
    }

    const canonicalUrl = `${SITE_URL}/produto/${product.id}`;

    return {
        title,
        description,
        keywords,
        alternates: {
            canonical: canonicalUrl,
        },
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            type: "website",
            images,
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [imageUrl],
        },
        other: hasPhoto
            ? {
                  thumbnail: imageUrl,
              }
            : undefined,
    };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const decodedId = decodeURIComponent(id).trim();

    const product = await db.product.findFirst({
        where: {
            OR: [{ id: decodedId }, { part_number: decodedId }],
        },
        include: {
            category: true,
            brand: true,
            media: { orderBy: { order: "asc" } },
        },
    });

    if (!product) notFound();

    const relatedProducts = await db.product.findMany({
        where: {
            id: { not: product.id },
            OR: [{ categoryId: product.categoryId }, { brandId: product.brandId }],
        },
        include: {
            category: true,
            brand: true,
            media: { orderBy: { isMain: "desc" }, take: 1 },
        },
        orderBy: [{ media: { _count: "desc" } }, { createdAt: "desc" }],
        take: 4,
    });

    const cleanName = product.name.trim();
    const cleanPn = product.part_number.trim();
    const secPn = product.part_number_sec?.trim();
    const cleanBrand = product.brand.name.trim();
    const cleanCategory = product.category.name.trim();

    const mainMedia = product.media.find((m) => m.isMain) || product.media[0];
    const hasPhoto = Boolean(mainMedia?.url);
    const publicImageUrl = getPublicProductImageUrl(mainMedia?.url);
    const productUrl = `${SITE_URL}/produto/${product.id}`;
    const numericPrice = product.price ? Number(product.price) : 0;

    const cleanDescription =
        product.description?.trim() ||
        `Peça de reposição ${cleanName} (código OEM ${cleanPn}${secPn ? ` / ${secPn}` : ""}) para empilhadeiras ${cleanBrand} na linha de ${cleanCategory}. Solicite cotação direta da importadora MYA Parts.`;

    const productSchema: Record<string, unknown> = {
        "@type": "Product",
        "@id": `${productUrl}#product`,
        name: cleanName,
        image: [publicImageUrl],
        description: cleanDescription,
        sku: cleanPn,
        mpn: cleanPn,
        brand: {
            "@type": "Brand",
            name: cleanBrand,
        },
        category: cleanCategory,
        url: productUrl,
    };

    if (numericPrice > 0) {
        productSchema.offers = {
            "@type": "Offer",
            price: numericPrice.toFixed(2),
            priceCurrency: "BRL",
            availability: "https://schema.org/InStock",
            url: productUrl,
        };
    }

    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebPage",
                "@id": `${productUrl}#webpage`,
                url: productUrl,
                name: `${cleanName} - PN: ${cleanPn}`,
                primaryImageOfPage: {
                    "@id": `${productUrl}#primaryimage`,
                },
                mainEntity: {
                    "@id": `${productUrl}#product`,
                },
                breadcrumb: {
                    "@id": `${productUrl}#breadcrumb`,
                },
            },
            {
                "@type": "BreadcrumbList",
                "@id": `${productUrl}#breadcrumb`,
                itemListElement: [
                    {
                        "@type": "ListItem",
                        position: 1,
                        name: "Início",
                        item: SITE_URL,
                    },
                    {
                        "@type": "ListItem",
                        position: 2,
                        name: "Catálogo",
                        item: `${SITE_URL}/produtos`,
                    },
                    {
                        "@type": "ListItem",
                        position: 3,
                        name: cleanName,
                        item: productUrl,
                    },
                ],
            },
            {
                "@type": "ImageObject",
                "@id": `${productUrl}#primaryimage`,
                url: publicImageUrl,
                contentUrl: publicImageUrl,
                width: 1000,
                height: 1000,
                caption: `${cleanName} - Part Number ${cleanPn} - ${cleanBrand}`,
            },
            productSchema,
        ],
    };

    const specsRows = [
        { label: "Peça / Componente", value: cleanName },
        { label: "Part Number (OEM)", value: cleanPn, mono: true },
        ...(secPn ? [{ label: "Código Secundário / Referência Cruzada", value: secPn, mono: true }] : []),
        { label: "Marca / Compatibilidade", value: cleanBrand },
        { label: "Sistema / Categoria", value: cleanCategory },
        ...(product.weight?.trim() ? [{ label: "Peso Aproximado", value: product.weight.trim() }] : []),
        { label: "Fornecimento", value: "Importação e Distribuição Direta (Revendedores, Locadores, Oficinas e Frotistas)" },
        { label: "Atendimento / Cotação", value: "WhatsApp (19) 97144-1580 · contato@myaparts.com.br · Araras/SP" },
    ];

    return (
        <div className="min-h-[70vh] font-sans">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-8">
                <div>
                    {/* Breadcrumb */}
                    <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs font-bold text-industrial-400 uppercase tracking-widest">
                        <Link href="/" className="hover:text-action transition-colors">
                            Início
                        </Link>
                        <span>/</span>
                        <Link href="/produtos" className="hover:text-action transition-colors">
                            Catálogo
                        </Link>
                        <span>/</span>
                        <span className="text-industrial-600 truncate max-w-[220px]">{cleanName}</span>
                    </nav>

                    {/* Back button */}
                    <Link
                        href="/produtos"
                        className="inline-flex items-center gap-2 text-sm font-bold text-industrial-500 hover:text-action transition-colors mb-5 group"
                    >
                        <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
                        Voltar ao Catálogo
                    </Link>

                    {/* Main card with Schema.org Product Microdata + itemProp="image" directly on the primary <img> */}
                    <article
                        itemScope
                        itemType="https://schema.org/Product"
                        className="bg-white rounded-[2px] border border-slate-200 shadow-xs overflow-hidden"
                    >
                        <meta itemProp="mpn" content={cleanPn} />
                        <link itemProp="url" href={productUrl} />

                        <div className="grid grid-cols-1 lg:grid-cols-2">
                            {/* Image panel — renders the first-party www.myaparts.com.br/fotos-produtos/...jpg URL */}
                            <div className="bg-white flex items-center justify-center p-6 md:p-10 border-b lg:border-b-0 lg:border-r border-slate-200 min-h-[320px] md:min-h-[480px] relative">
                                {hasPhoto ? (
                                    <img
                                        itemProp="image"
                                        src={publicImageUrl}
                                        alt={`${cleanName} - Part Number ${cleanPn}`}
                                        width={1000}
                                        height={1000}
                                        fetchPriority="high"
                                        decoding="sync"
                                        className="w-full h-auto max-w-[480px] max-h-[480px] object-contain"
                                    />
                                ) : (
                                    <div className="flex flex-col items-center justify-center text-slate-300 gap-3">
                                        <Package size={96} />
                                        <span className="font-extrabold tracking-widest uppercase text-sm text-slate-400">
                                            Sem Foto Disponível
                                        </span>
                                    </div>
                                )}

                                {product.media.length > 1 && (
                                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                                        {product.media.map((m) => (
                                            <div
                                                key={m.id}
                                                className={`w-2 h-2 rounded-full transition-all ${
                                                    m.isMain ? "bg-[#121b33] scale-125" : "bg-slate-300"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Details panel */}
                            <div className="p-6 md:p-10 flex flex-col justify-between gap-6">
                                {/* Tags */}
                                <div className="flex flex-wrap gap-2">
                                    <Link
                                        href={`/busca?q=${encodeURIComponent(cleanBrand)}`}
                                        itemProp="brand"
                                        itemScope
                                        itemType="https://schema.org/Brand"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] text-xs font-extrabold bg-[#121b33] text-white uppercase tracking-widest hover:bg-[#1a264a] transition-colors"
                                    >
                                        <span itemProp="name">{cleanBrand}</span>
                                    </Link>
                                    <Link
                                        href={`/busca?q=${encodeURIComponent(cleanCategory)}`}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] text-xs font-extrabold bg-slate-100 text-slate-700 uppercase tracking-widest border border-slate-200 hover:border-[#121b33] transition-colors"
                                    >
                                        <Tag size={10} />
                                        <span itemProp="category">{cleanCategory}</span>
                                    </Link>
                                </div>

                                {/* Title */}
                                <div>
                                    <h1
                                        itemProp="name"
                                        className="text-2xl md:text-3xl font-extrabold text-[#121b33] tracking-tight leading-tight"
                                    >
                                        {cleanName}
                                    </h1>

                                    <p itemProp="description" className="text-slate-600 text-sm leading-relaxed mt-3">
                                        {cleanDescription}
                                    </p>
                                </div>

                                {/* Part Numbers */}
                                <div className="bg-slate-50 border border-slate-200 rounded-[2px] p-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1.5">
                                                <Hash size={10} />
                                                Part Number (OEM)
                                            </p>
                                            <p itemProp="sku" className="text-xl font-mono font-extrabold text-[#121b33]">
                                                {cleanPn}
                                            </p>
                                        </div>
                                        {secPn && (
                                            <div>
                                                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1.5">
                                                    <Hash size={10} />
                                                    Cód. Secundário
                                                </p>
                                                <p className="text-xl font-mono text-slate-700 font-bold">
                                                    {secPn}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Benefits */}
                                <ul className="space-y-2">
                                    {[
                                        "Importação e Distribuição Direta MYA Parts",
                                        `Compatibilidade Verificada (${cleanBrand} · ${cleanCategory})`,
                                        "Preços exclusivos para revendedores, locadores e frotistas",
                                    ].map((benefit) => (
                                        <li key={benefit} className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
                                            <CheckCircle2 className="text-[#16a34a] shrink-0" size={16} />
                                            {benefit}
                                        </li>
                                    ))}
                                </ul>

                                {/* CTAs */}
                                <div className="space-y-3 pt-2 border-t border-slate-200">
                                    <AddToCartButton
                                        product={{
                                            id: product.id,
                                            name: cleanName,
                                            part_number: cleanPn,
                                            brand: cleanBrand,
                                            image: hasPhoto ? publicImageUrl : undefined,
                                        }}
                                    />

                                    <a
                                        href={`https://wa.me/5519971441580?text=${encodeURIComponent(
                                            `Olá, vim do site MYA Parts e tenho interesse nesta peça:\n\n*${cleanName}*\n*Part Number:* ${cleanPn}\n\nGostaria de saber o valor e disponibilidade.`
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-[2px] font-extrabold text-sm uppercase tracking-widest text-white bg-[#16a34a] hover:bg-[#15803d] transition-colors shadow-sm"
                                    >
                                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                                        </svg>
                                        Cotar pelo WhatsApp
                                    </a>
                                </div>
                            </div>
                        </div>
                    </article>
                </div>

                {/* Structured Technical Specifications */}
                <section aria-labelledby="specs-heading" className="bg-white rounded-[2px] border border-slate-200 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
                        <ClipboardList size={16} className="text-[#121b33]" />
                        <h2 id="specs-heading" className="text-sm font-extrabold text-[#121b33] uppercase tracking-wider">
                            Ficha Técnica &amp; Especificações
                        </h2>
                    </div>
                    <dl className="divide-y divide-slate-100">
                        {specsRows.map((row) => (
                            <div key={row.label} className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm">
                                <dt className="font-bold text-slate-500 text-xs uppercase tracking-wider self-center">
                                    {row.label}
                                </dt>
                                <dd
                                    className={`sm:col-span-2 text-slate-900 font-semibold ${
                                        row.mono ? "font-mono font-extrabold text-[#121b33]" : ""
                                    }`}
                                >
                                    {row.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>

                {/* Related Products */}
                {relatedProducts.length > 0 && (
                    <section aria-labelledby="related-heading" className="pt-2">
                        <div className="flex items-center justify-between gap-4 mb-4">
                            <h2 id="related-heading" className="text-lg md:text-xl font-extrabold text-[#121b33] uppercase tracking-tight">
                                Peças Relacionadas ({cleanCategory})
                            </h2>
                            <Link
                                href="/produtos"
                                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#121b33] hover:text-[#16a34a] uppercase tracking-wider transition-colors shrink-0"
                            >
                                Ver Catálogo
                                <ArrowRight size={14} />
                            </Link>
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
                            {relatedProducts.map((item) => (
                                <ProductCard
                                    key={item.id}
                                    id={item.id}
                                    name={item.name}
                                    part_number={item.part_number}
                                    brand={item.brand}
                                    category={item.category}
                                    media={item.media}
                                />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
