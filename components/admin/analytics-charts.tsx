"use client"

import { useId, useState } from "react"

import { formatCompactRupiah, formatCurrency, type TrendBucket } from "@/lib/admin/report-utils"

export function SalesValueTrendChart({
  buckets,
  granularityLabel = "periode",
}: {
  buckets: TrendBucket[]
  granularityLabel?: string
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const gradientId = useId()

  const maxSales = Math.max(0, ...buckets.map((bucket) => bucket.salesValue))
  const ceiling = maxSales > 0 ? Math.ceil(maxSales / 250_000) * 250_000 : 1_000_000

  const svgWidth = Math.max(540, buckets.length * 80 + 82)
  const svgHeight = 224
  const padLeft = 68
  const padRight = 24
  const padTop = 18
  const padBottom = 36
  const plotWidth = svgWidth - padLeft - padRight
  const plotHeight = svgHeight - padTop - padBottom

  const points = buckets.map((bucket, index) => {
    const x =
      buckets.length <= 1
        ? padLeft + plotWidth / 2
        : padLeft + (index / (buckets.length - 1)) * plotWidth
    const y =
      padTop + plotHeight - (ceiling > 0 ? (bucket.salesValue / ceiling) * plotHeight : 0)
    return { x, y, bucket, index }
  })

  const linePath = points
    .map((point, idx) => `${idx === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ")

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(
          1
        )} L ${points[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : ""

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(ceiling * ratio),
    y: padTop + plotHeight - ratio * plotHeight,
  }))

  const activePoint =
    activeIndex !== null && points[activeIndex]
      ? points[activeIndex]
      : points.reduce<(typeof points)[number] | null>(
          (best, cur) => (!best || cur.bucket.salesValue >= best.bucket.salesValue ? cur : best),
          null
        )

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-foreground">
        {activePoint ? (
          <>
            <span className="block text-xs text-muted-foreground">
              {activeIndex !== null ? "Periode dipilih" : `Puncak per ${granularityLabel}`}:{" "}
              <strong className="font-medium text-foreground">
                {activePoint.bucket.tooltipRange}
              </strong>
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-2 text-base font-semibold tabular-nums text-foreground">
              {formatCurrency(activePoint.bucket.salesValue)}
              <small className="text-xs font-normal text-muted-foreground">
                â€¢ {activePoint.bucket.paidOrderCount} transaksi terbayar
              </small>
            </span>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">Belum ada data pada rentang ini.</span>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <svg
          className="h-auto w-full select-none overflow-visible text-primary"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="Grafik perkembangan nilai penjualan"
          onMouseLeave={() => setActiveIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="currentColor"
                className="text-border"
                strokeDasharray="3 3"
              />
              <text
                className="fill-muted-foreground text-xs font-normal"
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
              >
                {formatCompactRupiah(tick.value).replace(/^Rp\s+/, "Rp")}
              </text>
            </g>
          ))}

          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
          {linePath && <path d={linePath} fill="none" stroke="currentColor" strokeWidth="2" />}

          {activePoint && activeIndex !== null && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={padTop}
              y2={padTop + plotHeight}
              stroke="currentColor"
              className="text-muted-foreground"
              strokeOpacity={0.45}
              strokeDasharray="2 2"
              strokeWidth="1.5"
            />
          )}

          {points.map((point) => {
            const isHovered = activeIndex === point.index
            const hitWidth = Math.max(24, plotWidth / Math.max(1, points.length))
            return (
              <g key={point.bucket.key}>
                <text
                  className={`text-xs font-normal transition-colors ${
                    isHovered ? "fill-foreground font-medium" : "fill-muted-foreground"
                  }`}
                  x={point.x}
                  y={svgHeight - 10}
                  textAnchor="middle"
                >
                  {point.bucket.label}
                </text>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isHovered ? 5 : 3.5}
                  className="fill-background stroke-primary transition-all"
                  strokeWidth={isHovered ? 2.5 : 2}
                />
                <rect
                  className="cursor-pointer fill-transparent"
                  x={point.x - hitWidth / 2}
                  y={padTop}
                  width={hitWidth}
                  height={plotHeight + 24}
                  tabIndex={0}
                  aria-label={`${point.bucket.tooltipRange}: ${formatCurrency(
                    point.bucket.salesValue
                  )} dari ${point.bucket.paidOrderCount} transaksi terbayar`}
                  onMouseEnter={() => setActiveIndex(point.index)}
                  onFocus={() => setActiveIndex(point.index)}
                  onClick={() => setActiveIndex(point.index)}
                  onBlur={() => setActiveIndex(null)}
                />
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export function OrderVolumeTrendChart({
  buckets,
  granularityLabel = "periode",
  showLegend = true,
}: {
  buckets: TrendBucket[]
  granularityLabel?: string
  showLegend?: boolean
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const maxOrders = Math.max(0, ...buckets.map((bucket) => bucket.orderCount))
  const ceiling = maxOrders > 0 ? Math.max(4, Math.ceil(maxOrders / 2) * 2) : 4

  const svgWidth = Math.max(540, buckets.length * 80 + 62)
  const svgHeight = 224
  const padLeft = 48
  const padRight = 24
  const padTop = 18
  const padBottom = 36
  const plotWidth = svgWidth - padLeft - padRight
  const plotHeight = svgHeight - padTop - padBottom

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(ceiling * ratio),
    y: padTop + plotHeight - ratio * plotHeight,
  }))
  const uniqueTicks = yTicks.filter(
    (tick, idx, arr) => idx === 0 || tick.value !== arr[idx - 1].value
  )

  const slotWidth = plotWidth / Math.max(1, buckets.length)
  const barWidth = Math.min(34, Math.max(14, slotWidth * 0.56))
  const activeBucket =
    activeIndex !== null && buckets[activeIndex]
      ? buckets[activeIndex]
      : buckets.reduce<TrendBucket | null>(
          (best, cur) => (!best || cur.orderCount >= best.orderCount ? cur : best),
          null
        )

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-foreground">
        {activeBucket ? (
          <>
            <span className="block text-xs text-muted-foreground">
              {activeIndex !== null ? "Periode dipilih" : `Volume tertinggi per ${granularityLabel}`}:{" "}
              <strong className="font-medium text-foreground">
                {activeBucket.tooltipRange}
              </strong>
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-2 text-base font-semibold tabular-nums text-foreground">
              {activeBucket.orderCount} pesanan
              <small className="text-xs font-normal text-muted-foreground">
                â€¢ {activeBucket.paidOrderCount} pembayaran berhasil
              </small>
            </span>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">Belum ada data pada rentang ini.</span>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <svg
          className="h-auto w-full select-none overflow-visible"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="Grafik jumlah pesanan berdasarkan periode"
          onMouseLeave={() => setActiveIndex(null)}
        >
          {uniqueTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="currentColor"
                className="text-border"
                strokeDasharray="3 3"
              />
              <text
                className="fill-muted-foreground text-xs font-normal"
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
              >
                {tick.value}
              </text>
            </g>
          ))}

          {buckets.map((bucket, index) => {
            const centerX = padLeft + slotWidth * index + slotWidth / 2
            const totalBarHeight = (bucket.orderCount / ceiling) * plotHeight
            const paidBarHeight = (bucket.paidOrderCount / ceiling) * plotHeight
            const totalY = padTop + plotHeight - totalBarHeight
            const paidY = padTop + plotHeight - paidBarHeight
            const isHovered = activeIndex === index
            return (
              <g key={bucket.key}>
                {bucket.orderCount > 0 && (
                  <rect
                    className={`transition-all ${
                      isHovered ? "fill-muted-foreground/40" : "fill-muted-foreground/25"
                    }`}
                    x={centerX - barWidth / 2}
                    y={totalY}
                    width={barWidth}
                    height={Math.max(2, totalBarHeight)}
                    rx={4}
                  />
                )}
                {bucket.paidOrderCount > 0 && (
                  <rect
                    className={`transition-all ${
                      isHovered ? "fill-primary" : "fill-primary/90"
                    }`}
                    x={centerX - barWidth / 2}
                    y={paidY}
                    width={barWidth}
                    height={Math.max(2, paidBarHeight)}
                    rx={4}
                  />
                )}
                <text
                  className={`text-xs font-normal transition-colors ${
                    isHovered ? "fill-foreground font-medium" : "fill-muted-foreground"
                  }`}
                  x={centerX}
                  y={svgHeight - 10}
                  textAnchor="middle"
                >
                  {bucket.label}
                </text>
                <rect
                  className="cursor-pointer fill-transparent"
                  x={padLeft + slotWidth * index}
                  y={padTop}
                  width={slotWidth}
                  height={plotHeight + 24}
                  tabIndex={0}
                  aria-label={`${bucket.tooltipRange}: ${bucket.orderCount} total pesanan, ${bucket.paidOrderCount} pembayaran berhasil`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => setActiveIndex(index)}
                  onBlur={() => setActiveIndex(null)}
                />
              </g>
            )
          })}
        </svg>
      </div>

      {showLegend && (
        <div className="flex items-center justify-center gap-5 pt-1 text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-2">
            <i className="inline-block size-2.5 rounded-xs bg-primary" />
            Pembayaran berhasil
          </span>
          <span className="flex items-center gap-2">
            <i className="inline-block size-2.5 rounded-xs bg-muted-foreground/30" />
            Belum / gagal bayar
          </span>
        </div>
      )}
    </div>
  )
}
