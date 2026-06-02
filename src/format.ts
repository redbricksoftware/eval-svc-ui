// Locale-aware formatting shared by the results + history views. Cost is always
// USD (run.totalCostUsd / cell.costUsd); date helpers honor the host's
// EvalSvcConfig.intlLocale when one is passed.
export function formatCostUsd(cost: number | null | undefined, intlLocale?: string): string {
  if (cost === null || cost === undefined) return '—';
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    }).format(Number(cost));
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
