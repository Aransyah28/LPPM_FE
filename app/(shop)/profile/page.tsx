"use client";

import { Tabs } from "@base-ui/react/tabs";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit, Info, MapPin, Plus, Shield, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ShopFooter } from "@/components/shop/shop-footer";
import { statePrimaryAction, stateSecondaryAction } from "@/components/shop/store-state";
import theme from "@/components/shop/store-theme.module.css";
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
import { PasswordInput } from "@/components/ui/password-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { hasShippingDetails } from "@/lib/address";
import { formatDate } from "@/lib/format";
import type { Address } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useProfileStore } from "@/stores/profile-store";
import styles from "./profile.module.css";

const basicInfoSchema = z.object({
  nama: z.string().min(3, "Nama minimal 3 karakter."),
  email: z.email("Format email tidak valid."),
});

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

const addressSchema = z.object({
  namaPenerima: z.string().min(3, "Nama penerima minimal 3 karakter."),
  telepon: z
    .string()
    .min(10, "Telepon minimal 10 digit.")
    .regex(/^[0-9]+$/, "Telepon hanya boleh angka."),
  alamatLengkap: z.string().min(10, "Alamat lengkap minimal 10 karakter."),
  provinsi: z.string().min(2, "Provinsi wajib dipilih."),
  kota: z.string().min(2, "Kota wajib diisi."),
  kodePos: z
    .string()
    .length(5, "Kode pos harus 5 digit.")
    .regex(/^[0-9]+$/, "Kode pos hanya boleh angka."),
});

type BasicInfoInput = z.infer<typeof basicInfoSchema>;
type KeamananInput = z.infer<typeof keamananSchema>;
type AddressInput = z.infer<typeof addressSchema>;

const PROVINSI_OPTIONS = [
  "DKI Jakarta",
  "Jawa Barat",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Banten",
  "Lainnya",
];

