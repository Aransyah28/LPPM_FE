"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useVerifyOtpForm } from "@/hooks/auth/use-auth-forms";
import { cn } from "@/lib/utils";
import { AuthRootError, AuthTextField } from "../auth-form-primitives";
import { authSubmitStyle } from "../auth-form-styles";
import { RecoveryHeading, RecoveryStartOver } from "../recovery-content";

export default function VerifyOtpPage() {
  const { form, recovery, isResending, resendMessage, onSubmit, resendCode } = useVerifyOtpForm();
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  if (!recovery) return <RecoveryStartOver />;

  const { email, verified } = recovery;
  const canVerify = true;
  const title = verified ? "Kode terverifikasi" : "Email sudah terkirim";

  const handleResend = async () => {
    if (cooldownSeconds > 0 || isResending) return;
    await resendCode();
    setCooldownSeconds(300);
  };

  const formatCooldown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6">
      <RecoveryHeading title={title}>
        {verified && "Lanjutkan untuk membuat kata sandi baru."}
        {!verified && canVerify && (
          <>Cek kotak masuk atau folder spam di <strong className="text-(--home-ink)">{email}</strong> untuk kode 6 digit.</>
        )}
        {!verified && !canVerify && "Pengiriman kode lewat email belum tersedia. Coba minta kode baru."}
      </RecoveryHeading>
      {verified ? (
        <div className="text-center">
          <Link href="/reset-password" className={cn(buttonVariants(), authSubmitStyle)}>Buat kata sandi baru</Link>
        </div>
      ) : (
        <>
          {canVerify && (
            <Form {...form}>
              <form noValidate className="space-y-4" onSubmit={onSubmit}>
                <AuthTextField
                  control={form.control}
                  name="otp"
                  label="Kode verifikasi"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6 digit"
                  inputClassName="font-mono"
                  transformValue={(value) => value.replace(/\D/g, "").slice(0, 6)}
                />
                <Button type="submit" disabled={form.formState.isSubmitting || isResending} className={authSubmitStyle}>
                  {form.formState.isSubmitting ? "Memverifikasi..." : "Verifikasi kode"}
                </Button>
              </form>
            </Form>
          )}
          <AuthRootError message={form.formState.errors.root?.message} />
          {resendMessage && <p role="status" className="text-sm text-(--home-muted)">{resendMessage}</p>}
          <div className="flex flex-wrap justify-between gap-3 border-t border-(--home-line) pt-4 text-sm font-semibold text-(--home-accent)">
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending || form.formState.isSubmitting || cooldownSeconds > 0}
              className="hover:underline disabled:opacity-60 disabled:no-underline"
            >
              {isResending
                ? "Meminta kode..."
                : cooldownSeconds > 0
                  ? `Kirim ulang dalam ${formatCooldown(cooldownSeconds)}`
                  : "Kirim ulang kode"}
            </button>
            <Link href="/forgot-password" className="hover:underline">Ganti email</Link>
          </div>
        </>
      )}
    </div>
  );
}
