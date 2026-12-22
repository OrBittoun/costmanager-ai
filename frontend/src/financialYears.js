export function getAvailableFinancialYears(
  transactions = [],
  currentYear = new Date().getFullYear(),
) {
  const years = new Set([2024, currentYear]);

  transactions.forEach(({ transaction_date: transactionDate }) => {
    const match = typeof transactionDate === 'string'
      ? /^(\d{4})-\d{2}-\d{2}$/.exec(transactionDate)
      : null;
    if (match) {
      const year = Number(match[1]);
      if (year > 0) {
        years.add(year);
      }
    }
  });

  return [...years].sort((first, second) => second - first);
}
