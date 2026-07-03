// Locale-aware formatting shared by the results + history views. Cost is always
// USD (run.totalCostUsd / cell.costUsd); date helpers honor the host's
// EvalSvcConfig.intlLocale when one is passed.

// Constructing an Intl.NumberFormat is comparatively expensive and dominates
// the actual .format() cost, so cache one per locale and reuse it across the
// many per-row/per-render calls (EVALUI-PERF-006). Formatters are stateless, so
// sharing them is safe.
const costFormatters = new Map<string, Intl.NumberFormat>();

function getCostFormatter(intlLocale?: string): Intl.NumberFormat {
  const key = intlLocale ?? '';
  let fmt = costFormatters.get(key);
  if (!fmt) {
    fmt = new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    });
    costFormatters.set(key, fmt);
  }
  return fmt;
}

export function formatCostUsd(cost: number | null | undefined, intlLocale?: string): string {
  if (cost === null || cost === undefined) return '—';
  try {
    return getCostFormatter(intlLocale).format(Number(cost));
  } catch {
    return `$${Number(cost).toFixed(4)}`;
  }
}

export function formatAbsoluteDate(dateStr: string | null | undefined, intlLocale?: string): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  try {
    return date.toLocaleString(intlLocale);
  } catch {
    return dateStr;
  }
}
