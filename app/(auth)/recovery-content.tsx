import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AuthPageHeader } from "./auth-form-primitives";
import { authSubmitStyle } from "./auth-form-styles";

export function RecoveryHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <AuthPageHeader
      title={title}
      subtitle={children}
      subtitleClassName="break-words leading-relaxed"
    />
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
