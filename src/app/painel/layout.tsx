import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
    title: "Painel Administrativo | MYA Parts",
    robots: {
        index: false,
        follow: false,
    },
};

export default function PainelRootLayout({ children }: { children: ReactNode }) {
    return children;
}
