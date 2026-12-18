"use client";

import { Tabs } from "@base-ui/react/tabs";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AddressSheet } from "@/components/shop/checkout/address-sheet";
import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { statePrimaryAction } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { formatDate } from "@/lib/format";
import { addressSchema, type AddressInput } from "@/lib/shop/address";
import type { Address } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { ProfileIdentityPanel } from "./profile-identity-panel";
import { ProfileSecurityPanel } from "./profile-security-panel";
import styles from "./profile.module.css";

export default function ProfilePage() {
  const user = useAuthStore((state) => state.getCurrentUser());
  const updateCurrentUserProfile = useAuthStore((state) => state.updateCurrentUserProfile);
  const updateCurrentUserPassword = useAuthStore((state) => state.updateCurrentUserPassword);
  const addAddress = useAuthStore((state) => state.addAddress);
  const updateAddress = useAuthStore((state) => state.updateAddress);
  const removeAddress = useAuthStore((state) => state.removeAddress);

  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"identitas" | "keamanan">("identitas");
  const [isAddressSheetOpen, setIsAddressSheetOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const addressForm = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      namaPenerima: "",
      telepon: "",
      alamatLengkap: "",
      provinsi: "",
      kota: "",
      kodePos: "",
    },
  });

  useEffect(() => {
    if (isAddressSheetOpen) {
      addressForm.reset(
        editingAddress
          ? {
              namaPenerima: editingAddress.namaPenerima,
              telepon: editingAddress.telepon,
              alamatLengkap: editingAddress.alamatLengkap,
              provinsi: editingAddress.provinsi,
              kota: editingAddress.kota,
              kodePos: editingAddress.kodePos,
            }
          : {
              namaPenerima: "",
              telepon: "",
              alamatLengkap: "",
              provinsi: "",
              kota: "",
              kodePos: "",
            },
      );
    }
  }, [isAddressSheetOpen, editingAddress, addressForm]);

  const handleOpenAddSheet = () => {
    setEditingAddress(null);
    setIsAddressSheetOpen(true);
  };

  const handleOpenEditSheet = (address: Address) => {
    setEditingAddress(address);
    setIsAddressSheetOpen(true);
  };

  const onAddressSubmit = async (values: AddressInput) => {
    const result = editingAddress
      ? await updateAddress({ ...values, id: editingAddress.id })
      : await addAddress(values);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(result.message);
    setIsAddressSheetOpen(false);
  };

  const handleRemoveAddress = async (addressId: string) => {
    const result = await removeAddress(addressId);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
  };

  const alamatList = user?.alamatList ?? [];
  const markUpdated = () => setLastUpdatedAt(new Date().toISOString());

  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <div className="border-b border-(--home-line) bg-(--home-hero) py-7 text-center sm:py-9">
        <h1 className={cn(theme.homeGutter, "text-3xl font-semibold tracking-tight sm:text-4xl")}>
          Profil Akun
        </h1>
      </div>

      <Tabs.Root
        className={cn(theme.homeGutter, "pb-16 pt-6 sm:pt-10 md:pb-24")}
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as typeof activeTab)}
      >
        <Tabs.List aria-label="Pengaturan akun" className={styles.tabList}>
          <Tabs.Tab value="identitas" className={styles.tab}>Identitas Diri</Tabs.Tab>
          <Tabs.Tab value="keamanan" className={styles.tab}>Keamanan</Tabs.Tab>
        </Tabs.List>

        <div className={styles.layout}>
          <div className="min-w-0">
            <Tabs.Panel value="identitas">
              <ProfileIdentityPanel
                initialNama={user?.nama ?? ""}
                initialEmail={user?.email ?? ""}
                alamatList={alamatList}
                onSaveBasicInfo={updateCurrentUserProfile}
                onOpenAddAddress={handleOpenAddSheet}
                onOpenEditAddress={handleOpenEditSheet}
                onRemoveAddress={handleRemoveAddress}
                onUpdated={markUpdated}
              />
            </Tabs.Panel>

            <Tabs.Panel value="keamanan">
              <ProfileSecurityPanel
                onSavePassword={updateCurrentUserPassword}
                onUpdated={markUpdated}
              />
            </Tabs.Panel>
          </div>
          <aside className={styles.aside}>
            <h2 className="mb-2 flex items-center gap-2 font-semibold">
              {activeTab === "identitas"
                ? <Info className="size-5 text-(--home-accent)" aria-hidden="true" />
                : <Shield className="size-5 text-(--home-accent)" aria-hidden="true" />}
              {activeTab === "identitas" ? "Alamat Pengiriman" : "Keamanan Akun"}
            </h2>
            <p className="text-sm leading-relaxed text-(--home-muted)">
              {activeTab === "identitas"
                ? "Simpan hingga 5 alamat untuk dipilih saat checkout."
                : "Gunakan kata sandi yang berbeda dari akun Anda yang lain."}
            </p>
            {lastUpdatedAt && activeTab === "identitas" && (
              <p className="mt-4 border-t border-(--home-line) pt-3 text-xs text-(--home-muted)">
                Terakhir diperbarui {formatDate(lastUpdatedAt)}
              </p>
            )}
          </aside>
        </div>
      </Tabs.Root>
      <ShopFooter contentClassName={theme.homeGutter} />

      {/* Address Sheet */}
      <AddressSheet
        open={isAddressSheetOpen}
        onOpenChange={setIsAddressSheetOpen}
        title={editingAddress ? "Edit Alamat" : "Tambah Alamat"}
        submitLabel={editingAddress ? "Simpan Perubahan" : "Tambah Alamat"}
        form={addressForm}
        onSubmit={onAddressSubmit}
        formId="address-form"
        sheetContentClassName={cn(styles.fields, "gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg")}
        bodyClassName="flex-1 space-y-5 overflow-y-auto px-4 py-5"
        submitClassName={statePrimaryAction}
        fieldsProps={{
          gridGapClassName: "gap-5",
          labelClassName: "text-(--home-muted)",
          inputClassName: "h-11 px-4 text-base bg-background",
          textareaClassName: "p-4 text-base bg-background",
          selectTriggerClassName: "h-11 px-4 text-base bg-background",
          selectContentClassName: cn(theme.storeTheme, "border-(--home-line)"),
          phonePlaceholder: "Contoh: 081234567890",
        }}
      />
    </div>
  );
}
