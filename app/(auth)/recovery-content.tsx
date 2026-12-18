import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { authSubmitStyle } from "./auth-form-styles";

export function RecoveryHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2 text-center">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="break-words text-sm leading-relaxed text-(--home-muted)">{children}</p>
    </div>
  );
}

export function RecoveryStartOver() {
  return (
    <div className="space-y-6 text-center">
      <RecoveryHeading title="Mulai ulang pemulihan">
        Minta kode verifikasi baru untuk melanjutkan pengaturan ulang kata sandi.
      </RecoveryHeading>
      <Link href="/forgot-password" className={cn(buttonVariants(), authSubmitStyle)}>Minta kode baru</Link>
    </div>
  );
}