export default function ProfilePage() {
  const user = useAuthStore((state) => state.getCurrentUser());
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const addAddress = useProfileStore((state) => state.addAddress);
  const updateAddress = useProfileStore((state) => state.updateAddress);
  const removeAddress = useProfileStore((state) => state.removeAddress);
  const lastUpdatedAt = useProfileStore((state) => state.lastUpdatedAt);

  const [activeTab, setActiveTab] = useState<"identitas" | "keamanan">("identitas");
  const [isEditingBasicInfo, setIsEditingBasicInfo] = useState(false);
  const [isEditingKeamanan, setIsEditingKeamanan] = useState(false);
  const [isAddressSheetOpen, setIsAddressSheetOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const basicInfoForm = useForm<BasicInfoInput>({
    resolver: zodResolver(basicInfoSchema),
    defaultValues: {
      nama: user?.nama ?? "",
      email: user?.email ?? "",
    },
  });

  const keamananForm = useForm<KeamananInput>({
    resolver: zodResolver(keamananSchema),
    defaultValues: {
      passwordSaatIni: "",
      passwordBaru: "",
      confirmPasswordBaru: "",
    },
  });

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

  const onBasicInfoSubmit = async (values: BasicInfoInput) => {
    const result = await updateProfile({ nama: values.nama, email: values.email });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    setIsEditingBasicInfo(false);
    basicInfoForm.reset({ nama: values.nama, email: values.email });
  };

  const onKeamananSubmit = async (values: KeamananInput) => {
    const result = await updateProfile({
      nama: user!.nama,
      email: user!.email,
      passwordSaatIni: values.passwordSaatIni?.trim() || undefined,
      passwordBaru: values.passwordBaru?.trim() || undefined,
    });

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success("Kata sandi berhasil diperbarui.");
    setIsEditingKeamanan(false);
    keamananForm.reset();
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
  const canAddAddress = alamatList.length < 5;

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
            <Tabs.Panel value="identitas" className="space-y-5">

              {/* Basic Info Card */}
              <section className={cn(styles.panel, styles.fields)}>
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-(--home-line) pb-4">
                  <h2 className="text-xl font-semibold tracking-tight text-(--home-ink)">
                    Informasi Pribadi
                  </h2>
                  {!isEditingBasicInfo && (
                    <Button
                      type="button"
                      variant="outline"
                      className={stateSecondaryAction}
                      onClick={() => setIsEditingBasicInfo(true)}
                    >
                      <Edit className="mr-2 size-4" /> Edit Profil
                    </Button>
                  )}
                </div>

                <Form {...basicInfoForm}>
                  <form
                    onSubmit={basicInfoForm.handleSubmit(onBasicInfoSubmit)}
                    className="space-y-6"
                  >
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
                      <div className="flex justify-end gap-3 border-t border-(--home-line) pt-6">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            basicInfoForm.reset();
                            setIsEditingBasicInfo(false);
                          }}
                        >
                          Batal
                        </Button>
                        <Button
                          type="submit"
                          className={statePrimaryAction}
                          disabled={!basicInfoForm.formState.isDirty || basicInfoForm.formState.isSubmitting}
                        >
                          Simpan Perubahan
                        </Button>
                      </div>
                    )}
                  </form>
                </Form>
              </section>

              {/* Address List Card */}
              <section className={styles.panel}>
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-(--home-line) pb-4">
                  <h2 className="text-xl font-semibold tracking-tight text-(--home-ink)">
                    Alamat Saya
                    <span className="ml-2 text-sm font-normal text-(--home-muted)">
                      ({alamatList.length}/5)
                    </span>
                  </h2>
                  <Button
                    type="button"
                    variant="outline"
                    className={stateSecondaryAction}
                    onClick={handleOpenAddSheet}
                    disabled={!canAddAddress}
                  >
                    <Plus className="mr-2 size-4" />
                    Tambah Alamat
                  </Button>
                </div>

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
                            onClick={() => handleOpenEditSheet(address)}
                          >
                            <Edit className="size-4" />
                            <span className="sr-only">{hasShippingDetails(address) ? "Edit alamat" : "Lengkapi alamat"}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleRemoveAddress(address.id)}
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
            </Tabs.Panel>

            <Tabs.Panel value="keamanan">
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

                {isEditingKeamanan && <Form {...keamananForm}>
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

                    {isEditingKeamanan && (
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
                    )}
                  </form>
                </Form>}
              </section>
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
      <Sheet open={isAddressSheetOpen} onOpenChange={setIsAddressSheetOpen}>
        <SheetContent side="right" className={cn(theme.storeTheme, styles.fields, "gap-0 overflow-hidden border-(--home-line) data-[side=right]:w-full data-[side=right]:sm:max-w-lg")}>
          <SheetHeader className="border-b border-(--home-line)">
            <SheetTitle>
              {editingAddress ? "Edit Alamat" : "Tambah Alamat"}
            </SheetTitle>
          </SheetHeader>

          <Form {...addressForm}>
            <form
              id="address-form"
              onSubmit={addressForm.handleSubmit(onAddressSubmit)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    control={addressForm.control}
                    name="namaPenerima"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-(--home-muted)">Nama Penerima</FormLabel>
                        <FormControl>
                          <Input className="h-11 px-4 text-base bg-background" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addressForm.control}
                    name="telepon"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-(--home-muted)">Nomor Telepon</FormLabel>
                        <FormControl>
                          <Input
                            className="h-11 px-4 text-base bg-background"
                            placeholder="Contoh: 081234567890"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={addressForm.control}
                  name="alamatLengkap"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-(--home-muted)">
                        Alamat Lengkap (Jalan, RT/RW, Gedung)
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={3}
                          className="resize-none p-4 text-base bg-background"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    control={addressForm.control}
                    name="provinsi"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-(--home-muted)">Provinsi</FormLabel>
                        <FormControl>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className="h-11 w-full px-4 text-base bg-background">
                              <SelectValue placeholder="Pilih provinsi" />
                            </SelectTrigger>
                            <SelectContent className={cn(theme.storeTheme, "border-(--home-line)")}>
                              {PROVINSI_OPTIONS.map((option) => (
                                <SelectItem key={option} value={option}>
                                  {option}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addressForm.control}
                    name="kota"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-(--home-muted)">Kota/Kabupaten</FormLabel>
                        <FormControl>
                          <Input className="h-11 px-4 text-base bg-background" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={addressForm.control}
                  name="kodePos"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-(--home-muted)">Kode Pos</FormLabel>
                      <FormControl>
                        <Input className="h-11 px-4 text-base bg-background" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <SheetFooter className="border-t border-(--home-line) px-4 py-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsAddressSheetOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" className={statePrimaryAction} disabled={addressForm.formState.isSubmitting}>
                  {editingAddress ? "Simpan Perubahan" : "Tambah Alamat"}
                </Button>
              </SheetFooter>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
