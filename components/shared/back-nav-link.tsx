"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";

type BackNavLinkProps = {
    href: string;
    label?: string;
    className?: string;
};

export function BackNavLink({ href, label = "Kembali", className }: BackNavLinkProps) {
    const router = useRouter();

    const handleBack = () => {
        if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
            return;
        }

        router.push(href);
    };

    return (
        <button
            type="button"
            onClick={handleBack}
            aria-label={label}
            title={label}
            className={cn(
                "inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900",
                className
            )}
        >
            <ArrowLeft className="size-4" aria-hidden="true" />
        </button>
    );
}