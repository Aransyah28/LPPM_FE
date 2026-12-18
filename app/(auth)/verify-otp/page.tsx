"use client";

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

  if (!recovery) return <RecoveryStartOver />;

  const { email, emailSent, otp, verified } = recovery;
  const canVerify = Boolean(otp || emailSent);
  const title = verified ? "Kode terverifikasi" : otp ? "Kode verifikasi siap" : emailSent ? "Email sudah terkirim" : "Kode belum tersedia";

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
