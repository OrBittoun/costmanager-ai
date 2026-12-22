import assert from 'node:assert/strict';
import test from 'node:test';
import { getAvailableFinancialYears } from './financialYears.js';

test('returns only transaction years, the current year, and the empty demonstration year', () => {
  const transactions = [
    { transaction_date: '2025-01-15' },
    { transaction_date: '2026-03-20' },
    { transaction_date: '2025-11-30' },
  ];

  assert.deepEqual(getAvailableFinancialYears(transactions, 2026), [2026, 2025, 2024]);
});

test('adds 2027 when a transaction is created for that year', () => {
  const transactions = [
    { transaction_date: '2025-01-15' },
    { transaction_date: '2026-03-20' },
    { transaction_date: '2027-01-01' },
  ];

  assert.deepEqual(getAvailableFinancialYears(transactions, 2026), [2027, 2026, 2025, 2024]);
});

test('adds 2030 without generating 2028 or 2029', () => {
  const transactions = [
    { transaction_date: '2025-01-15' },
    { transaction_date: '2026-03-20' },
    { transaction_date: '2027-01-01' },
    { transaction_date: '2030-12-31' },
  ];

  assert.deepEqual(getAvailableFinancialYears(transactions, 2026), [2030, 2027, 2026, 2025, 2024]);
});

test('keeps 2024 available when it has no transactions', () => {
  assert.deepEqual(getAvailableFinancialYears([], 2026), [2026, 2024]);
});
