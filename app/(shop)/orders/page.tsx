"use client";

import { ChevronDown, RotateCw, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { BookCover } from "@/components/shared/book-cover";
import { ShopAccountLoading } from "@/components/shop/layout/shop-account-page";
import { StoreState, statePrimaryAction, statePrimaryLink, stateSecondaryAction, stateSecondaryLink } from "@/components/shop/layout/store-state";
import { Button } from "@/components/ui/button";
import { InputWithIcon } from "@/components/ui/input";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { formatDate, formatRupiah, paymentMethodLabel } from "@/lib/format";
import { fetchMyOrders } from "@/lib/shop/orders";
import type { CartItem, Order, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

const statuses = {
  pending_payment: "Menunggu pembayaran",
  paid: "Lunas",
  menunggu_pengiriman: "Menunggu pengiriman",
  sedang_dikirim: "Sedang dikirim",
  selesai: "Selesai",
  gagal: "Gagal",
} as const;

const control = "h-11 w-full min-w-0 rounded-sm border border-(--home-line) bg-(--home-paper) text-sm text-(--home-ink) focus-visible:outline-2 focus-visible:outline-(--home-accent)";

function normalizeStatus(status: OrderStatus) {
  return status === "menunggu_pembayaran" ? "pending_payment" : status;
}

export default function TrackOrderPage() {
  const params = useSearchParams();
  const accountId = useAuthStore((state) => state.currentUserId);
  const { response, retry } = useCatalogRequest(accountId, fetchMyOrders, { refreshOnFocus: true });
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const highlighted = params.get("orderId");
  const query = keyword.trim().toLowerCase();

  if (!response) return <ShopAccountLoading label="Memuat pesanan" />;
  if (!response.ok || !response.data) {
    return (
      <StoreState kind="error" title="Pesanan gagal dimuat" description="Coba muat ulang daftar pesanan.">
        <Button onClick={retry} className={statePrimaryAction}><RotateCw aria-hidden="true" /> Coba lagi</Button>
      </StoreState>
    );
  }

  const orders = response.data;
  if (!orders.length) {
    return (
      <StoreState kind="empty" title="Belum ada pesanan" description="Pesanan akan muncul di sini setelah Anda selesai membuat pesanan.">
        <Link href="/catalog" className={statePrimaryLink}>Lihat Etalase</Link>
      </StoreState>
    );
  }

  const filtered = orders.filter((order) =>
    (status === "all" || normalizeStatus(order.status) === status) &&
    (!query || [order.orderNumber, order.id, ...order.items.map((item) => item.judul)]
      .some((value) => value?.toLowerCase().includes(query))),
  );

  return (
    <section aria-label="Riwayat pesanan" className="mx-auto max-w-5xl">
      <div className="mb-6 grid gap-3 border-b border-(--home-line) pb-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <InputWithIcon
          icon={Search}
          type="search"
          aria-label="Cari nomor pesanan atau judul buku"
          placeholder="Cari nomor pesanan atau judul buku"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          className={cn(control, "pl-9 placeholder:text-(--home-muted)")}
        />
        <label className="flex items-center gap-3 text-sm">
          <span className="shrink-0">Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className={cn(control, "px-3 sm:w-auto")}>
            <option value="all">Semua status</option>
            {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <p className="text-sm text-(--home-muted)" aria-live="polite">{filtered.length} pesanan</p>
      </div>

      {!filtered.length ? (
        <StoreState kind="empty" title="Pesanan tidak ditemukan" description="Coba kata kunci atau status lain.">
          <Button variant="outline" className={stateSecondaryAction} onClick={() => { setKeyword(""); setStatus("all"); }}>Reset filter</Button>
        </StoreState>
      ) : (
        <div className="grid gap-4">
          {filtered.map((order) => (
            <OrderCard key={order.id} order={order} highlighted={highlighted === order.id || highlighted === order.orderNumber} />
          ))}
        </div>
      )}
    </section>
  );
}

function OrderCover({ item }: { item?: CartItem }) {
  return (
    <span className="relative block aspect-[9/10] w-14 shrink-0 overflow-hidden border border-(--home-line) bg-(--home-mat)">
      <BookCover src={item?.coverUrl ?? ""} alt="" fill sizes="56px" className="object-cover" />
    </span>
  );
}

function OrderCard({ order, highlighted }: { order: Order; highlighted: boolean }) {
  const status = normalizeStatus(order.status);
  const firstItem = order.items[0];
  const count = order.items.reduce((sum, item) => sum + item.qty, 0);
  const shipping = order.shipping;

  return (
    <details open={highlighted || undefined} className={cn("group border bg-(--home-paper)", highlighted ? "border-(--home-accent)" : "border-(--home-line)")}>
      <summary className="grid cursor-pointer list-none gap-4 p-4 hover:bg-(--home-hero) focus-visible:outline-2 focus-visible:outline-(--home-accent) sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5 [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <OrderCover item={firstItem} />
          <div className="min-w-0">
            <p className="break-words text-xs text-(--home-muted)">{order.orderNumber ?? order.id} Â· {formatDate(order.createdAt)}</p>
            <p className="mt-1.5 font-semibold [overflow-wrap:anywhere]">{firstItem?.judul ?? "Pesanan buku"}</p>
            <p className="mt-1 text-sm text-(--home-muted)">{count} buku</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <span className={cn("rounded-sm px-2.5 py-1 text-xs font-semibold", status === "pending_payment" || status === "gagal" ? "bg-(--home-mat) text-(--home-accent)" : "bg-(--home-hero) text-(--home-ink)")}>
            {statuses[status]}
          </span>
          <span className="ml-auto text-sm font-semibold tabular-nums">{formatRupiah(order.total)}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-(--home-muted) group-open:rotate-180" />
        </div>
      </summary>

      <div className="grid gap-6 border-t border-(--home-line) p-4 sm:p-5">
        <div className="grid gap-5 text-sm md:grid-cols-2">
          <section className="min-w-0 border border-(--home-line) bg-(--home-mat) p-4 [overflow-wrap:anywhere]">
            <h2 className="mb-2 font-semibold">Pengiriman</h2>
            {shipping?.courier && <p>{shipping.courier}</p>}
            <p className="text-(--home-muted)">{shipping?.trackingNumber ? "Nomor resi: " + shipping.trackingNumber : "Nomor resi belum tersedia."}</p>
            {!!shipping?.history.length && (
              <ul className="mt-3 space-y-2 border-l border-(--home-line) pl-3">
                {shipping.history.map((event, index) => (
                  <li key={event.time + index}>
                    <p>{event.label}</p>
                    <p className="text-xs text-(--home-muted)">{formatDate(event.time)}{event.location && " Â· " + event.location}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="min-w-0 border border-(--home-line) bg-(--home-mat) p-4 [overflow-wrap:anywhere]">
            <h2 className="mb-2 font-semibold">Alamat Pengiriman</h2>
            <p>{order.address.namaPenerima}</p>
            <p className="mt-1 text-(--home-muted)">{order.address.alamatLengkap}</p>
            <p className="text-(--home-muted)">{order.address.kota}, {order.address.provinsi} {order.address.kodePos}</p>
            {order.address.telepon && <p className="text-(--home-muted)">{order.address.telepon}</p>}
          </section>
        </div>
        <section>
          <h2 className="mb-2 font-semibold">Buku dalam Pesanan</h2>
          <ul className="divide-y divide-(--home-line)">
            {order.items.map((item, index) => (
              <li key={item.bookId + index} className="flex items-center gap-3 py-2 text-sm">
                <OrderCover item={item} />
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <p className="font-medium">{item.judul ?? "Buku LPPM"}</p>
                  <p className="text-(--home-muted)">{item.qty} Ã— {formatRupiah(item.hargaSnapshot)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--home-line) pt-4 text-sm">
          <p className="text-(--home-muted)">{paymentMethodLabel(order.paymentMethod)}</p>
          {status === "pending_payment" && order.vaNumber && (
            <Link href={"/payment/virtual-account?orderId=" + encodeURIComponent(order.id)} className={stateSecondaryLink}>Lihat Pembayaran</Link>
          )}
        </div>
      </div>
    </details>
  );
}
