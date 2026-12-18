import { z } from "zod";

export const basicInfoSchema = z.object({
  nama: z.string().min(3, "Nama minimal 3 karakter."),
  email: z.email("Format email tidak valid."),
});

export const keamananSchema = z
  .object({
    passwordSaatIni: z.string().optional(),
    passwordBaru: z.string().optional(),
    confirmPasswordBaru: z.string().optional(),
  })
  .refine(
    (values) => {
      if (values.passwordBaru) return !!values.passwordSaatIni;
      return true;
    },
    {
      message: "Password saat ini wajib diisi jika ingin mengubah password.",
      path: ["passwordSaatIni"],
    },
  )
  .refine(
    (values) => {
      if (!values.passwordBaru && !values.confirmPasswordBaru) return true;
      return values.passwordBaru && values.passwordBaru.length >= 6;
    },
    {
      message: "Password baru minimal 6 karakter.",
      path: ["passwordBaru"],
    },
  )
  .refine(
    (values) => {
      if (!values.passwordBaru && !values.confirmPasswordBaru) return true;
      return values.passwordBaru === values.confirmPasswordBaru;
    },
    {
      message: "Konfirmasi password baru tidak cocok.",
      path: ["confirmPasswordBaru"],
    },
  );

export type BasicInfoInput = z.infer<typeof basicInfoSchema>;
export type KeamananInput = z.infer<typeof keamananSchema>;
