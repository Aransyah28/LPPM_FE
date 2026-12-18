"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { authFieldStyle, authSubmitStyle } from "../auth-form-styles";
import { RecoveryHeading, RecoveryStartOver } from "../recovery-content";

const resetSchema = z.object({
  password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(128),
  confirmPassword: z.string().min(1, "Ulangi kata sandi baru."),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Konfirmasi kata sandi tidak cocok.",
  path: ["confirmPassword"],
});

type ResetInput = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const resetPassword = useAuthStore((state) => state.resetPassword);
  const recovery = useAuthStore((state) => state.passwordRecovery);
  const [completed, setCompleted] = useState(false);
  const form = useForm<ResetInput>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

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
  const onSubmit = async ({ password }: ResetInput) => {
    const result = await resetPassword(email, password);
    if (!result.ok) {
      form.setError("root", { message: result.message });
      return;
    }
    form.reset();
    setCompleted(true);
  };

  return (
    <div className="space-y-6">
      <RecoveryHeading title="Buat kata sandi baru">
        Buat kata sandi baru untuk <strong className="text-(--home-ink)">{email}</strong>.
      </RecoveryHeading>
      <Form {...form}>
        <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Kata sandi baru</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" placeholder="Minimal 6 karakter" className={`h-12 ${authFieldStyle}`} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Ulangi kata sandi baru</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" placeholder="Ketik kembali kata sandi baru" className={`h-12 ${authFieldStyle}`} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {form.formState.errors.root?.message && (
            <p className="text-sm text-destructive" role="alert">{form.formState.errors.root.message}</p>
          )}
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
