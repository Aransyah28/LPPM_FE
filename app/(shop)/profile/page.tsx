"use client";

import { Tabs } from "@base-ui/react/tabs";
import { Info, Shield } from "lucide-react";

import { AddressSheet } from "@/components/shop/checkout/address-sheet";
import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { StorePageBanner } from "@/components/shop/layout/store-page-banner";
import { statePrimaryAction } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { useProfilePage } from "@/hooks/shop/use-profile-page";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ProfileIdentityPanel } from "./profile-identity-panel";
import { ProfileSecurityPanel } from "./profile-security-panel";
import styles from "./profile.module.css";

export default function ProfilePage() {
  const profile = useProfilePage();

  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <StorePageBanner title="Profil Akun" />

      <Tabs.Root
        className={cn(theme.homeGutter, "pb-16 pt-6 sm:pt-10 md:pb-24")}
        value={profile.activeTab}
        onValueChange={(value) => profile.setActiveTab(value as typeof profile.activeTab)}
      >
        <Tabs.List aria-label="Pengaturan akun" className={styles.tabList}>
          <Tabs.Tab value="identitas" className={styles.tab}>Identitas Diri</Tabs.Tab>
          <Tabs.Tab value="keamanan" className={styles.tab}>Keamanan</Tabs.Tab>
        </Tabs.List>

        <div className={styles.layout}>
          <div className="min-w-0">
            <Tabs.Panel value="identitas">
              <ProfileIdentityPanel
                initialNama={profile.user?.nama ?? ""}
                initialEmail={profile.user?.email ?? ""}
                alamatList={profile.alamatList}
                onSaveBasicInfo={profile.updateCurrentUserProfile}
                onOpenAddAddress={profile.handleOpenAddSheet}
                onOpenEditAddress={profile.handleOpenEditSheet}
                onRemoveAddress={profile.handleRemoveAddress}
                onUpdated={profile.markUpdated}
              />
            </Tabs.Panel>

            <Tabs.Panel value="keamanan">
              <ProfileSecurityPanel
                onSavePassword={profile.updateCurrentUserPassword}
                onUpdated={profile.markUpdated}
              />
            </Tabs.Panel>
          </div>
          <aside className={styles.aside}>
            <h2 className="mb-2 flex items-center gap-2 font-semibold">
              {profile.activeTab === "identitas"
                ? <Info className="size-5 text-(--home-accent)" aria-hidden="true" />
                : <Shield className="size-5 text-(--home-accent)" aria-hidden="true" />}
              {profile.activeTab === "identitas" ? "Alamat Pengiriman" : "Keamanan Akun"}
            </h2>
            <p className="text-sm leading-relaxed text-(--home-muted)">
              {profile.activeTab === "identitas"
                ? "Simpan hingga 5 alamat untuk dipilih saat checkout."
                : "Gunakan kata sandi yang berbeda dari akun Anda yang lain."}
            </p>
            {profile.lastUpdatedAt && profile.activeTab === "identitas" && (
              <p className="mt-4 border-t border-(--home-line) pt-3 text-xs text-(--home-muted)">
                Terakhir diperbarui {formatDate(profile.lastUpdatedAt)}
              </p>
            )}
          </aside>
        </div>
      </Tabs.Root>
      <ShopFooter contentClassName={theme.homeGutter} />

      <AddressSheet
        open={profile.isAddressSheetOpen}
        onOpenChange={profile.setIsAddressSheetOpen}
        title={profile.editingAddress ? "Edit Alamat" : "Tambah Alamat"}
        submitLabel={profile.editingAddress ? "Simpan Perubahan" : "Tambah Alamat"}
        form={profile.addressForm}
        onSubmit={profile.onAddressSubmit}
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
