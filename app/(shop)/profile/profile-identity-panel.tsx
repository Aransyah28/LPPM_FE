"use client";

import { Edit, MapPin, Plus, Trash2 } from "lucide-react";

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
import { Input } from "@/components/ui/input";
import { useProfileIdentityForm } from "@/hooks/shop/use-profile-page";
import { hasShippingDetails } from "@/lib/shop/address";
import type { Address } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProfileFormActions, ProfileSectionHeader } from "./profile-section-primitives";
import styles from "./profile.module.css";

type ProfileIdentityPanelProps = {
  initialNama: string;
  initialEmail: string;
  alamatList: Address[];
  onSaveBasicInfo: (payload: { nama: string; email: string }) => Promise<{ ok: boolean; message: string }>;
  onOpenAddAddress: () => void;
  onOpenEditAddress: (address: Address) => void;
  onRemoveAddress: (addressId: string) => Promise<void>;
  onUpdated: () => void;
};

export function ProfileIdentityPanel({
  initialNama,
  initialEmail,
  alamatList,
  onSaveBasicInfo,
  onOpenAddAddress,
  onOpenEditAddress,
  onRemoveAddress,
  onUpdated,
}: ProfileIdentityPanelProps) {
  const {
    isEditingBasicInfo,
    setIsEditingBasicInfo,
    basicInfoForm,
    onBasicInfoSubmit,
    cancelEditing,
  } = useProfileIdentityForm({
    initialNama,
    initialEmail,
    onSaveBasicInfo,
    onUpdated,
  });

  const canAddAddress = alamatList.length < 5;

  return (
    <div className="space-y-5">
      <section className={cn(styles.panel, styles.fields)}>
        <ProfileSectionHeader
          title="Informasi Pribadi"
          action={
            !isEditingBasicInfo && (
              <Button
                type="button"
                variant="outline"
                className={stateSecondaryAction}
                onClick={() => setIsEditingBasicInfo(true)}
              >
                <Edit className="mr-2 size-4" /> Edit Profil
              </Button>
            )
          }
        />

        <Form {...basicInfoForm}>
          <form onSubmit={onBasicInfoSubmit} className="space-y-6">
            <fieldset
              disabled={!isEditingBasicInfo}
              className="grid gap-6 sm:grid-cols-2 disabled:opacity-100"
            >
              <FormField
                control={basicInfoForm.control}
                name="nama"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-(--home-muted)">Nama Lengkap</FormLabel>
                    <FormControl>
                      <Input className="h-11 px-4 text-base bg-background" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={basicInfoForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-(--home-muted)">Email</FormLabel>
                    <FormControl>
                      <Input className="h-11 px-4 text-base bg-background" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </fieldset>

            {isEditingBasicInfo && (
              <ProfileFormActions
                onCancel={cancelEditing}
                submitDisabled={!basicInfoForm.formState.isDirty || basicInfoForm.formState.isSubmitting}
              />
            )}
          </form>
        </Form>
      </section>

      <section className={styles.panel}>
        <ProfileSectionHeader
          title="Alamat Saya"
          count={`(${alamatList.length}/5)`}
          action={
            <Button
              type="button"
              variant="outline"
              className={stateSecondaryAction}
              onClick={onOpenAddAddress}
              disabled={!canAddAddress}
            >
              <Plus className="mr-2 size-4" />
              Tambah Alamat
            </Button>
          }
        />

        {alamatList.length === 0 ? (
          <div className="flex flex-col items-center gap-3 border border-(--home-line) bg-(--home-mat) px-4 py-8 text-center">
            <MapPin aria-hidden="true" className="size-7 text-(--home-accent)" />
            <p className="text-sm text-(--home-muted)">
              Belum ada alamat tersimpan.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {alamatList.map((address) => (
              <div
                key={address.id}
                className="flex min-w-0 flex-wrap items-start justify-between gap-4 border border-(--home-line) p-4"
              >
                <div className="min-w-0 flex-1 space-y-1 [overflow-wrap:anywhere]">
                  <p className="text-sm font-semibold text-(--home-ink)">
                    {address.namaPenerima}
                  </p>
                  {address.telepon && <p className="text-sm text-(--home-muted)">{address.telepon}</p>}
                  <p className="whitespace-pre-line break-words text-sm text-(--home-muted)">
                    {address.alamatLengkap}
                  </p>
                  <p className="text-sm text-(--home-muted)">
                    {hasShippingDetails(address)
                      ? `${address.kota}, ${address.provinsi} ${address.kodePos}`
                      : "Perlu dilengkapi sebelum pengiriman"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onOpenEditAddress(address)}
                  >
                    <Edit className="size-4" />
                    <span className="sr-only">
                      {hasShippingDetails(address) ? "Edit alamat" : "Lengkapi alamat"}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void onRemoveAddress(address.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                    <span className="sr-only">Hapus alamat</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!canAddAddress && (
          <p className="mt-4 text-xs text-(--home-muted)">
            Batas maksimal 5 alamat tersimpan telah tercapai.
          </p>
        )}
      </section>
    </div>
  );
}
