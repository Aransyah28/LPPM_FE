"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Edit } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { statePrimaryAction, stateSecondaryAction } from "@/components/shop/layout/store-state";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";
import styles from "./profile.module.css";

const keamananSchema = z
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

type KeamananInput = z.infer<typeof keamananSchema>;

type ProfileSecurityPanelProps = {
  onSavePassword: (password: string, currentPassword?: string) => Promise<{ ok: boolean; message: string }>;
  onUpdated: () => void;
};

export function ProfileSecurityPanel({ onSavePassword, onUpdated }: ProfileSecurityPanelProps) {
  const [isEditingKeamanan, setIsEditingKeamanan] = useState(false);

  const keamananForm = useForm<KeamananInput>({
    resolver: zodResolver(keamananSchema),
    defaultValues: {
      passwordSaatIni: "",
      passwordBaru: "",
      confirmPasswordBaru: "",
    },
  });

  const onKeamananSubmit = async (values: KeamananInput) => {
    const nextPassword = values.passwordBaru?.trim();
    if (!nextPassword) {
      toast.info("Tidak ada perubahan kata sandi.");
      setIsEditingKeamanan(false);
      return;
    }

    const result = await onSavePassword(
      nextPassword,
      values.passwordSaatIni?.trim() || undefined,
    );

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    onUpdated();
    toast.success("Kata sandi berhasil diperbarui.");
    setIsEditingKeamanan(false);
    keamananForm.reset();
  };

  return (
    <section className={cn(styles.panel, styles.fields)}>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-(--home-line) pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-(--home-ink)">
          Pengaturan Kata Sandi
        </h2>
        {!isEditingKeamanan && (
          <Button
            type="button"
            variant="outline"
            className={stateSecondaryAction}
            onClick={() => setIsEditingKeamanan(true)}
          >
            <Edit className="mr-2 size-4" /> Ubah Kata Sandi
          </Button>
        )}
      </div>

      {isEditingKeamanan && (
        <Form {...keamananForm}>
          <form
            onSubmit={keamananForm.handleSubmit(onKeamananSubmit)}
            className="space-y-6"
          >
            <fieldset
              disabled={!isEditingKeamanan}
              className="space-y-6 disabled:opacity-100"
            >
              <FormField
                control={keamananForm.control}
                name="passwordSaatIni"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-(--home-muted)">
                      Kata Sandi Saat Ini
                    </FormLabel>
                    <FormControl>
                      <PasswordInput
                        className="h-11 px-4 text-base bg-background"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-6 sm:grid-cols-2 pt-4 border-t border-(--home-line)">
                <FormField
                  control={keamananForm.control}
                  name="passwordBaru"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-(--home-muted)">
                        Kata Sandi Baru
                      </FormLabel>
                      <FormControl>
                        <PasswordInput
                          className="h-11 px-4 text-base bg-background"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={keamananForm.control}
                  name="confirmPasswordBaru"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-(--home-muted)">
                        Konfirmasi Kata Sandi Baru
                      </FormLabel>
                      <FormControl>
                        <PasswordInput
                          className="h-11 px-4 text-base bg-background"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </fieldset>

            <div className="flex justify-end gap-3 border-t border-(--home-line) pt-6">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  keamananForm.reset();
                  setIsEditingKeamanan(false);
                }}
              >
                Batal
              </Button>
              <Button
                type="submit"
                className={statePrimaryAction}
                disabled={!keamananForm.formState.isDirty || keamananForm.formState.isSubmitting}
              >
                Simpan Perubahan
              </Button>
            </div>
          </form>
        </Form>
      )}
    </section>
  );
}
