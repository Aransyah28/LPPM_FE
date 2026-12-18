import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Format email tidak valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

export const registerSchema = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 karakter.").max(160),
  alamat: z.string().trim().min(10, "Alamat lengkap minimal 10 karakter.").max(500),
  email: z.string().trim().email("Format email tidak valid.").max(255),
  password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").max(255),
});

export const otpVerificationSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Masukkan kode verifikasi 6 digit."),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(128),
    confirmPassword: z.string().min(1, "Ulangi kata sandi baru."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export const adminLoginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type OtpVerificationInput = z.infer<typeof otpVerificationSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
