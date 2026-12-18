"use client";

import { useMemo } from "react";
import { formatAuthors } from "@/lib/format";
import { useAdminStore } from "@/stores/admin-store";
import type { Order } from "@/lib/types";
import type { PrototypeOrder, ReportCatalogProduct } from "@/lib/admin/report-utils";

const statuses = {
  pending_payment: "Menunggu Pembayaran", menunggu_pembayaran: "Menunggu Pembayaran",
  paid: "Menunggu Pengiriman", menunggu_pengiriman: "Menunggu Pengiriman",
  sedang_dikirim: "Sedang Dikirim", selesai: "Selesai", gagal: "Gagal",
} as const;

export function toReportOrder(order: Order): PrototypeOrder {
  const payment = order.payment?.status;
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    orderedAt: order.createdAt,
    subtotal: order.subtotal,
    shippingFee: order.shippingFee ?? 0,
    adminFee: order.adminFee ?? order.biayaLayanan ?? 0,
    discountTotal: order.discountTotal ?? 0,
    total: order.total,
    status: statuses[order.status],
    buyer: { name: order.customerName || order.address.namaPenerima, email: order.customerEmail || "â€”",
      phone: order.address.telepon, address: [order.address.alamatLengkap, order.address.kota, order.address.provinsi, order.address.kodePos].filter(Boolean).join(", ") },
    items: order.items.map(item => ({bookId:item.bookId, title:item.judul || "Buku", quantity:item.qty, unitPrice:item.hargaSnapshot, image:item.coverUrl || ""})),
    shipping: order.shipping,
    payment: {method: order.paymentMethod, paidAt:order.payment?.paidAt || order.paidAt,
      status: payment === "paid" || order.paidAt ? "Berhasil" : payment === "failed" || payment === "expired" || order.status === "gagal" ? "Gagal" : "Belum dibayar"},
  };
}

export function useAdminReport() {
  const books = useAdminStore(s => s.books);
  const categories = useAdminStore(s => s.categories);
  const orders = useAdminStore(s => s.orders);
  return useMemo(() => ({
    orders: orders.map(toReportOrder),
    categories: categories.map(c => ({id:c.id, name:c.nama, description:c.deskripsi})),
    products: books.map((b): ReportCatalogProduct => ({id:b.id, slug:b.slug, title:b.judul, author: formatAuthors(b.daftarPenulis, b.penulis), category:b.kategori,
      isbn:b.isbn || "â€”", publicationYear:Number(b.tahunTerbit), price:b.harga, discount:b.discount ?? null, updated:b.updatedAt?.slice(0,10),
      cover:b.coverUrl, weight:b.berat, length:b.panjang, width:b.lebar, height:b.tinggi,
      status: b.status === "published" ? "Published" : b.status === "draft" ? "Draft" : "Archived"})),
  }), [books, categories, orders]);
}
