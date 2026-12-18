import type { TrendBucket } from "@/lib/admin/report-utils";

export interface SalesChartPoint {
  x: number;
  y: number;
  bucket: TrendBucket;
  index: number;
}

export function computeSalesTrendGeometry(buckets: TrendBucket[]) {
  const maxSales = Math.max(0, ...buckets.map((bucket) => bucket.salesValue));
  const ceiling =
    maxSales > 0 ? Math.ceil(maxSales / 250_000) * 250_000 : 1_000_000;

  const svgWidth = Math.max(540, buckets.length * 80 + 82);
  const svgHeight = 224;
  const padLeft = 68;
  const padRight = 24;
  const padTop = 18;
  const padBottom = 36;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const points: SalesChartPoint[] = buckets.map((bucket, index) => {
    const x =
      buckets.length <= 1
        ? padLeft + plotWidth / 2
        : padLeft + (index / (buckets.length - 1)) * plotWidth;
    const y =
      padTop +
      plotHeight -
      (ceiling > 0 ? (bucket.salesValue / ceiling) * plotHeight : 0);
    return { x, y, bucket, index };
  });

  const linePath = points
    .map(
      (point, idx) =>
        `${idx === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
    )
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
          padTop + plotHeight
        ).toFixed(
          1,
        )} L ${points[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : "";

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(ceiling * ratio),
    y: padTop + plotHeight - ratio * plotHeight,
  }));

  const hitWidth = Math.max(24, plotWidth / Math.max(1, points.length));

  const peakPoint = points.reduce<SalesChartPoint | null>(
    (best, cur) =>
      !best || cur.bucket.salesValue >= best.bucket.salesValue ? cur : best,
    null,
  );

  return {
    svgWidth,
    svgHeight,
    padLeft,
    padRight,
    padTop,
    plotHeight,
    hitWidth,
    points,
    linePath,
    areaPath,
    yTicks,
    peakPoint,
  };
}

export interface OrderVolumeBar {
  bucket: TrendBucket;
  index: number;
  centerX: number;
  totalY: number;
  paidY: number;
  totalHeight: number;
  paidHeight: number;
}

export function computeOrderVolumeGeometry(buckets: TrendBucket[]) {
  const maxOrders = Math.max(0, ...buckets.map((bucket) => bucket.orderCount));
  const ceiling =
    maxOrders > 0 ? Math.max(4, Math.ceil(maxOrders / 2) * 2) : 4;

  const svgWidth = Math.max(540, buckets.length * 80 + 62);
  const svgHeight = 224;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 18;
  const padBottom = 36;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(ceiling * ratio),
    y: padTop + plotHeight - ratio * plotHeight,
  }));
  const uniqueTicks = yTicks.filter(
    (tick, idx, arr) => idx === 0 || tick.value !== arr[idx - 1].value,
  );

  const slotWidth = plotWidth / Math.max(1, buckets.length);
  const barWidth = Math.min(34, Math.max(14, slotWidth * 0.56));

  const peakBucket = buckets.reduce<TrendBucket | null>(
    (best, cur) =>
      !best || cur.orderCount >= best.orderCount ? cur : best,
    null,
  );

  const bars: OrderVolumeBar[] = buckets.map((bucket, index) => {
    const centerX = padLeft + slotWidth * index + slotWidth / 2;
    const totalBarHeight = (bucket.orderCount / ceiling) * plotHeight;
    const paidBarHeight = (bucket.paidOrderCount / ceiling) * plotHeight;
    return {
      bucket,
      index,
      centerX,
      totalY: padTop + plotHeight - totalBarHeight,
      paidY: padTop + plotHeight - paidBarHeight,
      totalHeight: Math.max(2, totalBarHeight),
      paidHeight: Math.max(2, paidBarHeight),
    };
  });

  return {
    svgWidth,
    svgHeight,
    padLeft,
    padRight,
    padTop,
    plotHeight,
    slotWidth,
    barWidth,
    uniqueTicks,
    peakBucket,
    bars,
  };
}
