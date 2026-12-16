"use client";

import { useState } from "react";
import { Check, Circle } from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { SectionCard } from "@/components/ui/section-card";
import { changeAdminPassword } from "@/stores/admin-store";

export default function PengaturanPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasMinLength = newPassword.length >= 8;
  const hasUpperLower = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);

  async function handleSubmit(e: React.FormEvent) {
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

    setIsSubmitting(true);

    const result = await changeAdminPassword(currentPassword, newPassword);

    if (result.ok) {
      toast.success(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } else {
      toast.error(result.message);
    }

    setIsSubmitting(false);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pengaturan"
        description="Kelola keamanan akun admin Anda dengan memperbarui password secara berkala."
      />

      <SectionCard
        title="Ganti Password"
        description="Masukkan password saat ini dan buat password baru yang memenuhi ketentuan keamanan."
      >
        <form onSubmit={handleSubmit} className="max-w-lg space-y-5">
          <div className="space-y-2">
            <label
              htmlFor="current-password"
              className="block text-xs font-medium text-slate-800"
            >
              Password Saat Ini
            </label>
            <PasswordInput
              id="current-password"
              placeholder="Masukkan password saat ini"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <button
              type="button"
              className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
              onClick={() =>
                toast.info(
                  "Fitur lupa password admin akan tersedia di versi mendatang."
                )
              }
            >
              Lupa Password?
            </button>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="new-password"
              className="block text-xs font-medium text-slate-800"
            >
              Password Baru
            </label>
            <PasswordInput
              id="new-password"
              placeholder="Masukkan password baru"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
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
              className="block text-xs font-medium text-slate-800"
            >
              Konfirmasi Password Baru
            </label>
            <PasswordInput
              id="confirm-password"
              placeholder="Ulangi password baru"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              className="h-10 rounded-md bg-blue-600 px-8 text-xs font-medium text-white hover:bg-blue-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}

function PasswordRule({ met, label }: { met: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
        met ? "text-emerald-700" : "text-slate-600"
      }`}
    >
      {met ? <Check className="size-3.5" /> : <Circle className="size-3.5" />}
      {label}
    </span>
  );
}
