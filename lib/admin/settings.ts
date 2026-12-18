export type SettingsTab = "password" | "email";

export interface PasswordRuleChecks {
  hasMinLength: boolean;
  hasUpperLower: boolean;
  hasNumber: boolean;
}

export function getPasswordRuleChecks(newPassword: string): PasswordRuleChecks {
  return {
    hasMinLength: newPassword.length >= 8,
    hasUpperLower: /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword),
    hasNumber: /\d/.test(newPassword),
  };
}

export function validatePasswordUpdate(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): { ok: true } | { ok: false; message: string } {
  if (!currentPassword) {
    return { ok: false, message: "Masukkan password saat ini." };
  }

  const rules = getPasswordRuleChecks(newPassword);
  if (!rules.hasMinLength || !rules.hasUpperLower || !rules.hasNumber) {
    return {
      ok: false,
      message: "Password baru belum memenuhi semua ketentuan keamanan.",
    };
  }

  if (newPassword !== confirmPassword) {
    return { ok: false, message: "Konfirmasi password tidak cocok." };
  }

  return { ok: true };
}

export function validateEmailUpdate(
  rawNewEmail: string,
  currentUserEmail: string | undefined,
  currentPassword: string,
): { ok: true; cleanEmail: string } | { ok: false; message: string } {
  const cleanEmail = rawNewEmail.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, message: "Masukkan format email baru yang valid." };
  }

  if (currentUserEmail && currentUserEmail.toLowerCase() === cleanEmail) {
    return {
      ok: false,
      message: "Email baru tidak boleh sama dengan email saat ini.",
    };
  }

  if (!currentPassword) {
    return {
      ok: false,
      message: "Masukkan password saat ini untuk verifikasi.",
    };
  }

  return { ok: true, cleanEmail };
}
