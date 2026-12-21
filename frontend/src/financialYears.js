export function getAvailableFinancialYears(
  latestTransactionYear,
  currentYear = new Date().getFullYear(),
) {
  const upperYear = Math.max(
    currentYear,
    Number.isInteger(latestTransactionYear) ? latestTransactionYear : currentYear,
  );

  return Array.from(
    { length: upperYear - 1999 },
    (_, index) => upperYear - index,
  );
}
