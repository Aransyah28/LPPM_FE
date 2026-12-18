"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useLoginForm } from "@/hooks/auth/use-auth-forms";
import { AuthPageHeader, AuthPasswordField, AuthTextField } from "../auth-form-primitives";
import { authSubmitStyle } from "../auth-form-styles";

export default function LoginPage() {
  const { form, onSubmit } = useLoginForm();

  return (
    <div className="space-y-5">
      <AuthPageHeader
        title="Masuk ke LPPM Store"
        subtitle="Gunakan email dan kata sandi akun Anda."
      />
      <Form {...form}>
        <form noValidate className="space-y-4" onSubmit={onSubmit}>
          <AuthTextField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            messageClassName="min-h-0"
          />
          <AuthPasswordField
            control={form.control}
            name="password"
            label="Kata sandi"
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            messageClassName="min-h-0"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className={authSubmitStyle}
            >
              {form.formState.isSubmitting ? "Memproses..." : "Masuk"}
            </Button>
            <Link href="/forgot-password" className="text-sm font-medium text-(--home-accent) hover:underline">
              Lupa kata sandi?
            </Link>
          </div>
        </form>
      </Form>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--home-line) pt-4">
        <p className="text-sm text-(--home-muted)">Belum punya akun?</p>
        <Link href="/register" className="inline-flex min-h-10 items-center rounded-sm border border-(--home-accent) px-4 text-sm font-semibold text-(--home-accent) hover:bg-(--home-paper)">
          Daftar akun
        </Link>
      </div>
    </div>
  );
}
