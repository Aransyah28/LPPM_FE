"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useRegisterForm } from "@/hooks/auth/use-auth-forms";
import { AuthPageHeader, AuthPasswordField, AuthRootError, AuthTextField } from "../auth-form-primitives";
import { authFieldStyle, authSubmitStyle } from "../auth-form-styles";

export default function RegisterPage() {
  const { form, onSubmit } = useRegisterForm();

  return (
    <div className="space-y-5">
      <AuthPageHeader title="Daftar akun LPPM Store" />
      <Form {...form}>
        <form noValidate className="space-y-4" onSubmit={onSubmit}>
          <AuthTextField
            control={form.control}
            name="nama"
            label="Nama lengkap"
            autoComplete="name"
            placeholder="Masukkan nama lengkap"
          />
          <FormField
            control={form.control}
            name="alamat"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Alamat</FormLabel>
                <FormControl>
                  <Textarea
                    autoComplete="street-address"
                    placeholder="Contoh: Jl. Melati No. 10, Kelurahan Sukamaju"
                    className={`min-h-20 ${authFieldStyle}`}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <AuthTextField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
          />
          <AuthPasswordField
            control={form.control}
            name="password"
            label="Kata sandi"
            autoComplete="new-password"
            placeholder="Minimal 6 karakter"
          />
          <AuthRootError message={form.formState.errors.root?.message} />
          <Button type="submit" disabled={form.formState.isSubmitting} className={authSubmitStyle}>
            {form.formState.isSubmitting ? "Memproses..." : "Daftar akun"}
          </Button>
        </form>
      </Form>
      <p className="border-t border-(--home-line) pt-4 text-sm text-(--home-muted)">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-semibold text-(--home-accent) hover:underline">Masuk</Link>
      </p>
    </div>
  );
}
