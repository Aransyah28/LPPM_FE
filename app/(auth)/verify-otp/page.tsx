"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { authFieldStyle, authSubmitStyle } from "../auth-form-styles";
import { RecoveryHeading, RecoveryStartOver } from "../recovery-content";

const otpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Masukkan kode verifikasi 6 digit."),
});

type OtpInput = z.infer<typeof otpSchema>;

export default function VerifyOtpPage() {
  const router = useRouter();
  const verifyOtp = useAuthStore((state) => state.verifyOtp);
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const recovery = useAuthStore((state) => state.passwordRecovery);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const form = useForm<OtpInput>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  });

  if (!recovery) return <RecoveryStartOver />;

  const { email, emailSent, otp, verified } = recovery;
  const canVerify = Boolean(otp || emailSent);
  const title = verified ? "Kode terverifikasi" : otp ? "Kode verifikasi siap" : emailSent ? "Email sudah terkirim" : "Kode belum tersedia";

  const onSubmit = async ({ otp: code }: OtpInput) => {
    setResendMessage("");
    const result = await verifyOtp(email, code);
    if (!result.ok) {
      form.setError("root", { message: result.message });
      return;
    }
    router.push("/reset-password");
  };

  async function resendCode() {
    setIsResending(true);
    setResendMessage("");
    form.clearErrors();
    try {
      const result = await requestPasswordReset(email);
      if (!result.ok) {
        form.setError("root", { message: result.message });
        return;
      }
      form.reset();
      setResendMessage("Permintaan kode baru diproses.");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="space-y-6">
      <RecoveryHeading title={title}>
        {verified && "Lanjutkan untuk membuat kata sandi baru."}
        {!verified && otp && "Masukkan kode simulasi di bawah untuk melanjutkan."}
        {!verified && !otp && emailSent && (
          <>Cek kotak masuk atau folder spam di <strong className="text-(--home-ink)">{email}</strong> untuk kode 6 digit.</>
        )}
        {!verified && !canVerify && "Pengiriman kode lewat email belum tersedia. Coba minta kode baru."}
      </RecoveryHeading>
      {otp && !verified && (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-(--home-line) bg-(--home-paper) px-4 py-3 text-sm">
          <span className="text-(--home-muted)">Kode simulasi untuk <strong className="break-all text-(--home-ink)">{email}</strong></span>
          <code className="font-mono text-lg font-semibold tracking-[0.15em]">{otp}</code>
        </div>
      )}
      {verified ? (
        <div className="text-center">
          <Link href="/reset-password" className={cn(buttonVariants(), authSubmitStyle)}>Buat kata sandi baru</Link>
        </div>
      ) : (
        <>
          {canVerify && (
            <Form {...form}>
              <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
                <FormField
                  control={form.control}
                  name="otp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kode verifikasi</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          placeholder="6 digit"
                          className={cn("h-12 font-mono", authFieldStyle)}
                          onChange={(event) => field.onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={form.formState.isSubmitting || isResending} className={authSubmitStyle}>
                  {form.formState.isSubmitting ? "Memverifikasi..." : "Verifikasi kode"}
                </Button>
              </form>
            </Form>
          )}
          {form.formState.errors.root?.message && (
            <p className="text-sm text-destructive" role="alert">{form.formState.errors.root.message}</p>
          )}
          {resendMessage && <p role="status" className="text-sm text-(--home-muted)">{resendMessage}</p>}
          <div className="flex flex-wrap justify-between gap-3 border-t border-(--home-line) pt-4 text-sm font-semibold text-(--home-accent)">
            <button
              type="button"
              onClick={resendCode}
              disabled={isResending || form.formState.isSubmitting}
              className="hover:underline disabled:opacity-60"
            >
              {isResending ? "Meminta kode..." : "Kirim ulang kode"}
            </button>
            <Link href="/forgot-password" className="hover:underline">Ganti email</Link>
          </div>
        </>
      )}
    </div>
  );
}
