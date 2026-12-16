"use client";

import { useState } from "react";
import { Check, Circle, KeyRound, Mail } from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { SectionCard } from "@/components/ui/section-card";
import { changeAdminEmail, changeAdminPassword, useAdminStore } from "@/stores/admin-store";

type SettingsTab = "password" | "email";

export default function PengaturanPage() {
  const currentUser = useAdminStore((state) => state.user);
  const [activeTab, setActiveTab] = useState<SettingsTab>("password");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

  const [newEmail, setNewEmail] = useState("");
  const [emailCurrentPassword, setEmailCurrentPassword] = useState("");
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);

  const hasMinLength = newPassword.length >= 8;
  const hasUpperLower = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);

  async function handleSubmitPassword(e: React.FormEvent) {
    e.preventDefault();

    if (!currentPassword) {
      toast.error("Masukkan password saat ini.");
      return;
    }

    if (!hasMinLength || !hasUpperLower || !hasNumber) {
      toast.error("Password baru belum memenuhi semua ketentuan keamanan.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi password tidak cocok.");
      return;
    }

    setIsSubmittingPassword(true);
    try {
      const result = await changeAdminPassword(currentPassword, newPassword);
      if (result.ok) {
        toast.success(result.message);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(result.message);
      }
    } finally {
      setIsSubmittingPassword(false);
    }
  }

  async function handleSubmitEmail(e: React.FormEvent) {
    e.preventDefault();

    const cleanEmail = newEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error("Masukkan format email baru yang valid.");
      return;
    }

    if (currentUser?.email && currentUser.email.toLowerCase() === cleanEmail) {
      toast.error("Email baru tidak boleh sama dengan email saat ini.");
      return;
    }

    if (!emailCurrentPassword) {
      toast.error("Masukkan password saat ini untuk verifikasi.");
      return;
    }

    setIsSubmittingEmail(true);
    try {
      const result = await changeAdminEmail(emailCurrentPassword, cleanEmail);
      if (result.ok) {
        toast.success(result.message);
        setNewEmail("");
        setEmailCurrentPassword("");
      } else {
        toast.error(result.message);
      }
    } finally {
      setIsSubmittingEmail(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pengaturan"
        description="Kelola kredensial akun admin Anda dengan memperbarui password atau alamat email login."
      />

      <div
        role="tablist"
        aria-label="Menu Pengaturan Akun"
        className="inline-flex h-9 items-center rounded-lg bg-muted p-1 text-sm font-medium"
      >
        {[
          { key: "password" as const, label: "Ubah Password", icon: KeyRound },
          { key: "email" as const, label: "Ubah Email", icon: Mail },
        ].map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(key)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "password" ? (
        <SectionCard
          title="Ubah Password"
          description="Masukkan password saat ini dan buat password baru yang memenuhi ketentuan keamanan."
        >
          <form onSubmit={handleSubmitPassword} className="max-w-lg space-y-6">
            <div className="space-y-2">
              <label
                htmlFor="current-password"
                className="block text-sm font-medium text-foreground"
              >
                Password Saat Ini <span className="text-destructive">*</span>
              </label>
              <PasswordInput
                id="current-password"
                placeholder="Masukkan password saat ini"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-9 rounded-md border-input bg-background text-sm"
              />
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() =>
                  toast.info(
                    "Fitur lupa password admin akan tersedia di versi mendatang."
                  )
                }
              >
                Lupa Password?
              </Button>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-foreground"
              >
                Password Baru <span className="text-destructive">*</span>
              </label>
              <PasswordInput
                id="new-password"
                placeholder="Masukkan password baru"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-9 rounded-md border-input bg-background text-sm"
              />

              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
                <PasswordRule met={hasMinLength} label="Minimal 8 karakter" />
                <PasswordRule met={hasUpperLower} label="Huruf besar & kecil" />
                <PasswordRule met={hasNumber} label="Minimal 1 angka" />
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-foreground"
              >
                Konfirmasi Password Baru <span className="text-destructive">*</span>
              </label>
              <PasswordInput
                id="confirm-password"
                placeholder="Ulangi password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-9 rounded-md border-input bg-background text-sm"
              />
            </div>

            <div className="pt-1">
              <Button type="submit" disabled={isSubmittingPassword}>
                {isSubmittingPassword ? "Menyimpan..." : "Simpan Password"}
              </Button>
            </div>
          </form>
        </SectionCard>
      ) : (
        <SectionCard
          title="Ubah Email"
          description="Perbarui alamat email yang digunakan untuk masuk ke panel admin. Verifikasi password diperlukan."
        >
          <form onSubmit={handleSubmitEmail} className="max-w-lg space-y-6">
            <div className="space-y-2">
              <label
                htmlFor="current-email"
                className="block text-sm font-medium text-foreground"
              >
                Email Saat Ini
              </label>
              <Input
                id="current-email"
                type="email"
                value={currentUser?.email || ""}
                readOnly
                disabled
                className="bg-muted text-muted-foreground"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="new-email"
                className="block text-sm font-medium text-foreground"
              >
                Email Baru <span className="text-destructive">*</span>
              </label>
              <Input
                id="new-email"
                type="email"
                placeholder="nama@upnvj.ac.id"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="email-current-password"
                className="block text-sm font-medium text-foreground"
              >
                Password Saat Ini <span className="text-destructive">*</span>
              </label>
              <PasswordInput
                id="email-current-password"
                placeholder="Masukkan password saat ini untuk verifikasi"
                value={emailCurrentPassword}
                onChange={(e) => setEmailCurrentPassword(e.target.value)}
                className="h-9 rounded-md border-input bg-background text-sm"
              />
            </div>

            <div className="pt-1">
              <Button type="submit" disabled={isSubmittingEmail}>
                {isSubmittingEmail ? "Menyimpan..." : "Simpan Email"}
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
