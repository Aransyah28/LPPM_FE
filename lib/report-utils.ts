// Adaptasi resmi dari reportUtils prototype UPNVJ Press
export type ReportPeriodPreset =
  | 'hari-ini'
  | '7-hari'
  | '30-hari'
  | 'bulan-ini'
  | 'bulan-sebelumnya'
  | 'tahun-ini'
  | 'kustom'

export const REPORT_REFERENCE_DATE = toIsoDateLocal(new Date())

export const REPORT_PERIOD_OPTIONS: Array<{ value: ReportPeriodPreset; label: string }> = [
  { value: 'hari-ini', label: 'Hari Ini' },
  { value: '7-hari', label: '7 Hari Terakhir' },
  { value: '30-hari', label: '30 Hari Terakhir' },
  { value: 'bulan-ini', label: 'Bulan Ini' },
  { value: 'bulan-sebelumnya', label: 'Bulan Sebelumnya' },
  { value: 'tahun-ini', label: 'Tahun Ini' },
  { value: 'kustom', label: 'Rentang Tanggal Kustom' },
]

export const ALL_ORDER_STATUSES = [
  'Menunggu Pembayaran',
  'Menunggu Pengiriman',
  'Sedang Dikirim',
  'Selesai',
  'Gagal',
] as const

export type OrderStatus = (typeof ALL_ORDER_STATUSES)[number]

export interface PrototypeOrderItem {
  bookId?: string
  title: string
  unitPrice: number
  quantity: number
  image: string
}

export interface TrackingEvent {
  time: string
  label: string
  location?: string
}

export interface OrderShipping {
  courier?: string
  trackingNumber?: string
  integrationError?: string
  failureReason?: string
  history: TrackingEvent[]
  status?: string
}

export interface OrderPaymentInfo {
  status: 'Berhasil' | 'Belum dibayar' | 'Gagal'
  method?: string
  paidAt?: string
  failureReason?: string
}

export interface OrderBuyerInfo {
  name: string
  email: string
  phone?: string
  address?: string
}

export interface PrototypeOrder {
  orderNumber?: string
  subtotal?: number
  shippingFee?: number
  adminFee?: number
  discountTotal?: number
  total?: number
  id: string
  orderedAt: string
  buyer: OrderBuyerInfo
  items: PrototypeOrderItem[]
  payment: OrderPaymentInfo
  shipping?: OrderShipping
  status: OrderStatus
}

export interface ReportCatalogProduct {
  id: string | number
  slug?: string
  title: string
  author?: string
  category: string
  isbn: string
  publicationYear: number
  weight?: number
  length?: number
  width?: number
  height?: number
  price: number
  status: 'Draft' | 'Published' | 'Archived'
  updated?: string
  cover: string
}

export interface ReportCatalogCategory {
  id: string | number
  name: string
  description: string
}

export interface TrendBucket {
  key: string
  label: string
  tooltipRange: string
  salesValue: number
  orderCount: number
  paidOrderCount: number
}

export interface ProductPerformanceRow {
  productId: string | number | null
  title: string
  author?: string
  category: string
  isbn: string
  cover: string
  unitPrice: number
  catalogStatus: 'Draft' | 'Published' | 'Archived'
  unitsSold: number
  totalSales: number
  contributionPct: number
  paidOrderIds: string[]
  relatedOrderIds: string[]
}

export interface CategoryPerformanceRow {
  categoryId: string | number | null
  category: string
  description: string
  productCount: number
  unitsSold: number
  totalSales: number
  contributionPct: number
}

export interface StatusDistributionRow {
  status: OrderStatus
  count: number
  percentage: number
  nominalAmount: number
  isPaidRevenue: boolean
}

export interface FilteredOrderRecord {
  order: PrototypeOrder
  basisTimestamp: string
  totalAmount: number
  totalUnits: number
  isPaid: boolean
}

export interface ReportAnalytics {
  startDate: string
  endDate: string
  isValidRange: boolean
  granularityLabel: string
  summary: {
    totalSales: number
    productSalesTotal: number
    totalShippingFee: number
    totalAdminFee: number
    totalDiscount: number
    netNonProductCharges: number
    totalOrders: number
    paidOrders: number
    unpaidOrFailedOrders: number
    completedOrders: number
    completionRate: number
    averageOrderValue: number
    totalUnitsSold: number
  }
  trend: TrendBucket[]
  productPerformance: ProductPerformanceRow[]
  categoryPerformance: CategoryPerformanceRow[]
  statusDistribution: StatusDistributionRow[]
  filteredRecords: FilteredOrderRecord[]
}

