"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Edit2, Lock, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { CheckoutPaymentMethod, CheckoutShell, CheckoutSummaryPanel, type CheckoutSummaryItem } from "@/components/shop/checkout-shell";
import styles from "@/components/shop/checkout.module.css";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { hasShippingDetails } from "@/lib/address";
import { fetchPublishedBooks } from "@/lib/catalog";
import { CHECKOUT_COURIER } from "@/lib/checkout";
import { formatAuthors, formatRupiah } from "@/lib/format";
import type { Address } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore, useSelectedCartItems } from "@/stores/cart-store";
import { useCatalogStore } from "@/stores/catalog-store";
import { useOrderStore } from "@/stores/order-store";

const addressSchema = z.object({
  namaPenerima: z.string().min(3, "Nama penerima minimal 3 karakter."),
  telepon: z
    .string()
    .min(10, "Nomor telepon minimal 10 digit.")
    .regex(/^[0-9]+$/, "Nomor telepon hanya boleh angka."),
  alamatLengkap: z.string().min(10, "Alamat lengkap minimal 10 karakter."),
  provinsi: z.string().min(2, "Provinsi wajib diisi."),
  kota: z.string().min(2, "Kota wajib diisi."),
  kodePos: z
    .string()
    .length(5, "Kode pos harus 5 digit.")
    .regex(/^[0-9]+$/, "Kode pos hanya boleh angka."),
});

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

const SHIPPING_FEE = 25000;
const ADMIN_FEE = 15000;

