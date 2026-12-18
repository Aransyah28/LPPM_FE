"use client";

import { Edit2, Lock, Plus } from "lucide-react";
import Link from "next/link";

import { AddressFormFields } from "@/components/shop/checkout/address-form-fields";
import { AddressSheet } from "@/components/shop/checkout/address-sheet";
import {
  CheckoutPaymentMethod,
  CheckoutShell,
  CheckoutSummaryPanel,
} from "@/components/shop/checkout/checkout-shell";
import styles from "@/components/shop/checkout/checkout.module.css";
import { Form } from "@/components/ui/form";
import { useCheckoutPage } from "@/hooks/shop/use-checkout-page";
import { formatRupiah } from "@/lib/format";
import { hasShippingDetails } from "@/lib/shop/address";
import { ADMIN_FEE, CHECKOUT_COURIER, SHIPPING_FEE } from "@/lib/shop/checkout";
import { cn } from "@/lib/utils";

export default function CheckoutPage() {
  const checkout = useCheckoutPage();

  if (checkout.shouldHidePage) return null;

  const { summaryItems, subtotal, totalItems, totalPrice } = checkout.summary;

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
            <p className="text-sm font-medium text-(--home-ink)">{checkout.user?.nama || "Pembeli LPPM"}</p>
            {checkout.user?.email ? (
              <p className="mt-0.5 text-sm text-(--home-muted)">{checkout.user.email}</p>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="checkout-pengiriman" className="space-y-3">
          <h2 id="checkout-pengiriman" className={styles.sectionHeading}>
            Pengiriman
          </h2>

          {checkout.hasSavedAddresses ? (
            <div className={styles.optionGroup}>
              {checkout.alamatList.map((address) => {
                const isSelected =
                  checkout.addressMode === "saved" && checkout.selectedAddressId === address.id;
                return (
                  <div
                    key={address.id}
                    className={cn(styles.optionRow, isSelected && styles.optionRowActive)}
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => checkout.handleSelectSavedAddress(address.id)}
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
                      onClick={() => checkout.handleOpenEditSheet(address)}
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
                aria-pressed={checkout.addressMode === "manual"}
                onClick={() => checkout.setAddressMode("manual")}
                className={cn(
                  styles.optionRow,
                  "cursor-pointer items-center",
                  checkout.addressMode === "manual" && styles.optionRowActive,
                )}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={cn(
                      styles.radioDot,
                      "mt-0",
                      checkout.addressMode === "manual" && styles.radioDotActive,
                    )}
                  >
                    {checkout.addressMode === "manual" ? (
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

          {checkout.addressMode === "manual" ? (
            <Form {...checkout.manualForm}>
              <form className="space-y-3 pt-1">
                <AddressFormFields
                  control={checkout.manualForm.control}
                  gridGapClassName="gap-3"
                  labelClassName="text-xs font-medium text-(--home-muted)"
                  inputClassName={styles.fieldControl}
                  textareaClassName={styles.textareaControl}
                  selectTriggerClassName={styles.fieldControl}
                  addressLabel="Alamat Lengkap"
                  addressRows={2}
                  namePlaceholder="Nama lengkap penerima"
                  phonePlaceholder="081234567890"
                  addressPlaceholder="Nama jalan, nomor bangunan, RT/RW"
                  kotaPlaceholder="Jakarta Selatan"
                  kodePosPlaceholder="12450"
                />
              </form>
            </Form>
          ) : null}
        </section>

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

        <section aria-labelledby="checkout-pembayaran" className="space-y-3">
          <h2 id="checkout-pembayaran" className={styles.sectionHeading}>
            Pembayaran
          </h2>
          <CheckoutPaymentMethod />
        </section>

        <div className="pt-1">
          <button
            type="button"
            disabled={checkout.isSubmittingOrder}
            onClick={checkout.handleCheckout}
            className={styles.primaryCta}
          >
            <Lock className="size-4" aria-hidden="true" />
            {checkout.isSubmittingOrder ? "Memproses pesanan..." : "Selesaikan Pesanan"}
          </button>
        </div>
      </div>

      <AddressSheet
        open={checkout.isEditSheetOpen}
        onOpenChange={checkout.setIsEditSheetOpen}
        title="Edit Alamat Pengiriman"
        submitLabel="Simpan Perubahan"
        form={checkout.editForm}
        onSubmit={checkout.onEditSubmit}
        sheetContentClassName="sm:max-w-lg"
        sheetTitleClassName="text-(--home-ink)"
        submitClassName="bg-(--home-button) text-(--home-button-text) hover:opacity-90"
        fieldsProps={{
          gridGapClassName: "gap-4",
          labelClassName: "text-xs font-medium text-(--home-muted)",
          inputClassName: styles.fieldControl,
          textareaClassName: styles.textareaControl,
          selectTriggerClassName: styles.fieldControl,
        }}
      />
    </CheckoutShell>
  );
}
