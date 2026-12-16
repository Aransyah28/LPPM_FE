import { cn } from "@/lib/utils"

export type StatusBadgeDomain = "order" | "payment" | "product" | "submission"

type BadgeTone = "success" | "warning" | "info" | "danger" | "neutral"

const TONE_CLASSES: Record<BadgeTone, string> = {
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  warning:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300",
  info:
    "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300",
  danger:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300",
  neutral:
    "border-border bg-muted text-muted-foreground",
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
    menunggu: { label: "Diterima", tone: "info" },
    diterima: { label: "Diterima", tone: "info" },
    diproses: { label: "Diproses", tone: "warning" },
    selesai: { label: "Selesai", tone: "success" },
  },
}

export function StatusBadge({
  status,
  domain = "order",
  labelOverride,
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

  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold leading-4",
        TONE_CLASSES[config.tone],
        className
      )}
    >
      {labelOverride ?? config.label}
    </span>
  )
}
