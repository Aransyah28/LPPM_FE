"use client";

import { Check, Circle, KeyRound, Mail } from "lucide-react";

import { AdminFormField } from "@/components/admin/admin-form-field";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSegmentedControl } from "@/components/admin/admin-segmented-control";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { SectionCard } from "@/components/ui/section-card";
import { useAdminSettings } from "@/hooks/admin/use-admin-settings";

export default function PengaturanPage() {
  const { activeTab, setActiveTab, currentEmail, passwordForm, emailForm } =
    useAdminSettings();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pengaturan"
        description="Kelola kredensial akun admin Anda dengan memperbarui password atau alamat email login."
      />

      <AdminSegmentedControl
        mode="tablist"
        ariaLabel="Menu Pengaturan Akun"
        value={activeTab}
        onChange={setActiveTab}
        buttonClassName="cursor-pointer"
        items={
          [
            { value: "password", label: "Ubah Password", icon: KeyRound },
            { value: "email", label: "Ubah Email", icon: Mail },
          ] as const
        }
      />

      {activeTab === "password" ? (
        <SectionCard
          title="Ubah Password"
          description="Masukkan password saat ini dan buat password baru yang memenuhi ketentuan keamanan."
        >
          <form onSubmit={passwordForm.onSubmit} className="max-w-lg space-y-6">
            <AdminFormField
              label="Password Saat Ini"
              htmlFor="current-password"
              required
              className="space-y-2"
              labelClassName="block"
            >
              <PasswordInput
                id="current-password"
                placeholder="Masukkan password saat ini"
                value={passwordForm.currentPassword}
                onChange={(e) => passwordForm.setCurrentPassword(e.target.value)}
                className="h-9 rounded-md border-input bg-background text-sm"
              />
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={passwordForm.onForgotPassword}
              >
                Lupa Password?
              </Button>
            </AdminFormField>

            <AdminFormField
              label="Password Baru"
              htmlFor="new-password"
              required
              className="space-y-2"
              labelClassName="block"
            >
              <PasswordInput
                id="new-password"
                placeholder="Masukkan password baru"
                value={passwordForm.newPassword}
                onChange={(e) => passwordForm.setNewPassword(e.target.value)}
                className="h-9 rounded-md border-input bg-background text-sm"
              />

              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
                <PasswordRule
                  met={passwordForm.rules.hasMinLength}
                  label="Minimal 8 karakter"
                />
                <PasswordRule
                  met={passwordForm.rules.hasUpperLower}
                  label="Huruf besar & kecil"
                />
                <PasswordRule
                  met={passwordForm.rules.hasNumber}
                  label="Minimal 1 angka"
                />
              </div>
            </AdminFormField>

            <AdminFormField
              label="Konfirmasi Password Baru"
              htmlFor="confirm-password"
              required
              className="space-y-2"
              labelClassName="block"
            >
              <PasswordInput
                id="confirm-password"
                placeholder="Ulangi password baru"
                value={passwordForm.confirmPassword}
                onChange={(e) => passwordForm.setConfirmPassword(e.target.value)}
                className="h-9 rounded-md border-input bg-background text-sm"
              />
            </AdminFormField>

            <div className="pt-1">
              <Button type="submit" disabled={passwordForm.isSubmitting}>
                {passwordForm.isSubmitting ? "Menyimpan..." : "Simpan Password"}
              </Button>
            </div>
          </form>
        </SectionCard>
      ) : (
        <SectionCard
          title="Ubah Email"
          description="Perbarui alamat email yang digunakan untuk masuk ke panel admin. Verifikasi password diperlukan."
        >
          <form onSubmit={emailForm.onSubmit} className="max-w-lg space-y-6">
            <AdminFormField
              label="Email Saat Ini"
              htmlFor="current-email"
              className="space-y-2"
              labelClassName="block"
            >
              <Input
                id="current-email"
                type="email"
                value={currentEmail}
                readOnly
                disabled
                className="bg-muted text-muted-foreground"
              />
            </AdminFormField>

            <AdminFormField
              label="Email Baru"
              htmlFor="new-email"
              required
              className="space-y-2"
              labelClassName="block"
            >
              <Input
                id="new-email"
                type="email"
                placeholder="nama@upnvj.ac.id"
                value={emailForm.newEmail}
                onChange={(e) => emailForm.setNewEmail(e.target.value)}
                autoComplete="email"
              />
            </AdminFormField>

            <AdminFormField
              label="Password Saat Ini"
              htmlFor="email-current-password"
              required
              className="space-y-2"
              labelClassName="block"
            >
              <PasswordInput
                id="email-current-password"
                placeholder="Masukkan password saat ini untuk verifikasi"
                value={emailForm.currentPassword}
                onChange={(e) => emailForm.setCurrentPassword(e.target.value)}
                className="h-9 rounded-md border-input bg-background text-sm"
              />
            </AdminFormField>

            <div className="pt-1">
              <Button type="submit" disabled={emailForm.isSubmitting}>
                {emailForm.isSubmitting ? "Menyimpan..." : "Simpan Email"}
              </Button>
            </div>
          </form>
        </SectionCard>
      )}
    </div>
  );
}

function PasswordRule({ met, label }: { met: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
        met ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
      }`}
    >
      {met ? <Check className="size-3.5" /> : <Circle className="size-3.5" />}
      {label}
    </span>
  );
}
