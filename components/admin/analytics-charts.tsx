"use client";

import { useId, useState } from "react";

import {
  computeOrderVolumeGeometry,
  computeSalesTrendGeometry,
} from "@/lib/admin/charts";
import {
  formatCompactRupiah,
  formatCurrency,
  type TrendBucket,
} from "@/lib/admin/report-utils";

export function SalesValueTrendChart({
  buckets,
  granularityLabel = "periode",
}: {
  buckets: TrendBucket[];
  granularityLabel?: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const gradientId = useId();

  const geometry = computeSalesTrendGeometry(buckets);
  const activePoint =
    activeIndex !== null && geometry.points[activeIndex]
      ? geometry.points[activeIndex]
      : geometry.peakPoint;

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-foreground">
        {activePoint ? (
          <>
            <span className="block text-xs text-muted-foreground">
              {activeIndex !== null
                ? "Periode dipilih"
                : `Puncak per ${granularityLabel}`}
              :{" "}
              <strong className="font-medium text-foreground">
                {activePoint.bucket.tooltipRange}
              </strong>
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-2 text-base font-semibold tabular-nums text-foreground">
              {formatCurrency(activePoint.bucket.salesValue)}
              <small className="text-xs font-normal text-muted-foreground">
                • {activePoint.bucket.paidOrderCount} transaksi terbayar
              </small>
            </span>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">
            Belum ada data pada rentang ini.
          </span>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <svg
          className="h-auto w-full select-none overflow-visible text-primary"
          viewBox={`0 0 ${geometry.svgWidth} ${geometry.svgHeight}`}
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

          {geometry.yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={geometry.padLeft}
                x2={geometry.svgWidth - geometry.padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="currentColor"
                className="text-border"
                strokeDasharray="3 3"
              />
              <text
                className="fill-muted-foreground text-xs font-normal"
                x={geometry.padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
              >
                {formatCompactRupiah(tick.value).replace(/^Rp\s+/, "Rp")}
              </text>
            </g>
          ))}

          {geometry.areaPath && (
            <path d={geometry.areaPath} fill={`url(#${gradientId})`} />
          )}
          {geometry.linePath && (
            <path
              d={geometry.linePath}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          )}

          {activePoint && activeIndex !== null && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={geometry.padTop}
              y2={geometry.padTop + geometry.plotHeight}
              stroke="currentColor"
              className="text-muted-foreground"
              strokeOpacity={0.45}
              strokeDasharray="2 2"
              strokeWidth="1.5"
            />
          )}

          {geometry.points.map((point) => {
            const isHovered = activeIndex === point.index;
            return (
              <g key={point.bucket.key}>
                <text
                  className={`text-xs font-normal transition-colors ${
                    isHovered
                      ? "fill-foreground font-medium"
                      : "fill-muted-foreground"
                  }`}
                  x={point.x}
                  y={geometry.svgHeight - 10}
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
                  x={point.x - geometry.hitWidth / 2}
                  y={geometry.padTop}
                  width={geometry.hitWidth}
                  height={geometry.plotHeight + 24}
                  tabIndex={0}
                  aria-label={`${point.bucket.tooltipRange}: ${formatCurrency(
                    point.bucket.salesValue,
                  )} dari ${point.bucket.paidOrderCount} transaksi terbayar`}
                  onMouseEnter={() => setActiveIndex(point.index)}
                  onFocus={() => setActiveIndex(point.index)}
                  onClick={() => setActiveIndex(point.index)}
                  onBlur={() => setActiveIndex(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function OrderVolumeTrendChart({
  buckets,
  granularityLabel = "periode",
  showLegend = true,
}: {
  buckets: TrendBucket[];
  granularityLabel?: string;
  showLegend?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const geometry = computeOrderVolumeGeometry(buckets);
  const activeBucket =
    activeIndex !== null && buckets[activeIndex]
      ? buckets[activeIndex]
      : geometry.peakBucket;

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-foreground">
        {activeBucket ? (
          <>
            <span className="block text-xs text-muted-foreground">
              {activeIndex !== null
                ? "Periode dipilih"
                : `Volume tertinggi per ${granularityLabel}`}
              :{" "}
              <strong className="font-medium text-foreground">
                {activeBucket.tooltipRange}
              </strong>
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-2 text-base font-semibold tabular-nums text-foreground">
              {activeBucket.orderCount} pesanan
              <small className="text-xs font-normal text-muted-foreground">
                • {activeBucket.paidOrderCount} pembayaran berhasil
              </small>
            </span>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">
            Belum ada data pada rentang ini.
          </span>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <svg
          className="h-auto w-full select-none overflow-visible"
          viewBox={`0 0 ${geometry.svgWidth} ${geometry.svgHeight}`}
          role="img"
          aria-label="Grafik jumlah pesanan berdasarkan periode"
          onMouseLeave={() => setActiveIndex(null)}
        >
          {geometry.uniqueTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={geometry.padLeft}
                x2={geometry.svgWidth - geometry.padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="currentColor"
                className="text-border"
                strokeDasharray="3 3"
              />
              <text
                className="fill-muted-foreground text-xs font-normal"
                x={geometry.padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
              >
                {tick.value}
              </text>
            </g>
          ))}

          {geometry.bars.map((bar) => {
            const isHovered = activeIndex === bar.index;
            return (
              <g key={bar.bucket.key}>
                {bar.bucket.orderCount > 0 && (
                  <rect
                    className={`transition-all ${
                      isHovered
                        ? "fill-muted-foreground/40"
                        : "fill-muted-foreground/25"
                    }`}
                    x={bar.centerX - geometry.barWidth / 2}
                    y={bar.totalY}
                    width={geometry.barWidth}
                    height={bar.totalHeight}
                    rx={4}
                  />
                )}
                {bar.bucket.paidOrderCount > 0 && (
                  <rect
                    className={`transition-all ${
                      isHovered ? "fill-primary" : "fill-primary/90"
                    }`}
                    x={bar.centerX - geometry.barWidth / 2}
                    y={bar.paidY}
                    width={geometry.barWidth}
                    height={bar.paidHeight}
                    rx={4}
                  />
                )}
                <text
                  className={`text-xs font-normal transition-colors ${
                    isHovered
                      ? "fill-foreground font-medium"
                      : "fill-muted-foreground"
                  }`}
                  x={bar.centerX}
                  y={geometry.svgHeight - 10}
                  textAnchor="middle"
                >
                  {bar.bucket.label}
                </text>
                <rect
                  className="cursor-pointer fill-transparent"
                  x={geometry.padLeft + geometry.slotWidth * bar.index}
                  y={geometry.padTop}
                  width={geometry.slotWidth}
                  height={geometry.plotHeight + 24}
                  tabIndex={0}
                  aria-label={`${bar.bucket.tooltipRange}: ${bar.bucket.orderCount} total pesanan, ${bar.bucket.paidOrderCount} pembayaran berhasil`}
                  onMouseEnter={() => setActiveIndex(bar.index)}
                  onFocus={() => setActiveIndex(bar.index)}
                  onClick={() => setActiveIndex(bar.index)}
                  onBlur={() => setActiveIndex(null)}
                />
              </g>
            );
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
  );
}