function parseIsoDateLocal(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function toIsoDateLocal(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(isoDate: string, delta: number): string {
  const date = parseIsoDateLocal(isoDate)
  date.setDate(date.getDate() + delta)
  return toIsoDateLocal(date)
}

function diffDaysInclusive(startDate: string, endDate: string): number {
  const start = parseIsoDateLocal(startDate)
  const end = parseIsoDateLocal(endDate)
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1
}

export function resolveReportDateRange(
  preset: ReportPeriodPreset,
  customStart: string,
  customEnd: string,
): { startDate: string; endDate: string } {
  const ref = parseIsoDateLocal(REPORT_REFERENCE_DATE)
  const year = ref.getFullYear()
  const month = ref.getMonth()

  switch (preset) {
    case 'hari-ini':
      return { startDate: REPORT_REFERENCE_DATE, endDate: REPORT_REFERENCE_DATE }
    case '7-hari':
      return { startDate: addDays(REPORT_REFERENCE_DATE, -6), endDate: REPORT_REFERENCE_DATE }
    case '30-hari':
      return { startDate: addDays(REPORT_REFERENCE_DATE, -29), endDate: REPORT_REFERENCE_DATE }
    case 'bulan-ini': {
      const firstOfMonth = toIsoDateLocal(new Date(year, month, 1))
      return { startDate: firstOfMonth, endDate: REPORT_REFERENCE_DATE }
    }
    case 'bulan-sebelumnya': {
      const firstPrevMonth = toIsoDateLocal(new Date(year, month - 1, 1))
      const lastPrevMonth = toIsoDateLocal(new Date(year, month, 0))
      return { startDate: firstPrevMonth, endDate: lastPrevMonth }
    }
    case 'tahun-ini': {
      const firstOfYear = `${year}-01-01`
      return { startDate: firstOfYear, endDate: REPORT_REFERENCE_DATE }
    }
    case 'kustom':
      return {
        startDate: customStart || addDays(REPORT_REFERENCE_DATE, -29),
        endDate: customEnd || REPORT_REFERENCE_DATE,
      }
  }
}

export function formatShortDateId(isoDate: string): string {
  if (!isoDate) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseIsoDateLocal(isoDate))
}

function formatDayMonthId(isoDate: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(parseIsoDateLocal(isoDate))
}

export function formatDateRangeLabel(startDate: string, endDate: string): string {
  if (!startDate || !endDate) return '-'
  if (startDate === endDate) return formatShortDateId(startDate)
  return `${formatShortDateId(startDate)} – ${formatShortDateId(endDate)}`
}

export function isOrderPaymentSuccessful(order: PrototypeOrder): boolean {
  return order.payment.status === 'Berhasil'
}

function getOrderTotal(order: PrototypeOrder): number {
  return order.total ?? order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
}

function getOrderUnits(order: PrototypeOrder): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0)
}

