const formatters = new Map();

export function formatCurrency(value, locale = 'he-IL') {
  if (!formatters.has(locale)) {
    formatters.set(locale, new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'ILS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }));
  }
  return formatters.get(locale).format(value);
}
