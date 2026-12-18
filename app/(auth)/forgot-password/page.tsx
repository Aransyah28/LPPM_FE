"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useForgotPasswordForm } from "@/hooks/auth/use-auth-forms";
import { AuthRootError, AuthTextField } from "../auth-form-primitives";
import { authSubmitStyle } from "../auth-form-styles";
import { RecoveryHeading } from "../recovery-content";

export default function ForgotPasswordPage() {
  const { form, onSubmit } = useForgotPasswordForm();

  return (
    <div className="space-y-6">
      <RecoveryHeading title="Lupa kata sandi?">
        Masukkan email akun Anda untuk meminta kode verifikasi.
      </RecoveryHeading>
      <Form {...form}>
        <form noValidate className="space-y-4" onSubmit={onSubmit}>
          <AuthTextField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
          />
          <AuthRootError message={form.formState.errors.root?.message} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="submit" disabled={form.formState.isSubmitting} className={authSubmitStyle}>
              {form.formState.isSubmitting ? "Memproses..." : "Minta kode"}
            </Button>
            <Link href="/login" className="text-sm font-semibold text-(--home-accent) hover:underline">
              Kembali ke login
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