export function buildReportAnalytics(
  allOrders: PrototypeOrder[],
  products: ReportCatalogProduct[],
  categories: ReportCatalogCategory[],
  startDate: string,
  endDate: string,
): ReportAnalytics {
  const isValidRange = Boolean(startDate && endDate && startDate <= endDate)

  const filteredRecords: FilteredOrderRecord[] = isValidRange
    ? allOrders
        .map((order) => {
          const basisTimestamp = order.orderedAt
          const basisDate = basisTimestamp.slice(0, 10)
          if (basisDate < startDate || basisDate > endDate) return null
          return {
            order,
            basisTimestamp,
            totalAmount: getOrderTotal(order),
            totalUnits: getOrderUnits(order),
            isPaid: isOrderPaymentSuccessful(order),
          }
        })
        .filter((item): item is FilteredOrderRecord => item !== null)
        .sort((a, b) => b.basisTimestamp.localeCompare(a.basisTimestamp))
    : []

  const paidRecords = filteredRecords.filter((record) => record.isPaid)
  const completedRecords = filteredRecords.filter((record) => record.order.status === 'Selesai')

  const totalSales = paidRecords.reduce((sum, record) => sum + record.totalAmount, 0)
  const productSalesTotal = paidRecords.reduce(
    (sum, record) =>
      sum + record.order.items.reduce((itemSum, item) => itemSum + item.unitPrice * item.quantity, 0),
    0,
  )
  const totalShippingFee = paidRecords.reduce(
    (sum, record) => sum + (record.order.shippingFee ?? 0),
    0,
  )
  const totalAdminFee = paidRecords.reduce(
    (sum, record) => sum + (record.order.adminFee ?? 0),
    0,
  )
  const totalDiscount = paidRecords.reduce(
    (sum, record) => sum + (record.order.discountTotal ?? 0),
    0,
  )
  const netNonProductCharges = totalSales - productSalesTotal
  const totalOrders = filteredRecords.length
  const paidOrders = paidRecords.length
  const unpaidOrFailedOrders = totalOrders - paidOrders
  const completedOrders = completedRecords.length
  const completionRate = totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0
  const averageOrderValue = paidOrders > 0 ? Math.round(totalSales / paidOrders) : 0
  const totalUnitsSold = paidRecords.reduce((sum, record) => sum + record.totalUnits, 0)

  const { buckets: trend, granularityLabel } = buildTrendBuckets(
    filteredRecords,
    startDate,
    endDate,
    isValidRange,
  )

  const productByTitle = new Map<string, ReportCatalogProduct>()
  for (const product of products) {
    productByTitle.set(product.title.toLowerCase(), product)
  }

  const productPerfMap = new Map<string, ProductPerformanceRow>()
  for (const product of products) {
    productPerfMap.set(String(product.id), {
      productId: product.id,
      title: product.title,
      author: product.author,
      category: product.category,
      isbn: product.isbn,
      cover: product.cover,
      unitPrice: product.price,
      catalogStatus: product.status,
      unitsSold: 0,
      totalSales: 0,
      contributionPct: 0,
      paidOrderIds: [],
      relatedOrderIds: [],
    })
  }

  for (const record of filteredRecords) {
    for (const item of record.order.items) {
      const title = item.title.toLowerCase()
      const key = item.bookId || String(productByTitle.get(title)?.id ?? title)
      let row = productPerfMap.get(key)
      if (!row) {
        const matched = item.bookId ? undefined : productByTitle.get(title)
        row = {
          productId: matched?.id ?? null,
          title: item.title,
          category: matched?.category ?? 'Lainnya',
          isbn: matched?.isbn ?? '-',
          cover: item.image,
          unitPrice: item.unitPrice,
          catalogStatus: matched?.status ?? 'Published',
          unitsSold: 0,
          totalSales: 0,
          contributionPct: 0,
          paidOrderIds: [],
          relatedOrderIds: [],
        }
        productPerfMap.set(key, row)
      }
      if (!row.relatedOrderIds.includes(record.order.id)) {
        row.relatedOrderIds.push(record.order.id)
      }
      if (record.isPaid) {
        row.unitsSold += item.quantity
        row.totalSales += item.unitPrice * item.quantity
        if (!row.paidOrderIds.includes(record.order.id)) {
          row.paidOrderIds.push(record.order.id)
        }
      }
    }
  }

  const productPerformance = Array.from(productPerfMap.values())
    .map((row) => ({
      ...row,
      contributionPct: productSalesTotal > 0 ? (row.totalSales / productSalesTotal) * 100 : 0,
    }))
    .sort((a, b) => b.totalSales - a.totalSales || b.unitsSold - a.unitsSold || a.title.localeCompare(b.title))

  const categoryPerfMap = new Map<string, CategoryPerformanceRow>()
  for (const category of categories) {
    const countInCatalog = products.filter(
      (product) => product.category.toLowerCase() === category.name.toLowerCase(),
    ).length
    categoryPerfMap.set(category.name.toLowerCase(), {
      categoryId: category.id,
      category: category.name,
      description: category.description,
      productCount: countInCatalog,
      unitsSold: 0,
      totalSales: 0,
      contributionPct: 0,
    })
  }

  for (const productRow of productPerformance) {
    const key = productRow.category.toLowerCase()
    let catRow = categoryPerfMap.get(key)
    if (!catRow) {
      catRow = {
        categoryId: null,
        category: productRow.category,
        description: 'Kategori produk katalog',
        productCount: 1,
        unitsSold: 0,
        totalSales: 0,
        contributionPct: 0,
      }
      categoryPerfMap.set(key, catRow)
    }
    catRow.unitsSold += productRow.unitsSold
    catRow.totalSales += productRow.totalSales
  }

  const categoryPerformance = Array.from(categoryPerfMap.values())
    .map((row) => ({
      ...row,
      contributionPct: productSalesTotal > 0 ? (row.totalSales / productSalesTotal) * 100 : 0,
    }))
    .sort((a, b) => b.totalSales - a.totalSales || b.unitsSold - a.unitsSold || a.category.localeCompare(b.category))

  const statusDistribution: StatusDistributionRow[] = ALL_ORDER_STATUSES.map((status) => {
    const matching = filteredRecords.filter((record) => record.order.status === status)
    const count = matching.length
    const nominalAmount = matching.reduce((sum, record) => sum + record.totalAmount, 0)
    return {
      status,
      count,
      percentage: totalOrders > 0 ? (count / totalOrders) * 100 : 0,
      nominalAmount,
      isPaidRevenue:
        status === 'Menunggu Pengiriman' || status === 'Sedang Dikirim' || status === 'Selesai',
    }
  })

  return {
    startDate,
    endDate,
    isValidRange,
    granularityLabel,
    summary: {
      totalSales,
      productSalesTotal,
      totalShippingFee,
      totalAdminFee,
      totalDiscount,
      netNonProductCharges,
      totalOrders,
      paidOrders,
      unpaidOrFailedOrders,
      completedOrders,
      completionRate,
      averageOrderValue,
      totalUnitsSold,
    },
    trend,
    productPerformance,
    categoryPerformance,
    statusDistribution,
    filteredRecords,
  }
}