export default function CheckoutPage() {
  const router = useRouter();
  const { response } = useCatalogRequest(null, fetchPublishedBooks);
  const user = useAuthStore((state) => state.getCurrentUser());
  const updateAddress = useAuthStore((state) => state.updateAddress);
  const items = useSelectedCartItems();
  const consumeOrderedItems = useCartStore((state) => state.consumeOrderedItems);
  const cachedBooks = useCatalogStore((state) => state.books);
  const setCheckoutAddress = useOrderStore((state) => state.setCheckoutAddress);
  const createPendingOrder = useOrderStore((state) => state.createPendingOrder);

  const alamatList = user?.alamatList ?? [];
  const hasSavedAddresses = alamatList.length > 0;

  const [addressMode, setAddressMode] = useState<"saved" | "manual">(
    hasSavedAddresses ? "saved" : "manual"
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    alamatList[0]?.id ?? null
  );
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isEditSheetOpen, setIsEditSheetOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const manualForm = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      namaPenerima: user?.nama ?? "",
      telepon: "",
      alamatLengkap: "",
      provinsi: "",
      kota: "",
      kodePos: "",
    },
  });

  const editForm = useForm<AddressInput>({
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
    if (items.length === 0 && !isSubmittingOrder) {
      router.replace("/cart");
    }
  }, [isSubmittingOrder, items.length, router]);

  useEffect(() => {
    if (isEditSheetOpen && editingAddress) {
      editForm.reset({
        namaPenerima: editingAddress.namaPenerima,
        telepon: editingAddress.telepon,
        alamatLengkap: editingAddress.alamatLengkap,
        provinsi: editingAddress.provinsi,
        kota: editingAddress.kota,
        kodePos: editingAddress.kodePos,
      });
    }
  }, [isEditSheetOpen, editingAddress, editForm]);

  const booksById = useMemo(() => {
    const map = new Map(cachedBooks.map((book) => [book.id, book]));
    for (const book of response?.data ?? []) {
      map.set(book.id, book);
    }
    return map;
  }, [cachedBooks, response?.data]);

  const summaryItems: CheckoutSummaryItem[] = useMemo(
    () =>
      items.map((item) => {
        const book = booksById.get(item.bookId);
        const unitPrice = book?.harga ?? item.hargaSnapshot;
        return {
          id: item.bookId,
          title: book?.judul ?? item.judul ?? "Buku LPPM",
          subtitle: book ? book.kategori || formatAuthors(book.daftarPenulis, book.penulis) : undefined,
          coverUrl: book?.coverUrl || item.coverUrl || book?.gambarProduk?.[0] || "",
          qty: item.qty,
          lineTotal: unitPrice * item.qty,
        };
      }),
    [booksById, items]
  );

  const subtotal = summaryItems.reduce((total, item) => total + item.lineTotal, 0);

  const handleOpenEditSheet = (address: Address) => {
    setEditingAddress(address);
    setIsEditSheetOpen(true);
  };

  const onEditSubmit = async (values: AddressInput) => {
    if (!editingAddress) return;
    const result = await updateAddress({ ...values, id: editingAddress.id });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    setIsEditSheetOpen(false);
  };

  const submitOrder = async (address: Address, isSavedAddress: boolean) => {
    setIsSubmittingOrder(true);
    setCheckoutAddress(address);

    const order = await createPendingOrder({
      items,
      address,
      isSavedAddress,
    });

    if (!order) {
      setIsSubmittingOrder(false);
      toast.error("Pesanan gagal dibuat. Periksa kembali alamat pengiriman Anda.");
      return;
    }

    await consumeOrderedItems(order.items);
    router.push(`/payment/virtual-account?orderId=${encodeURIComponent(order.id)}`);
  };

  const handleCheckout = () => {
    if (isSubmittingOrder) return;

    if (addressMode === "saved") {
      const addr = alamatList.find((candidate) => candidate.id === selectedAddressId);
      if (!addr) {
        toast.error("Pilih alamat pengiriman terlebih dahulu.");
        return;
      }
      if (!hasShippingDetails(addr)) {
        handleOpenEditSheet(addr);
        return;
      }
      void submitOrder(addr, true);
      return;
    }

    void manualForm.handleSubmit((values) => {
      const address: Address = { id: crypto.randomUUID(), ...values };
      void submitOrder(address, false);
    })();
  };

  if (items.length === 0 && !isSubmittingOrder) return null;

  const totalItems = items.reduce((acc, item) => acc + item.qty, 0);
  const totalPrice = subtotal + SHIPPING_FEE + ADMIN_FEE;

  const summaryPanel = (
    <CheckoutSummaryPanel
      items={summaryItems}
      rows={[
        { label: `Subtotal (${totalItems} item)`, value: formatRupiah(subtotal) },
        { label: "Ongkos Kirim", value: formatRupiah(SHIPPING_FEE) },
        { label: "Biaya Admin", value: formatRupiah(ADMIN_FEE) },
      ]}
      totalLabel="Total"
      totalValue={formatRupiah(totalPrice)}
    />
  );

  return (
    <CheckoutShell summary={summaryPanel} summaryTotal={formatRupiah(totalPrice)}>
      <div className="space-y-7">
        {/* Top bar context */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--home-line) pb-4">
          <h1 className="text-2xl font-semibold tracking-tight text-(--home-ink)">
            Checkout
          </h1>
          <Link
            href="/cart"
            className="text-xs font-medium text-(--home-accent) underline underline-offset-4 hover:opacity-80"
          >
            Kembali ke Keranjang
          </Link>
        </div>

        {/* Contact section */}
        <section aria-labelledby="checkout-kontak" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="checkout-kontak" className={styles.sectionHeading}>
              Kontak
            </h2>
            <Link
              href="/profile"
              className="text-xs font-medium text-(--home-accent) underline underline-offset-4 hover:opacity-80"
            >
              Ubah di Profil
            </Link>
          </div>
          <div className={styles.subduedBox}>
            <p className="text-sm font-medium text-(--home-ink)">{user?.nama || "Pembeli LPPM"}</p>
            {user?.email ? (
              <p className="mt-0.5 text-sm text-(--home-muted)">{user.email}</p>
            ) : null}
          </div>
        </section>

        {/* Delivery section */}
        <section aria-labelledby="checkout-pengiriman" className="space-y-3">
          <h2 id="checkout-pengiriman" className={styles.sectionHeading}>
            Pengiriman
          </h2>

          {hasSavedAddresses ? (
            <div className={styles.optionGroup}>
              {alamatList.map((address) => {
                const isSelected = addressMode === "saved" && selectedAddressId === address.id;
                return (
                  <div
                    key={address.id}
                    className={cn(styles.optionRow, isSelected && styles.optionRowActive)}
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedAddressId(address.id);
                        setAddressMode("saved");
                      }}
                      className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                    >
                      <span className={cn(styles.radioDot, isSelected && styles.radioDotActive)}>
                        {isSelected ? <span className="size-1.5 rounded-full bg-(--home-paper)" /> : null}
                      </span>
                      <span className="min-w-0 space-y-0.5">
                        <span className="block text-sm font-semibold text-(--home-ink)">
                          {address.namaPenerima}
                        </span>
                        {address.telepon ? (
                          <span className="block text-xs text-(--home-muted)">{address.telepon}</span>
                        ) : null}
                        <span className="block text-sm text-(--home-muted)">
                          {address.alamatLengkap}
                        </span>
                        <span className="block text-xs text-(--home-muted)">
                          {hasShippingDetails(address)
                            ? `${address.kota}, ${address.provinsi} ${address.kodePos}`
                            : "Lengkapi rincian wilayah dan kode pos sebelum pengiriman"}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditSheet(address)}
                      className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium text-(--home-accent) hover:bg-(--home-hero)"
                    >
                      <Edit2 className="size-3.5" aria-hidden="true" />
                      {hasShippingDetails(address) ? "Edit" : "Lengkapi"}
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                aria-pressed={addressMode === "manual"}
                onClick={() => setAddressMode("manual")}
                className={cn(
                  styles.optionRow,
                  "cursor-pointer items-center",
                  addressMode === "manual" && styles.optionRowActive
                )}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={cn(
                      styles.radioDot,
                      "mt-0",
                      addressMode === "manual" && styles.radioDotActive
                    )}
                  >
                    {addressMode === "manual" ? (
                      <span className="size-1.5 rounded-full bg-(--home-paper)" />
                    ) : null}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-(--home-ink)">
                    <Plus className="size-4 text-(--home-accent)" aria-hidden="true" />
                    Gunakan Alamat Lain
                  </span>
                </span>
              </button>
            </div>
          ) : null}

          {addressMode === "manual" ? (
            <Form {...manualForm}>
              <form className="space-y-3 pt-1">
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    control={manualForm.control}
                    name="namaPenerima"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-(--home-muted)">
                          Nama Penerima
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Nama lengkap penerima"
                            className={styles.fieldControl}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={manualForm.control}
                    name="telepon"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-(--home-muted)">
                          Nomor Telepon
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="081234567890"
                            className={styles.fieldControl}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={manualForm.control}
                  name="alamatLengkap"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-(--home-muted)">
                        Alamat Lengkap
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Nama jalan, nomor bangunan, RT/RW"
                          className={cn(styles.textareaControl, "resize-none")}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    control={manualForm.control}
                    name="provinsi"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-(--home-muted)">
                          Provinsi
                        </FormLabel>
                        <FormControl>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className={cn(styles.fieldControl, "w-full")}>
                              <SelectValue placeholder="Pilih provinsi" />
                            </SelectTrigger>
                            <SelectContent>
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
                    control={manualForm.control}
                    name="kota"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-(--home-muted)">
                          Kota/Kabupaten
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Jakarta Selatan"
                            className={styles.fieldControl}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={manualForm.control}
                  name="kodePos"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-(--home-muted)">
                        Kode Pos
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="12450"
                          className={styles.fieldControl}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          ) : null}
        </section>

        {/* Shipping method */}
        <section aria-labelledby="checkout-metode-kirim" className="space-y-3">
          <h2 id="checkout-metode-kirim" className={styles.sectionHeading}>
            Metode Pengiriman
          </h2>
          <div className={styles.shippingInfoBox}>
            <div>
              <p className="text-sm font-medium text-(--home-ink)">
                {CHECKOUT_COURIER}
              </p>
            </div>
            <span className="text-sm font-semibold tabular-nums text-(--home-ink)">
              {formatRupiah(SHIPPING_FEE)}
            </span>
          </div>
        </section>

        {/* Payment method */}
        <section aria-labelledby="checkout-pembayaran" className="space-y-3">
          <h2 id="checkout-pembayaran" className={styles.sectionHeading}>
            Pembayaran
          </h2>
          <CheckoutPaymentMethod />
        </section>

        {/* Submit */}
        <div className="pt-1">
          <button
            type="button"
            disabled={isSubmittingOrder}
            onClick={handleCheckout}
            className={styles.primaryCta}
          >
            <Lock className="size-4" aria-hidden="true" />
            {isSubmittingOrder ? "Memproses pesanan..." : "Selesaikan Pesanan"}
          </button>
        </div>
      </div>

      {/* Edit Address Sheet */}
      <Sheet open={isEditSheetOpen} onOpenChange={setIsEditSheetOpen}>
        <SheetContent
          side="right"
          className={cn(theme.storeTheme, "flex flex-col overflow-hidden bg-(--home-paper) text-(--home-ink) sm:max-w-lg")}
        >
          <SheetHeader className="border-b border-(--home-line)">
            <SheetTitle className="text-(--home-ink)">Edit Alamat Pengiriman</SheetTitle>
          </SheetHeader>

          <Form {...editForm}>
            <form
              onSubmit={editForm.handleSubmit(onEditSubmit)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={editForm.control}
                    name="namaPenerima"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-(--home-muted)">
                          Nama Penerima
                        </FormLabel>
                        <FormControl>
                          <Input className={styles.fieldControl} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editForm.control}
                    name="telepon"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-(--home-muted)">
                          Nomor Telepon
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="081234567890" className={styles.fieldControl} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={editForm.control}
                  name="alamatLengkap"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-(--home-muted)">
                        Alamat Lengkap (Jalan, RT/RW, Gedung)
                      </FormLabel>
                      <FormControl>
                        <Textarea rows={3} className={cn(styles.textareaControl, "resize-none")} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={editForm.control}
                    name="provinsi"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-(--home-muted)">
                          Provinsi
                        </FormLabel>
                        <FormControl>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className={cn(styles.fieldControl, "w-full")}>
                              <SelectValue placeholder="Pilih provinsi" />
                            </SelectTrigger>
                            <SelectContent>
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
                    control={editForm.control}
                    name="kota"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-(--home-muted)">
                          Kota/Kabupaten
                        </FormLabel>
                        <FormControl>
                          <Input className={styles.fieldControl} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={editForm.control}
                  name="kodePos"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-(--home-muted)">
                        Kode Pos
                      </FormLabel>
                      <FormControl>
                        <Input className={styles.fieldControl} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <SheetFooter className="border-t border-(--home-line) px-4 py-4">
                <Button type="button" variant="ghost" onClick={() => setIsEditSheetOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={editForm.formState.isSubmitting}
                  className="bg-(--home-button) text-(--home-button-text) hover:opacity-90"
                >
                  Simpan Perubahan
                </Button>
              </SheetFooter>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </CheckoutShell>
  );
}
