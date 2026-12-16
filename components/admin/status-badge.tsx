import { cn } from "@/lib/utils"

export type StatusBadgeDomain = "order" | "payment" | "product" | "submission"

type BadgeTone = "success" | "warning" | "info" | "danger" | "neutral"

const TONE_CLASSES: Record<BadgeTone, { wrapper: string; dot: string }> = {
  success: {
    wrapper: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-600",
  },
  warning: {
    wrapper: "border-amber-200 bg-amber-50 text-amber-900",
    dot: "bg-amber-600",
  },
  info: {
    wrapper: "border-blue-200 bg-blue-50 text-blue-800",
    dot: "bg-blue-600",
  },
  danger: {
    wrapper: "border-rose-200 bg-rose-50 text-rose-800",
    dot: "bg-rose-600",
  },
  neutral: {
    wrapper: "border-slate-200 bg-slate-100 text-slate-700",
    dot: "bg-slate-500",
  },
}

const STATUS_CONFIG: Record<StatusBadgeDomain, Record<string, { label: string; tone: BadgeTone }>> = {
  order: {
    menunggu_pembayaran: { label: "Menunggu Pembayaran", tone: "warning" },
    pending_payment: { label: "Menunggu Pembayaran", tone: "warning" },
    "menunggu pembayaran": { label: "Menunggu Pembayaran", tone: "warning" },
    menunggu_pengiriman: { label: "Menunggu Pengiriman", tone: "info" },
    paid: { label: "Menunggu Pengiriman", tone: "info" },
    "menunggu pengiriman": { label: "Menunggu Pengiriman", tone: "info" },
    sedang_dikirim: { label: "Sedang Dikirim", tone: "info" },
    "sedang dikirim": { label: "Sedang Dikirim", tone: "info" },
    selesai: { label: "Selesai", tone: "success" },
    gagal: { label: "Gagal", tone: "danger" },
  },
  payment: {
    berhasil: { label: "Berhasil", tone: "success" },
    paid: { label: "Berhasil", tone: "success" },
    "belum dibayar": { label: "Belum dibayar", tone: "warning" },
    pending: { label: "Belum dibayar", tone: "warning" },
    gagal: { label: "Gagal", tone: "danger" },
    failed: { label: "Gagal", tone: "danger" },
    expired: { label: "Kedaluwarsa", tone: "danger" },
  },
  product: {
    published: { label: "Published", tone: "success" },
    dipublikasikan: { label: "Dipublikasikan", tone: "success" },
    archived: { label: "Archived", tone: "warning" },
    diarsipkan: { label: "Diarsipkan", tone: "warning" },
    draft: { label: "Draft", tone: "neutral" },
  },
  submission: {
    menunggu: { label: "Diterima", tone: "neutral" },
    diterima: { label: "Diterima", tone: "neutral" },
    diproses: { label: "Diproses", tone: "info" },
    selesai: { label: "Selesai", tone: "success" },
  },
}

export function StatusBadge({
  status,
  domain = "order",
  labelOverride,
  showDot = true,
  className,
}: {
  status: string
  domain?: StatusBadgeDomain
  labelOverride?: string
  showDot?: boolean
  className?: string
}) {
  const normalized = status.trim().toLowerCase()
  const config = STATUS_CONFIG[domain]?.[normalized] ?? {
    label: status,
    tone: "neutral" as BadgeTone,
  }
  const toneStyle = TONE_CLASSES[config.tone]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4",
        toneStyle.wrapper,
        className
      )}
    >
      {showDot && (
        <span className={cn("size-1.5 shrink-0 rounded-full", toneStyle.dot)} aria-hidden="true" />
      )}
      <span>{labelOverride ?? config.label}</span>
    </span>
  )
}
