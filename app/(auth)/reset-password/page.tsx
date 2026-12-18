"use client";

import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useResetPasswordForm } from "@/hooks/auth/use-auth-forms";
import { cn } from "@/lib/utils";
import { AuthPasswordField, AuthRootError } from "../auth-form-primitives";
import { authSubmitStyle } from "../auth-form-styles";
import { RecoveryHeading, RecoveryStartOver } from "../recovery-content";

export default function ResetPasswordPage() {
  const { form, recovery, completed, onSubmit } = useResetPasswordForm();

  if (completed) {
    return (
      <div className="space-y-6 text-center">
        <RecoveryHeading title="Kata sandi berhasil diperbarui">
          Anda bisa masuk kembali menggunakan kata sandi baru.
        </RecoveryHeading>
        <Link href="/login" replace className={cn(buttonVariants(), authSubmitStyle)}>Kembali ke login</Link>
      </div>
    );
  }

  if (!recovery?.verified) return <RecoveryStartOver />;

  const { email } = recovery;

  return (
    <div className="space-y-6">
      <RecoveryHeading title="Buat kata sandi baru">
        Buat kata sandi baru untuk <strong className="text-(--home-ink)">{email}</strong>.
      </RecoveryHeading>
      <Form {...form}>
        <form noValidate className="space-y-4" onSubmit={onSubmit}>
          <AuthPasswordField
            control={form.control}
            name="password"
            label="Kata sandi baru"
            autoComplete="new-password"
            placeholder="Minimal 6 karakter"
          />
          <AuthPasswordField
            control={form.control}
            name="confirmPassword"
            label="Ulangi kata sandi baru"
            autoComplete="new-password"
            placeholder="Ketik kembali kata sandi baru"
          />
          <AuthRootError message={form.formState.errors.root?.message} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="submit" disabled={form.formState.isSubmitting} className={authSubmitStyle}>
              {form.formState.isSubmitting ? "Menyimpan..." : "Simpan kata sandi"}
            </Button>
            <Link href="/forgot-password" className="text-sm font-semibold text-(--home-accent) hover:underline">
              Minta kode baru
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
