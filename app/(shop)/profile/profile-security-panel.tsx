"use client";

import { Edit } from "lucide-react";

import { stateSecondaryAction } from "@/components/shop/layout/store-state";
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
import { useProfileSecurityForm } from "@/hooks/shop/use-profile-page";
import { cn } from "@/lib/utils";
import { ProfileFormActions, ProfileSectionHeader } from "./profile-section-primitives";
import styles from "./profile.module.css";

type ProfileSecurityPanelProps = {
  onSavePassword: (password: string, currentPassword?: string) => Promise<{ ok: boolean; message: string }>;
  onUpdated: () => void;
};

export function ProfileSecurityPanel({ onSavePassword, onUpdated }: ProfileSecurityPanelProps) {
  const {
    isEditingKeamanan,
    setIsEditingKeamanan,
    keamananForm,
    onKeamananSubmit,
    cancelEditing,
  } = useProfileSecurityForm({
    onSavePassword,
    onUpdated,
  });

  return (
    <section className={cn(styles.panel, styles.fields)}>
      <ProfileSectionHeader
        title="Pengaturan Kata Sandi"
        action={
          !isEditingKeamanan && (
            <Button
              type="button"
              variant="outline"
              className={stateSecondaryAction}
              onClick={() => setIsEditingKeamanan(true)}
            >
              <Edit className="mr-2 size-4" /> Ubah Kata Sandi
            </Button>
          )
        }
      />

      {isEditingKeamanan && (
        <Form {...keamananForm}>
          <form onSubmit={onKeamananSubmit} className="space-y-6">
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

            <ProfileFormActions
              onCancel={cancelEditing}
              submitDisabled={!keamananForm.formState.isDirty || keamananForm.formState.isSubmitting}
            />
          </form>
        </Form>
      )}
    </section>
  );
}