function buildTrendBuckets(
  records: FilteredOrderRecord[],
  startDate: string,
  endDate: string,
  isValidRange: boolean,
): { buckets: TrendBucket[]; granularityLabel: string } {
  if (!isValidRange) {
    return { buckets: [], granularityLabel: 'periode' }
  }

  const dayCount = diffDaysInclusive(startDate, endDate)

  if (dayCount === 1) {
    const dateLabel = formatShortDateId(startDate)
    const hourSlots = [
      { startHour: 0, endHour: 3, label: '00–04', range: '00.00 – 03.59 WIB' },
      { startHour: 4, endHour: 7, label: '04–08', range: '04.00 – 07.59 WIB' },
      { startHour: 8, endHour: 11, label: '08–12', range: '08.00 – 11.59 WIB' },
      { startHour: 12, endHour: 15, label: '12–16', range: '12.00 – 15.59 WIB' },
      { startHour: 16, endHour: 19, label: '16–20', range: '16.00 – 19.59 WIB' },
      { startHour: 20, endHour: 23, label: '20–24', range: '20.00 – 23.59 WIB' },
    ]
    const buckets: TrendBucket[] = hourSlots.map((slot) => ({
      key: `${startDate}-${slot.label}`,
      label: slot.label,
      tooltipRange: `${dateLabel} · ${slot.range}`,
      salesValue: 0,
      orderCount: 0,
      paidOrderCount: 0,
    }))
    for (const record of records) {
      const hour = Number(record.basisTimestamp.slice(11, 13)) || 0
      const idx = Math.min(5, Math.floor(hour / 4))
      buckets[idx].orderCount += 1
      if (record.isPaid) {
        buckets[idx].paidOrderCount += 1
        buckets[idx].salesValue += record.totalAmount
      }
    }
    return { buckets, granularityLabel: 'rentang 4 jam' }
  }

  if (dayCount <= 14) {
    const buckets: TrendBucket[] = []
    for (let i = 0; i < dayCount; i += 1) {
      const current = addDays(startDate, i)
      buckets.push({
        key: current,
        label: formatDayMonthId(current),
        tooltipRange: formatShortDateId(current),
        salesValue: 0,
        orderCount: 0,
        paidOrderCount: 0,
      })
    }
    const byDate = new Map(buckets.map((bucket) => [bucket.key, bucket]))
    for (const record of records) {
      const bucket = byDate.get(record.basisTimestamp.slice(0, 10))
      if (!bucket) continue
      bucket.orderCount += 1
      if (record.isPaid) {
        bucket.paidOrderCount += 1
        bucket.salesValue += record.totalAmount
      }
    }
    return { buckets, granularityLabel: 'hari' }
  }

  if (dayCount <= 62) {
    const step = Math.ceil(dayCount / 10)
    const buckets: Array<TrendBucket & { start: string; end: string }> = []
    let cursor = startDate
    while (cursor <= endDate) {
      const candidateEnd = addDays(cursor, step - 1)
      const bucketEnd = candidateEnd < endDate ? candidateEnd : endDate
      const startDay = parseIsoDateLocal(cursor).getDate()
      const endLabel = formatDayMonthId(bucketEnd)
      const sameMonth = cursor.slice(0, 7) === bucketEnd.slice(0, 7)
      const label =
        cursor === bucketEnd
          ? endLabel
          : sameMonth
            ? `${startDay}–${endLabel}`
            : `${formatDayMonthId(cursor)}–${endLabel}`
      buckets.push({
        key: `${cursor}_${bucketEnd}`,
        start: cursor,
        end: bucketEnd,
        label,
        tooltipRange: formatDateRangeLabel(cursor, bucketEnd),
        salesValue: 0,
        orderCount: 0,
        paidOrderCount: 0,
      })
      cursor = addDays(bucketEnd, 1)
    }
    for (const record of records) {
      const dateKey = record.basisTimestamp.slice(0, 10)
      const target = buckets.find((bucket) => dateKey >= bucket.start && dateKey <= bucket.end)
      if (!target) continue
      target.orderCount += 1
      if (record.isPaid) {
        target.paidOrderCount += 1
        target.salesValue += record.totalAmount
      }
    }
    return {
      buckets: buckets.map(({ start: _s, end: _e, ...rest }) => rest),
      granularityLabel: `interval ${step} hari`,
    }
  }

  const buckets: Array<TrendBucket & { monthKey: string }> = []
  const startObj = parseIsoDateLocal(startDate)
  const endObj = parseIsoDateLocal(endDate)
  const cursorMonth = new Date(startObj.getFullYear(), startObj.getMonth(), 1)
  while (
    cursorMonth.getFullYear() < endObj.getFullYear() ||
    (cursorMonth.getFullYear() === endObj.getFullYear() &&
      cursorMonth.getMonth() <= endObj.getMonth())
  ) {
    const y = cursorMonth.getFullYear()
    const m = String(cursorMonth.getMonth() + 1).padStart(2, '0')
    const monthKey = `${y}-${m}`
    const monthShort = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(cursorMonth)
    const monthLong = new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(cursorMonth)
    buckets.push({
      key: monthKey,
      monthKey,
      label: startObj.getFullYear() === endObj.getFullYear() ? monthShort : `${monthShort} '${String(y).slice(2)}`,
      tooltipRange: monthLong,
      salesValue: 0,
      orderCount: 0,
      paidOrderCount: 0,
    })
    cursorMonth.setMonth(cursorMonth.getMonth() + 1)
  }

  const byMonth = new Map(buckets.map((bucket) => [bucket.monthKey, bucket]))
  for (const record of records) {
    const bucket = byMonth.get(record.basisTimestamp.slice(0, 7))
    if (!bucket) continue
    bucket.orderCount += 1
    if (record.isPaid) {
      bucket.paidOrderCount += 1
      bucket.salesValue += record.totalAmount
    }
  }

  return {
    buckets: buckets.map(({ monthKey: _m, ...rest }) => rest),
    granularityLabel: 'bulan',
  }
}

export function formatOrderDate(isoTimestamp: string): string {
  if (!isoTimestamp) return '-'
  const d = new Date(isoTimestamp)
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatOrderDateParts(isoTimestamp: string): { date: string; time: string } {
  if (!isoTimestamp) return { date: '-', time: '-' }
  const d = new Date(isoTimestamp)
  const dateStr = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
  const timeStr = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d)
  return { date: dateStr, time: timeStr }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace(/^(-?)Rp\s+/, '$1Rp')
}

export function formatCompactRupiah(value: number): string {
  if (value === 0) return 'Rp0'
  if (value >= 1_000_000) {
    const jt = value / 1_000_000
    return `Rp${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace('.', ',')} jt`
  }
  if (value >= 1_000) {
    return `Rp${Math.round(value / 1_000)} rb`
  }
  return formatCurrency(value)
}

export function formatPctId(value: number): string {
  return `${new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: value > 0 && value < 100 ? 1 : 0,
    maximumFractionDigits: 1,
  }).format(value)}%`
}
